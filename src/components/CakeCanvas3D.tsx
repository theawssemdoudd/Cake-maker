import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import type { CakeConfig, CameraPreset } from '../types/cake';
import { buildCake, type CakeBuildResult } from '../three/buildCake';
import { createContactShadowTexture } from '../three/textures';

export interface CakeCanvasHandle {
  captureSnapshot: () => string | null;
}

interface CakeCanvas3DProps {
  config: CakeConfig;
  cameraPreset?: CameraPreset;
  cameraTrigger?: number;
  autoRotate?: boolean;
  exploded?: number;
  mode?: 'showcase' | 'designer';
  className?: string;
}

// Pre-allocated math helpers (zero GC inside render loop)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function getCameraCoords(
  preset: CameraPreset,
  totalHeight: number,
  mode: 'showcase' | 'designer',
): { pos: [number, number, number]; look: [number, number, number] } {
  const midY = totalHeight * 0.48;
  const distScale = Math.max(0.95, totalHeight / 2.25) * (mode === 'designer' ? 1.12 : 1.0);
  // In designer mode, lift target slightly so the cake clears the bottom dock gracefully
  const lookOffset = mode === 'designer' ? -0.22 : -0.05;

  switch (preset) {
    case 'front':
      return { pos: [0, midY + 0.15, 5.2 * distScale], look: [0, midY + lookOffset, 0] };
    case 'top':
      return { pos: [0, totalHeight + 3.4 * distScale, 0.9], look: [0, midY + 0.1, 0] };
    case 'detail':
      return { pos: [1.9 * distScale, totalHeight + 0.65, 2.35 * distScale], look: [0, totalHeight - 0.35, 0] };
    case 'angle':
    default:
      return {
        pos: [3.25 * distScale, midY + 1.65 * distScale, 4.15 * distScale],
        look: [0, midY + lookOffset, 0],
      };
  }
}

export const CakeCanvas3D = forwardRef<CakeCanvasHandle, CakeCanvas3DProps>(function CakeCanvas3D(
  {
    config,
    cameraPreset = 'angle',
    cameraTrigger = 0,
    autoRotate = true,
    exploded = 0,
    mode = 'designer',
    className = '',
  },
  ref,
) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Mutable refs so React state updates never tear down the WebGL context
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cakeRef = useRef<CakeBuildResult | null>(null);
  const isSoftwareRef = useRef<boolean>(false);
  const requestRenderRef = useRef<() => void>(() => {});
  const autoRotateRef = useRef<boolean>(autoRotate);
  const explodedTargetRef = useRef<number>(exploded);
  const explodedCurrentRef = useRef<number>(exploded);
  const modeRef = useRef<'showcase' | 'designer'>(mode);
  const transitionActiveRef = useRef<boolean>(false);
  const configRef = useRef<CakeConfig>(config);

  autoRotateRef.current = autoRotate;
  explodedTargetRef.current = exploded;
  modeRef.current = mode;
  configRef.current = config;

  useImperativeHandle(ref, () => ({
    captureSnapshot: () => {
      const renderer = rendererRef.current;
      const scene = sceneRef.current;
      const camera = cameraRef.current;
      if (!renderer || !scene || !camera) return null;
      try {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/jpeg', 0.86);
      } catch {
        return null;
      }
    },
  }));

  // Initialize Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    isSoftwareRef.current = isSoftwareGl;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const bgColor = new THREE.Color('#EFEFF2');
    const scene = new THREE.Scene();
    scene.background = bgColor;
    scene.fog = new THREE.Fog(bgColor, 10, 26);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Studio environment reflection (RoomEnvironment on every device)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.65;
    pmrem.dispose();

    // Balanced warm/cool 3-point studio lighting rig
    const hemi = new THREE.HemisphereLight('#F3F6FF', '#DCD6CE', 1.15);
    hemi.position.set(0, 12, 0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF4E4', 2.05);
    keyLight.position.set(4.5, 7.5, 5.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -3.8;
    keyLight.shadow.camera.right = 3.8;
    keyLight.shadow.camera.top = 5.0;
    keyLight.shadow.camera.bottom = -1.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#DCE6F5', 0.72);
    fillLight.position.set(-5.0, 4.0, 2.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#FFFFFF', 0.95);
    rimLight.position.set(-1.5, 5.5, -5.5);
    scene.add(rimLight);

    // Elongated studio softbox (skipped on software WebGL)
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight('#FFFFFF', 2.0, 4.5, 2.6);
      softbox.position.set(3.2, 5.2, 3.0);
      softbox.lookAt(0, 1.2, 0);
      scene.add(softbox);
    }

    // Seamless matte studio floor
    const floorGeo = new THREE.PlaneGeometry(40, 40);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#EFEFF2',
      roughness: 0.94,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.002;
    floor.receiveShadow = true;
    scene.add(floor);

    // Soft radial contact shadow beneath pedestal
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(4.2, 4.2);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.82,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.position.y = 0.001;
    scene.add(shadowPlane);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.4;
    controls.maxDistance = 11.5;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minPolarAngle = 0.12;
    controls.autoRotate = !isSoftwareGl && !reducedMotion && autoRotateRef.current;
    controls.autoRotateSpeed = 0.85;
    controlsRef.current = controls;

    // Build initial cake
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const initialCake = buildCake(configRef.current, maxAniso, !isSoftwareGl);
    scene.add(initialCake.root);
    cakeRef.current = initialCake;

    const initCoords = getCameraCoords('angle', initialCake.totalHeight, modeRef.current);
    camera.position.set(...initCoords.pos);
    controls.target.set(...initCoords.look);
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Context loss handlers
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // On-demand coalesced rendering loop with software-WebGL fenceSync guard
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        renderDirty = false;

        let needsMoreFrames = false;

        // Smooth camera preset transition
        if (transitionActiveRef.current) {
          if (isSoftwareGl || reducedMotion) {
            camera.position.copy(_targetPos);
            controls.target.copy(_targetLook);
            transitionActiveRef.current = false;
          } else {
            const alpha = 1 - Math.exp(-6.5 * dt);
            camera.position.lerp(_targetPos, alpha);
            controls.target.lerp(_targetLook, alpha);
            if (
              camera.position.distanceTo(_targetPos) < 0.015 &&
              controls.target.distanceTo(_targetLook) < 0.015
            ) {
              camera.position.copy(_targetPos);
              controls.target.copy(_targetLook);
              transitionActiveRef.current = false;
            } else {
              needsMoreFrames = true;
            }
          }
        }

        // Smooth exploded-view separation
        const cake = cakeRef.current;
        if (cake) {
          const expTarget = explodedTargetRef.current;
          const prevExp = explodedCurrentRef.current;
          if (Math.abs(expTarget - prevExp) > 0.002) {
            explodedCurrentRef.current =
              isSoftwareGl || reducedMotion
                ? expTarget
                : THREE.MathUtils.damp(prevExp, expTarget, 7.5, dt);
            needsMoreFrames = true;
          } else {
            explodedCurrentRef.current = expTarget;
          }

          const e = explodedCurrentRef.current;
          const showInner = e > 0.04;
          for (const t of cake.tiers) {
            const lift = e * (t.tierIndex * 0.58 + 0.14);
            t.outerShell.position.y = t.baseY + lift;
            // Slide outer shell gently sideways on explode so internal sponge & filling shine
            t.outerShell.position.x = e * (t.tierIndex % 2 === 0 ? 1.45 : -1.35);
            t.innerSpongeBottom.visible = showInner;
            t.innerFilling.visible = showInner;
            t.innerSpongeTop.visible = showInner;
            if (showInner) {
              t.innerSpongeBottom.position.y = t.baseY + lift + 0.02;
              t.innerFilling.position.y = t.baseY + lift + 0.02 + e * 0.16 + 0.27;
              t.innerSpongeTop.position.y = t.baseY + lift + 0.02 + e * 0.34 + 0.41;
            }
          }
          cake.toppersGroup.position.y =
            cake.toppersBaseY + e * ((cake.tiers.length - 1) * 0.58 + 0.42);

          // Subtle candle flame flicker on GPU
          if (!isSoftwareGl && !reducedMotion && cake.flames.length > 0) {
            const sec = now * 0.006;
            for (let i = 0; i < cake.flames.length; i++) {
              const f = cake.flames[i];
              f.scale.set(
                0.6 + Math.sin(sec + i * 1.7) * 0.04,
                1.5 + Math.cos(sec * 1.3 + i) * 0.1,
                0.6 + Math.sin(sec + i * 1.7) * 0.04,
              );
            }
            needsMoreFrames = true;
          }
        }

        // Keep rotating gently when autoRotate is enabled on GPU
        const shouldAutoRotate = !isSoftwareGl && !reducedMotion && autoRotateRef.current;
        if (controls.autoRotate !== shouldAutoRotate) {
          controls.autoRotate = shouldAutoRotate;
        }
        const changed = controls.update();
        if (changed || shouldAutoRotate) {
          needsMoreFrames = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || needsMoreFrames)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };
    requestRenderRef.current = requestRender;

    const onControlsStart = () => {
      transitionActiveRef.current = false;
    };
    const onControlsChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('change', onControlsChange);

    // ResizeObserver for crisp responsive sizing
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const w = Math.max(1, Math.floor(entry.contentRect.width));
      const h = Math.max(1, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      requestRender();
    });
    ro.observe(container);

    // Kick off first draw
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (cakeRef.current) {
        scene.remove(cakeRef.current.root);
        cakeRef.current.dispose();
        cakeRef.current = null;
      }
      floorGeo.dispose();
      floorMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
    };
  }, []);

  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      document.fonts.ready.then(() => {
        if (active) setFontsLoaded(true);
      });
    }
    return () => {
      active = false;
    };
  }, []);

  // Rebuild procedural cake when config changes (without recreating WebGLRenderer!)
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    if (!scene || !renderer) return;

    const prev = cakeRef.current;
    const prevHeight = prev?.totalHeight ?? 2.2;
    if (prev) {
      scene.remove(prev.root);
      prev.dispose();
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const next = buildCake(config, maxAniso, !isSoftwareRef.current);
    scene.add(next.root);
    cakeRef.current = next;

    // Gently re-frame camera if tier count changed height substantially
    if (Math.abs(next.totalHeight - prevHeight) > 0.25) {
      const coords = getCameraCoords(cameraPreset, next.totalHeight, mode);
      _targetPos.set(...coords.pos);
      _targetLook.set(...coords.look);
      transitionActiveRef.current = true;
    }

    requestRenderRef.current();
  }, [config, fontsLoaded]);

  // Camera preset transition
  useEffect(() => {
    const cake = cakeRef.current;
    if (!cake || cameraTrigger === 0) return;
    const coords = getCameraCoords(cameraPreset, cake.totalHeight, mode);
    _targetPos.set(...coords.pos);
    _targetLook.set(...coords.look);
    transitionActiveRef.current = true;
    requestRenderRef.current();
  }, [cameraPreset, cameraTrigger, mode]);

  // Exploded slider or auto-rotate change
  useEffect(() => {
    requestRenderRef.current();
  }, [exploded, autoRotate]);

  if (contextLost) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFEFF2] text-[#5C5763] p-8 text-center ${className}`}
      >
        <p className="text-base font-medium text-[#17141A]">تعذّر تشغيل العرض ثلاثي الأبعاد</p>
        <p className="mt-1 text-sm">يرجى تحديث الصفحة أو التأكد من تفعيل تسريع الرسوميات في المتصفح.</p>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={`relative w-full h-full bg-[#EFEFF2] cursor-grab active:cursor-grabbing ${className}`}
      aria-label="عرض تفاعلي ثلاثي الأبعاد للكعكة — اسحب للتدوير وقرّب للتفاصيل"
    />
  );
});

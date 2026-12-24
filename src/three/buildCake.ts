import * as THREE from 'three';
import {
  DRIP_OPTIONS,
  FILLING_OPTIONS,
  PLAQUE_OPTIONS,
  SPONGE_OPTIONS,
} from '../data/catalog';
import type { CakeConfig, StandMaterial } from '../types/cake';
import {
  createCakeShape2D,
  createInsideTester,
  samplePerimeterPoints,
} from './shapes';
import {
  createButtercreamBump,
  createCandleTexture,
  createFondantBump,
  createMarbleTexture,
  createPlaqueTexture,
  createSemiNakedAlbedo,
  createStrawberryTexture,
  createWalnutTexture,
} from './textures';

export interface ExplodableTier {
  outerShell: THREE.Group;
  innerSpongeTop: THREE.Mesh;
  innerFilling: THREE.Mesh;
  innerSpongeBottom: THREE.Mesh;
  baseY: number;
  tierIndex: number;
}

export interface CakeBuildResult {
  root: THREE.Group;
  tiers: ExplodableTier[];
  toppersGroup: THREE.Group;
  toppersBaseY: number;
  flames: THREE.Mesh[];
  totalHeight: number;
  dispose: () => void;
}

class ResourceTracker {
  private geos: THREE.BufferGeometry[] = [];
  private mats: THREE.Material[] = [];
  private texs: THREE.Texture[] = [];

  geo<T extends THREE.BufferGeometry>(g: T): T {
    this.geos.push(g);
    return g;
  }
  mat<T extends THREE.Material>(m: T): T {
    this.mats.push(m);
    return m;
  }
  tex<T extends THREE.Texture>(t: T): T {
    this.texs.push(t);
    return t;
  }
  dispose() {
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
    for (const t of this.texs) t.dispose();
    this.geos.length = 0;
    this.mats.length = 0;
    this.texs.length = 0;
  }
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Remaps side-wall UVs of a rotated ExtrudeGeometry into smooth cylindrical [0..1]
 * coordinates so buttercream swirls and semi-naked sponge bands wrap evenly without stretch.
 */
function normalizeTierUVs(geo: THREE.BufferGeometry, height: number) {
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  if (!pos || !norm || !uv) return;

  for (let i = 0; i < pos.count; i++) {
    const ny = norm.getY(i);
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (Math.abs(ny) < 0.65) {
      const u = (Math.atan2(x, z) / (Math.PI * 2)) + 0.5;
      const v = THREE.MathUtils.clamp(y / Math.max(0.01, height), 0, 1);
      uv.setXY(i, u * 3.0, v);
    }
  }
  uv.needsUpdate = true;
}

function buildPedestalStand(
  standType: StandMaterial,
  platterRadius: number,
  tracker: ResourceTracker,
  maxAniso: number,
  castShadow: boolean,
): { group: THREE.Group; topY: number } {
  const group = new THREE.Group();
  const stemH = 0.52;
  const plateH = 0.1;
  const topY = stemH + plateH;

  // Sculpted LatheGeometry profile for luxury pedestal cake stand
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(platterRadius * 0.46, 0.0),
    new THREE.Vector2(platterRadius * 0.48, 0.03),
    new THREE.Vector2(platterRadius * 0.44, 0.07),
    new THREE.Vector2(platterRadius * 0.28, 0.14),
    new THREE.Vector2(platterRadius * 0.19, 0.24),
    new THREE.Vector2(platterRadius * 0.23, 0.31),
    new THREE.Vector2(platterRadius * 0.18, 0.38),
    new THREE.Vector2(platterRadius * 0.24, 0.48),
    new THREE.Vector2(platterRadius * 0.96, 0.53),
    new THREE.Vector2(platterRadius, 0.56),
    new THREE.Vector2(platterRadius, topY),
    new THREE.Vector2(platterRadius * 0.97, topY + 0.015),
    new THREE.Vector2(platterRadius * 0.93, topY),
    new THREE.Vector2(0.0, topY),
  ];

  const standGeo = tracker.geo(new THREE.LatheGeometry(pts, 64));
  standGeo.computeVertexNormals();

  let standMat: THREE.MeshPhysicalMaterial;
  if (standType === 'marble') {
    const map = tracker.tex(createMarbleTexture(maxAniso));
    standMat = tracker.mat(
      new THREE.MeshPhysicalMaterial({
        map,
        roughness: 0.24,
        metalness: 0.02,
        clearcoat: 0.35,
        clearcoatRoughness: 0.22,
      }),
    );
  } else if (standType === 'ceramic_black') {
    standMat = tracker.mat(
      new THREE.MeshPhysicalMaterial({
        color: '#232127',
        roughness: 0.38,
        metalness: 0.05,
        clearcoat: 0.25,
        clearcoatRoughness: 0.35,
      }),
    );
  } else if (standType === 'walnut') {
    const map = tracker.tex(createWalnutTexture(maxAniso));
    standMat = tracker.mat(
      new THREE.MeshPhysicalMaterial({
        map,
        roughness: 0.48,
        metalness: 0.02,
        clearcoat: 0.15,
        clearcoatRoughness: 0.45,
      }),
    );
  } else {
    standMat = tracker.mat(
      new THREE.MeshPhysicalMaterial({
        color: '#C9A458',
        roughness: 0.22,
        metalness: 0.9,
        anisotropy: 0.5,
      }),
    );
  }

  const standMesh = new THREE.Mesh(standGeo, standMat);
  standMesh.castShadow = castShadow;
  standMesh.receiveShadow = true;
  group.add(standMesh);

  // Subtle metallic brass inlay rim on non-brass stands for secondary detail read
  if (standType !== 'brass') {
    const rimGeo = tracker.geo(new THREE.TorusGeometry(platterRadius * 0.985, 0.012, 12, 64));
    rimGeo.rotateX(Math.PI / 2);
    const rimMat = tracker.mat(
      new THREE.MeshPhysicalMaterial({
        color: '#C9A458',
        metalness: 0.92,
        roughness: 0.2,
      }),
    );
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.position.y = topY - 0.02;
    group.add(rimMesh);
  }

  // Thin gold cake board directly underneath bottom tier
  const boardGeo = tracker.geo(
    new THREE.CylinderGeometry(platterRadius * 0.84, platterRadius * 0.85, 0.022, 48),
  );
  const boardMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      color: '#D5B874',
      metalness: 0.82,
      roughness: 0.28,
    }),
  );
  const board = new THREE.Mesh(boardGeo, boardMat);
  board.position.y = topY + 0.011;
  board.receiveShadow = true;
  group.add(board);

  return { group, topY: topY + 0.022 };
}

function buildStrawberry(
  tracker: ResourceTracker,
  berryMat: THREE.Material,
  leafMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.04, 0.02),
    new THREE.Vector2(0.095, 0.09),
    new THREE.Vector2(0.115, 0.17),
    new THREE.Vector2(0.095, 0.23),
    new THREE.Vector2(0.03, 0.255),
    new THREE.Vector2(0.0, 0.258),
  ];
  const bodyGeo = tracker.geo(new THREE.LatheGeometry(pts, 18));
  bodyGeo.rotateX(Math.PI);
  bodyGeo.translate(0, 0.258, 0);
  const body = new THREE.Mesh(bodyGeo, berryMat);
  g.add(body);

  // 5 green calyx leaves
  const leafGeo = tracker.geo(new THREE.ConeGeometry(0.032, 0.09, 5));
  leafGeo.scale(1, 0.3, 1);
  for (let i = 0; i < 5; i++) {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    const a = (i / 5) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.045, 0.015, Math.sin(a) * 0.045);
    leaf.rotation.set(Math.sin(a) * 0.6, -a, -Math.cos(a) * 0.6);
    g.add(leaf);
  }
  return g;
}

function buildMacaron(
  tracker: ResourceTracker,
  shellMat: THREE.Material,
  creamMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const shellGeo = tracker.geo(new THREE.SphereGeometry(0.16, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5));
  shellGeo.scale(1, 0.42, 1);

  const topShell = new THREE.Mesh(shellGeo, shellMat);
  topShell.position.y = 0.032;
  g.add(topShell);

  const botShell = new THREE.Mesh(shellGeo, shellMat);
  botShell.rotation.x = Math.PI;
  botShell.position.y = -0.032;
  g.add(botShell);

  // Textured ruffled "feet" rings
  const footGeo = tracker.geo(new THREE.TorusGeometry(0.152, 0.015, 8, 24));
  footGeo.rotateX(Math.PI / 2);
  const topFoot = new THREE.Mesh(footGeo, shellMat);
  topFoot.position.y = 0.028;
  g.add(topFoot);
  const botFoot = new THREE.Mesh(footGeo, shellMat);
  botFoot.position.y = -0.028;
  g.add(botFoot);

  // Inner cream filling
  const fillGeo = tracker.geo(new THREE.CylinderGeometry(0.145, 0.145, 0.048, 20));
  const fill = new THREE.Mesh(fillGeo, creamMat);
  g.add(fill);

  return g;
}

function buildFondantRose(
  tracker: ResourceTracker,
  petalMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const budGeo = tracker.geo(new THREE.ConeGeometry(0.035, 0.09, 10));
  const bud = new THREE.Mesh(budGeo, petalMat);
  bud.position.y = 0.05;
  g.add(bud);

  const petalGeo = tracker.geo(new THREE.SphereGeometry(0.068, 12, 10, 0, Math.PI * 0.9, 0, Math.PI * 0.72));
  const rings = [
    { count: 4, rad: 0.032, tilt: 0.35, scale: 0.78, y: 0.045 },
    { count: 5, rad: 0.058, tilt: 0.62, scale: 1.0, y: 0.038 },
    { count: 6, rad: 0.082, tilt: 0.88, scale: 1.18, y: 0.03 },
  ];
  for (let rIdx = 0; rIdx < rings.length; rIdx++) {
    const ring = rings[rIdx];
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + rIdx * 0.55;
      const p = new THREE.Mesh(petalGeo, petalMat);
      p.scale.setScalar(ring.scale);
      p.position.set(Math.cos(a) * ring.rad, ring.y, Math.sin(a) * ring.rad);
      p.rotation.order = 'YXZ';
      p.rotation.y = -a + Math.PI * 0.5;
      p.rotation.x = ring.tilt;
      g.add(p);
    }
  }
  return g;
}

function buildDripForTier(
  config: CakeConfig,
  radius: number,
  tierHeight: number,
  dripColor: string,
  tracker: ResourceTracker,
  seed: number,
): THREE.Group {
  const g = new THREE.Group();
  const dripMat = tracker.mat(
    new THREE.MeshPhysicalMaterial({
      color: dripColor,
      roughness: 0.12,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
  );

  // Glossy ganache puddle disc sitting flush on top of tier
  const topShape = createCakeShape2D(config.shape, radius * 1.006);
  const capGeo = tracker.geo(
    new THREE.ExtrudeGeometry(topShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.022,
      bevelSegments: 3,
      curveSegments: 48,
    }),
  );
  capGeo.rotateX(-Math.PI / 2);
  const cap = new THREE.Mesh(capGeo, dripMat);
  cap.position.y = tierHeight - 0.008;
  g.add(cap);

  // Organic perimeter drip icicles using InstancedMesh for crisp performance
  const dripCount = Math.round(28 + radius * 18);
  const samples = samplePerimeterPoints(config.shape, radius + 0.024, dripCount);
  const rand = seededRand(seed);

  const stemGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.022, 1, 10));
  const dropGeo = tracker.geo(new THREE.SphereGeometry(0.036, 12, 10));

  const stems = new THREE.InstancedMesh(stemGeo, dripMat, samples.length);
  const drops = new THREE.InstancedMesh(dropGeo, dripMat, samples.length);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    const wave = 0.5 + 0.5 * Math.sin(i * 1.35 + seed);
    const len = tierHeight * (0.18 + wave * 0.44 + rand() * 0.16);
    const clampedLen = Math.min(tierHeight * 0.84, len);
    const thickness = 0.82 + rand() * 0.42;

    dummy.position.set(s.x, tierHeight - clampedLen * 0.5 + 0.005, s.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(thickness, clampedLen, thickness);
    dummy.updateMatrix();
    stems.setMatrixAt(i, dummy.matrix);

    dummy.position.set(s.x, tierHeight - clampedLen + 0.005, s.z);
    dummy.scale.set(thickness * 0.96, thickness * 1.18, thickness * 0.96);
    dummy.updateMatrix();
    drops.setMatrixAt(i, dummy.matrix);
  }
  stems.instanceMatrix.needsUpdate = true;
  drops.instanceMatrix.needsUpdate = true;
  stems.computeBoundingSphere();
  drops.computeBoundingSphere();

  g.add(stems, drops);
  return g;
}

function buildPipingForTier(
  config: CakeConfig,
  radius: number,
  tierHeight: number,
  isTopTier: boolean,
  tracker: ResourceTracker,
): THREE.Group {
  const g = new THREE.Group();
  if (config.piping === 'none') return g;

  const accentMat = tracker.mat(
    new THREE.MeshPhysicalMaterial({
      color: config.accentColor,
      roughness: config.piping === 'ribbon' ? 0.55 : 0.42,
      metalness: config.accentColor.toLowerCase() === '#c9a255' ? 0.55 : 0.0,
      sheen: config.piping === 'ribbon' ? 0.7 : 0.2,
      sheenRoughness: 0.45,
      clearcoat: config.piping === 'pearls' ? 0.35 : 0.0,
    }),
  );

  if (config.piping === 'ribbon') {
    const outerShape = createCakeShape2D(config.shape, radius + 0.036);
    const innerHole = createCakeShape2D(config.shape, radius + 0.012);
    outerShape.holes.push(innerHole);
    const ribGeo = tracker.geo(
      new THREE.ExtrudeGeometry(outerShape, {
        depth: 0.13,
        bevelEnabled: false,
        curveSegments: 48,
      }),
    );
    ribGeo.rotateX(-Math.PI / 2);
    const rib = new THREE.Mesh(ribGeo, accentMat);
    rib.position.y = 0.01;
    g.add(rib);
    return g;
  }

  const count = Math.round((config.piping === 'pearls' ? 42 : 24) * radius);
  const bottomSamples = samplePerimeterPoints(config.shape, radius + 0.042, count);

  let unitGeo: THREE.BufferGeometry;
  if (config.piping === 'pearls') {
    unitGeo = tracker.geo(new THREE.SphereGeometry(0.048, 12, 10));
  } else {
    // Classic piped fluted shell/rosette
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.072, 0.0),
      new THREE.Vector2(0.082, 0.035),
      new THREE.Vector2(0.056, 0.075),
      new THREE.Vector2(0.025, 0.105),
      new THREE.Vector2(0.0, 0.125),
    ];
    unitGeo = tracker.geo(new THREE.LatheGeometry(pts, 7));
    unitGeo.computeVertexNormals();
  }

  const dummy = new THREE.Object3D();
  const bottomMesh = new THREE.InstancedMesh(unitGeo, accentMat, bottomSamples.length);
  for (let i = 0; i < bottomSamples.length; i++) {
    const s = bottomSamples[i];
    dummy.position.set(s.x, config.piping === 'pearls' ? 0.045 : 0.005, s.z);
    dummy.rotation.set(0, s.angle, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bottomMesh.setMatrixAt(i, dummy.matrix);
  }
  bottomMesh.instanceMatrix.needsUpdate = true;
  bottomMesh.computeBoundingSphere();
  g.add(bottomMesh);

  // Add top rim border on the top tier (when no drip obscures it) or rosettes on every tier
  if (isTopTier && config.drip === 'none') {
    const topSamples = samplePerimeterPoints(config.shape, radius - 0.06, count);
    const topMesh = new THREE.InstancedMesh(unitGeo, accentMat, topSamples.length);
    for (let i = 0; i < topSamples.length; i++) {
      const s = topSamples[i];
      dummy.position.set(s.x, tierHeight + (config.piping === 'pearls' ? 0.04 : 0.008), s.z);
      dummy.rotation.set(0, s.angle, 0);
      dummy.scale.setScalar(config.piping === 'rosettes' ? 1.08 : 0.92);
      dummy.updateMatrix();
      topMesh.setMatrixAt(i, dummy.matrix);
    }
    topMesh.instanceMatrix.needsUpdate = true;
    topMesh.computeBoundingSphere();
    g.add(topMesh);
  }

  return g;
}

export function buildCake(
  config: CakeConfig,
  maxAnisotropy: number,
  enableShadows: boolean,
): CakeBuildResult {
  const tracker = new ResourceTracker();
  const root = new THREE.Group();

  const sizeScale = config.size === 'small' ? 0.86 : config.size === 'large' ? 1.12 : 1.0;
  const baseRadius = 1.28 * sizeScale;
  const tierHeight = 0.82 * (config.size === 'small' ? 0.92 : 1.0);

  const stand = buildPedestalStand(
    config.stand,
    baseRadius * 1.24,
    tracker,
    maxAnisotropy,
    enableShadows,
  );
  root.add(stand.group);

  const spongeColor = SPONGE_OPTIONS.find((s) => s.id === config.sponge)?.color ?? '#F2DFB4';
  const fillingColor = FILLING_OPTIONS.find((f) => f.id === config.filling)?.color ?? '#FAF5EA';
  const dripObj = DRIP_OPTIONS.find((d) => d.id === config.drip);

  // Frosting side & top materials
  const butterBump =
    config.frostingFinish === 'buttercream'
      ? tracker.tex(createButtercreamBump(maxAnisotropy))
      : null;
  const fondantBump =
    config.frostingFinish === 'fondant'
      ? tracker.tex(createFondantBump(maxAnisotropy))
      : null;
  const semiNakedMap =
    config.frostingFinish === 'semi_naked'
      ? tracker.tex(createSemiNakedAlbedo(config.baseColor, spongeColor, maxAnisotropy))
      : null;

  const isGlaze = config.frostingFinish === 'glaze';
  const isFondant = config.frostingFinish === 'fondant';

  const topFrostingMat = tracker.mat(
    new THREE.MeshPhysicalMaterial({
      color: config.baseColor,
      roughness: isGlaze ? 0.1 : isFondant ? 0.42 : 0.62,
      metalness: 0.0,
      clearcoat: isGlaze ? 1.0 : isFondant ? 0.12 : 0.04,
      clearcoatRoughness: isGlaze ? 0.06 : 0.35,
      sheen: isFondant ? 0.25 : 0.1,
      bumpMap: butterBump ?? fondantBump,
      bumpScale: config.frostingFinish === 'buttercream' ? 0.006 : 0.003,
    }),
  );

  const sideFrostingMat =
    config.frostingFinish === 'semi_naked'
      ? tracker.mat(
          new THREE.MeshPhysicalMaterial({
            map: semiNakedMap,
            roughness: 0.72,
            metalness: 0.0,
            bumpMap: tracker.tex(createButtercreamBump(maxAnisotropy)),
            bumpScale: 0.012,
          }),
        )
      : tracker.mat(
          new THREE.MeshPhysicalMaterial({
            color: config.baseColor,
            roughness: isGlaze ? 0.1 : isFondant ? 0.42 : 0.66,
            metalness: 0.0,
            clearcoat: isGlaze ? 1.0 : isFondant ? 0.12 : 0.04,
            clearcoatRoughness: isGlaze ? 0.06 : 0.35,
            sheen: isFondant ? 0.28 : 0.1,
            bumpMap: butterBump ?? fondantBump,
            bumpScale: config.frostingFinish === 'buttercream' ? 0.022 : 0.003,
          }),
        );

  const spongeMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      color: spongeColor,
      roughness: 0.92,
      metalness: 0.0,
      bumpMap: fondantBump ?? tracker.tex(createFondantBump(maxAnisotropy)),
      bumpScale: 0.025,
    }),
  );

  const fillingMat = tracker.mat(
    new THREE.MeshPhysicalMaterial({
      color: fillingColor,
      roughness: config.filling === 'raspberry' || config.filling === 'salted_caramel' ? 0.18 : 0.45,
      clearcoat: config.filling === 'raspberry' || config.filling === 'salted_caramel' ? 0.85 : 0.1,
      metalness: 0.0,
    }),
  );

  const tierRatios = config.tiers === 1 ? [1.0] : config.tiers === 2 ? [1.0, 0.72] : [1.0, 0.74, 0.5];
  const explodableTiers: ExplodableTier[] = [];
  let cursorY = stand.topY;

  for (let i = 0; i < tierRatios.length; i++) {
    const r = baseRadius * tierRatios[i];
    const h = tierHeight * (i === 0 ? 1 : i === 1 ? 0.92 : 0.84);
    const isTopTier = i === tierRatios.length - 1;
    const bevel = 0.028;

    const outerShell = new THREE.Group();
    outerShell.position.y = cursorY;

    const shape2D = createCakeShape2D(config.shape, r - bevel);
    const shellGeo = tracker.geo(
      new THREE.ExtrudeGeometry(shape2D, {
        depth: Math.max(0.1, h - bevel * 2),
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 4,
        curveSegments: 56,
      }),
    );
    shellGeo.rotateX(-Math.PI / 2);
    shellGeo.translate(0, bevel, 0);
    shellGeo.computeVertexNormals();
    normalizeTierUVs(shellGeo, h);

    // ExtrudeGeometry uses material group 0 for caps (top/bottom) and group 1 for sides
    const shellMesh = new THREE.Mesh(shellGeo, [topFrostingMat, sideFrostingMat]);
    shellMesh.castShadow = enableShadows;
    shellMesh.receiveShadow = true;
    outerShell.add(shellMesh);

    // Optional ganache drip
    if (dripObj && dripObj.id !== 'none') {
      const dripGroup = buildDripForTier(config, r, h, dripObj.color, tracker, 900 + i * 37);
      outerShell.add(dripGroup);
    }

    // Optional piped cream borders or ribbon
    const pipingGroup = buildPipingForTier(config, r, h, isTopTier, tracker);
    outerShell.add(pipingGroup);

    // Gold leaf flakes scattered along the tier side wall
    if (config.toppings.includes('gold_leaf')) {
      const leafCount = Math.round(7 + r * 6);
      const leafGeo = tracker.geo(new THREE.CircleGeometry(0.068, 5));
      const goldMat = tracker.mat(
        new THREE.MeshPhysicalMaterial({
          color: '#E5BE5E',
          metalness: 0.96,
          roughness: 0.16,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      );
      const samples = samplePerimeterPoints(config.shape, r + 0.008, leafCount * 3);
      const rand = seededRand(700 + i * 19);
      const inst = new THREE.InstancedMesh(leafGeo, goldMat, leafCount);
      const dummy = new THREE.Object3D();
      for (let k = 0; k < leafCount; k++) {
        const s = samples[Math.floor(rand() * samples.length)];
        const ly = h * (0.18 + rand() * 0.62);
        dummy.position.set(s.x, ly, s.z);
        dummy.rotation.set(0, s.angle, rand() * Math.PI * 2);
        dummy.scale.set(0.65 + rand() * 0.9, 0.55 + rand() * 0.75, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(k, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      outerShell.add(inst);
    }

    root.add(outerShell);

    // Internal layers (bottom sponge, filling, top sponge) revealed during exploded view
    const innerShape = createCakeShape2D(config.shape, r * 0.86);
    const spH = h * 0.34;
    const flH = h * 0.16;

    const spGeo = tracker.geo(
      new THREE.ExtrudeGeometry(innerShape, { depth: spH, bevelEnabled: false, curveSegments: 40 }),
    );
    spGeo.rotateX(-Math.PI / 2);

    const flGeo = tracker.geo(
      new THREE.ExtrudeGeometry(innerShape, { depth: flH, bevelEnabled: false, curveSegments: 40 }),
    );
    flGeo.rotateX(-Math.PI / 2);

    const innerSpongeBottom = new THREE.Mesh(spGeo, spongeMat);
    innerSpongeBottom.position.y = cursorY + 0.02;
    innerSpongeBottom.visible = false;

    const innerFilling = new THREE.Mesh(flGeo, fillingMat);
    innerFilling.position.y = cursorY + 0.02 + spH;
    innerFilling.visible = false;

    const innerSpongeTop = new THREE.Mesh(spGeo, spongeMat);
    innerSpongeTop.position.y = cursorY + 0.02 + spH + flH;
    innerSpongeTop.visible = false;

    root.add(innerSpongeBottom, innerFilling, innerSpongeTop);

    explodableTiers.push({
      outerShell,
      innerSpongeTop,
      innerFilling,
      innerSpongeBottom,
      baseY: cursorY,
      tierIndex: i,
    });

    cursorY += h;
  }

  // Top-tier decorations group
  const topRadius = baseRadius * tierRatios[tierRatios.length - 1];
  const toppersBaseY = cursorY + (dripObj && dripObj.id !== 'none' ? 0.032 : 0.004);
  const toppersGroup = new THREE.Group();
  toppersGroup.position.y = toppersBaseY;
  const flames: THREE.Mesh[] = [];
  const isInside = createInsideTester(config.shape, topRadius, 0.16);
  const rand = seededRand(1337);

  // Fresh strawberries & blueberries arranged in an elegant crescent on the back-left arc
  if (config.toppings.includes('berries')) {
    const berryTex = tracker.tex(createStrawberryTexture(maxAnisotropy));
    const berryMat = tracker.mat(
      new THREE.MeshPhysicalMaterial({
        map: berryTex,
        roughness: 0.28,
        clearcoat: 0.55,
        clearcoatRoughness: 0.22,
      }),
    );
    const leafMat = tracker.mat(
      new THREE.MeshStandardMaterial({ color: '#2F6B36', roughness: 0.65 }),
    );
    const blueMat = tracker.mat(
      new THREE.MeshStandardMaterial({ color: '#23284A', roughness: 0.52, metalness: 0.04 }),
    );

    const strawCount = Math.max(3, Math.round(topRadius * 4.5));
    const ringR = topRadius * 0.64;
    for (let i = 0; i < strawCount; i++) {
      const a = Math.PI * 0.95 + (i / Math.max(1, strawCount - 1)) * Math.PI * 1.1;
      const x = Math.cos(a) * ringR;
      const z = Math.sin(a) * ringR;
      if (!isInside(x, z)) continue;
      const sb = buildStrawberry(tracker, berryMat, leafMat);
      sb.position.set(x, 0.0, z);
      sb.rotation.set(0.32 + rand() * 0.2, -a + Math.PI * 0.5, (rand() - 0.5) * 0.35);
      sb.scale.setScalar(0.88 + rand() * 0.26);
      toppersGroup.add(sb);
    }

    const blueGeo = tracker.geo(new THREE.SphereGeometry(0.056, 12, 10));
    blueGeo.scale(1, 0.86, 1);
    const blueCount = Math.max(6, Math.round(topRadius * 9));
    for (let i = 0; i < blueCount; i++) {
      const a = Math.PI * 0.82 + rand() * Math.PI * 1.38;
      const rr = topRadius * (0.48 + rand() * 0.26);
      const x = Math.cos(a) * rr;
      const z = Math.sin(a) * rr;
      if (!isInside(x, z)) continue;
      const bb = new THREE.Mesh(blueGeo, blueMat);
      bb.position.set(x, 0.044, z);
      bb.scale.setScalar(0.82 + rand() * 0.35);
      toppersGroup.add(bb);
    }
  }

  // French macarons
  if (config.toppings.includes('macarons')) {
    const shellColors = [config.accentColor, '#F4E8DE', '#E8B8C4'];
    const creamMat = tracker.mat(
      new THREE.MeshStandardMaterial({ color: '#FAF5EC', roughness: 0.45 }),
    );
    const macCount = config.tiers === 3 ? 3 : 4;
    for (let i = 0; i < macCount; i++) {
      const mat = tracker.mat(
        new THREE.MeshPhysicalMaterial({
          color: shellColors[i % shellColors.length],
          roughness: 0.34,
          clearcoat: 0.22,
          clearcoatRoughness: 0.32,
        }),
      );
      const a = Math.PI * 1.15 + i * 0.48;
      const rr = topRadius * 0.56;
      const x = Math.cos(a) * rr;
      const z = Math.sin(a) * rr;
      if (!isInside(x, z)) continue;
      const mac = buildMacaron(tracker, mat, creamMat);
      mac.position.set(x, 0.145, z);
      mac.rotation.set(Math.PI * 0.38, -a + 0.4, (i % 2 === 0 ? 1 : -1) * 0.22);
      mac.scale.setScalar(0.86 + (i === 1 ? 0.14 : 0));
      toppersGroup.add(mac);
    }
  }

  // Fondant roses
  if (config.toppings.includes('roses')) {
    const roseMat1 = tracker.mat(
      new THREE.MeshPhysicalMaterial({
        color: config.accentColor,
        roughness: 0.48,
        sheen: 0.4,
        side: THREE.DoubleSide,
      }),
    );
    const roseMat2 = tracker.mat(
      new THREE.MeshPhysicalMaterial({
        color: '#FAF3EB',
        roughness: 0.5,
        sheen: 0.35,
        side: THREE.DoubleSide,
      }),
    );
    const positions = [
      { a: Math.PI * 1.65, r: 0.42, s: 1.15, m: roseMat1 },
      { a: Math.PI * 1.4, r: 0.55, s: 0.92, m: roseMat2 },
      { a: Math.PI * 1.88, r: 0.5, s: 0.95, m: roseMat2 },
    ];
    for (const p of positions) {
      const x = Math.cos(p.a) * topRadius * p.r;
      const z = Math.sin(p.a) * topRadius * p.r;
      if (!isInside(x, z)) continue;
      const rose = buildFondantRose(tracker, p.m);
      rose.position.set(x, 0.0, z);
      rose.scale.setScalar(p.s * Math.min(1.1, topRadius / 0.85));
      toppersGroup.add(rose);
    }
  }

  // Festive tapered striped candles
  if (config.toppings.includes('candles')) {
    const candleTex = tracker.tex(createCandleTexture(config.accentColor, maxAnisotropy));
    const waxMat = tracker.mat(
      new THREE.MeshPhysicalMaterial({
        map: candleTex,
        roughness: 0.36,
        clearcoat: 0.25,
      }),
    );
    const wickMat = tracker.mat(new THREE.MeshBasicMaterial({ color: '#1A1614' }));
    const flameMat = tracker.mat(
      new THREE.MeshStandardMaterial({
        color: '#FFE08A',
        emissive: '#FF9E2C',
        emissiveIntensity: 2.2,
        roughness: 0.15,
      }),
    );

    const candleCount = 5;
    const cGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.032, 0.58, 12));
    const wGeo = tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.055, 6));
    const fGeo = tracker.geo(new THREE.SphereGeometry(0.032, 10, 10));
    fGeo.scale(0.62, 1.55, 0.62);

    for (let i = 0; i < candleCount; i++) {
      const a = Math.PI * 0.95 + (i / (candleCount - 1)) * Math.PI * 1.1;
      const rr = topRadius * (i % 2 === 0 ? 0.3 : 0.42);
      const x = Math.cos(a) * rr;
      const z = Math.sin(a) * rr - 0.04;
      if (!isInside(x, z)) continue;

      const cg = new THREE.Group();
      const ch = 0.88 + (i === 2 ? 0.2 : i % 2 === 0 ? 0.06 : -0.05);
      const cyl = new THREE.Mesh(cGeo, waxMat);
      cyl.scale.y = ch;
      cyl.position.y = 0.29 * ch;
      cg.add(cyl);

      const wick = new THREE.Mesh(wGeo, wickMat);
      wick.position.y = 0.58 * ch + 0.02;
      cg.add(wick);

      const flame = new THREE.Mesh(fGeo, flameMat);
      flame.position.y = 0.58 * ch + 0.085;
      cg.add(flame);
      flames.push(flame);

      cg.position.set(x, 0, z);
      toppersGroup.add(cg);
    }
  }

  // Shape-aware colorful & metallic sprinkles via InstancedMesh
  if (config.toppings.includes('sprinkles')) {
    const spGeo = tracker.geo(new THREE.CapsuleGeometry(0.011, 0.042, 4, 6));
    const spMat = tracker.mat(
      new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.28, metalness: 0.2 }),
    );
    const palette = [
      new THREE.Color('#D4AF5A'),
      new THREE.Color(config.accentColor),
      new THREE.Color('#FAF6F0'),
      new THREE.Color('#E39CAE'),
      new THREE.Color('#8FA88B'),
    ];
    const pts: { x: number; z: number }[] = [];
    let attempts = 0;
    const targetCount = 110;
    while (pts.length < targetCount && attempts < 600) {
      attempts++;
      const x = (rand() * 2 - 1) * topRadius;
      const z = (rand() * 2 - 1) * topRadius;
      if (isInside(x, z)) pts.push({ x, z });
    }
    if (pts.length > 0) {
      const inst = new THREE.InstancedMesh(spGeo, spMat, pts.length);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < pts.length; i++) {
        dummy.position.set(pts[i].x, 0.012, pts[i].z);
        dummy.rotation.set(Math.PI * 0.5, rand() * Math.PI * 2, 0);
        dummy.scale.setScalar(0.8 + rand() * 0.45);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        inst.setColorAt(i, palette[i % palette.length]);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      toppersGroup.add(inst);
    }
  }

  // Custom inscription plaque tilted facing the viewer (+Z)
  if (config.plaqueStyle !== 'none' && config.inscription.trim().length > 0) {
    const style = PLAQUE_OPTIONS.find((p) => p.id === config.plaqueStyle) ?? PLAQUE_OPTIONS[0];
    const pw = Math.min(1.06, topRadius * 1.18);
    const ph = pw * 0.375;

    const plaqueShape = new THREE.Shape();
    const hw = pw / 2;
    const hh = ph / 2;
    const cr = ph * 0.22;
    plaqueShape.moveTo(-hw + cr, -hh);
    plaqueShape.lineTo(hw - cr, -hh);
    plaqueShape.quadraticCurveTo(hw, -hh, hw, -hh + cr);
    plaqueShape.lineTo(hw, hh - cr);
    plaqueShape.quadraticCurveTo(hw, hh, hw - cr, hh);
    plaqueShape.lineTo(-hw + cr, hh);
    plaqueShape.quadraticCurveTo(-hw, hh, -hw, hh - cr);
    plaqueShape.lineTo(-hw, -hh + cr);
    plaqueShape.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);

    const bodyGeo = tracker.geo(
      new THREE.ExtrudeGeometry(plaqueShape, {
        depth: 0.032,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      }),
    );
    const bodyMat = tracker.mat(
      new THREE.MeshPhysicalMaterial({
        color: style.bg,
        roughness: style.id === 'white_fondant' ? 0.45 : 0.22,
        clearcoat: style.id === 'white_fondant' ? 0.1 : 0.55,
      }),
    );

    const tex = tracker.tex(createPlaqueTexture(config.inscription, style.bg, style.text, maxAnisotropy));
    const faceGeo = tracker.geo(new THREE.PlaneGeometry(pw * 0.96, ph * 0.92));
    const faceMat = tracker.mat(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.35,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );

    const plaqueGroup = new THREE.Group();
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.castShadow = enableShadows;
    plaqueGroup.add(bodyMesh);

    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.position.z = 0.042;
    plaqueGroup.add(faceMesh);

    plaqueGroup.position.set(0, hh * 0.88 + 0.01, topRadius * 0.24);
    plaqueGroup.rotation.x = -0.34;
    toppersGroup.add(plaqueGroup);
  }

  root.add(toppersGroup);

  return {
    root,
    tiers: explodableTiers,
    toppersGroup,
    toppersBaseY,
    flames,
    totalHeight: toppersBaseY + 0.35,
    dispose: () => tracker.dispose(),
  };
}

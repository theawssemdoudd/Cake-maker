import * as THREE from 'three';
import type { CakeShape } from '../types/cake';

export interface PerimeterSample {
  x: number;
  z: number;
  nx: number;
  nz: number;
  angle: number;
}

/**
 * Generates a centered 2D THREE.Shape in (sx, sy) with approximate outer radius `r`.
 * After `geometry.rotateX(-Math.PI / 2)`, `(sx, sy)` maps to 3D `(sx, y, -sy)`.
 */
export function createCakeShape2D(shapeType: CakeShape, r: number): THREE.Shape {
  const shape = new THREE.Shape();

  if (shapeType === 'round') {
    shape.absarc(0, 0, r, 0, Math.PI * 2, false);
    return shape;
  }

  if (shapeType === 'square') {
    const half = r * 0.86;
    const cr = r * 0.14;
    shape.moveTo(-half + cr, -half);
    shape.lineTo(half - cr, -half);
    shape.quadraticCurveTo(half, -half, half, -half + cr);
    shape.lineTo(half, half - cr);
    shape.quadraticCurveTo(half, half, half - cr, half);
    shape.lineTo(-half + cr, half);
    shape.quadraticCurveTo(-half, half, -half, half - cr);
    shape.lineTo(-half, -half + cr);
    shape.quadraticCurveTo(-half, -half, -half + cr, -half);
    return shape;
  }

  if (shapeType === 'hexagon') {
    const sides = 6;
    const outer = r * 1.02;
    const cornerBlend = 0.12;
    const verts: THREE.Vector2[] = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + Math.PI / 6;
      verts.push(new THREE.Vector2(Math.cos(a) * outer, Math.sin(a) * outer));
    }
    for (let i = 0; i < sides; i++) {
      const prev = verts[(i + sides - 1) % sides];
      const curr = verts[i];
      const next = verts[(i + 1) % sides];
      const p1 = curr.clone().lerp(prev, cornerBlend);
      const p2 = curr.clone().lerp(next, cornerBlend);
      if (i === 0) shape.moveTo(p1.x, p1.y);
      else shape.lineTo(p1.x, p1.y);
      shape.quadraticCurveTo(curr.x, curr.y, p2.x, p2.y);
    }
    shape.closePath();
    return shape;
  }

  // Heart shape: point at bottom (sy < 0 -> +Z facing viewer), lobes at top (sy > 0 -> -Z)
  const scale = r * 0.068;
  const steps = 96;
  const raw: THREE.Vector2[] = [];
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3) * scale;
    const hy =
      (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale;
    if (hy < minY) minY = hy;
    if (hy > maxY) maxY = hy;
    raw.push(new THREE.Vector2(hx, hy));
  }
  const offsetY = (minY + maxY) * 0.5;
  raw.forEach((pt, idx) => {
    const y = pt.y - offsetY;
    if (idx === 0) shape.moveTo(pt.x, y);
    else shape.lineTo(pt.x, y);
  });
  shape.closePath();
  return shape;
}

/**
 * Samples evenly spaced points and outward normals along the 3D XZ perimeter of a cake shape.
 */
export function samplePerimeterPoints(
  shapeType: CakeShape,
  r: number,
  count: number,
): PerimeterSample[] {
  const shape2D = createCakeShape2D(shapeType, r);
  const pts2D = shape2D.getSpacedPoints(count);
  // getSpacedPoints includes closing duplicate at index `count`
  const n = Math.min(count, pts2D.length - 1);
  if (n < 3) return [];

  // Determine signed area to ensure outward normals point away from interior
  let area2 = 0;
  for (let i = 0; i < n; i++) {
    const a = pts2D[i];
    const b = pts2D[(i + 1) % n];
    area2 += a.x * b.y - b.x * a.y;
  }
  const ccw = area2 >= 0;

  const result: PerimeterSample[] = [];
  for (let i = 0; i < n; i++) {
    const prev = pts2D[(i + n - 1) % n];
    const curr = pts2D[i];
    const next = pts2D[(i + 1) % n];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    // Outward normal in 2D: for CCW curve, right-hand normal (ty, -tx) points outward
    const n2x = (ccw ? ty : -ty) / len;
    const n2y = (ccw ? -tx : tx) / len;

    // Convert (sx, sy) -> 3D (x = sx, z = -sy)
    const x = curr.x;
    const z = -curr.y;
    const nx = n2x;
    const nz = -n2y;
    result.push({
      x,
      z,
      nx,
      nz,
      angle: Math.atan2(nx, nz),
    });
  }
  return result;
}

/**
 * Ray-casting point-in-polygon check in 3D XZ coordinates, shrunk by `margin` inside the perimeter.
 */
export function createInsideTester(
  shapeType: CakeShape,
  r: number,
  margin = 0.12,
): (x: number, z: number) => boolean {
  const effectiveR = Math.max(0.05, r - margin);
  if (shapeType === 'round') {
    const r2 = effectiveR * effectiveR;
    return (x, z) => x * x + z * z <= r2;
  }
  const shape2D = createCakeShape2D(shapeType, effectiveR);
  const poly = shape2D.getPoints(64).map((p) => ({ x: p.x, z: -p.y }));
  return (px, pz) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x;
      const zi = poly[i].z;
      const xj = poly[j].x;
      const zj = poly[j].z;
      const intersect = zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-9) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  };
}

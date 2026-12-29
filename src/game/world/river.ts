import * as THREE from "three";

/**
 * El río del Forestal da la vuelta entera al campamento: ancho al sur y
 * estrecho por los lados y el norte. Su línea central manda en todo: el agua
 * que se dibuja, las paredes que cortan el paso y el viaje en canoa.
 */
export const RIVER = { south: -14, north: 21.9, side: 31.1, wide: 4.6, narrow: 1.6, corner: 4 };

export interface RiverPoint { x: number; z: number; /** Rumbo de la corriente. */ facing: number; width: number }

const LOOP: RiverPoint[] = [];
const REACH: number[] = [];
{
  const { south, north, side, wide, narrow, corner: r } = RIVER;
  const raw: Array<{ x: number; z: number }> = [];
  const run = (ax: number, az: number, bx: number, bz: number) => {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.8);
    for (let i = 0; i < n; i++) raw.push({ x: ax + (bx - ax) * i / n, z: az + (bz - az) * i / n });
  };
  const bend = (cx: number, cz: number, from: number) => {
    for (let i = 0; i < 12; i++) {
      const a = from + (i / 12) * Math.PI / 2;
      raw.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r });
    }
  };
  // Hacia el este por el sur, arriba por el este y de vuelta por el norte.
  run(0, south, side - r, south); bend(side - r, south + r, -Math.PI / 2);
  run(side, south + r, side, north - r); bend(side - r, north - r, 0);
  run(side - r, north, -side + r, north); bend(-side + r, north - r, Math.PI / 2);
  run(-side, north - r, -side, south + r); bend(-side + r, south + r, Math.PI);
  run(-side + r, south, 0, south);
  let total = 0;
  raw.forEach((p, i) => {
    const a = raw[(i + raw.length - 1) % raw.length];
    const b = raw[(i + 1) % raw.length];
    // Se estrecha poco a poco al salir del tramo sur.
    const k = Math.min(1, Math.max(0, (p.z - south) / (r * 1.1)));
    LOOP.push({ ...p, facing: Math.atan2(b.x - a.x, b.z - a.z), width: wide + (narrow - wide) * k * k * (3 - 2 * k) });
    REACH.push(total);
    total += Math.hypot(b.x - p.x, b.z - p.z);
  });
  REACH.push(total);
}
export const RIVER_LENGTH = REACH[REACH.length - 1];

/** Punto del río a esa distancia de la salida, siguiendo la corriente. */
export function riverAt(distance: number): RiverPoint {
  const s = ((distance % RIVER_LENGTH) + RIVER_LENGTH) % RIVER_LENGTH;
  let i = 0;
  while (REACH[i + 1] <= s) i++;
  const a = LOOP[i];
  const b = LOOP[(i + 1) % LOOP.length];
  const k = (s - REACH[i]) / (REACH[i + 1] - REACH[i]);
  const turn = Math.atan2(Math.sin(b.facing - a.facing), Math.cos(b.facing - a.facing));
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, facing: a.facing + turn * k, width: a.width + (b.width - a.width) * k };
}

/** Distancia recorrida en el punto del río más cercano a uno dado. */
export function riverNear(x: number, z: number): number {
  let best = 0;
  let near = Infinity;
  LOOP.forEach((p, i) => {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < near) { near = d; best = REACH[i]; }
  });
  return best;
}

/** Cinta cerrada que sigue el río; `pad` la ensancha (orillas) o la estrecha. */
export function riverRibbon(pad: number, y: number, tile = 4.5): THREE.BufferGeometry {
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const turns = Math.round(RIVER_LENGTH / tile);
  for (let i = 0; i <= LOOP.length; i++) {
    const p = LOOP[i % LOOP.length];
    const half = p.width / 2 + pad;
    const nx = Math.cos(p.facing);
    const nz = -Math.sin(p.facing);
    position.push(p.x + nx * half, y, p.z + nz * half, p.x - nx * half, y, p.z - nz * half);
    const u = (REACH[i] / RIVER_LENGTH) * turns;
    uv.push(u, 0, u, 1);
    if (i < LOOP.length) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

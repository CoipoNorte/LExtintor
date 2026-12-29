import * as THREE from "three";
import { RIVER_LENGTH, riverAt, type RiverPoint } from "./river";

/** Un curso de agua por el que nadan peces y en cuya orilla hay ranas. */
export interface Waterway { length: number; at: (distance: number) => RiverPoint }
export const CAMP_RIVER: Waterway = { length: RIVER_LENGTH, at: riverAt };

export type Line = Array<[number, number]>;
export interface StreamDef { points: Line; width: number }

/** Arroyo abierto: una curva suave por los puntos dados. */
export class Stream implements Waterway {
  readonly length: number;
  readonly width: number;
  private curve: THREE.CatmullRomCurve3;

  constructor(def: StreamDef) {
    this.curve = new THREE.CatmullRomCurve3(def.points.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    this.length = this.curve.getLength();
    this.width = def.width;
  }

  at(distance: number): RiverPoint {
    const u = (((distance % this.length) + this.length) % this.length) / this.length;
    const p = this.curve.getPointAt(u);
    const t = this.curve.getTangentAt(u);
    return { x: p.x, z: p.z, facing: Math.atan2(t.x, t.z), width: this.width };
  }

  /** Muestras a lo largo del arroyo, una cada `step` metros. */
  samples(step: number): RiverPoint[] {
    const n = Math.ceil(this.length / step);
    return Array.from({ length: n + 1 }, (_, i) => this.at(Math.min(this.length - 0.001, i * this.length / n)));
  }

  ribbon(pad: number, y: number): THREE.BufferGeometry {
    const position: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    const points = this.samples(0.6);
    points.forEach((p, i) => {
      const half = this.width / 2 + pad;
      const nx = Math.cos(p.facing) * half;
      const nz = -Math.sin(p.facing) * half;
      position.push(p.x + nx, y, p.z + nz, p.x - nx, y, p.z - nz);
      uv.push(i * 0.6 / 4.5, 0, i * 0.6 / 4.5, 1);
      if (i < points.length - 1) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    });
    return finish(position, uv, index);
  }
}

/** Lago redondo con la orilla un poco irregular. */
export function lakeDisc(lake: { x: number; z: number; r: number }, pad: number, y: number): THREE.BufferGeometry {
  const position = [lake.x, y, lake.z];
  const uv = [0, 0.5];
  const index: number[] = [];
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = lake.r + pad + Math.sin(a * 3 + 1) * 0.12 + Math.sin(a * 5) * 0.08;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    position.push(lake.x + x, y, lake.z + z);
    uv.push(x / 4.5, 0.5 + z / 4.5);
    if (i < n) index.push(0, i + 2, i + 1);
  }
  return finish(position, uv, index);
}

function finish(position: number[], uv: number[], index: number[]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

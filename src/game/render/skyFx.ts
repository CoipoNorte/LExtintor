import * as THREE from "three";
import type { Weather } from "../world/climate";

/** Lo que se ve y se siente del clima: gotas, hojas al viento, nubes y niebla. Todo cambia poco a poco. */
export interface SkyFeel { rain: number; mist: number; cloud: number; wind: number }
const SPAN = 26, TALL = 12;
export class SkyFx {
  readonly feel: SkyFeel = { rain: 0, mist: 0, cloud: 0, wind: 0 };
  readonly group = new THREE.Group();
  private drops: THREE.LineSegments;
  private leaves: THREE.InstancedMesh;
  private seeds: Float32Array;
  /** Jirones de niebla a ras de suelo: se ven también desde arriba. */
  private banks: THREE.Mesh[] = [];
  private haze: THREE.MeshBasicMaterial;
  private time = 0;
  /** Relámpago: 1 en el destello y se apaga enseguida. */
  flash = 0;
  private bolt = 6;
  constructor(mobile: boolean, private random: () => number = Math.random) {
    const n = mobile ? 170 : 340; this.seeds = new Float32Array(n * 4).map(() => random());
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage));
    this.drops = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.5, depthWrite: false })); this.drops.frustumCulled = false;
    const leaf = new THREE.CircleGeometry(0.09, 5).scale(1, 0.55, 1);
    this.leaves = new THREE.InstancedMesh(leaf, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), mobile ? 14 : 26); this.leaves.frustumCulled = false;
    const tones = ["#8a9a4a", "#c98a3a", "#b5653a", "#a8a452"].map((c) => new THREE.Color(c));
    for (let i = 0; i < this.leaves.count; i++) this.leaves.setColorAt(i, tones[i % 4]);
    const canvas = document.createElement("canvas"); canvas.width = canvas.height = 64; const pen = canvas.getContext("2d");
    if (pen) { const soft = pen.createRadialGradient(32, 32, 2, 32, 32, 32); soft.addColorStop(0, "rgba(255,255,255,0.9)"); soft.addColorStop(0.45, "rgba(255,255,255,0.5)"); soft.addColorStop(1, "rgba(255,255,255,0)"); pen.fillStyle = soft; pen.fillRect(0, 0, 64, 64); }
    this.haze = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), color: 0xe6edf0, transparent: true, depthWrite: false, opacity: 0, fog: false });
    const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    for (let i = 0; i < (mobile ? 12 : 18); i++) { const m = new THREE.Mesh(plane, this.haze); m.scale.set(13 + random() * 7, 1, 8 + random() * 5); m.renderOrder = 3; m.frustumCulled = false; this.banks.push(m); this.group.add(m); }
    this.group.add(this.drops, this.leaves); this.group.visible = false;
  }
  /** Acerca lo que se ve a lo que toca. `now` salta sin transición. Devuelve si la luz cambió. */
  aim(sky: Weather | null, dt: number, now = false): boolean {
    const { feel } = this, k = now ? 1 : 1 - Math.exp(-dt * 0.5); let moved = false;
    for (const key of ["rain", "mist", "cloud", "wind"] as const) { const to = sky?.[key] ?? 0; if (Math.abs(to - feel[key]) > 0.004) moved = true; feel[key] += (to - feel[key]) * k; if (Math.abs(to - feel[key]) <= 0.004) feel[key] = to; }
    const lit = this.flash > 0; this.flash = Math.max(0, this.flash - dt * 3.2);
    return moved || lit;
  }
  /** Mueve gotas y hojas alrededor de quien mira. `thunder` avisa de cada rayo. */
  update(dt: number, at: { x: number; z: number }, storm: boolean, thunder: () => void) {
    this.time += dt; const { feel, seeds, time } = this;
    if (storm && (this.bolt -= dt) < 0) { this.bolt = 9 + this.random() * 16; this.flash = 1; thunder(); }
    const wet = feel.rain > 0.03, windy = feel.wind > 0.5 && feel.rain < 0.3, foggy = feel.mist > 0.12;
    this.group.visible = wet || windy || foggy; this.drops.visible = wet; this.leaves.visible = windy;
    this.haze.opacity = feel.mist * 0.24;
    this.banks.forEach((m, i) => {
      m.visible = foggy; if (!foggy) return;
      // Van a la deriva y vuelven a entrar por el otro lado, sin seguir a quien camina.
      const a = seeds[i * 4], b = seeds[i * 4 + 2], fold = (v: number, c: number) => v - Math.floor((v - c) / SPAN + 0.5) * SPAN;
      m.position.set(fold(a * SPAN + time * (0.25 + b * 0.3), at.x), 1.1 + a * 1.3, fold(b * SPAN + Math.sin(time * 0.1 + a * 6) * 1.5, at.z));
    });
    if (wet) {
      const pos = this.drops.geometry.getAttribute("position") as THREE.BufferAttribute, all = seeds.length / 4, n = Math.ceil(all * Math.min(1, feel.rain)), list = pos.array as Float32Array, slant = 0.08 + feel.wind * 0.35, long = 0.22 + feel.rain * 0.3;
      // Cada gota tiene su sitio en el mundo y se repite cada SPAN metros: al andar no se arrastran.
      const wrap = (v: number, c: number) => v - Math.floor((v - c) / SPAN + 0.5) * SPAN;
      for (let i = 0; i < n; i++) {
        const y = TALL - ((seeds[i * 4 + 1] * TALL + time * (9 + seeds[i * 4 + 3] * 4)) % TALL), x = wrap(seeds[i * 4] * SPAN - y * slant, at.x), z = wrap(seeds[i * 4 + 2] * SPAN, at.z), o = i * 6;
        list[o] = x; list[o + 1] = y; list[o + 2] = z; list[o + 3] = x + slant * long; list[o + 4] = y + long; list[o + 5] = z;
      }
      this.drops.geometry.setDrawRange(0, n * 2); pos.needsUpdate = true;
      (this.drops.material as THREE.LineBasicMaterial).opacity = 0.28 + feel.rain * 0.3;
    }
    if (windy) {
      for (let i = 0; i < this.leaves.count; i++) {
        const a = seeds[i * 4], b = seeds[i * 4 + 1], c = seeds[i * 4 + 2], go = (a * 40 + time * (3.2 + b * 2.4)) % 30 - 15;
        DUMMY.position.set(at.x + go, 0.35 + b * 1.8 + Math.sin(time * 2.1 + a * 9) * 0.35, at.z + c * 20 - 10 + Math.sin(time * 0.9 + b * 7) * 0.8);
        DUMMY.rotation.set(time * (2 + a * 3), time * 1.7 + c * 6, time * (1 + b * 2)); DUMMY.updateMatrix(); this.leaves.setMatrixAt(i, DUMMY.matrix);
      }
      this.leaves.instanceMatrix.needsUpdate = true;
    }
  }
  dispose() { this.group.removeFromParent(); for (const o of [this.drops, this.leaves]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } this.leaves.dispose(); this.banks[0]?.geometry.dispose(); this.haze.map?.dispose(); this.haze.dispose(); }
}
const DUMMY = new THREE.Object3D();

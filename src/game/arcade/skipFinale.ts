import * as THREE from "three";
import { createHero, type HeroId, type HeroRig } from "../actors/hero";
import type { Builder } from "../render/builder";
import { clamp, PETALS, plantTree } from "./stage";

/** Lo que presta el minijuego: unir mallas, soltarlas al salir y salpicar. */
export interface FinaleStage {
  mobile: boolean; builder: Builder; heroId: HeroId;
  bake: (build: (g: THREE.Group) => void, parent?: THREE.Object3D) => THREE.Group;
  keep: <T extends { dispose: () => void }>(item: T) => T;
  splash: (x: number, y: number, z: number) => void;
}
/** Rana en su hoja; con `stone`, trae de vuelta una piedra en la cabeza. */
export function buildFrog(b: Builder, g: THREE.Object3D, stone = false) {
  b.cylinder(g, 0, 0.02, 0, 0.62, 0.04, "#5f9443"); b.sphere(g, 0, 0.2, 0, 0.22, "#8fc25a", 0.8);
  for (const s of [-1, 1]) { b.sphere(g, s * 0.11, 0.38, 0.1, 0.08, "#fffdf6"); b.sphere(g, s * 0.11, 0.39, 0.17, 0.045, "#2b211a"); }
  if (stone) { b.sphere(g, 0, 0.5, 0, 0.24, "#8c9088", 0.36); b.sphere(g, 0.05, 0.54, 0.04, 0.14, "#b9bdb4", 0.4); }
}

/** La cordillera del fondo: va siempre a la misma distancia y nace de la bruma, para que el arroyo no acabe en nada. */
export function buildRange(stage: Pick<FinaleStage, "keep">, haze: string): THREE.Group {
  const at: number[] = [], tint: number[] = [], mist = new THREE.Color(haze);
  const put = (x: number, y: number, z: number, c: THREE.Color) => { at.push(x, y, z); tint.push(c.r, c.g, c.b); };
  const peak = (x: number, h: number, half: number, z: number, color: string, snow: number) => {
    const c = new THREE.Color(color), shade = c.clone().multiplyScalar(0.9), lean = half * 0.16;
    // Dos caras: la del sol y la de sombra.
    put(x - half, -3, z, mist); put(x + lean, -3, z, mist); put(x, h, z, c);
    put(x + lean, -3, z, mist); put(x + half, -3, z, mist); put(x, h, z, shade);
    if (!snow) return;
    const white = new THREE.Color("#fbfdfb"), cold = new THREE.Color("#dfeaf0"), k = snow, y = h - (h + 3) * k, front = z + 0.3;
    put(x - half * k, y, front, white); put(x - half * k * 0.3, y - h * 0.07, front, white); put(x, h, front, white);
    put(x - half * k * 0.3, y - h * 0.07, front, white); put(x + lean * k, y + h * 0.04, front, white); put(x, h, front, white);
    put(x + lean * k, y + h * 0.04, front, cold); put(x + half * k * 0.55, y - h * 0.06, front, cold); put(x, h, front, cold);
    put(x + half * k * 0.55, y - h * 0.06, front, cold); put(x + half * k, y, front, cold); put(x, h, front, cold);
  };
  for (let i = -6; i <= 6; i++) peak(i * 30 + (i % 2) * 7, 25 + ((i * 7 + 60) % 5) * 3.6, 27 + ((i + 9) % 3) * 4, -2 - ((i + 8) % 2), i % 2 ? "#8fb0c4" : "#9dbccb", 0.34);
  for (let i = -8; i <= 8; i++) peak(i * 23 + ((i + 10) % 3) * 5, 9 + ((i * 5 + 50) % 4) * 1.9, 24, 2 + ((i + 10) % 2), i % 2 ? "#9cc0a4" : "#a9caa6", 0);
  const geometry = stage.keep(new THREE.BufferGeometry());
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); geometry.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
  const group = new THREE.Group(), range = new THREE.Mesh(geometry, stage.keep(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })));
  range.frustumCulled = false; group.add(range);
  // Nubes planas, cada una de tres redondeles.
  const puff = stage.keep(new THREE.CircleGeometry(1, 24)), white = stage.keep(new THREE.MeshBasicMaterial({ color: "#f3fafa", fog: false }));
  for (const [x, y, s] of [[-58, 50, 5], [-15, 62, 4], [24, 52, 5.5], [78, 60, 6]]) for (const [dx, dy, k] of [[0, 0.25, 1], [-1.2, 0, 0.7], [1.25, 0, 0.75]]) { const m = new THREE.Mesh(puff, white); m.position.set(x + dx * s, y + dy * s, -6); m.scale.set(s * k * 1.25, s * k * 0.7, 1); group.add(m); }
  return group;
}

/** Donde acaba el arroyo: una cascada, su poza y un islote con quien lanzaba y las ranas, que devuelven las piedras. */
export class SkipFinale {
  readonly group = new THREE.Group();
  private hero: HeroRig;
  private frogs: THREE.Group[] = [];
  private falls: THREE.Mesh[] = [];
  private bow: THREE.MeshBasicMaterial;
  private spray = 0;
  /** Lo que aparece fundido: de golpe, la pared cortaría la cordillera. */
  private veil: THREE.Material[] = [];
  constructor(private stage: FinaleStage, private good: boolean) {
    const { builder: b, group } = { builder: stage.builder, group: this.group };
    stage.bake((g) => {
      // La pared cierra el valle de lado a lado; por el medio baja el agua.
      for (const s of [-1, 1]) {
        b.box(g, s * 43, 3.2, -4, 80, 8, 7, "#a79a84"); b.box(g, s * 43, 7.35, -4, 80.6, 0.5, 7.6, "#8fb05e");
        for (let i = 0; i < 9; i++) { const x = s * (4 + i * 4.6); b.soft(g, x, 1.4 + (i % 3) * 0.8, -0.3, 4.2, 4 + (i % 3) * 1.7, 2.2, ["#b5a78f", "#9c907c", "#aa9c86"][i % 3], 0.5); b.sphere(g, x + 1.6, 0.3, 1.3, 1 + (i % 2) * 0.4, i % 2 ? "#8fb05e" : "#7fa352", 0.7); }
        for (let i = 0; i < 8; i++) plantTree(b, g, s * (5 + i * 4.4), 7.5, -3 - (i % 2) * 1.6, 1.3 + (i % 3) * 0.3, i + (s > 0 ? 1 : 0));
        b.sphere(g, s * 2.7, 0.2, 0.9, 0.9, "#8c9088", 0.75); b.sphere(g, s * 2.2, 6.9, -0.6, 0.8, "#a3a59c", 0.7);
      }
      b.box(g, 0, 3.2, -3.6, 6.4, 7.4, 6, "#7f9aa0"); b.box(g, 0, 7, -3.5, 4.2, 0.24, 7, "#7cc4d4");
      // Espuma al pie.
      for (let i = 0; i < 9; i++) b.sphere(g, -2 + i * 0.5, 0.08, 0.5 + (i % 3) * 0.3, 0.42, i % 2 ? "#f4fdff" : "#d9f1f5", 0.55);
      // El islote y la torre de piedras de otros días.
      b.cylinder(g, 0, 0.02, 8, 1.75, 0.16, "#c9ae7c"); b.cylinder(g, 0, 0.12, 8, 1.35, 0.12, "#8fb05e");
      for (let i = 0; i < 5; i++) b.sphere(g, 0.86 + (i % 2) * 0.03, 0.27 + i * 0.17, 8.1, 0.3 - i * 0.045, i % 2 ? "#b9bdb4" : "#8c9088", 0.36);
      for (let i = 0; i < 6; i++) { const a = 2.4 + i * 0.42; b.cylinder(g, Math.cos(a) * 1.1, 0.3, 8 + Math.sin(a) * 1.1, 0.02, 0.3, "#5f8f3f"); b.sphere(g, Math.cos(a) * 1.1, 0.47, 8 + Math.sin(a) * 1.1, 0.08, PETALS[i % PETALS.length], 0.7); }
    }, group);
    const sheet = new THREE.Mesh(stage.keep(new THREE.PlaneGeometry(4, 7.2)), stage.keep(new THREE.MeshBasicMaterial({ color: "#a9dbe4" })));
    sheet.position.set(0, 3.5, 0.02); group.add(sheet);
    const thread = stage.keep(new THREE.PlaneGeometry(0.16, 1.7)), foam = stage.keep(new THREE.MeshBasicMaterial({ color: "#f4fdff" }));
    for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(thread, foam); m.position.set(-1.8 + (i % 8) * 0.51, 0, 0.06); m.userData.at = (i * 0.37) % 1; this.falls.push(m); group.add(m); }
    this.bow = stage.keep(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, vertexColors: true, depthWrite: false, side: THREE.DoubleSide }));
    if (good) {
      const arc = stage.keep(new THREE.RingGeometry(3.3, 4.2, 48, 5, 0, Math.PI)), p = arc.getAttribute("position"), paint: number[] = [], c = new THREE.Color();
      for (let i = 0; i < p.count; i++) { const k = (Math.hypot(p.getX(i), p.getY(i)) - 3.3) / 0.9; c.set(["#b79be0", "#8fc4ee", "#a5dc9a", "#ffe58a", "#ffc08a", "#f59a94"][Math.round(clamp(k, 0, 1) * 5)]); paint.push(c.r, c.g, c.b); }
      arc.setAttribute("color", new THREE.Float32BufferAttribute(paint, 3));
      const rainbow = new THREE.Mesh(arc, this.bow); rainbow.position.set(0, 0.3, 2); group.add(rainbow);
    }
    for (const [x, z] of [[-1.7, 9.7], [0, 10.4], [1.7, 9.7]]) { const frog = stage.bake((g) => buildFrog(b, g, true), group); frog.position.set(x, 0, z); this.frogs.push(frog); }
    group.traverse((o) => { if (o instanceof THREE.Mesh && o.material !== this.bow) { o.material.transparent = true; this.veil.push(o.material); } });
    this.hero = createHero(stage.mobile, stage.heroId); stage.keep(this.hero);
    this.hero.marker.visible = false; this.hero.gear(false);
    this.hero.root.position.set(-0.15, 0.18, 8); group.add(this.hero.root);
  }
  /** `arrive`: de 0 a 1, cuánto falta para llegar. */
  update(dt: number, time: number, arrive: number) {
    const seen = clamp((arrive - 0.12) / 0.3, 0, 1);
    this.group.visible = seen > 0;
    for (const m of this.veil) m.opacity = seen;
    for (const m of this.falls) { m.userData.at = (m.userData.at + dt * 0.75) % 1; m.position.y = 6.2 - m.userData.at * m.userData.at * 5.6; }
    // Las ranas saltan por turnos con la piedra puesta.
    this.frogs.forEach((frog, i) => { const beat = (time * 1.1 + i / 3) % 1; frog.position.y = arrive > 0.7 && beat < 0.4 ? Math.sin((beat / 0.4) * Math.PI) * 0.34 : Math.sin(time * 2 + i) * 0.02; });
    this.hero.animate({ speed: 0, spraying: false, heat: false, cheer: arrive > 0.75, blocked: false, dancing: this.good && arrive >= 1 }, time, dt);
    this.bow.opacity += ((arrive > 0.85 ? 0.6 : 0) - this.bow.opacity) * Math.min(1, dt * 1.4);
    if (arrive > 0.6 && (this.spray -= dt) <= 0) { this.spray = 0.22; this.stage.splash((time * 7.3) % 3.4 - 1.7, 0.3, this.group.position.z + 0.9); }
  }
}

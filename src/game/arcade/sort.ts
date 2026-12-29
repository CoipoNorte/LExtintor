import * as THREE from "three";
import type { ActivityHud } from "../rules/campActivities";
import { BistroGame } from "./bistro";
import { clamp, pick, rand, type ArcadeHost } from "./stage";

/**
 * Cada cosa a su cubo: lo que sobra en la cocina baja por la cinta y hay que
 * mandarlo a su sitio antes de que caiga. Las reglas van aparte del dibujo.
 */
export type Bin = "compost" | "recycle" | "glass" | "oil";
export const BINS: ReadonlyArray<{ id: Bin; label: string; color: string }> = [
  { id: "compost", label: "Compost", color: "#6fa04a" }, { id: "recycle", label: "Envases", color: "#f2c43f" }, { id: "glass", label: "Vidrio", color: "#4f8fc0" }, { id: "oil", label: "Aceite", color: "#d9573f" },
];
export type Scrap = "peel" | "apple" | "bone" | "can" | "carton" | "bottle" | "jar" | "wine" | "frying";
export const SCRAPS: Record<Scrap, { bin: Bin; name: string }> = {
  peel: { bin: "compost", name: "La cáscara" }, apple: { bin: "compost", name: "El corazón de manzana" }, bone: { bin: "compost", name: "La hoja de lechuga" },
  can: { bin: "recycle", name: "La lata" }, carton: { bin: "recycle", name: "El cartón" }, bottle: { bin: "recycle", name: "La botella de plástico" },
  jar: { bin: "glass", name: "El frasco" }, wine: { bin: "glass", name: "La botella de vidrio" }, frying: { bin: "oil", name: "El aceite usado" },
};
export const SORT = { seconds: 50, slow: 3.6, fast: 1.7, gap: 0.22 } as const;
/** Segundos que tarda en caer lo que entra ahora. */
export const patience = (time: number) => SORT.slow - clamp(time / SORT.seconds, 0, 1) * (SORT.slow - SORT.fast);
/** Puntos por acertar: el doble si se hace rápido, y más con buena racha. */
export const sortPoints = (left: number, streak: number) => (left > 0.55 ? 2 : 1) * (1 + Math.min(2, Math.floor(streak / 8)));
export function nextScrap(last: Scrap | null, random = Math.random): Scrap {
  // Primero el cubo y luego la cosa: así ningún cubo se queda sin trabajo.
  const roll = random();
  const bin: Bin = roll < 0.34 ? "compost" : roll < 0.62 ? "recycle" : roll < 0.84 ? "glass" : "oil";
  const pool = (Object.keys(SCRAPS) as Scrap[]).filter((k) => SCRAPS[k].bin === bin && (k !== last || bin === "oil"));
  return pool[Math.floor(random() * pool.length)];
}
const LESSONS: Record<Bin, string> = {
  compost: "Lo que fue comida, al compost. ¡Será tomate otra vez!", recycle: "Latas, cartón y plástico: a los envases.",
  glass: "¡El vidrio aparte! En el campo, al sol, hace de lupa.", oil: "Aceite al bidón rojo. ¡Por el fregadero, jamás!",
};
const X = (i: number) => (i - 1.5) * 1.3;
interface Flying { mesh: THREE.Group; from: THREE.Vector3; to: THREE.Vector3; t: number; good: boolean }

export class SortOut extends BistroGame {
  readonly id = "sort" as const;
  readonly keys = { ArrowLeft: "compost", ArrowUp: "recycle", ArrowDown: "glass", ArrowRight: "oil", Digit1: "compost", Digit2: "recycle", Digit3: "glass", Digit4: "oil" };
  private left: number = SORT.seconds;
  private wait = 0.6;
  private item: { kind: Scrap; mesh: THREE.Group; total: number; left: number } | null = null;
  private last: Scrap | null = null;
  private flying: Flying[] = [];
  private lids: THREE.Group[] = [];
  private hops = [0, 0, 0, 0];
  private stripes: THREE.Mesh[] = [];
  private streak = 0;
  private sorted = 0;
  private points = 0;

  constructor(host: ArcadeHost) {
    super(host, "#f0d9ae", [16, 40]);
    this.frame = { v: 40, h: 44 };
    this.shadeAt(0, 0, 7);
    this.kitchen(-6.2);
    const { builder: b } = host;
    this.bake((g) => {
      b.soft(g, 0, 0.42, -2.1, 2, 0.84, 6.2, "#8f979c", 0.05); b.box(g, 0, 0.86, -2.1, 1.7, 0.05, 6.1, "#3a3f46");
      for (const s of [-1, 1]) b.soft(g, s * 0.95, 0.94, -2.1, 0.12, 0.16, 6.2, "#d9dcdc", 0.03);
      b.cylinder(g, 0, 0.8, 0.98, 0.13, 1.7, "#c1452f").rotation.z = Math.PI / 2;
      b.soft(g, 0, 1.6, -5.2, 2.5, 1.5, 0.9, "#c1452f", 0.08); b.box(g, 0, 1.24, -4.74, 1.6, 0.7, 0.03, "#2b2624"); b.soft(g, 0, 2.05, -4.72, 1.7, 0.34, 0.06, "#fff3dc", 0.03);
    });
    BINS.forEach((bin, i) => {
      this.bake((g) => { b.taper(g, X(i), 0.42, 2.1, 0.44, 0.52, 0.84, bin.color, 18); b.hoop(g, X(i), 0.85, 2.1, 0.52, 0.05, "#fff6e4").rotation.x = Math.PI / 2; b.cylinder(g, X(i), 0.852, 2.1, 0.47, 0.03, "#2b2624"); b.soft(g, X(i), 0.42, 2.6, 0.46, 0.4, 0.04, "#fff6e4", 0.04).rotation.x = -0.1; });
      const mark = this.build((["apple", "can", "jar", "frying"] as const)[i]);
      mark.position.set(X(i), 0.3, 2.66); mark.scale.set(0.62, 0.62, 0.2); this.lids.push(mark);
    });
    const slat = this.keep(new THREE.BoxGeometry(1.66, 0.012, 0.09));
    const paint = this.keep(new THREE.MeshLambertMaterial({ color: "#59616b" }));
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(slat, paint); this.stripes.push(m); this.scene.add(m); }
    this.camera.position.set(0, 5, 6.9);
    this.camera.lookAt(0, 0.25, -0.1);
    this.hint = "Elige el cubo antes de que caiga de la cinta.";
    this.tell("Cáscara", "¡Nada es basura! Bueno, casi nada. ¡Cada cosa a su cubo!");
  }

  private build(kind: Scrap): THREE.Group {
    const { builder: b } = this.host;
    const g = this.bake((o) => {
      if (kind === "peel") { for (let i = 0; i < 4; i++) { const a = i * 1.57; const s = b.soft(o, Math.cos(a) * 0.24, 0.1, Math.sin(a) * 0.24, 0.46, 0.07, 0.17, "#f2c43f", 0.03); s.rotation.set(0, -a, -0.35); } b.sphere(o, 0, 0.2, 0, 0.1, "#8a6a2c"); }
      else if (kind === "apple") { for (const y of [0.1, 0.46]) b.sphere(o, 0, y, 0, 0.2, "#d9402f", 0.6); b.cylinder(o, 0, 0.28, 0, 0.1, 0.32, "#fff3cf"); b.cylinder(o, 0.03, 0.64, 0, 0.02, 0.16, "#6b4a2c"); b.sphere(o, 0.12, 0.66, 0, 0.09, "#6fa04a", 0.4); }
      else if (kind === "bone") { for (let i = 0; i < 5; i++) { const a = i * 1.26; b.sphere(o, Math.cos(a) * 0.17, 0.14 + i * 0.02, Math.sin(a) * 0.17, 0.2, i % 2 ? "#8fbf5a" : "#a9d46c", 0.5); } b.soft(o, 0, 0.2, 0.1, 0.07, 0.08, 0.5, "#e6f2c4", 0.03); }
      else if (kind === "can") { b.cylinder(o, 0, 0.3, 0, 0.2, 0.58, "#d9402f"); b.cylinder(o, 0, 0.32, 0, 0.205, 0.2, "#fff3dc"); b.cylinder(o, 0, 0.6, 0, 0.17, 0.03, "#cdd3d6"); }
      else if (kind === "carton") { b.soft(o, 0, 0.26, 0, 0.42, 0.52, 0.34, "#fffaf0", 0.03); b.gable(o, 0, 0.52, 0, 0.42, 0.2, 0.34, "#5f9ad0"); b.box(o, 0, 0.26, 0.175, 0.3, 0.24, 0.01, "#5f9ad0"); }
      else if (kind === "bottle") { b.cylinder(o, 0, 0.26, 0, 0.17, 0.5, "#a8e0ea"); b.taper(o, 0, 0.6, 0, 0.17, 0.07, 0.18, "#a8e0ea", 12); b.cylinder(o, 0, 0.73, 0, 0.08, 0.09, "#f2742e"); b.cylinder(o, 0, 0.28, 0, 0.175, 0.18, "#fff6e4"); }
      else if (kind === "jar") { b.cylinder(o, 0, 0.24, 0, 0.23, 0.46, "#c4e6d8"); b.cylinder(o, 0, 0.5, 0, 0.21, 0.09, "#8f979c"); b.box(o, 0, 0.24, 0.23, 0.26, 0.2, 0.02, "#fff6e4"); }
      else if (kind === "wine") { b.cylinder(o, 0, 0.27, 0, 0.16, 0.54, "#3f7a52"); b.taper(o, 0, 0.62, 0, 0.16, 0.06, 0.18, "#3f7a52", 12); b.cylinder(o, 0, 0.8, 0, 0.06, 0.22, "#3f7a52"); b.box(o, 0, 0.27, 0.16, 0.2, 0.22, 0.02, "#fff3dc"); }
      else { b.cylinder(o, 0, 0.12, 0, 0.32, 0.2, "#3a3f46"); b.cylinder(o, 0, 0.225, 0, 0.28, 0.02, "#e0a02e"); b.soft(o, 0, 0.16, 0.5, 0.09, 0.06, 0.42, "#6b4a2c", 0.02); for (const [x, z] of [[-0.1, 0.05], [0.12, -0.08]]) b.sphere(o, x, 0.24, z, 0.05, "#8a5a1e", 0.5); }
    });
    return g;
  }

  hud(): ActivityHud { return { ...super.hud(), choices: this.over ? null : [{ label: "Cubo", items: BINS.map((bin) => ({ id: bin.id, label: bin.label, on: false })) }] }; }
  choose(id: string) {
    const { item, host } = this;
    const i = BINS.findIndex((bin) => bin.id === id);
    if (this.over || i < 0 || !item) return;
    const { bin, name } = SCRAPS[item.kind];
    const good = bin === id;
    this.item = null;
    this.wait = SORT.gap;
    this.hops[i] = 1;
    this.flying.push({ mesh: item.mesh, from: item.mesh.position.clone(), to: new THREE.Vector3(X(i), 0.9, 2.1), t: 0, good });
    if (good) {
      const won = sortPoints(item.left / item.total, this.streak);
      this.points += won; this.sorted++; this.streak++;
      host.sfx("pickup", 0.5); host.buzz(8);
      if (this.streak % 8 === 0) this.note(`¡${this.streak} seguidas! Puntos ×${1 + Math.min(2, this.streak / 8)}`); else this.note(`+${won}`, true, 0.45);
    } else {
      this.points = Math.max(0, this.points - 1); this.streak = 0;
      host.sfx("thud", 0.6); host.buzz(40);
      this.note(`${name} no va ahí. −1`, false, 1.1);
      this.tell("Cáscara", LESSONS[bin]);
    }
  }

  protected play(dt: number) {
    const { input, host } = this;
    if (this.tapped() && input.at && !this.over) {
      // También vale tocar el cubo.
      const p = new THREE.Vector3();
      const far = BINS.map((_, i) => { p.set(X(i), 0.6, 2.1).project(this.camera); return Math.hypot(p.x * 0.5 * this.camera.aspect - input.at!.x, -p.y / 2 - input.at!.y); });
      const near = far.indexOf(Math.min(...far));
      if (far[near] < 0.13) this.choose(BINS[near].id);
    }
    const speed = 5.6 / patience(this.time);
    this.stripes.forEach((m, i) => m.position.set(0, 0.89, -5.1 + ((i * 0.5 + this.time * speed) % 6)));
    this.hops = this.hops.map((h) => Math.max(0, h - dt * 3.4));
    this.lids.forEach((m, i) => { m.position.y = 0.26 + Math.sin(this.hops[i] * Math.PI) * 0.2; });
    this.flying = this.flying.filter((f) => {
      f.t += dt / 0.3;
      f.mesh.position.lerpVectors(f.from, f.to, Math.min(1, f.t)); f.mesh.position.y += Math.sin(Math.min(1, f.t) * Math.PI) * 1.3; f.mesh.rotation.x += dt * 9;
      if (f.t < 1) return true;
      f.mesh.removeFromParent();
      if (f.good) this.burst(f.to.x, 1.1, 2.1, ["#fff6e4", "#f7cf5b", "#8fbf5a"], 7, 1.5, 0.06);
      return false;
    });
    if (this.over) return;
    if ((this.left -= dt) <= 0) { this.left = 0; this.end(); return; }
    if (this.time > 6) this.hint = null;
    if (!this.item) {
      if ((this.wait -= dt) > 0) return;
      this.last = nextScrap(this.last);
      const total = patience(this.time);
      this.item = { kind: this.last, mesh: this.build(this.last), total, left: total };
      this.item.mesh.rotation.y = rand(-0.4, 0.4); this.item.mesh.scale.setScalar(1.35);
    }
    const { item } = this;
    item.left -= dt;
    item.mesh.position.set(0, 0.9 + Math.abs(Math.sin(this.time * 14)) * 0.015, -4.6 + (1 - item.left / item.total) * 5.6);
    if (item.left > 0) return;
    item.mesh.removeFromParent(); this.item = null; this.wait = SORT.gap; this.streak = 0;
    host.sfx("splash", 0.4);
    this.note("¡Se cayó!", false, 0.8);
    this.burst(0, 0.3, 1.3, ["#c9a24f", "#8fbf5a"], 8, 1.4, 0.07);
  }
  private end() {
    this.item?.mesh.removeFromParent(); this.item = null;
    const record = this.host.keep("sort", this.points);
    this.finish(`${this.sorted} cosas en su cubo, ${this.points} puntos.${record && this.points ? " ¡Récord de la compostera!" : ""}`, this.points >= 80);
    this.tell("Cáscara", this.points >= 80 ? pick(["¡Ni una cáscara perdida! Ni yo, que me llamo así.", "Con esto hago tierra para tres huertos. ¡Y medio!"]) : "Sin prisa: la basura siempre vuelve a pasar. ¿Otra?");
  }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Racha", value: String(this.streak) }, { label: "Puntos", value: String(this.points) }]; }
}

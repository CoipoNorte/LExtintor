import * as THREE from "three";
import { BrewBar, backdrop, burner, cup, grade, jar, saucer, shelf, type BrewStep, type Focus } from "./brewBar";
import { clamp, pick, type ArcadeHost } from "./stage";

export { grade } from "./brewBar";
/** El café perfecto, paso a paso: moler, calentar, verter en círculos, espumar y dibujar. Cada paso vale veinte. */
export type Step = "grind" | "heat" | "pour" | "foam" | "art";
export const STEPS: readonly BrewStep[] = [
  { id: "grind", name: "Moler", hint: "Mantén para moler y suelta en la franja.", action: "Moler" },
  { id: "heat", name: "Calentar", hint: "Toca cuando el agua esté a 92 grados.", action: "¡Fuera!" },
  { id: "pour", name: "Verter", hint: "Mantén y suelta para seguir la franja: ni un río, ni un goteo.", action: "Verter" },
  { id: "foam", name: "Espumar", hint: "Toca al compás, cuando el aro toque la jarra.", action: "¡Fssh!" },
  { id: "art", name: "Dibujar", hint: "Toca cuando el corazón esté entero.", action: "¡Así!" },
];
export const verdict = (total: number) => (total >= 92 ? "Café perfecto. Huele a lunes que sale bien." : total >= 75 ? "Buenísimo. Con dos de esos se apaga un incendio." : total >= 50 ? "Se deja beber. Con galleta, mejor." : "Es líquido y es marrón. Vamos por buen camino.");

/** Dónde está cada cosa en la barra. */
const AT = { mill: -5, fire: -2.3, drip: 0.6, jug: 3.1, cup: 5.4 };

export class CoffeeBar extends BrewBar {
  readonly id = "coffee" as const;
  protected readonly steps = STEPS;
  protected readonly dish = "coffee" as const;
  private started = false;
  private flow = 0;
  private inBand = 0;
  private crank: THREE.Group;
  private kettle: THREE.Group;
  private jug: THREE.Group;
  private stream: THREE.Mesh;
  private brew: THREE.Mesh;
  private pot: THREE.Mesh;
  private heart: THREE.Mesh;
  private grounds: THREE.Mesh;
  private flame: THREE.Mesh;

  constructor(host: ArcadeHost) {
    super(host, "#ecd9b8");
    const { builder: b } = host;
    const [wood, dark, brass, cream] = ["#9a6440", "#6e452b", "#d8b25a", "#fff6e4"];
    this.bake((g) => {
      backdrop(b, g, { wall: "#e2c79c", slat: "#cfae7e", wood, dark, sky: "#cfe8ee" }, -2.3);
      shelf(b, g, 2.6, 2.35, 6.2, wood, dark);
      ["#5a3320", "#c98a4a", "#7a4a2c", "#e8c27a"].forEach((c, i) => jar(b, g, 0.3 + i * 0.72, 2.4, -2.1, 0.25, 0.68, c));
      for (let i = 0; i < 3; i++) { cup(b, g, 3.6 + i * 0.7, 2.4, -2.1, 0.17, 0.26, 0.34, ["#c0563f", "#5f8f8a", "#e8b83f"][i], cream); b.hoop(g, 3.6 + i * 0.7 + 0.28, 2.58, -2.1, 0.1, 0.03, ["#c0563f", "#5f8f8a", "#e8b83f"][i]); }
      b.lathe(g, 5.35, 2.4, -2.1, [[0.2, 0], [0.28, 0.3], [0.3, 0.36], [0.24, 0.36]], "#c0704a"); for (let i = 0; i < 9; i++) { const a = i * 0.7; b.sphere(g, 5.35 + Math.cos(a) * 0.22, 2.86 + (i % 3) * 0.12, -2.1 + Math.sin(a) * 0.18, 0.15, ["#7fae55", "#93bd66", "#6a9a48"][i % 3], 0.75); }
      // Molinillo de manivela: caja con cantos, cajón y tolva de latón con granos.
      b.soft(g, AT.mill, 0.07, 0, 1.32, 0.14, 1.24, dark, 0.05); b.soft(g, AT.mill, 0.52, 0, 1.12, 0.84, 1.04, "#b07c4c", 0.07); b.soft(g, AT.mill, 0.97, 0, 1.26, 0.1, 1.18, dark, 0.04);
      b.soft(g, AT.mill, 0.44, 0.53, 0.74, 0.4, 0.06, "#c8955f", 0.04); b.sphere(g, AT.mill, 0.44, 0.6, 0.065, brass); b.hoop(g, AT.mill, 0.77, 0.535, 0.09, 0.012, brass);
      b.lathe(g, AT.mill, 1.02, 0, [[0.26, 0], [0.3, 0.05], [0.34, 0.16], [0.56, 0.48], [0.59, 0.5], [0.57, 0.53], [0.52, 0.49]], brass);
      b.cylinder(g, AT.mill, 1.46, 0, 0.5, 0.06, "#4a2c1d");
      for (let i = 0; i < 26; i++) { const a = i * 2.4; const r = Math.sqrt(i / 26) * 0.45; const bean = b.sphere(g, AT.mill + Math.cos(a) * r, 1.51 + (1 - r) * 0.05, Math.sin(a) * r, 0.075, i % 3 ? "#5f3823" : "#764a30", 0.62); bean.rotation.y = a; bean.scale.x *= 1.35; }
      burner(b, g, AT.fire, 0);
      // Cafetera de filtro: jarra con cuello de madera y cono de papel.
      b.lathe(g, AT.drip, 0, 0, [[0.44, 0], [0.5, 0.05], [0.5, 0.2], [0.26, 0.66], [0.24, 0.78]], "#d7ebee");
      b.lathe(g, AT.drip, 0.62, 0, [[0.29, 0], [0.31, 0.03], [0.31, 0.19], [0.29, 0.22]], "#a9713f"); b.sphere(g, AT.drip, 0.73, 0.32, 0.045, brass); b.tube(g, [[AT.drip, 0.75, 0.31], [AT.drip + 0.12, 0.62, 0.36], [AT.drip + 0.1, 0.5, 0.35]], 0.014, "#6e452b");
      b.lathe(g, AT.drip, 0.8, 0, [[0.24, 0], [0.56, 0.5], [0.54, 0.51], [0.5, 0.46]], "#e3f1f2"); b.lathe(g, AT.drip, 0.84, 0, [[0.2, 0.02], [0.5, 0.55], [0.48, 0.55], [0.4, 0.4], [0.001, 0.3]], "#fffaf0"); b.lathe(g, AT.drip, 1.14, 0, [[0.38, 0], [0.2, 0.03], [0.001, 0.05]], "#4a2c1d");
      // Tapete, plato, taza y galletas.
      b.soft(g, AT.jug, 0.012, 0.1, 1.5, 0.024, 1.3, "#5f8f8a", 0.01); for (const s of [-1, 1]) b.soft(g, AT.jug + s * 0.6, 0.02, 0.1, 0.06, 0.026, 1.3, cream, 0.008);
      saucer(b, g, AT.cup, 0, 0.1, 1.02, cream); cup(b, g, AT.cup, 0.05, 0.1, 0.36, 0.66, 0.68, "#d9604a", cream);
      b.tube(g, [[AT.cup + 0.6, 0.62, 0.1], [AT.cup + 0.92, 0.66, 0.1], [AT.cup + 0.98, 0.4, 0.1], [AT.cup + 0.72, 0.25, 0.1], [AT.cup + 0.5, 0.28, 0.1]], 0.062, "#d9604a");
      const spoon = b.sphere(g, AT.cup - 0.62, 0.14, 0.62, 0.11, "#c9cfd4", 0.35); spoon.scale.x *= 1.4; const stem = b.cylinder(g, AT.cup - 0.28, 0.15, 0.72, 0.022, 0.62, "#c9cfd4"); stem.rotation.set(0, 0.28, Math.PI / 2);
      for (let i = 0; i < 3; i++) { const [x, z] = [AT.cup + 1.35 + i * 0.3, 0.55 - i * 0.24]; b.sphere(g, x, 0.07 + i * 0.05, z, 0.24, "#dfa964", 0.32); for (let k = 0; k < 5; k++) b.sphere(g, x + Math.cos(k * 2.4) * 0.12, 0.145 + i * 0.05, z + Math.sin(k * 2.4) * 0.12, 0.03, "#5a3320", 0.6); }
      for (let i = 0; i < 7; i++) { const bean = b.sphere(g, AT.mill + 0.95 + (i % 3) * 0.17, 0.045, 0.35 + Math.floor(i / 3) * 0.19 + (i % 2) * 0.05, 0.07, "#5f3823", 0.6); bean.rotation.y = i; bean.scale.x *= 1.35; }
    });
    this.crank = this.bake((g) => { b.lathe(g, 0, 0, 0, [[0.09, 0], [0.1, 0.05], [0.05, 0.1], [0.045, 0.34], [0.07, 0.38], [0, 0.4]], "#aab1b6"); b.tube(g, [[0, 0.34, 0], [0.25, 0.39, 0], [0.55, 0.36, 0], [0.72, 0.36, 0]], 0.035, "#aab1b6"); b.lathe(g, 0.72, 0.34, 0, [[0.05, 0], [0.1, 0.06], [0.12, 0.18], [0.09, 0.27], [0, 0.3]], "#d9483b"); });
    this.crank.position.set(AT.mill, 1.46, 0);
    this.kettle = this.bake((g) => {
      b.lathe(g, 0, -0.36, 0, [[0.5, 0], [0.56, 0.04], [0.58, 0.14], [0.5, 0.46], [0.36, 0.64], [0.3, 0.68]], "#5f8f8a"); b.lathe(g, 0, 0.31, 0, [[0.33, 0], [0.33, 0.035], [0.2, 0.09], [0, 0.11]], "#4c7672"); b.sphere(g, 0, 0.47, 0, 0.07, brass); b.hoop(g, 0, -0.27, 0, 0.575, 0.014, brass).rotation.x = Math.PI / 2;
      // Cuello de cisne y asa a la espalda.
      b.tube(g, [[0.46, -0.18, 0], [0.76, -0.12, 0], [0.8, 0.18, 0], [0.86, 0.36, 0], [1.06, 0.4, 0]], 0.05, "#5f8f8a");
      b.tube(g, [[-0.34, 0.24, 0], [-0.62, 0.34, 0], [-0.86, 0.16, 0], [-0.82, -0.14, 0], [-0.7, -0.24, 0]], 0.058, "#8a5a38");
    });
    this.jug = this.bake((g) => {
      b.lathe(g, 0, -0.36, 0, [[0.36, 0], [0.4, 0.03], [0.41, 0.24], [0.29, 0.52], [0.31, 0.72], [0.29, 0.72], [0.26, 0.52]], "#c3cacf"); b.cylinder(g, 0, 0.3, 0, 0.27, 0.03, "#fffdf6");
      const lip = b.taper(g, -0.33, 0.32, 0, 0.03, 0.11, 0.16, "#c3cacf", 16); lip.rotation.z = 0.65;
      b.tube(g, [[0.29, 0.26, 0], [0.58, 0.28, 0], [0.62, 0, 0], [0.4, -0.18, 0]], 0.042, "#9aa2a8");
    });
    const mat = (color: string, opacity = 1) => new THREE.MeshLambertMaterial({ color, transparent: opacity < 1, opacity });
    this.stream = this.part(new THREE.CylinderGeometry(1, 0.7, 1, 14), mat("#a9dbe4", 0.85)); this.stream.visible = false;
    this.pot = this.part(new THREE.CylinderGeometry(0.4, 0.465, 1, 32), mat("#5a3320", 0.86)); this.pot.visible = false;
    this.brew = this.part(new THREE.CylinderGeometry(0.56, 0.54, 0.03, 40), mat("#6b3f27")); this.brew.position.set(AT.cup, 0.62, 0.1); this.brew.visible = false;
    this.grounds = this.part(new THREE.ConeGeometry(0.34, 0.26, 28), mat("#5a3320")); this.grounds.position.set(AT.mill, 0.13, 0.98);
    this.flame = this.part(new THREE.ConeGeometry(0.34, 0.3, 24, 1, true), new THREE.MeshBasicMaterial({ color: "#5fb4ee", transparent: true, opacity: 0.75 })); this.flame.position.set(AT.fire, 0.35, 0);
    const shape = new THREE.Shape(); shape.moveTo(0, -0.3); shape.bezierCurveTo(-0.5, 0.05, -0.28, 0.42, 0, 0.16); shape.bezierCurveTo(0.28, 0.42, 0.5, 0.05, 0, -0.3);
    this.heart = this.part(new THREE.ShapeGeometry(shape, 24), new THREE.MeshBasicMaterial({ color: "#fff3dc", side: THREE.DoubleSide })); this.heart.rotation.x = -Math.PI / 2; this.heart.position.set(AT.cup, 0.645, 0.12); this.heart.visible = false;
    this.hint = STEPS[0].hint;
    this.say("Sin prisa. El café nota los nervios.", true);
  }

  protected focus(id: string): Focus {
    switch (id) {
      case "grind": return { x: AT.mill, y: 0.95, far: 6.2 };
      case "heat": return { x: AT.fire + 0.1, y: 0.75, far: 5.6 };
      case "pour": return { x: AT.drip - 0.35, y: 1.1, far: 6.6 };
      case "foam": return { x: AT.jug, y: 0.55, far: 5.2 };
      case "art": return { x: AT.cup, y: 0.5, far: 3.6, up: 3.3 };
      default: return { x: AT.cup, y: 0.6, far: 5, up: 2.5 };
    }
  }
  private get lane() { return 0.5 + Math.sin(this.clock * 1.1) * 0.24; }
  protected band(id: string): [number, number] | null {
    return id === "foam" ? null : id === "grind" ? [0.6, 0.74] : id === "heat" ? [0.7, 0.82] : id === "pour" ? [this.lane - 0.13, this.lane + 0.13] : [0.72, 0.86];
  }
  protected vapor(id: string) {
    if (id === "heat") return { x: AT.fire + 1.06, y: 1.05, z: 0, much: this.value };
    return id === "art" || id === "end" ? { x: AT.cup, y: 0.8, z: 0, much: 0.6 } : null;
  }

  protected work(id: string, dt: number, press: boolean) {
    const { input } = this;
    const [from, to] = this.band(id) ?? [0, 0];
    if (id === "grind") {
      if (input.held) { this.started = true; this.value = Math.min(1, this.value + dt * 0.3); if (Math.random() < dt * 9) { this.host.sfx("click", 0.3); this.host.buzz(6); this.burst(AT.mill, 0.3, 1, ["#5a3320", "#7a4a2c"], 1, 0.6, 0.03); } }
      if (this.started && (!input.held || this.value >= 1)) this.score(grade(this.value, from, to), this.value > to ? "Polvo de talco. Demasiado fino." : "Granito de más. Un pelín grueso.");
    } else if (id === "heat") {
      this.value = 0.5 - Math.cos(this.clock * 1.25) * 0.5;
      if (press && this.clock > 0.4) this.score(grade(this.value, from, to, 0.35), this.value > to ? "Hierve. Amargará un poco." : "Tibia. El café bosteza.");
    } else if (id === "pour") {
      this.flow += ((input.held ? 1 : 0) - this.flow) * Math.min(1, dt * 1.7);
      this.value = this.flow;
      if (this.value > from && this.value < to) this.inBand += dt;
      if (this.clock > 7) this.score(Math.round(clamp(this.inBand / 5.2, 0, 1) * 20), "Se ha hecho un charquito. Con cariño.");
    } else if (id === "foam") {
      const off = this.ring(AT.jug, this.jug.position.y, 0.1, dt, 1.05, 0.5);
      if (press && this.beat > 0.4) {
        this.hits.push(off < 0.09 ? 5 : off < 0.18 ? 3 : 0);
        this.host.sfx(off < 0.18 ? "pickup" : "thud", 0.4); this.host.buzz(9);
        this.burst(AT.jug, this.jug.position.y + 0.4, 0.2, ["#fffdf6", "#f3e6d0"], off < 0.18 ? 8 : 2, 1.3, 0.07);
      }
      if (this.hits.length >= 4 || this.beat > 8) this.score(this.hits.reduce((a, n) => a + n, 0), "Espuma con burbujas. Moderna.");
    } else {
      this.value = 0.5 - Math.cos(this.clock * 1.9) * 0.5;
      if (press && this.clock > 0.5) this.score(grade(this.value, from, to, 0.4), pick(["Parece una patata enamorada.", "Es abstracto. Muy abstracto."]));
    }
  }
  protected reset() { this.started = false; this.flow = 0; }
  protected close(total: number) { return verdict(total); }

  /** Lo que se mueve en la barra, según el paso. */
  protected dress(id: string, dt: number) {
    const working = !this.over && this.rest <= 0;
    const ease = Math.min(1, dt * 5);
    if (id === "grind") { if (this.input.held && working) this.crank.rotation.y -= dt * 9; this.grounds.scale.setScalar(Math.max(0.01, this.value)); }
    const hot = this.step === 1;
    this.flame.visible = hot; this.flame.scale.set(1, 0.85 + Math.sin(this.time * 18) * 0.15, 1);
    const pouring = id === "pour" && !this.over;
    this.kettle.position.lerp(pouring ? new THREE.Vector3(AT.drip - 1.12 + Math.cos(this.clock * 3) * 0.07, 1.92, Math.sin(this.clock * 3) * 0.1) : new THREE.Vector3(AT.fire, 0.68, 0), this.time < 0.1 ? 1 : ease);
    this.kettle.rotation.z += ((pouring ? -0.2 - this.flow * 0.4 : hot && this.value > 0.8 ? Math.sin(this.time * 40) * 0.03 : 0) - this.kettle.rotation.z) * Math.min(1, dt * 9);
    this.stream.visible = pouring && this.flow > 0.08 && working;
    if (this.stream.visible) {
      const tip = this.kettle.localToWorld(new THREE.Vector3(1.08, 0.4, 0));
      const fall = tip.y - 1.18;
      this.stream.scale.set(0.02 + this.flow * 0.045, fall, 0.02 + this.flow * 0.045); this.stream.position.set(tip.x, 1.18 + fall / 2, tip.z);
    }
    // La jarra se llena mientras se vierte.
    const full = this.step > 2 || this.over ? 1 : pouring ? Math.min(1, this.clock / 7) : 0;
    this.pot.visible = full > 0.02; this.pot.scale.y = Math.max(0.01, full * 0.26); this.pot.position.set(AT.drip, 0.05 + full * 0.13, 0);
    const drawing = id === "art" || this.over;
    this.jug.position.lerp(drawing ? new THREE.Vector3(AT.cup + 1.75, 0.38, -0.5) : new THREE.Vector3(AT.jug, 0.38 + (id === "foam" && working ? Math.abs(Math.sin(this.beat * Math.PI)) * 0.08 : 0), 0.1), this.time < 0.1 ? 1 : ease);
    this.brew.visible = this.heart.visible = drawing;
    if (drawing && !this.over) { const k = this.value; this.heart.scale.set(0.25 + k * 1.05, 0.2 + k * 1.1 + Math.max(0, k - 0.86) * 3, 1); }
  }
}

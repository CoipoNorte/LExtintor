import * as THREE from "three";
import { Arcade, clamp, pick, type ArcadeHost } from "./stage";

/** El café perfecto, paso a paso: moler, calentar, verter en círculos, espumar y dibujar. Cada paso vale veinte. */
export type Step = "grind" | "heat" | "pour" | "foam" | "art";
export const STEPS: ReadonlyArray<{ id: Step; name: string; hint: string; action: string }> = [
  { id: "grind", name: "Moler", hint: "Mantén para moler y suelta en la franja.", action: "Moler" },
  { id: "heat", name: "Calentar", hint: "Toca cuando el agua esté a 92 grados.", action: "¡Fuera!" },
  { id: "pour", name: "Verter", hint: "Mantén y suelta para seguir la franja: ni un río, ni un goteo.", action: "Verter" },
  { id: "foam", name: "Espumar", hint: "Toca al compás, cuando el aro toque la jarra.", action: "¡Fssh!" },
  { id: "art", name: "Dibujar", hint: "Toca cuando el corazón esté entero.", action: "¡Así!" },
];
/** De 0 a 20 según lo lejos que quede de la franja. */
export const grade = (value: number, from: number, to: number, slack = 0.22) => Math.round(20 * Math.max(0, 1 - Math.max(0, from - value, value - to) / slack));
export const verdict = (total: number) => (total >= 92 ? "Café perfecto. Huele a lunes que sale bien." : total >= 75 ? "Buenísimo. Con dos de esos se apaga un incendio." : total >= 50 ? "Se deja beber. Con galleta, mejor." : "Es líquido y es marrón. Vamos por buen camino.");

export class CoffeeBar extends Arcade {
  readonly id = "coffee" as const;
  private step = 0;
  private value = 0;
  private clock = 0;
  private total = 0;
  private started = false;
  private rest = 0;
  private hits: number[] = [];
  private beat = 0;
  private queued = false;
  private flow = 0;
  private inBand = 0;
  private crank: THREE.Group;
  private kettle: THREE.Group;
  private jug: THREE.Group;
  private stream: THREE.Mesh;
  private brew: THREE.Mesh;
  private heart: THREE.Mesh;
  private pulse: THREE.Mesh;
  private grounds: THREE.Mesh;
  private flame: THREE.Mesh;
  private steam: THREE.Mesh[] = [];
  private view = new THREE.Vector3(-2.2, 1, 0);

  constructor(host: ArcadeHost) {
    super(host, "#ecd9b8", [16, 40]);
    this.frame = { v: 36, h: 32 };
    const { builder: b } = host;
    this.bake((g) => {
      b.box(g, 0, 3, -2.4, 22, 10, 0.3, "#d8b98c"); for (let i = 0; i < 12; i++) b.box(g, -8.8 + i * 1.6, 3, -2.23, 0.05, 10, 0.03, "#c4a274");
      b.soft(g, 0, -0.2, 0, 15, 0.4, 3.2, "#8a5a38", 0.08); b.box(g, 0, -1.6, 0.1, 14.6, 2.6, 2.8, "#6e452b");
      b.box(g, 0, 2.9, -2, 9, 0.12, 0.6, "#8a5a38");
      for (let i = 0; i < 9; i++) { const c = ["#c0563f", "#5f8f8a", "#e8b83f", "#f7efdc"][i % 4]; b.cylinder(g, -3.8 + i * 0.95, 3.2, -2, 0.22, 0.46, c); if (i % 3 === 0) b.sphere(g, -3.8 + i * 0.95, 3.55, -2, 0.26, "#7fae55"); }
      // Molinillo.
      b.box(g, -3.4, 0.4, 0, 1, 0.8, 1, "#a9794c"); b.box(g, -3.4, 0.28, 0.52, 0.6, 0.34, 0.06, "#8a5a38"); b.sphere(g, -3.4, 0.28, 0.58, 0.06, "#d8b25a"); b.taper(g, -3.4, 1.05, 0, 0.3, 0.5, 0.5, "#d8b25a", 18); b.cylinder(g, -3.4, 1.32, 0, 0.46, 0.06, "#4a2f22");
      // Hornillo.
      b.cylinder(g, -1.1, 0.1, 0, 0.62, 0.2, "#4a4a50"); for (let i = 0; i < 8; i++) b.box(g, -1.1 + Math.cos(i * 0.785) * 0.4, 0.24, Math.sin(i * 0.785) * 0.4, 0.09, 0.1, 0.09, "#2c2c30");
      // Filtro y jarra, taza y plato.
      b.cylinder(g, 1.4, 0.34, 0, 0.42, 0.62, "#dcecee"); b.hoop(g, 1.92, 0.36, 0, 0.2, 0.05, "#8a5a38"); b.taper(g, 1.4, 0.92, 0, 0.16, 0.52, 0.5, "#fffaf0", 18); b.cylinder(g, 1.4, 1.17, 0, 0.55, 0.05, "#f3e6d0");
      b.cylinder(g, 3.7, 0.03, 0.2, 0.92, 0.06, "#fffaf0"); b.taper(g, 3.7, 0.34, 0.2, 0.42, 0.66, 0.6, "#d9604a", 26); b.hoop(g, 4.42, 0.36, 0.2, 0.2, 0.055, "#d9604a");
      for (let i = 0; i < 3; i++) { b.sphere(g, 5.4 + i * 0.28, 0.14, 0.6 - i * 0.2, 0.17, "#e0b06a", 0.5); b.sphere(g, 5.42 + i * 0.28, 0.22, 0.66 - i * 0.2, 0.03, "#5a3320"); }
    });
    this.crank = this.bake((g) => { b.cylinder(g, 0, 0, 0, 0.05, 0.3, "#8f969c"); b.box(g, 0.32, 0.14, 0, 0.7, 0.06, 0.1, "#8f969c"); b.sphere(g, 0.64, 0.27, 0, 0.12, "#d9483b"); });
    this.crank.position.set(-3.4, 1.46, 0);
    this.kettle = this.bake((g) => { b.sphere(g, 0, 0, 0, 0.55, "#5f8f8a", 0.78); b.cylinder(g, 0, 0.42, 0, 0.26, 0.08, "#4c7672"); b.sphere(g, 0, 0.51, 0, 0.08, "#d8b25a"); const spout = b.taper(g, 0.62, 0.12, 0, 0.1, 0.05, 0.62, "#5f8f8a", 10); spout.rotation.z = -0.9; b.hoop(g, -0.1, 0.42, 0, 0.42, 0.05, "#8a5a38", Math.PI); });
    this.jug = this.bake((g) => { b.taper(g, 0, 0, 0, 0.38, 0.28, 0.72, "#b9c1c6", 20); b.cylinder(g, 0, 0.35, 0, 0.26, 0.04, "#fffdf6"); b.hoop(g, 0.4, 0, 0, 0.2, 0.05, "#8f969c"); });
    const mat = (color: string, opacity = 1) => this.keep(new THREE.MeshLambertMaterial({ color, transparent: opacity < 1, opacity }));
    const add = (geometry: THREE.BufferGeometry, m: THREE.Material) => { const mesh = new THREE.Mesh(this.keep(geometry), m); this.scene.add(mesh); return mesh; };
    this.stream = add(new THREE.CylinderGeometry(1, 0.7, 1, 10), mat("#a9dbe4", 0.85)); this.stream.visible = false;
    this.brew = add(new THREE.CylinderGeometry(0.6, 0.6, 0.03, 26), mat("#5a3320")); this.brew.position.set(3.7, 0.6, 0.2); this.brew.scale.setScalar(0.01);
    this.grounds = add(new THREE.ConeGeometry(0.34, 0.26, 16), mat("#5a3320")); this.grounds.position.set(-3.4, 0.12, 0.95); this.grounds.scale.setScalar(0.01);
    this.flame = add(new THREE.ConeGeometry(0.3, 0.5, 10), this.keep(new THREE.MeshBasicMaterial({ color: "#f6a53a" }))); this.flame.position.set(-1.1, 0.35, 0);
    const shape = new THREE.Shape(); shape.moveTo(0, -0.3); shape.bezierCurveTo(-0.5, 0.05, -0.28, 0.42, 0, 0.16); shape.bezierCurveTo(0.28, 0.42, 0.5, 0.05, 0, -0.3);
    this.heart = add(new THREE.ShapeGeometry(shape, 14), this.keep(new THREE.MeshBasicMaterial({ color: "#fff3dc", side: THREE.DoubleSide }))); this.heart.rotation.x = -Math.PI / 2; this.heart.position.set(3.7, 0.63, 0.22); this.heart.visible = false;
    this.pulse = add(new THREE.RingGeometry(0.92, 1, 40), this.keep(new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9, depthTest: false }))); this.pulse.visible = false;
    for (let i = 0; i < 6; i++) this.steam.push(add(new THREE.SphereGeometry(0.13, 8, 6), this.keep(new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false }))));
    this.hint = STEPS[0].hint;
    this.say("Sin prisa. El café nota los nervios.", true);
  }
  private get id_() { return STEPS[Math.min(this.step, STEPS.length - 1)].id; }
  private band(): [number, number] { return this.id_ === "grind" ? [0.6, 0.74] : this.id_ === "heat" ? [0.7, 0.82] : this.id_ === "pour" ? [this.lane - 0.13, this.lane + 0.13] : [0.72, 0.86]; }
  private get lane() { return 0.5 + Math.sin(this.clock * 1.1) * 0.24; }
  protected action() { return STEPS[Math.min(this.step, 4)].action; }
  protected meter() {
    if (this.id_ === "foam" || this.rest > 0) return null;
    const [from, to] = this.band();
    return { value: clamp(this.value, 0, 1), from, to, label: STEPS[this.step].name };
  }
  tap() { if (this.over) super.tap(); else this.queued = true; }

  protected play(dt: number) {
    const { input } = this;
    const press = input.pressed || this.queued;
    this.queued = false;
    const spots: Record<Step, number> = { grind: -2.9, heat: -1.1, pour: 1.2, foam: 2.7, art: 3.7 };
    const close = this.id_ === "art" || this.over;
    this.view.lerp(new THREE.Vector3(this.over ? 3.7 : spots[this.id_], close ? 0.6 : 0.85, 0), Math.min(1, dt * 3.2));
    this.camera.position.set(this.view.x + 0.3, this.view.y + (close ? 3 : 1.7), close ? 3.6 : 5.6);
    this.camera.lookAt(this.view);
    this.dress(dt);
    if (this.over) return;
    if (this.rest > 0) { if ((this.rest -= dt) <= 0) this.advance(); return; }
    this.clock += dt;
    const [from, to] = this.band();
    if (this.id_ === "grind") {
      if (input.held) { this.started = true; this.value = Math.min(1, this.value + dt * 0.3); if (Math.random() < dt * 9) { this.host.sfx("click", 0.3); this.host.buzz(6); } }
      if (this.started && (!input.held || this.value >= 1)) this.score(grade(this.value, from, to), this.value > to ? "Polvo de talco. Demasiado fino." : "Granito de más. Un pelín grueso.");
    } else if (this.id_ === "heat") {
      this.value = 0.5 - Math.cos(this.clock * 1.25) * 0.5;
      if (press && this.clock > 0.4) this.score(grade(this.value, from, to, 0.35), this.value > to ? "Hierve. Amargará un poco." : "Tibia. El café bosteza.");
    } else if (this.id_ === "pour") {
      this.flow += ((input.held ? 1 : 0) - this.flow) * Math.min(1, dt * 1.7);
      this.value = this.flow;
      if (this.value > from && this.value < to) this.inBand += dt;
      if (this.clock > 7) this.score(Math.round(clamp(this.inBand / 5.2, 0, 1) * 20), "Se ha hecho un charquito. Con cariño.");
    } else if (this.id_ === "foam") {
      this.beat += dt * 1.05;
      const phase = this.beat % 1;
      this.pulse.visible = true;
      this.pulse.position.copy(this.jug.position); this.pulse.lookAt(this.camera.position);
      this.pulse.scale.setScalar(0.46 + (1 - phase) * 1.3);
      if (press && this.beat > 0.4) {
        const off = Math.min(phase, 1 - phase);
        this.hits.push(off < 0.09 ? 5 : off < 0.18 ? 3 : 0);
        this.host.sfx(off < 0.18 ? "pickup" : "thud", 0.4); this.host.buzz(9);
        this.burst(this.jug.position.x, this.jug.position.y + 0.4, 0.2, ["#fffdf6", "#f3e6d0"], off < 0.18 ? 8 : 2, 1.3, 0.07);
      }
      if (this.hits.length >= 4 || this.beat > 8) { this.pulse.visible = false; this.score(this.hits.reduce((a, n) => a + n, 0), "Espuma con burbujas. Moderna."); }
    } else {
      this.value = 0.5 - Math.cos(this.clock * 1.9) * 0.5;
      if (press && this.clock > 0.5) this.score(grade(this.value, from, to, 0.4), pick(["Parece una patata enamorada.", "Es abstracto. Muy abstracto."]));
    }
  }
  private score(points: number, sorry: string) {
    this.total += points;
    this.rest = 1.25;
    this.stream.visible = false;
    if (points >= 18) { this.note(`¡Perfecto! +${points}`); this.host.sfx("clear", 0.5); this.host.bell(); } else { this.note(points >= 11 ? `Muy bien. +${points}` : `${sorry} +${points}`, points >= 11); this.host.sfx(points >= 11 ? "pickup" : "thud", 0.5); }
  }
  private advance() {
    this.step++;
    Object.assign(this, { value: 0, clock: 0, started: false, flow: 0, beat: 0 });
    if (this.step < STEPS.length) { this.hint = STEPS[this.step].hint; return; }
    const record = this.host.keep("coffee", this.total);
    this.finish(`${this.total} de 100. ${verdict(this.total)}${record ? " ¡Tu mejor taza!" : ""}`, this.total >= 50);
  }
  /** Lo que se mueve en la barra, según el paso. */
  private dress(dt: number) {
    const id = this.id_;
    const working = !this.over && this.rest <= 0;
    if (id === "grind") { if (this.input.held && working) this.crank.rotation.y -= dt * 9; this.grounds.scale.setScalar(Math.max(0.01, this.value)); }
    const hot = this.step >= 1 && this.step < 2;
    this.flame.visible = hot; this.flame.scale.set(1, 0.8 + Math.sin(this.time * 18) * 0.2, 1);
    const pouring = id === "pour" && !this.over;
    const goal = pouring ? new THREE.Vector3(0.62 + Math.cos(this.clock * 3) * 0.06, 2, Math.sin(this.clock * 3) * 0.1) : new THREE.Vector3(-1.1, 0.68, 0);
    this.kettle.position.lerp(goal, Math.min(1, dt * 5));
    this.kettle.rotation.z += ((pouring ? -0.25 - this.flow * 0.45 : hot && this.value > 0.8 ? Math.sin(this.time * 40) * 0.03 : 0) - this.kettle.rotation.z) * Math.min(1, dt * 9);
    if (pouring && this.flow > 0.08 && working) { this.stream.visible = true; this.stream.scale.set(0.02 + this.flow * 0.06, 0.8, 0.02 + this.flow * 0.06); this.stream.position.set(1.32, 1.52, this.kettle.position.z); } else this.stream.visible = false;
    this.jug.position.set(2.7, 0.44 + (id === "foam" && working ? Math.abs(Math.sin(this.beat * Math.PI)) * 0.08 : 0), 0.1);
    if (id === "art" || this.over) { this.brew.scale.setScalar(Math.min(1, this.brew.scale.x + dt * 2)); this.jug.position.set(4.6, 1.5, 0.1); this.jug.rotation.z = 0.5; } else this.jug.rotation.z = 0;
    this.heart.visible = id === "art" || this.over;
    const k = this.value;
    if (id === "art" && !this.over) this.heart.scale.set(0.25 + k * 1.05, 0.2 + k * 1.1 + Math.max(0, k - 0.86) * 3, 1);
    this.steam.forEach((m, i) => {
      const t = (this.time * 0.45 + i / 6) % 1;
      const on = hot ? this.value : this.over || id === "art" ? 0.6 : 0;
      m.position.set((hot ? -0.5 : 3.7) + Math.sin(t * 5 + i) * 0.14, (hot ? 1 : 0.8) + t * 1.3, 0.1);
      m.scale.setScalar(0.5 + t * 1.6);
      (m.material as THREE.MeshBasicMaterial).opacity = on * 0.4 * (1 - t);
    });
  }
  protected stats() { return [{ label: "Paso", value: `${Math.min(this.step + 1, 5)} de 5` }, { label: "Taza", value: `${this.total}` }, { label: "Mejor", value: String(Math.max(this.host.best.coffee ?? 0, this.over ? this.total : 0)) }]; }
}

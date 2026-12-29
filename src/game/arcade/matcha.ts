import * as THREE from "three";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import { FLORA_LOOK } from "../actors/rabbitCast";
import { BrewBar, backdrop, burner, cup, jar, shelf, type BrewStep, type Focus } from "./brewBar";
import type { ArtTool } from "./cupArt";
import { Liquid, wet } from "./liquid";
import { pour } from "./pouring";
import { clamp, pick, type ArcadeHost } from "./stage";

export { WHISK, whiskPace } from "./brewBar";
/** Matcha, como en la sala de té; con Flora si está presente, con quien acompañe, o a solas: dedicar, tamizar, templar, batir, servir, adornar y ofrecer girando el cuenco. */
export const MATCHA_STEPS: readonly BrewStep[] = [
  { id: "vow", kind: "pick", name: "Dedicar", hint: "Antes de empezar: ¿para quién es este cuenco?", action: "Elegir", done: "Qué bonito. Ahora el té ya tiene destino.",
    picks: [{ id: "bosque", label: "Para el bosque", flavor: "hoja nueva", color: "#7fa04e" }, { id: "alguien", label: "Para alguien querido", flavor: "abrazo", color: "#f0b3bf" }, { id: "mi", label: "Para mí, hoy", flavor: "calma", color: "#9a83bb" }] },
  { id: "sift", kind: "tap", span: 6, name: "Tamizar", hint: "Golpecitos suaves al colador, a tu ritmo.", action: "Toc", done: "Polvo fino como una nube: sin grumos, batirá solo." },
  { id: "warm", kind: "heat", heat: { from: 74, to: 82, low: 20, high: 100 }, name: "Templar el agua", hint: "Retira la tetera cerca de los 80 grados: si hierve, amarga.", action: "Retirar", done: "Ochenta grados. El verde se queda verde." },
  { id: "whisk", kind: "sway", span: 7, name: "Batir", hint: "De lado a lado, dibujando una M. Con la muñeca, sin apretar.", action: "Batir", done: "Espuma pareja, de burbuja diminuta. Se acaba en un círculo." },
  { id: "fill", kind: "hold", span: 3.6, name: "Servir", hint: "Mantén y sirve despacio, que se oiga.", action: "Servir", done: "Sin llenar del todo: se deja un poco de silencio arriba." },
  { id: "art", kind: "art", name: "Tu obra", hint: "Adorna el cuenco: espuma, polvo, flores. Prueba la mandala.", action: "Terminar la obra", done: "" },
  { id: "turn", kind: "tap", span: 2, name: "Ofrecer", hint: "Gira el cuenco dos veces: su cara más bonita, para quien lo recibe.", action: "Girar", done: "Así se ofrece: lo mejor, hacia la otra persona." },
];
const TOOLS: readonly ArtTool[] = [
  { id: "crema", label: "Espuma", brush: "cream", colors: ["#eaf2cc"], size: 14, told: "la espuma clara" },
  { id: "polvo", label: "Polvo de té", brush: "dust", colors: ["#5f8a35", "#7fa04e", "#48702a"], size: 14, told: "el polvo de té" },
  { id: "flores", label: "Flores", brush: "petal", colors: ["#f4a6b8", "#fffaf0", "#c9a7e4", "#f7c64f"], size: 24, told: "las flores" },
  { id: "aguja", label: "Aguja", brush: "needle", colors: [], size: 11, told: "los trazos finos" },
];

/** Pico de la jarra de servir. */
const LIP = new THREE.Vector3(0.68, 0.22, 0);
const AT = { sieve: -4.4, fire: -1.8, bowl: 1.2, serve: 3.9 };
const SAYS: Record<string, string[]> = {
  vow: ["Bienvenida la calma. Aquí nadie lleva la cuenta de nada."],
  sift: ["El polvo también quiere sentarse cómodo.", "Toc, toc. Como si llamaras a la puerta de una hormiga."],
  warm: ["El agua se apura sola. Tú no hace falta."],
  whisk: ["¡Zigzag! Dibuja una montaña, y otra, y otra.", "Con la muñeca suelta… ¡Mira qué espuma!"],
  fill: ["Despacito… que cuente un secreto al caer."],
  art: ["Este trozo es todo tuyo. No hay forma de hacerlo mal."],
  turn: ["Un giro… y otro. Así decimos «esto lo hice pensando en ti»."],
};

/** Lo que dice cualquier otra compañía. */
const CALM: Record<string, string[]> = {
  vow: ["¿Para quién es? Tranquilidad, no hay respuesta mala.", "Yo se lo dedicaría a la siesta."],
  sift: ["Me gusta ese sonido. Toc, toc.", "¿Puedo soplar? No, ¿cierto? No."],
  warm: ["Ojo: si hierve, amarga. Me lo contaron. Varias veces."],
  whisk: ["¿Se te cansa la muñeca? A mí se me cansa de mirarte.", "¡Ya hace espuma!"],
  fill: ["Despacio… así…"], art: ["No digo nada. Pero me encanta."], turn: ["Qué gesto más bonito. Yo habría empujado la taza con un dedo."],
};
const PRAISE = ["Te quedó precioso. ¿Me convidas un sorbo? Chiquito.", "Eso no es un té, es un paisaje."];

export class MatchaBar extends BrewBar {
  readonly id = "matcha" as const;
  protected readonly steps = MATCHA_STEPS;
  protected readonly dish = "matcha" as const;
  /** Quien está de verdad al otro lado de la barra; a solas, nadie. */
  private guest: { name: string; rig: RabbitRig } | null = null;
  private joy = 0;
  private energy = 0;
  private told = -1;
  protected readonly tools = TOOLS;
  protected readonly table = { x: AT.serve, y: 0.5, z: 0.1 };
  private sieve: THREE.Group;
  private hands: Record<"sift" | "whisk" | "fill", THREE.Group>;
  private kettle: THREE.Group;
  private whisk: THREE.Group;
  private pitcher: THREE.Group;
  private powder: THREE.Mesh;
  private tea: THREE.Mesh;
  private foam: THREE.Mesh;
  private served: THREE.Mesh;
  private stream: Liquid;
  private flame: THREE.Mesh;

  constructor(host: ArcadeHost) {
    const speak = host.speak;
    super({ ...host, speak: (ch) => { this.energy = 1; speak(ch); } }, "#e6ecd6", { base: "#a9c266", edge: "#7f9c46", glow: "#c3d884" }, 0.62);
    const { builder: b } = host;
    const [wood, dark, clay, cream] = ["#b98a5c", "#8a6242", "#7d8f7a", "#fff8ea"];
    this.bake((g) => {
      backdrop(b, g, { wall: "#e9e4cb", slat: "#d6cfae", wood, dark, sky: "#dff0ea" }, 3.9);
      shelf(b, g, -3.6, 2.45, 4.6, wood, dark);
      ["#7fa04e", "#c9b45e", "#b86f62", "#9a83bb"].forEach((c, i) => jar(b, g, -5.3 + i * 0.72, 2.5, -2.1, 0.25, 0.66, c));
      b.lathe(g, -2.1, 2.5, -2.1, [[0.16, 0], [0.26, 0.16], [0.13, 0.4], [0.17, 0.48], [0.14, 0.48]], "#f2b8c4"); for (let i = 0; i < 5; i++) { const a = i * 1.26; b.tube(g, [[-2.1, 2.92, -2.1], [-2.1 + Math.cos(a) * 0.12, 3.2, -2.1], [-2.1 + Math.cos(a) * 0.27, 3.4 + (i % 2) * 0.14, -2.05]], 0.012, "#6a9a48"); this.petals(g, -2.1 + Math.cos(a) * 0.27, 3.42 + (i % 2) * 0.14, -2, 0.1, ["#f4a6b8", "#fff3ea", "#f7cf6b"][i % 3]); }
      for (let i = 0; i < 9; i++) { b.tube(g, [[-6.6 + i * 1.7, 4.55, -2.2], [-6.5 + i * 1.7, 4.2, -2.1], [-6.6 + i * 1.7, 3.9 - (i % 3) * 0.12, -2.1]], 0.015, "#6a9a48"); this.petals(g, -6.6 + i * 1.7, 3.88 - (i % 3) * 0.12, -2.05, 0.13, ["#f4a6b8", "#c9a7e4", "#fff3ea"][i % 3]); }
      // Lata del té, cucharilla de bambú y paño bajo el colador.
      b.soft(g, AT.sieve, 0.012, 0.1, 1.9, 0.024, 1.5, "#f2c4cd", 0.01);
      cup(b, g, AT.sieve, 0.02, 0.1, 0.3, 0.62, 0.46, clay, "#e9ead6");
      b.lathe(g, AT.sieve + 1.3, 0, -0.45, [[0.3, 0], [0.33, 0.03], [0.33, 0.52], [0.31, 0.55]], "#4f7a52"); b.lathe(g, AT.sieve + 1.3, 0.55, -0.45, [[0.34, 0], [0.34, 0.13], [0.3, 0.17], [0, 0.18]], "#d8b25a"); b.soft(g, AT.sieve + 1.3, 0.3, -0.12, 0.34, 0.26, 0.03, cream, 0.02);
      b.tube(g, [[AT.sieve - 1.15, 0.05, 0.75], [AT.sieve - 0.9, 0.05, 0.6], [AT.sieve - 0.62, 0.06, 0.45], [AT.sieve - 0.5, 0.12, 0.38]], 0.032, "#d9b56e");
      burner(b, g, AT.fire, 0);
      // Cuenco de batir, sobre su bandeja.
      b.lathe(g, AT.bowl, 0, 0.1, [[1.08, 0], [1.14, 0.03], [1.14, 0.08], [1.08, 0.06], [0, 0.05]], "#a9713f");
      cup(b, g, AT.bowl, 0.05, 0.1, 0.36, 0.8, 0.62, "#5f7f74", "#dfe6d2"); b.hoop(g, AT.bowl, 0.5, 0.1, 0.775, 0.02, "#e9d8a8").rotation.x = Math.PI / 2;
      // Soporte de loza donde descansa el batidor.
      b.lathe(g, AT.bowl + 1.45, 0, -0.35, [[0.17, 0], [0.19, 0.03], [0.1, 0.12], [0.075, 0.24], [0.06, 0.27], [0, 0.28]], cream);
      // Donde se sirve: cuenco rosa, platito y mochis.
      b.soft(g, AT.serve, 0.012, 0.1, 1.8, 0.024, 1.6, "#c9dcb4", 0.01);
      cup(b, g, AT.serve, 0.02, 0.1, 0.34, 0.72, 0.62, "#f0b3bf", cream);
      b.lathe(g, AT.serve + 1.6, 0, 0.35, [[0.5, 0], [0.56, 0.05], [0.54, 0.07], [0, 0.04]], cream); ([[-0.18, 0, "#f7c4cf"], [0.2, 0.05, "#dbe8bd"], [0.02, -0.22, "#fffaf0"]] as const).forEach(([x, z, c]) => b.sphere(g, AT.serve + 1.6 + x, 0.17, 0.35 + z, 0.19, c, 0.72));
    });
    this.sieve = this.bake((g) => { b.lathe(g, 0, 0, 0, [[0.44, 0], [0.47, 0], [0.47, 0.2], [0.44, 0.2]], "#c99a63"); b.cylinder(g, 0, 0.03, 0, 0.445, 0.015, "#e9e4d0"); b.tube(g, [[0.46, 0.1, 0], [0.8, 0.12, 0], [1.1, 0.16, 0]], 0.04, "#a9713f"); });
    this.powder = this.part(new THREE.ConeGeometry(0.34, 0.22, 32), new THREE.MeshLambertMaterial({ color: "#8fb04a" }));
    this.kettle = this.bake((g) => {
      // Tetera de hierro con su relieve de puntos y asa de cesta.
      b.lathe(g, 0, -0.34, 0, [[0.36, 0], [0.56, 0.12], [0.62, 0.3], [0.54, 0.5], [0.34, 0.62], [0.3, 0.62]], "#3f4a4a"); b.lathe(g, 0, 0.28, 0, [[0.32, 0], [0.3, 0.05], [0.12, 0.09], [0, 0.1]], "#354040"); b.sphere(g, 0, 0.42, 0, 0.065, "#d8b25a");
      for (let k = 0; k < 2; k++) for (let i = 0; i < 22; i++) { const a = i * 0.2856 + k * 0.14; b.sphere(g, Math.cos(a) * (0.605 - k * 0.03), -0.09 + k * 0.12, Math.sin(a) * (0.605 - k * 0.03), 0.028, "#566363"); }
      b.tube(g, [[0.5, -0.08, 0], [0.74, 0, 0], [0.86, 0.2, 0]], 0.075, "#3f4a4a"); b.tube(g, [[-0.42, 0.18, 0], [-0.4, 0.62, 0], [0, 0.82, 0], [0.4, 0.62, 0], [0.42, 0.18, 0]], 0.045, "#a9713f");
    });
    this.whisk = this.bake((g) => { b.lathe(g, 0, 0.5, 0, [[0.09, 0], [0.12, 0.08], [0.11, 0.5], [0, 0.52]], "#e0c07a"); b.hoop(g, 0, 0.53, 0, 0.11, 0.018, "#4a3729").rotation.x = Math.PI / 2; for (let i = 0; i < 26; i++) { const a = i * 0.2417; const r = i % 2 ? 0.21 : 0.15; b.tube(g, [[Math.cos(a) * 0.09, 0.5, Math.sin(a) * 0.09], [Math.cos(a) * r, 0.24, Math.sin(a) * r], [Math.cos(a) * r * 0.86, 0, Math.sin(a) * r * 0.86]], 0.011, "#ecd9a4"); } });
    this.pitcher = this.bake((g) => { cup(b, g, 0, -0.3, 0, 0.36, 0.56, 0.5, "#5f7f74", "#a9c266"); b.cylinder(g, 0, 0.1, 0, 0.46, 0.03, "#a9c266"); const beak = b.taper(g, 0.58, 0.14, 0, 0.12, 0.03, 0.2, "#5f7f74", 14); beak.rotation.z = -0.75; b.tube(g, [[-0.5, 0.12, 0], [-0.86, 0.14, 0], [-0.88, -0.12, 0], [-0.44, -0.16, 0]], 0.05, "#5f7f74"); });
    const mat = (color: string) => new THREE.MeshLambertMaterial({ color });
    this.hands = { sift: this.glove(this.sieve, "kitchen", [0.98, 0.15, 0], [0.35, -0.55, 1], 1.15), whisk: this.glove(this.whisk, "kitchen", [0, 0.82, 0.02], [0.55, -0.35, 1], 1.15), fill: this.glove(this.pitcher, "kitchen", [-0.88, 0, 0], [-0.4, -0.5, 1], 1.1, -1) };
    this.tea = this.part(new THREE.CylinderGeometry(0.66, 0.6, 0.03, 44), wet({ color: "#8fae45" })); this.tea.position.set(AT.bowl, 0.43, 0.1);
    this.foam = this.part(new THREE.CylinderGeometry(0.66, 0.66, 0.035, 44), mat("#cfe09a")); this.foam.position.set(AT.bowl, 0.45, 0.1);
    this.served = this.part(new THREE.CylinderGeometry(0.62, 0.6, 0.03, 44), wet({ color: "#bcd383" })); this.served.position.set(AT.serve, 0.2, 0.1);
    this.stream = this.keep(new Liquid({ color: "#a9c266", opacity: 0.88 })); this.scene.add(this.stream.group);
    this.flame = this.part(new THREE.ConeGeometry(0.34, 0.3, 24, 1, true), new THREE.MeshBasicMaterial({ color: "#5fb4ee", transparent: true, opacity: 0.75 })); this.flame.position.set(AT.fire, 0.35, 0);
    const guest = host.flora ? { name: "Flora", look: FLORA_LOOK, costume: undefined } : host.pal;
    if (guest) {
      const rig = createRabbit(host.mobile, { look: guest.look, costume: guest.costume });
      this.guest = { name: guest.name, rig };
      this.keep(rig);
      rig.root.scale.setScalar(2.5);
      this.scene.add(rig.root);
    }
    this.hint = MATCHA_STEPS[0].hint;
  }
  private petals(g: THREE.Object3D, x: number, y: number, z: number, r: number, color: string) {
    const { builder: b } = this.host;
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; b.sphere(g, x + Math.cos(a) * r * 0.75, y, z + Math.sin(a) * r * 0.75, r * 0.62, color, 0.32); }
    b.sphere(g, x, y + r * 0.12, z, r * 0.36, "#f7c64f", 0.6);
  }

  protected focus(id: string): Focus {
    switch (id) {
      case "vow": return { x: AT.serve - 0.8, y: 0.95, far: 6.6 };
      case "sift": return { x: AT.sieve, y: 0.75, far: 6 };
      case "warm": return { x: AT.fire, y: 0.8, far: 6 };
      case "whisk": return { x: AT.bowl, y: 0.65, far: 5.2, up: 2.3 };
      case "fill": return { x: AT.serve - 0.2, y: 0.8, far: 5.8 };
      case "art": return { x: AT.serve, y: 0.5, far: 1.85, up: 3.2 };
      case "turn": return { x: AT.serve, y: 0.5, far: 3.2, up: 2.4 };
      default: return { x: AT.serve - 0.3, y: 0.75, far: 4, up: 2.5 };
    }
  }
  protected vapor(id: string) {
    if (id === "warm") return { x: AT.fire + 0.86, y: 0.95, z: 0, much: this.value };
    return id === "turn" || id === "end" ? { x: AT.serve, y: 0.75, z: 0, much: 0.45 } : null;
  }

  protected feel(id: string) {
    if (id === "sift") { this.host.sfx("click", 0.45); this.burst(AT.sieve, 0.85, 0.1, ["#8fb04a", "#a9c266"], 12, 0.5, 0.035, 4); }
    else if (id === "whisk") { this.host.nature("flutter", 0.2); if (Math.random() < 0.4) this.burst(AT.bowl, 0.55, 0.1, ["#cfe09a", "#e6efc4"], 2, 0.7, 0.04); }
    else if (id === "fill") this.host.nature("plop", 0.16);
    else if (id === "turn") this.host.sfx("click", 0.3);
  }
  protected settled(id: string) { this.joy = id === "turn" ? 4 : 1.2; }
  protected finishCup() { super.finishCup(); this.joy = 9; if (this.guest) this.tell(this.guest.name, this.guest.name === "Flora" ? "¡Ay! ¡Pero qué bonito! Da pena beberlo. …Una pena chiquitita." : pick(PRAISE)); }

  protected dress(id: string, dt: number) {
    if (this.told !== this.step && !this.over) { this.told = this.step; if (this.guest) this.tell(this.guest.name, pick(this.guest.name === "Flora" ? SAYS[id] : CALM[id])); }
    const ease = this.time < 0.1 ? 1 : Math.min(1, dt * 5);
    const tapped = id === "sift" ? this.pace : 0;
    // En la mano mientras se tamiza; antes y después, apoyado en el borde del tazón.
    const held = id === "sift" && !this.over;
    this.hands.sift.visible = held; this.hands.whisk.visible = id === "whisk" && this.rest <= 0;
    this.sieve.position.x = AT.sieve + (held ? Math.sin(tapped * 9) * 0.05 : 0); this.sieve.position.z = 0.1;
    this.sieve.position.y = this.time < 0.1 ? 0.4 : this.sieve.position.y + ((held ? 0.9 : 0.4) - this.sieve.position.y) * Math.min(1, dt * 6);
    const sifted = this.how("sift");
    this.powder.visible = sifted > 0; this.powder.scale.setScalar(Math.max(0.01, sifted)); this.powder.position.set(AT.sieve, 0.2 + sifted * 0.09, 0.1);
    this.flame.visible = id === "warm" && !this.past("warm"); this.flame.scale.y = 0.85 + Math.sin(this.time * 18) * 0.15;
    this.kettle.position.set(AT.fire, 0.68, 0); this.kettle.rotation.z = id === "warm" && this.value > 0.94 ? Math.sin(this.time * 40) * 0.03 : 0;
    // El batidor va y viene de verdad con la mano.
    const whisking = id === "whisk" && this.rest <= 0;
    const reach = whisking ? this.side * 0.34 : 0;
    this.whisk.position.lerp(whisking ? new THREE.Vector3(AT.bowl + reach, 0.42, 0.1 + Math.sin(this.time * 9) * 0.05 * this.pace) : new THREE.Vector3(AT.bowl + 1.45, 0.06, -0.35), whisking ? Math.min(1, dt * 22) : ease);
    this.whisk.rotation.z += ((whisking ? -reach * 0.6 : 0) - this.whisk.rotation.z) * Math.min(1, dt * 14);
    this.tea.visible = this.past("warm") && !this.past("fill");
    const froth = this.how("whisk");
    this.foam.visible = this.tea.visible && froth > 0.03; this.foam.scale.set(froth, 1, froth);
    const filling = id === "fill" && !this.over;
    this.pitcher.visible = filling;
    const level = this.how("fill") * 0.74;
    this.served.visible = level > 0.02 && !this.art.mesh.visible; this.served.scale.set(0.62 + level * 0.36, 1, 0.62 + level * 0.36); this.served.position.y = 0.16 + level * 0.42;
    const pouring = filling && this.busy && this.rest <= 0;
    if (filling) pour({ vessel: this.pitcher, lip: LIP, stream: this.stream, to: { x: AT.serve, z: 0.1 }, surface: 0.1 + level * 0.48, high: 1.25, tilt: pouring ? -0.95 : -0.3, flow: pouring ? 1 : 0, wide: 0.05, mouth: 0.3 }, dt, this.clock <= dt * 1.5); else this.stream.update(dt);
    // El cuenco gira media vuelta en dos gestos antes de ofrecerse.
    const turned = this.how("turn") * Math.PI;
    this.art.mesh.rotation.z += (turned - this.art.mesh.rotation.z) * Math.min(1, dt * 3);
    this.joy = Math.max(0, this.joy - dt);
    this.energy *= Math.exp(-13 * dt);
    if (!this.guest) return;
    // Quien acompaña, detrás de la barra.
    const spot = this.focus(this.over ? "end" : id).x + (this.over ? -1.3 : id === "fill" || id === "art" || id === "turn" ? -1.7 : 1.75);
    const { rig } = this.guest, { root } = rig;
    const gap = spot - root.position.x;
    if (this.time < 0.1) root.position.x = spot; else root.position.x += clamp(gap, -dt * 3.4, dt * 3.4);
    root.position.set(root.position.x, -0.72, -1.55);
    root.rotation.y = Math.abs(gap) > 0.2 ? Math.sign(gap) * 1.2 : -Math.sign(root.position.x - this.focus(id).x) * 0.35;
    animateRabbit(rig, "walk", false, Math.abs(gap) > 0.2 ? 1.6 : 0, this.time, dt, this.joy > 0 ? "cheer" : this.energy > 0.05 ? "talk" : undefined, this.energy);
  }
}

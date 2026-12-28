import * as THREE from "three";
import { Liquid, wet } from "./liquid";
import { pour } from "./pouring";
import { BrewBar, backdrop, burner, cup, jar, saucer, shelf, type BrewStep, type Focus } from "./brewBar";
import type { ArtTool } from "./cupArt";
import type { ArcadeHost } from "./stage";

export { grade } from "./brewBar";
/** Café de filtro como se hace de verdad: elegir el grano, moler, templar, dejar florecer, verter en círculos y pintar. */
export const STEPS: readonly BrewStep[] = [
  { id: "bean", kind: "pick", name: "Grano", hint: "Acerca la nariz a cada tarro. ¿Cuál te llama hoy?", action: "Elegir", done: "Buen grano. El sabor empieza en la planta y en quien la cuida.",
    picks: [{ id: "floral", label: "Floral de altura", flavor: "jazmín", color: "#a9713f" }, { id: "cacao", label: "Tostado de cacao", flavor: "cacao tibio", color: "#5a3320" }, { id: "frutal", label: "Frutal de sombra", flavor: "frutos rojos", color: "#7a3b2a" }] },
  { id: "grind", kind: "hold", span: 5.5, name: "Moler", hint: "Mantén y gira la manivela con calma. Escucha el crujido.", action: "Moler", done: "Molido como arena gruesa: así el agua pasa sin prisa." },
  { id: "heat", kind: "heat", heat: { from: 90, to: 96, low: 20, high: 100 }, name: "Calentar el agua", hint: "Retira la tetera entre 90 y 96 grados, justo antes de hervir.", action: "Retirar", done: "En su punto: despierta el aroma sin quemarlo." },
  { id: "wet", kind: "hold", span: 1.8, name: "Mojar", hint: "Moja apenas el café, lo justo para que despierte.", action: "Mojar", done: "Mira cómo se hincha: está soltando el aire del tueste." },
  { id: "bloom", kind: "breathe", span: 1, name: "Florecer", hint: "Inspira…", action: "", done: "El café floreció. Y quien lo hace, un poco también." },
  { id: "pour", kind: "hold", span: 8, name: "Verter", hint: "Vierte un hilo fino, en círculos, del centro hacia fuera.", action: "Verter", done: "Gota a gota. Los posos, al compost: a la tierra le encantan." },
  { id: "foam", kind: "hold", span: 5, name: "Vaporizar la leche", hint: "Mantén hasta que la jarra esté tibia y la leche brille.", action: "Vaporizar", done: "Seda blanca, sin burbujas. Lista para pintar." },
  { id: "art", kind: "art", name: "Tu obra", hint: "Vierte la leche y dibuja lo que quieras. La aguja arrastra la espuma.", action: "Terminar la obra", done: "" },
];
const TOOLS: readonly ArtTool[] = [
  { id: "crema", label: "Leche", brush: "cream", colors: ["#fff3dc"], size: 15, told: "la leche en cintas" },
  { id: "aguja", label: "Aguja", brush: "needle", colors: [], size: 11, told: "esos trazos finos" },
  { id: "canela", label: "Canela", brush: "dust", colors: ["#a4552a", "#c47a3e", "#7a3b1c"], size: 13, told: "la nube de canela" },
  { id: "corazon", label: "Corazones", brush: "heart", colors: ["#fff3dc"], size: 24, told: "los corazones de espuma" },
];

/** Dónde está cada cosa en la barra. */
/** Punta del cuello de cisne. */
const SPOUT = new THREE.Vector3(1.08, 0.4, 0);
const AT = { mill: -5, fire: -2.3, drip: 0.6, jug: 3.1, cup: 5.4 };
/** Boca de abajo del filtro. */
const DRIP = new THREE.Vector3(AT.drip, 0.8, 0), STILL = { x: 0, z: 0 };

export class CoffeeBar extends BrewBar {
  readonly id = "coffee" as const;
  protected readonly steps = STEPS;
  protected readonly dish = "coffee" as const;
  protected readonly tools = TOOLS;
  protected readonly table = { x: AT.cup, y: 0.635, z: 0.1 };
  private flow = 0;
  private crank: THREE.Group;
  private hold: THREE.Group;
  /** Espumador de mano: la leche no se bate sola. */
  private frother: THREE.Group;
  private turner: THREE.Group;
  private kettle: THREE.Group;
  private jug: THREE.Group;
  /** Agua que aún está atravesando el café. */
  private soak = 0;
  private stream: Liquid; private drip: Liquid;
  private pot: THREE.Mesh;
  private grounds: THREE.Mesh;
  private flame: THREE.Mesh;

  constructor(host: ArcadeHost) {
    super(host, "#ecd9b8", { base: "#9a5f35", edge: "#5a3320", glow: "#b9794a" }, 0.555);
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
    this.turner = this.glove(this.scene, "kitchen", [0, 0, 0], [0.45, -0.75, 1], 1.1);
    this.hold = this.glove(this.kettle, "kitchen", [-0.85, 0.02, 0], [-0.4, -0.55, 1], 1.05, -1);
    this.jug = this.bake((g) => {
      b.lathe(g, 0, -0.36, 0, [[0.36, 0], [0.4, 0.03], [0.41, 0.24], [0.29, 0.52], [0.31, 0.72], [0.29, 0.72], [0.26, 0.52]], "#c3cacf"); b.cylinder(g, 0, 0.3, 0, 0.27, 0.03, "#fffdf6");
      const lip = b.taper(g, -0.33, 0.32, 0, 0.03, 0.11, 0.16, "#c3cacf", 16); lip.rotation.z = 0.65;
      b.tube(g, [[0.29, 0.26, 0], [0.58, 0.28, 0], [0.62, 0, 0], [0.4, -0.18, 0]], 0.042, "#9aa2a8");
    });
    this.frother = this.bake((g) => { b.cylinder(g, 0, 0.42, 0, 0.014, 0.8, "#c3cacf"); b.hoop(g, 0, 0.03, 0, 0.07, 0.014, "#c3cacf").rotation.x = Math.PI / 2; b.cylinder(g, 0, 1, 0, 0.075, 0.46, "#33363d"); });
    this.glove(this.frother, "kitchen", [0, 1, 0.02], [0.45, -0.4, 1], 1.1);
    const mat = (color: string, opacity = 1) => new THREE.MeshLambertMaterial({ color, transparent: opacity < 1, opacity });
    this.stream = this.keep(new Liquid({ color: "#a9dbe4", opacity: 0.6 })); this.drip = this.keep(new Liquid({ color: "#6b3a20", opacity: 0.9 })); this.scene.add(this.stream.group, this.drip.group);
    this.pot = this.part(new THREE.CylinderGeometry(0.4, 0.465, 1, 32), wet({ color: "#5a3320", opacity: 0.86 })); this.pot.visible = false;
    this.grounds = this.part(new THREE.ConeGeometry(0.34, 0.26, 28), mat("#5a3320")); this.grounds.position.set(AT.mill, 0.13, 0.98);
    this.flame = this.part(new THREE.ConeGeometry(0.34, 0.3, 24, 1, true), new THREE.MeshBasicMaterial({ color: "#5fb4ee", transparent: true, opacity: 0.75 })); this.flame.position.set(AT.fire, 0.35, 0);
    this.hint = STEPS[0].hint;
    this.say("Hoy no hay prisa. Esta taza es un regalo.", true);
  }

  protected focus(id: string): Focus {
    switch (id) {
      case "bean": return { x: 1.4, y: 2.75, far: 5.4, up: 0.35 };
      case "grind": return { x: AT.mill, y: 0.95, far: 6.2 };
      case "heat": return { x: AT.fire + 0.1, y: 0.75, far: 5.6 };
      case "wet": case "bloom": return { x: AT.drip - 0.2, y: 1.15, far: 5.2 };
      case "pour": return { x: AT.drip - 0.35, y: 1.1, far: 6.6 };
      case "foam": return { x: AT.jug, y: 0.55, far: 5.2 };
      case "art": return { x: AT.cup, y: 0.6, far: 1.75, up: 3.1 };
      default: return { x: AT.cup, y: 0.6, far: 2.3, up: 2.8 };
    }
  }
  protected vapor(id: string) {
    if (id === "heat") return { x: AT.fire + 1.06, y: 1.05, z: 0, much: this.value };
    return id === "art" || id === "end" ? { x: AT.cup, y: 0.8, z: 0, much: 0.6 } : null;
  }

  protected feel(id: string) {
    if (id === "grind") { this.host.sfx("click", 0.22); this.host.buzz(5); this.burst(AT.mill, 0.3, 1, ["#5a3320", "#7a4a2c"], 1, 0.6, 0.03); }
    else if (id === "foam") { this.host.nature("gust", 0.08); this.burst(AT.jug, 1.05, 0.2, ["#fffdf6", "#f3e6d0"], 2, 0.8, 0.05, 1); }
    else if (id !== "heat") this.host.nature("plop", 0.12);
  }

  /** Lo que se mueve en la barra, según el paso. */
  protected dress(id: string, dt: number) {
    const ease = this.time < 0.1 ? 1 : Math.min(1, dt * 4);
    if (id === "grind" && this.busy) this.crank.rotation.y -= dt * 5;
    // La mano sigue a la manivela sin que el brazo dé la vuelta con ella.
    this.turner.visible = id === "grind" && !this.over;
    this.turner.position.set(this.crank.position.x + Math.cos(this.crank.rotation.y) * 0.72, this.crank.position.y + 0.47, -Math.sin(this.crank.rotation.y) * 0.72);
    this.grounds.scale.setScalar(Math.max(0.01, this.how("grind")));
    const hot = id === "heat" && !this.past("heat");
    this.flame.visible = hot; this.flame.scale.set(1, 0.85 + Math.sin(this.time * 18) * 0.15, 1);
    const wet = id === "wet" || id === "pour", pouring = (wet || id === "bloom") && !this.over;
    this.flow += ((wet && this.busy ? 0.55 : 0) - this.flow) * Math.min(1, dt * 4);
    // El hilo dibuja una espiral: del centro hacia fuera y vuelta.
    const wide = 0.06 + (1 - Math.cos(this.clock * 0.7)) * 0.06;
    this.hold.visible = pouring;
    if (pouring) pour({ vessel: this.kettle, lip: SPOUT, stream: this.stream, to: { x: AT.drip + Math.cos(this.clock * 2.4) * wide, z: Math.sin(this.clock * 2.4) * wide * 1.3 }, surface: 1.16, high: id === "bloom" ? 2.3 : 1.85, tilt: -0.12 - this.flow * 0.6, flow: this.flow, wide: 0.02 + this.flow * 0.03, mouth: 0.4 }, dt);
    else {
      this.stream.update(dt);
      this.kettle.position.lerp(new THREE.Vector3(AT.fire, 0.68, 0), ease);
      this.kettle.rotation.z += ((hot && this.value > 0.94 ? Math.sin(this.time * 40) * 0.03 : 0) - this.kettle.rotation.z) * Math.min(1, dt * 6);
    }
    // La jarra se llena mientras se vierte.
    const full = this.how("pour");
    this.pot.visible = full > 0.02; this.pot.scale.y = Math.max(0.01, full * 0.26); this.pot.position.set(AT.drip, 0.05 + full * 0.13, 0);
    // Del filtro a la jarra cae un hilito mientras el agua atraviesa el café.
    this.soak += ((id === "pour" && this.stream.landing ? 1 : 0) - this.soak) * Math.min(1, dt * 1.4);
    this.drip.run(dt, DRIP, STILL, 0.06 + full * 0.26, id === "pour" && this.soak > 0.12 ? this.soak * 0.7 : 0, 0.022);
    const drawing = this.past("foam");
    this.frother.visible = id === "foam" && !drawing && !this.over;
    this.frother.position.set(AT.jug + (this.busy ? Math.sin(this.time * 3) * 0.05 : 0), this.busy ? 0.5 : 0.72, 0.1);
    this.jug.position.lerp(drawing ? new THREE.Vector3(AT.cup + 1.75, 0.38, -0.5) : new THREE.Vector3(AT.jug, 0.38 + (id === "foam" && this.busy ? Math.sin(this.time * 22) * 0.012 : 0), 0.1), ease);
  }
}

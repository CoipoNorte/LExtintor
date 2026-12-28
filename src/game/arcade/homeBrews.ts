import * as THREE from "three";
import { levelIn, Liquid, wet } from "./liquid";
import { pour } from "./pouring";
import { BrewBar, backdrop, burner, cup, jar, saucer, shelf, type BrewStep, type Focus } from "./brewBar";
import type { ArtTool } from "./cupArt";
import type { ArcadeHost } from "./stage";

/** Dos bebidas de casa en la misma barra: chocolate a la antigua e infusión de hierbas del huerto. */
type HomeId = "cocoa" | "herbal";
/** Pico de la olla. */
const BEAK = new THREE.Vector3(0.71, 0.67, 0);
const AT = { board: -4.4, fire: -1.2, cup: 3 };
interface Recipe { steps: readonly BrewStep[]; tools: readonly ArtTool[]; tones: { base: string; edge: string; glow: string }; sky: string; wall: string; slat: string; mug: string; liquid: string; hello: string }

const HERBS = [
  { id: "menta", label: "Menta", flavor: "menta fresca", color: "#5fa05a" }, { id: "manzanilla", label: "Manzanilla", flavor: "manzanilla al sol", color: "#f7d35a" },
  { id: "cedron", label: "Cedrón", flavor: "limón suave", color: "#9cc26a" }, { id: "rosa", label: "Rosa mosqueta", flavor: "rosa silvestre", color: "#d9604a" }, { id: "matico", label: "Boldo", flavor: "monte después de la lluvia", color: "#4f7f5e" },
] as const;
const RECIPES: Record<HomeId, Recipe> = {
  cocoa: {
    sky: "#ecd3bd", wall: "#e8c3a4", slat: "#d6a988", mug: "#5f8f8a", liquid: "#6b3a24", tones: { base: "#6b3a24", edge: "#43220f", glow: "#86502f" },
    hello: "Chocolate de olla: primero huele la casa, después se bebe.",
    steps: [
      { id: "choose", kind: "pick", name: "Chocolate", hint: "¿Qué chocolate te pide el día?", action: "Elegir", done: "Cacao cultivado a la sombra del bosque: el árbol grande cuida al pequeño.", picks: [{ id: "amargo", label: "Amargo de montaña", flavor: "cacao profundo", color: "#43220f" }, { id: "leche", label: "Con leche", flavor: "infancia", color: "#8a5634" }, { id: "naranja", label: "Con naranja", flavor: "naranja confitada", color: "#b5652e" }] },
      { id: "chop", kind: "tap", span: 6, name: "Picar", hint: "Pica la tableta, trozo a trozo, con los dedos recogidos.", action: "Picar", done: "Trozos chicos: se derriten parejo y nada se pega." },
      { id: "heat", kind: "heat", heat: { from: 62, to: 72, low: 10, high: 100 }, name: "Entibiar la leche", hint: "Fuego bajo. Retira entre 62 y 72 grados, antes de que suba.", action: "Retirar", done: "Humea sin hervir. Y el fuego, siempre a la vista." },
      { id: "stir", kind: "hold", span: 6, name: "Fundir", hint: "Remueve en círculos hasta que brille.", action: "Remover", done: "Liso como una noche sin viento." },
      { id: "froth", kind: "sway", span: 5.5, name: "Espumar", hint: "Haz girar el molinillo entre las palmas, de lado a lado.", action: "Girar", done: "Esa espuma es la receta entera." },
      { id: "pour", kind: "hold", span: 3.2, name: "Servir", hint: "Sirve despacio, desde un poco más alto.", action: "Servir", done: "Taza gruesa, manos tibias." },
      { id: "art", kind: "art", name: "Tu obra", hint: "Crema, cacao y malvaviscos: adorna sin medida.", action: "Terminar la obra", done: "" },
    ],
    tools: [{ id: "crema", label: "Crema", brush: "cream", colors: ["#fff6e4"], size: 17, told: "la crema" }, { id: "canela", label: "Cacao en polvo", brush: "dust", colors: ["#43220f", "#6b3a24", "#a4552a"], size: 15, told: "la lluvia de cacao" }, { id: "nubes", label: "Malvaviscos", brush: "puff", colors: ["#fffaf0", "#f7c4cf", "#fbe3c4"], size: 25, told: "los malvaviscos" }, { id: "aguja", label: "Aguja", brush: "needle", colors: [], size: 12, told: "las vetas de crema" }],
  },
  herbal: {
    sky: "#dfeadb", wall: "#dfe3c4", slat: "#c9d0a6", mug: "#e8b83f", liquid: "#c98f3a", tones: { base: "#d9a24a", edge: "#b0772c", glow: "#efc673" },
    hello: "Hojas del huerto, agua y tiempo. Sobre todo, tiempo.",
    steps: [
      { id: "choose", kind: "pick", many: 2, name: "Hierbas", hint: "Elige dos hierbas. Se corta poco de cada mata, para que siga creciendo.", action: "Con estas", done: "Buena pareja. La planta ni lo ha notado.", picks: HERBS },
      { id: "wake", kind: "tap", span: 3, name: "Despertar", hint: "Una palmada suave a las hojas suelta el aroma.", action: "Palmada", done: "¿Lo hueles? Ya casi es una infusión." },
      { id: "heat", kind: "heat", heat: { from: 86, to: 94, low: 20, high: 100 }, name: "Calentar el agua", hint: "Retira la olla cuando empiece a cantar, cerca de 90 grados.", action: "Retirar", done: "Solo el agua que se va a beber: así no se gasta de más." },
      { id: "pour", kind: "hold", span: 3.4, name: "Verter", hint: "Vierte sobre las hojas, en un hilo.", action: "Verter", done: "Las hojas bailan. Tápalas, que el aroma se escapa." },
      { id: "steep", kind: "breathe", span: 2, name: "Reposar", hint: "Inspira…", action: "", done: "El color llegó solo. Casi todo lo bueno llega así." },
      { id: "art", kind: "art", name: "Tu obra", hint: "Flores, hojas y un hilo de miel. Prueba la mandala.", action: "Terminar la obra", done: "" },
    ],
    tools: [{ id: "flores", label: "Flores", brush: "petal", colors: ["#fffaf0", "#f4a6b8", "#c9a7e4", "#f7c64f"], size: 24, told: "las flores" }, { id: "hojas", label: "Hojas", brush: "leaf", colors: ["#6a9a48", "#3f6a35"], size: 24, told: "las hojitas" }, { id: "miel", label: "Miel", brush: "thread", colors: ["#e08a1e", "#ffd98a"], size: 7, told: "el hilo de miel" }, { id: "aguja", label: "Cucharilla", brush: "needle", colors: [], size: 16, told: "ese remolino" }],
  },
};

abstract class HomeBar extends BrewBar {
  protected readonly steps: readonly BrewStep[];
  protected readonly tools: readonly ArtTool[];
  protected readonly dish: HomeId;
  protected readonly table = { x: AT.cup, y: 0.76, z: 0.1 };
  private hold: THREE.Group;
  /** La mano del batidor, el cuchillo de picar y las palmas que despiertan las hierbas. */
  private grip: THREE.Group;
  private knife: THREE.Group;
  private palms: THREE.Group[];
  private pot: THREE.Group; private stick: THREE.Group;
  private heap: THREE.Mesh[] = [];
  private flame: THREE.Mesh; private inside: THREE.Mesh; private filled: THREE.Mesh; private stream: Liquid;
  constructor(host: ArcadeHost, kind: HomeId) {
    const r = RECIPES[kind];
    super(host, r.sky, r.tones, 0.6);
    this.dish = kind; this.steps = r.steps; this.tools = r.tools;
    const { builder: b } = host, [wood, dark, cream] = ["#a9713f", "#7a4e2f", "#fff6e4"];
    this.bake((g) => {
      backdrop(b, g, { wall: r.wall, slat: r.slat, wood, dark, sky: "#cfe8ee" }, 2.6);
      shelf(b, g, -3.6, 2.35, 5.6, wood, dark);
      r.steps[0].picks!.forEach((p, i) => jar(b, g, -5.7 + i * 0.95, 2.4, -2.1, 0.3, 0.8, p.color));
      // Tabla, hornillo, plato y taza.
      b.soft(g, AT.board, 0.06, 0.1, 2.3, 0.12, 1.4, "#c99a63", 0.05); b.cylinder(g, AT.board + 0.98, 0.124, 0.1, 0.07, 0.012, dark);
      burner(b, g, AT.fire, 0);
      b.soft(g, AT.cup, 0.012, 0.1, 2.5, 0.024, 1.9, kind === "cocoa" ? "#c0563f" : "#7fa06a", 0.01);
      saucer(b, g, AT.cup, 0.02, 0.1, 1.05, cream); cup(b, g, AT.cup, 0.07, 0.1, 0.42, 0.7, 0.8, r.mug, cream);
      b.tube(g, [[AT.cup + 0.64, 0.72, 0.1], [AT.cup + 0.98, 0.76, 0.1], [AT.cup + 1.04, 0.42, 0.1], [AT.cup + 0.76, 0.25, 0.1], [AT.cup + 0.5, 0.3, 0.1]], 0.07, r.mug);
      b.lathe(g, AT.cup + 1.75, 0, -0.4, [[0.3, 0], [0.36, 0.1], [0.34, 0.5], [0.28, 0.56]], cream);
      for (let i = 0; i < 7; i++) { const a = i * 0.9, x = AT.cup + 1.75 + Math.cos(a) * 0.16, z = -0.4 + Math.sin(a) * 0.14; b.tube(g, [[x, 0.5, z], [x + Math.cos(a) * 0.12, 0.85, z], [x + Math.cos(a) * 0.24, 1.05 + (i % 3) * 0.08, z]], 0.014, "#5f8a45"); b.sphere(g, x + Math.cos(a) * 0.24, 1.08 + (i % 3) * 0.08, z, 0.09, ["#f4a6b8", "#fffaf0", "#f7c64f"][i % 3], 0.7); }
    });
    this.pot = this.bake((g) => {
      b.lathe(g, 0, 0, 0, [[0, 0], [0.5, 0], [0.56, 0.05], [0.58, 0.62], [0.6, 0.66], [0.55, 0.66]], "#c2694f"); b.lathe(g, 0, 0, 0, [[0.55, 0.66], [0.52, 0.1], [0.001, 0.08]], "#f3e2c8");
      b.tube(g, [[-0.56, 0.5, 0], [-0.95, 0.56, 0], [-1.35, 0.54, 0]], 0.06, dark);
      const beak = b.taper(g, 0.62, 0.6, 0, 0.12, 0.03, 0.18, "#c2694f", 14); beak.rotation.z = -0.75;
    });
    this.hold = this.glove(this.pot, "kitchen", [-1.2, 0.55, 0], [-0.4, -0.55, 1], 1.15, -1);
    this.inside = this.part(new THREE.CylinderGeometry(1, 1, 0.02, 36), wet({ color: kind === "cocoa" ? "#fbf1df" : "#cfe6ea" }));
    this.stick = this.bake((g) => { b.cylinder(g, 0, 0.85, 0, 0.035, 1.3, "#d9b56e"); b.lathe(g, 0, 0, 0, [[0, 0], [0.15, 0.03], [0.19, 0.12], [0.15, 0.24], [0.05, 0.3]], "#c99a63"); b.hoop(g, 0, 0.36, 0, 0.09, 0.02, dark).rotation.x = Math.PI / 2; });
    this.grip = this.glove(this.scene, "kitchen", [0, 0, 0], [0.45, -0.4, 1], 1.1);
    this.knife = this.bake((g) => { b.soft(g, -0.42, 0.09, 0, 0.86, 0.2, 0.025, "#d5dadc", 0.01); b.soft(g, 0.2, 0.13, 0, 0.42, 0.1, 0.07, dark, 0.03); });
    this.glove(this.knife, "kitchen", [0.24, 0.14, 0], [0.5, -0.05, 1], 1.1);
    this.palms = ([-1, 1] as const).map((s) => this.glove(this.scene, "kitchen", [0, 0, 0], [s * 0.6, -0.15, 1], 1.15, s));
    for (let i = 0; i < 14; i++) {
      const m = this.part(kind === "cocoa" ? new THREE.BoxGeometry(0.3, 0.12, 0.24) : new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshLambertMaterial());
      if (kind === "herbal") m.scale.set(1.6, 0.28, 0.75);
      m.visible = false; this.heap.push(m);
    }
    this.flame = this.part(new THREE.ConeGeometry(0.34, 0.3, 24, 1, true), new THREE.MeshBasicMaterial({ color: "#5fb4ee", transparent: true, opacity: 0.75 })); this.flame.position.set(AT.fire, 0.35, 0);
    this.filled = this.part(new THREE.CylinderGeometry(0.62, 0.5, 0.03, 40), wet({ color: r.liquid, opacity: kind === "cocoa" ? 1 : 0.86 }));
    this.stream = this.keep(new Liquid(kind === "cocoa" ? { color: r.liquid } : { color: "#bfe0e6", opacity: 0.62 })); this.scene.add(this.stream.group);
    this.hint = r.steps[0].hint; this.say(r.hello, true);
  }
  protected focus(id: string): Focus {
    switch (id) {
      case "choose": return { x: AT.board + 0.4, y: 1.7, far: 7 };
      case "chop": case "wake": return { x: AT.board, y: 0.4, far: 4.6, up: 2 };
      case "heat": case "stir": case "froth": return { x: AT.fire, y: 0.9, far: 5.2, up: 2 };
      case "pour": return { x: AT.cup - 0.3, y: 1, far: 6 };
      case "steep": return { x: AT.cup, y: 0.8, far: 4.6, up: 1.8 };
      case "art": return { x: AT.cup, y: 0.76, far: 1.85, up: 3.1 };
      default: return { x: AT.cup, y: 0.76, far: 2.4, up: 2.8 };
    }
  }
  protected vapor(id: string) {
    if (id === "heat" || id === "stir" || id === "froth") return { x: AT.fire, y: 1.25, z: 0, much: id === "heat" ? this.value : 0.6 };
    return id === "steep" || id === "end" ? { x: AT.cup, y: 1, z: 0, much: 0.55 } : null;
  }
  protected feel(id: string) {
    const tint = this.chosen.map((c) => c.color);
    if (id === "chop") { this.host.sfx("thud", 0.28); this.burst(AT.board, 0.3, 0.2, tint, 6, 0.8, 0.04); }
    else if (id === "wake") { this.host.nature("flutter", 0.35); this.burst(AT.board, 0.5, 0.2, [...tint, "#dfeadb"], 14, 0.7, 0.035, 0.6); }
    else if (id === "froth") { this.host.nature("flutter", 0.18); this.burst(AT.fire, 1.2, 0, ["#a56a44", "#c08a60"], 2, 0.5, 0.05); }
    else if (id !== "heat") this.host.nature("plop", 0.14);
  }
  protected dress(id: string, dt: number) {
    const cocoa = this.dish === "cocoa", ease = this.time < 0.1 ? 1 : Math.min(1, dt * 5);
    // Lo elegido espera en la tabla; el chocolate se parte y las hierbas van a la taza.
    const cut = this.how("chop"), gone = cocoa ? this.how("stir") : 0, floating = !cocoa && this.past("wake");
    this.heap.forEach((m, i) => {
      const tint = this.chosen[i % Math.max(1, this.chosen.length)];
      m.visible = !!tint && gone < 1 && !this.past(cocoa ? "stir" : "steep");
      if (!tint) return;
      (m.material as THREE.MeshLambertMaterial).color.set(tint.color);
      const a = i * 2.4, spread = Math.sqrt(i / 14);
      if (cocoa && this.past("heat")) { m.position.set(AT.fire + Math.cos(a + this.clock) * spread * 0.4, 0.86, Math.sin(a + this.clock) * spread * 0.4); m.scale.setScalar(Math.max(0.01, (1 - gone) * 0.45)); }
      else if (cocoa) { const tidy = 1 - cut; m.position.set(AT.board - 0.6 + (i % 5) * (0.3 + cut * 0.02) + Math.cos(a) * cut * 0.14, 0.18, -0.15 + Math.floor(i / 5) * 0.25 + Math.sin(a) * cut * 0.12); m.rotation.y = a * cut; m.scale.setScalar(0.97 - cut * 0.4 + tidy * 0.02); }
      else if (floating) m.position.set(AT.cup + Math.cos(a + this.time * 0.25) * spread * (0.14 + this.how("pour") * 0.31), 0.22 + this.how("pour") * 0.54, 0.1 + Math.sin(a + this.time * 0.25) * spread * (0.14 + this.how("pour") * 0.31));
      else m.position.set(AT.board + Math.cos(a) * spread * 0.55, 0.16 + (id === "wake" ? this.pace * 0.12 : 0) + (1 - spread) * 0.1, 0.1 + Math.sin(a) * spread * 0.4);
      if (!cocoa) m.rotation.y = a;
    });
    this.flame.visible = id === "heat" && !this.past("heat"); this.flame.scale.y = 0.85 + Math.sin(this.time * 18) * 0.15;
    const pouring = id === "pour" && this.rest <= 0, tilt = pouring && this.busy;
    if (!pouring) { this.pot.position.lerp(new THREE.Vector3(AT.fire, 0.33, 0), ease); this.pot.rotation.z += -this.pot.rotation.z * Math.min(1, dt * 6); }
    if (cocoa) (this.inside.material as THREE.MeshLambertMaterial).color.set("#fbf1df").lerp(new THREE.Color("#6b3a24"), this.how("stir"));
    const working = cocoa && (id === "stir" || id === "froth") && this.rest <= 0;
    const a = this.busy && id === "stir" ? this.clock * 3.4 : 0;
    this.stick.position.lerp(working ? new THREE.Vector3(AT.fire + (id === "stir" ? Math.cos(a) * 0.24 : this.side * 0.05), 0.72, id === "stir" ? Math.sin(a) * 0.24 : 0) : new THREE.Vector3(AT.fire + 1.45, 0.19, 1.05), Math.min(1, dt * 10));
    this.stick.rotation.z += ((working ? 0 : 1.45) - this.stick.rotation.z) * ease; if (id === "froth") this.stick.rotation.y += (this.side * 2.4 - this.stick.rotation.y) * Math.min(1, dt * 14);
    this.stick.visible = cocoa;
    this.grip.visible = working && !this.over;
    this.grip.position.set(this.stick.position.x, this.stick.position.y + 1.22, this.stick.position.z + 0.03);
    // El cuchillo baja con cada toque y avanza por la tabla.
    const ready = this.rest <= 0 && !this.over;
    this.knife.visible = id === "chop" && ready;
    this.knife.position.set(AT.board + 0.25 + cut * 0.5, 0.2 + (1 - this.pace) * 0.42, 0.12);
    this.knife.rotation.z = -(1 - this.pace) * 0.22;
    // Una palmada por toque: las hojas quedan entre las dos manos.
    this.palms.forEach((palm, i) => { palm.visible = id === "wake" && ready; palm.position.set(AT.board + (i ? 1 : -1) * (0.17 + (1 - this.pace) * 0.4), 0.5, 0.28); });
    const level = this.how("pour");
    this.filled.visible = level > 0.02 && !this.art.mesh.visible; this.filled.position.set(AT.cup, 0.15 + level * 0.59, 0.1); this.filled.scale.set(0.72 + level * 0.25, 1, 0.72 + level * 0.25);
    if (!cocoa) (this.filled.material as THREE.MeshLambertMaterial).color.set("#cfe6ea").lerp(new THREE.Color("#d9a24a"), this.how("steep"));
    this.hold.visible = pouring;
    if (pouring) pour({ vessel: this.pot, lip: BEAK, stream: this.stream, to: { x: AT.cup, z: 0.1 }, surface: 0.15 + level * 0.59, high: 1.5, tilt: tilt ? -0.8 : -0.25, flow: tilt ? 1 : 0, wide: 0.05, mouth: 0.3 }, dt); else this.stream.update(dt);
    // La olla se vacía a la vista, y lo de dentro queda a nivel aunque ella se incline.
    this.inside.visible = level < 1; if (this.inside.visible) levelIn(this.inside, this.pot, 0.53, 0.09, 0.64, 0.51 - level * 0.38);
  }
}
export class CocoaBar extends HomeBar { readonly id = "cocoa" as const; constructor(host: ArcadeHost) { super(host, "cocoa"); } }
export class HerbalBar extends HomeBar { readonly id = "herbal" as const; constructor(host: ArcadeHost) { super(host, "herbal"); } }

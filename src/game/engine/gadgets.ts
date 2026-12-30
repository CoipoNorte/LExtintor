import * as THREE from "three";
import { audio } from "../audio/audio";
import { coinsText } from "../actors/wardrobe";
import { bakeProp } from "../render/bakeProp";
import type { Builder } from "../render/builder";
import { Battery, DUCK, Finds, POCKET_PET, SCOOTER, type FindId } from "../rules/finds";
import { shoreAt } from "../world/coast";
import { rand } from "./constants";
import { dumpCount } from "./dumpLife";
import { System } from "./system";
import type { GameNpc, PromptOption } from "./types";

type Shape = (b: Builder, g: THREE.Object3D) => void;
const DARK = "#2c3036";
/** Mira hacia +z, como quien va encima. */
const buildScooter: Shape = (b, g) => {
  for (const z of [-0.42, 0.5]) { b.cylinder(g, 0, 0.11, z, 0.11, 0.07, DARK).rotation.z = Math.PI / 2; b.cylinder(g, 0, 0.11, z, 0.05, 0.085, "#d9dde0").rotation.z = Math.PI / 2; }
  b.soft(g, 0, 0.17, 0, 0.24, 0.06, 0.82, "#3fa88f", 0.03); b.soft(g, 0, 0.205, -0.02, 0.19, 0.02, 0.6, DARK, 0.01);
  b.cylinder(g, 0, 0.55, 0.44, 0.032, 0.86, "#d9dde0").rotation.x = -0.14; b.cylinder(g, 0, 0.98, 0.38, 0.026, 0.52, DARK).rotation.z = Math.PI / 2;
  b.soft(g, 0, 0.88, 0.46, 0.14, 0.1, 0.08, "#ffd24a", 0.03); b.sphere(g, 0, 0.26, -0.5, 0.045, "#e2574a");
};
/** El patito alrededor de la cintura. */
const buildDuck: Shape = (b, g) => {
  b.hoop(g, 0, 0, 0, 0.36, 0.13, "#ffd24a").rotation.x = Math.PI / 2;
  b.sphere(g, 0, 0.24, 0.44, 0.17, "#ffd24a"); b.taper(g, 0, 0.22, 0.64, 0.07, 0.03, 0.14, "#f0803c", 8).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { b.sphere(g, s * 0.09, 0.3, 0.55, 0.03, "#241b14"); b.sphere(g, s * 0.42, 0.06, -0.08, 0.13, "#f7c12f", 0.6); }
};
const buildKit: Shape = (b, g) => {
  for (const s of [-1, 1]) { b.cylinder(g, s * 0.13, 0.42, 0, 0.11, 0.5, "#f2b53a"); b.sphere(g, s * 0.13, 0.68, 0, 0.11, "#f2b53a", 0.6); b.cylinder(g, s * 0.13, 0.78, 0, 0.03, 0.1, "#4b5158"); b.soft(g, s * 0.36, 0.2, 0.02, 0.15, 0.4, 0.04, "#2fb0a0", 0.02).rotation.z = -s * 0.2; }
  b.soft(g, 0, 0.44, 0.13, 0.32, 0.16, 0.08, "#33424c", 0.04); b.soft(g, 0, 0.44, 0.17, 0.26, 0.1, 0.03, "#9fe0ee", 0.02);
};
/** La caja de MiPudu: aplastada por una esquina, con ventana y el huevo dentro. */
const buildPetBox: Shape = (b, g) => {
  b.soft(g, 0, 0.27, 0, 0.5, 0.54, 0.3, "#f2c14e", 0.03); b.soft(g, 0, 0.5, 0.005, 0.52, 0.1, 0.31, "#e8745a", 0.02);
  b.soft(g, 0, 0.25, 0.15, 0.36, 0.34, 0.02, "#fff8e8", 0.02);
  b.sphere(g, 0, 0.25, 0.15, 0.13, "#55ab8a", 1.1); b.soft(g, 0, 0.27, 0.285, 0.13, 0.1, 0.02, "#c3d3a4", 0.01);
  for (const x of [-0.05, 0, 0.05]) b.sphere(g, x, 0.17, 0.265, 0.014, "#f2c14e");
  b.box(g, 0.14, 0.5, 0.165, 0.16, 0.035, 0.01, "#fff8e8", false).rotation.z = 0.5;
};
/** Dónde está tirada cada cosa, en su zona. */
const LYING = { scooter: { zone: "basural", x: 9.4, z: 20.6 }, duck: { zone: "cocina", x: 8.6, z: 17 }, pet: { zone: "basural", x: 3.4, z: 18.4 } } as const;
export const INFLATER = "Flotador", BATTERY_VET = "Clavija", DATA_DOOR = "Acceso";
interface Lying { id: FindId; mesh: THREE.Group; x: number; z: number }

/** Lo que se encuentra roto, se repara y se guarda en la mochila. */
export class Gadgets extends System {
  readonly finds = new Finds();
  readonly battery = new Battery();
  riding = false;
  private lying: Lying[] = [];
  private beep = 2;
  private worn: { scooter: THREE.Group; duck: THREE.Group } | null = null;
  private junk: Array<{ dispose(): void }> = [];
  private spin = 0;
  private lean = 0;

  /** Cuánto cambia el paso: rodando, o con patito en el agua. */
  get pace() { return this.riding ? SCOOTER.pace : this.floating ? DUCK.pace : 1; }
  get floating() { return this.finds.duck === "ready" && this.finds.worn && this.g.cares.bathing?.mode === "swim"; }
  get tracker(): string | null { return this.riding && !this.finds.endless ? `Escúter: ${Math.ceil(this.battery.left)} s de batería` : null; }

  build() {
    this.clear();
    const { g } = this, { level } = g;
    if (!g.scenarioId || g.demo || level.wing || g.place !== g.home) return;
    this.unbury();
    if (g.scenarioId === LYING.scooter.zone && this.finds.scooter === "none" && dumpCount() >= SCOOTER.found) this.lay("scooter", buildScooter, LYING.scooter.x, LYING.scooter.z).rotation.z = 1.35;
    else if (g.scenarioId === LYING.duck.zone && this.finds.duck === "none") { const mesh = this.lay("duck", buildDuck, LYING.duck.x, LYING.duck.z); mesh.position.y = 0.1; mesh.scale.y = 0.45; }
    else if (g.scenarioId === "playa" && level.outside?.sea && this.finds.kits < 1) {
      // Cada visita, en otro punto de la arena seca.
      const x = rand(-26, 26);
      this.lay("kit", buildKit, x, shoreAt(level.outside.sea, x) + rand(3, 6));
    }
  }
  private lay(id: FindId, build: Shape, x: number, z: number): THREE.Group {
    const { g } = this, spot = g.nav?.nearestFree(x, z) ?? { x, z }, mesh = bakeProp((group) => build(g.builder, group), !g.mobile, (item) => this.junk.push(item));
    mesh.position.set(spot.x, 0, spot.z); g.levelGroup.add(mesh);
    this.lying.push({ id, mesh, x: spot.x, z: spot.z });
    return mesh;
  }
  /** Al ir sacando basura aparece la caja de MiPudu. Dice si acaba de asomar. */
  unbury(): boolean {
    if (this.g.scenarioId !== LYING.pet.zone || this.finds.pet !== "none" || dumpCount() < POCKET_PET.found || this.lying.some((l) => l.id === "pet")) return false;
    const mesh = this.lay("pet", buildPetBox, LYING.pet.x, LYING.pet.z); mesh.rotation.set(0, 0.5, 0.12);
    return true;
  }
  options(): PromptOption[] {
    const { g } = this, lying = this.lying.find((l) => Math.hypot(l.x - g.player.x, l.z - g.player.z) < 1.5), list: PromptOption[] = [], { player } = g;
    if (lying) {
      const name = lying.id === "kit" ? "Equipo de buceo" : lying.id === "duck" ? "Patito desinflado" : lying.id === "pet" ? "Caja que pía" : "Escúter roto";
      list.push({ id: `find-${lying.id}`, kind: "quest", label: lying.id === "pet" ? name : `Recoger: ${name.toLowerCase()}`, name, target: lying, run: () => this.pick(lying) });
    }
    const bathing = g.cares.bathing;
    if (this.finds.kits && bathing?.mode === "swim" && !bathing.tracker) list.push({ id: "find-dive", kind: "quest", label: "Bucear libre", name: "Bucear", target: { x: player.x, z: player.z }, run: () => this.dive() });
    return list;
  }
  private pick(lying: Lying) {
    const { g } = this;
    if (!this.lying.includes(lying)) return;
    lying.mesh.removeFromParent(); this.lying = this.lying.filter((l) => l !== lying);
    audio.sfx("pickup", 0.8); g.cheer = Math.max(g.cheer, 0.8); g.burstConfetti(g.player.x, 1, g.player.z, 14);
    if (lying.id === "kit") { this.finds.set({ kits: this.finds.kits + 1 }); g.callbacks.onToast("Equipo de buceo: nada hasta lo hondo, en el mar o en el lago, y baja a mirar.", "good"); }
    else if (lying.id === "duck") { this.finds.set({ duck: "broken" }); g.callbacks.onToast(`Patito inflable con un pinchazo. En el lago de la Represa, ${INFLATER} vende parches.`, "good"); }
    else if (lying.id === "pet") { this.finds.set({ pet: "broken" }); g.callbacks.onToast(`Un MiPudu en su caja, con la batería hinchada. No se aprieta ni se enchufa: ${BATTERY_VET}, en el Centro de datos, sabe.`, "good"); }
    else { this.finds.set({ scooter: "broken" }); g.callbacks.onToast("Escúter eléctrico. Lo botaron por un cable suelto. Chispita, la mecánica de la Gasolinera, sabrá.", "good"); }
    g.report.emitHud();
  }
  private dive() {
    this.finds.set({ kits: this.finds.kits - 1 });
    this.g.games.calmDive = this.g.scenarioId === "playa" ? "sea" : "lake";
    this.g.games.playArcade("dive", undefined, true);
  }

  // --- Quien repara
  talkOptions(name: string): Array<{ id: string; label: string }> {
    const { scooter, duck, pet, sun, wind } = this.finds;
    if (pet === "broken" && name === BATTERY_VET) return [{ id: "find:pet", label: `Cambiar la batería del MiPudu · ${coinsText(POCKET_PET.fix)}` }];
    if (pet === "broken" && name === DATA_DOOR) return [{ id: "find:who", label: "¿Quién arregla un MiPudu?" }];
    if (name === "Chispita" && scooter === "broken") return [{ id: "find:fix", label: `Reparar el escúter · ${coinsText(SCOOTER.fix)}` }];
    if (name === "Aspa" && scooter === "ready" && !(sun && wind)) return [...(sun ? [] : [{ id: "find:sun", label: `Panel solar para el escúter · ${coinsText(SCOOTER.part)}` }]), ...(wind ? [] : [{ id: "find:wind", label: `Recolector de aire · ${coinsText(SCOOTER.part)}` }])];
    if (name === INFLATER) return duck === "broken" ? [{ id: "find:patch", label: `Parche para el patito · ${coinsText(DUCK.patch)}` }] : [];
    return [];
  }
  choose(id: string, npc: GameNpc) {
    const { g, finds } = this, say = (text: string) => g.talk.openScenarioDialogue(npc, npc.name, text, [...this.talkOptions(npc.name), { id: "close", label: "¡Gracias!" }]);
    if (id === "find:who") { g.talk.openScenarioDialogue(npc, npc.name, `Baterías hinchadas: ${BATTERY_VET}, dentro, en la sala de Nube Oscura. Llévelo plano y sin apretar. El mío se llamaba Gerente.`, [{ id: "close", label: "Voy con cuidado" }]); return; }
    const price = id === "find:pet" ? POCKET_PET.fix : id === "find:fix" ? SCOOTER.fix : id === "find:patch" ? DUCK.patch : SCOOTER.part;
    if (!g.coins.spend(price)) { say(`Son ${coinsText(price)} y llevas ${coinsText(g.coins.left)}. Te lo guardo.`); return; }
    audio.sfx("clear", 0.6); g.cheer = Math.max(g.cheer, 1);
    if (id === "find:fix") { finds.set({ scooter: "ready" }); say("Era un cable. Un cable. Anda un minuto y se recarga en medio. Está en tu mochila. En la Represa, Aspa sabe de baterías que no se acaban."); }
    else if (id === "find:pet") { finds.set({ pet: "ready" }); say("Batería nueva, y la vieja a su cubo con arena: hinchada, puede arder. Mira, ya parpadea. Va en tu mochila y pía cuando te necesita."); g.triumph.win({ title: "¡Tienes un MiPudu!", say: "Ábrelo desde la mochila o la pausa, estés donde estés." }); }
    else if (id === "find:patch") { finds.set({ duck: "ready", worn: true }); say("Listo, ni una burbuja. Al nadar se pone solo. Si te da vergüenza, se saca en la mochila. No debería darte."); }
    else {
      finds.set(id === "find:sun" ? { sun: true } : { wind: true });
      say(finds.endless ? "Sol arriba y viento de frente: ya no se descarga. Se guarda solo si te quedas quieto un ratito." : `Bien puesto. Falta ${finds.sun ? "el recolector de aire" : "el panel"}: con las dos piezas no se agota nunca.`);
    }
    g.report.emitHud();
  }

  // --- Andar
  /** Dice por qué no se puede, o null. */
  refuses(): string | null {
    const { g } = this;
    if (this.finds.scooter !== "ready") return "Todavía está roto.";
    if (this.battery.flat) return `Cargando: faltan ${this.battery.wait} s.`;
    if (g.level.wing || g.place !== g.home) return "Adentro se camina.";
    if (g.scenarioWaveActive || g.fires.length || g.duel) return "Con fuego cerca, a pie y con el extintor.";
    if (g.cares.bathing?.active) return "No flota. Ya lo probaron.";
    return null;
  }
  toggle() {
    const { g } = this;
    if (this.riding) { this.stow("Escúter guardado."); return; }
    const no = this.refuses();
    if (no) { g.callbacks.onToast(no, "info"); return; }
    g.seats.endLounge();
    this.riding = true; this.mount(); audio.sfx("click", 0.6);
    g.report.emitHud();
  }
  wear() { this.finds.set({ worn: !this.finds.worn }); this.g.report.emitHud(); }
  private stow(text: string) {
    this.riding = false;
    if (this.worn) this.worn.scooter.visible = false;
    audio.sfx("click", 0.5); this.g.callbacks.onToast(text, "info"); this.g.report.emitHud();
  }
  private mount() {
    if (this.worn) return;
    const { g } = this, make = (build: Shape) => { const mesh = bakeProp((group) => build(g.builder, group), !g.mobile, (item) => this.junk.push(item)); mesh.visible = false; return mesh; };
    this.worn = { scooter: make(buildScooter), duck: make(buildDuck) };
    g.actorsGroup.add(this.worn.scooter);
  }
  update(dt: number) {
    const { g } = this, lying = this.lying.find((l) => l.id === "kit"), box = this.lying.find((l) => l.id === "pet"), { player } = g, speed = Math.hypot(player.vx, player.vz);
    this.spin += dt;
    if (box) {
      // Pía entre la basura: se oye antes de verla.
      const heard = g.hearing(box.x, box.z, 13);
      if ((this.beep -= dt) <= 0) { this.beep = 3.4; if (heard > 0) { audio.chime(5, 0.35 * heard); audio.chime(7, 0.3 * heard, 0.12); g.marks.emitPopup("¡Pip!", box.x, 1, box.z, "", "info"); } }
      box.mesh.position.y = this.beep > 3 ? Math.abs(Math.sin(this.beep * 24)) * 0.06 : 0;
    }
    if (lying) { lying.mesh.rotation.y = this.spin * 1.8; lying.mesh.position.y = 0.18 + Math.sin(this.spin * 2.4) * 0.07; }
    const stop = this.battery.tick(dt, this.riding, speed > 0.4, this.finds.endless);
    if (stop === "empty") { this.stow(`Sin batería: a la mochila. Vuelve en ${SCOOTER.refill} segundos.`); return; }
    if (stop === "idle") { this.stow("Escúter guardado."); return; }
    if (this.riding && (g.fires.length || g.scenarioWaveActive || g.cares.bathing?.active || g.seats.lounge || g.camp?.active || g.level.wing)) this.stow("Escúter guardado: aquí se sigue a pie.");
  }
  /** Después de animar: quien viaja va encima, y el patito a la cintura. */
  place(dt: number) {
    const { g } = this, float = this.floating;
    if (float) this.mount();
    if (!this.worn) return;
    const { scooter, duck } = this.worn, { root, body } = g.rig;
    scooter.visible = this.riding && root.visible;
    duck.visible = float;
    if (float && duck.parent !== body) { body.add(duck); duck.position.set(0, 0.42, 0); }
    if (!float && duck.parent) duck.removeFromParent();
    if (!this.riding) return;
    const turn = Math.atan2(Math.sin(root.rotation.y - scooter.rotation.y), Math.cos(root.rotation.y - scooter.rotation.y));
    this.lean += (THREE.MathUtils.clamp(-turn * 2, -0.25, 0.25) - this.lean) * Math.min(1, dt * 8);
    scooter.position.copy(root.position); scooter.rotation.set(0, root.rotation.y, this.lean);
    root.position.y += 0.2;
  }
  clear() {
    for (const l of this.lying) l.mesh.removeFromParent();
    this.lying = []; this.riding = false;
    this.worn?.scooter.removeFromParent(); this.worn?.duck.removeFromParent(); this.worn = null;
    for (const item of this.junk) item.dispose();
    this.junk = [];
  }
}

import * as THREE from "three";
import type { ActivityHud } from "../rules/campActivities";
import { createHero, type HeroRig } from "../actors/hero";
import { animateRabbit, createRabbit, type CritterAction, type RabbitRig } from "../actors/npc";
import { LAND_LOOKS } from "../actors/rabbitCast";
import { BASE, BUSHES, type Kid, LEVELS, type News, SEEK, SeekRules, type Spot, SPOTS, YARD } from "./seekRules";
import { Arcade, type ArcadeHost, clamp, pick, plantTree, rand } from "./stage";

/** Escondidas en el patio: la pandilla se esconde de verdad y juega a ganar. */
const GANG = ["Gota", "Remojo", "Chubasco", "Pecas", "Charco", "Garbanzo"] as const;
const PLACE: Record<Spot["kind"], string> = {
  hay: "detrás de los fardos", barrels: "detrás de los barriles", tent: "detrás de la carpa", sheets: "detrás de las sábanas", kennel: "detrás de la casita", cart: "detrás de la carreta", rock: "detrás de la roca", pot: "detrás del macetón",
  logs: "detrás de la leña", crates: "detrás de los cajones", post: "detrás de un palo. ¡Un palo!", shed: "detrás del cobertizo", boat: "detrás del bote", stump: "detrás del tocón",
};
const TALK = {
  laugh: ["Ji, ji, ji…", "¡Shhh!", "No me río. Ji.", "¿Ya pasó?"],
  bolt: ["¡Ahora, ahora!", "¡Corre, corre, corre!", "¡La base está sola!"],
  safe: ["¡Un, dos, tres por mí!", "¡Salvado! ¡Lero, lero!", "¡Un, dos, tres por mí y por toda la pandilla!"],
  spot: ["¡Ay! ¡Me vio!", "¡No era yo!", "¡A la base!"],
  miss: ["¡Frío, frío!", "¡Ahí no hay nadie!", "Le gritó a una mata…"],
  cheat: ["¡Sin mirar! ¡Cuenta de nuevo!", "¡Eso es trampa! ¡Desde uno!"],
} as const;
const NUMBERS = ["Uno…", "Dos…", "Tres…", "Cuatro…", "Cinco…", "Seis…", "Siete…", "Ocho…", "Nueve…", "¡Diez!"];
/** Cielo, bruma, luz de arriba y sol de cada ronda: la tarde cae mientras se juega. */
const SKY = [["#bfe3ee", 1, 1], ["#d6e6d8", 1, 1], ["#f3dcae", 0.94, 0.95], ["#eba98a", 0.78, 0.7], ["#33456b", 0.5, 0.22]] as const;

interface Actor { rig: RabbitRig; cloak: THREE.Group; ha: THREE.Group; tall: number }

export class HideSeek extends Arcade {
  readonly id = "hide" as const;
  readonly keys = { KeyE: "listen", KeyF: "listen", KeyQ: "listen" };
  readonly padKeys = { y: "listen" } as const;
  readonly rules = new SeekRules();
  private hero: HeroRig;
  private stand: number;
  private actors: Actor[] = [];
  private pitch = -0.12;
  /** Cuánto se ha espiado mientras se cuenta. */
  private spied = 0;
  private pace = 0;
  private zoom = 1;
  private cheer = 0;
  private lights: Array<{ light: THREE.Light; full: number }> = [];
  private flies: THREE.InstancedMesh;
  private dim = { sky: new THREE.Color(SKY[0][0]), top: 1, sun: 1 };
  private eye = new THREE.Vector3();
  private matrix = new THREE.Matrix4();

  constructor(host: ArcadeHost) {
    super(host, SKY[0][0], [20, 50]);
    this.frame = { v: 52, h: 48 };
    this.shadeAt(0, 0, 14);
    this.yard();
    this.hero = createHero(host.mobile, host.heroId); this.keep(this.hero); this.hero.gear(false); this.hero.marker.visible = false; this.stand = this.hero.root.scale.y; this.scene.add(this.hero.root);
    GANG.forEach((name) => {
      const rig = createRabbit(host.mobile, { look: LAND_LOOKS[name] }); this.keep(rig); rig.root.scale.setScalar(0.84); rig.root.visible = false; this.scene.add(rig.root);
      // El disfraz: una mata con patas.
      const cloak = this.bake((g) => this.bush(g, 0, 0, 1.06)); cloak.visible = false;
      const ha = this.bake((g) => { for (const s of [-1, 1]) { const { builder: b } = host; b.sphere(g, s * 0.13, 0, 0, 0.05, "#ffd24a"); b.box(g, s * 0.13 + 0.045, 0.13, 0, 0.025, 0.26, 0.025, "#ffd24a"); } host.builder.box(g, 0.045, 0.25, 0, 0.29, 0.05, 0.03, "#ffd24a"); }); ha.visible = false;
      this.actors.push({ rig, cloak, ha, tall: rig.root.scale.y });
    });
    this.scene.traverse((o) => { if (o instanceof THREE.Light) this.lights.push({ light: o, full: o.intensity }); });
    this.flies = new THREE.InstancedMesh(this.keep(new THREE.SphereGeometry(0.035, 6, 5)), this.keep(new THREE.MeshBasicMaterial({ color: "#fff2a0", fog: false })), 26); this.flies.frustumCulled = false; this.flies.visible = false; this.scene.add(this.flies);
    this.hint = "Cuenta hasta diez, sin mirar.";
    this.look(1);
  }

  // ------------------------------------------------------------------ el patio
  private bush(g: THREE.Group, x: number, z: number, s: number) {
    const { builder: b } = this.host;
    for (const [dx, y, dz, r, c] of [[0, 0.38, 0, 0.42, "#5f8a45"], [0.32, 0.28, 0.1, 0.3, "#7ba352"], [-0.32, 0.3, 0.06, 0.32, "#6f9a4c"], [0.04, 0.62, -0.04, 0.28, "#8bb060"]] as const) b.sphere(g, x + dx * s, y * s, z + dz * s, r * s, c, 0.92);
    for (const [dx, y, dz] of [[0.2, 0.6, 0.24], [-0.24, 0.46, 0.3], [0.02, 0.36, 0.42]]) b.sphere(g, x + dx * s, y * s, z + dz * s, 0.05 * s, "#d9437a");
  }
  private yard() {
    const { builder: b } = this.host;
    this.bake((g) => {
      b.box(g, 0, -0.5, 0, 80, 1, 80, "#8fb35e");
      for (let i = 0; i < 46; i++) b.cylinder(g, rand(-YARD.x, YARD.x), 0.004 + i * 0.0008, rand(-YARD.z, YARD.z), rand(0.6, 1.9), 0.01, ["#9cc06a", "#84a855", "#a8c878"][i % 3]);
      // Tierra pisada alrededor de la base y senderos hacia el fondo.
      b.cylinder(g, BASE.x, 0.05, BASE.z, BASE.r + 0.35, 0.012, "#c9a878"); b.cylinder(g, BASE.x, 0.057, BASE.z, BASE.r, 0.012, "#dcbd8c");
      for (let i = 0; i < 11; i++) b.cylinder(g, Math.sin(i * 0.7) * 0.8 - 1.6, 0.05 + i * 0.0006, 6.4 - i * 1.5, 0.72, 0.012, i % 2 ? "#c9a878" : "#d3b283");
      for (let i = 0; i < 60; i++) { const x = rand(-YARD.x, YARD.x), z = rand(-YARD.z, YARD.z); if (i % 3) b.taper(g, x, 0.08, z, 0.035, 0.004, 0.2, "#6f9a4c", 5); else { b.cylinder(g, x, 0.07, z, 0.012, 0.14, "#6f9a4c"); b.sphere(g, x, 0.15, z, 0.045, pick(["#fff3ea", "#f7cf6b", "#c9a7e4", "#f08a8a"]), 0.7); } }
      // El árbol de contar, con su letrero.
      b.taper(g, BASE.x, 1.6, BASE.z, 0.62, 0.42, 3.4, "#7a5638", 10); for (let k = 0; k < 6; k++) { const a = k * 1.05; b.taper(g, BASE.x + Math.cos(a) * 0.6, 0.12, BASE.z + Math.sin(a) * 0.6, 0.2, 0.05, 0.4, "#6b4a30", 6); }
      for (const [dx, y, dz, r, c] of [[0, 4.6, 0, 1.9, "#5f8a45"], [1.4, 4, 0.5, 1.3, "#7ba352"], [-1.4, 4.1, 0.3, 1.35, "#6f9a4c"], [0.2, 5.6, -0.3, 1.3, "#8bb060"]] as const) b.sphere(g, BASE.x + dx, y, BASE.z + dz, r, c, 0.88);
      b.soft(g, BASE.x, 1.95, BASE.z - 0.56, 1.1, 0.42, 0.07, "#fff3d6", 0.04); b.hoop(g, BASE.x, 1.95, BASE.z - 0.61, 0.13, 0.03, "#d9483b"); b.sphere(g, BASE.x, 1.95, BASE.z - 0.61, 0.05, "#d9483b");
      SPOTS.forEach((s, i) => this.cover(g, s, i)); for (const [x, z] of BUSHES) this.bush(g, x, z, 1);
      // Cerca de tablas, casas del barrio y árboles detrás.
      for (const s of [-1, 1]) {
        for (let i = 0; i < 27; i++) b.soft(g, -YARD.x + i, 0.5, s * (YARD.z + 0.6), 0.2, 1 + (i % 3) * 0.06, 0.06, i % 2 ? "#f3e6cc" : "#e6d5b4", 0.02);
        for (let i = 0; i < 25; i++) b.soft(g, s * (YARD.x + 0.6), 0.5, -YARD.z + i, 0.06, 1 + (i % 3) * 0.06, 0.2, i % 2 ? "#f3e6cc" : "#e6d5b4", 0.02);
        for (const y of [0.3, 0.75]) { b.box(g, 0, y, s * (YARD.z + 0.66), YARD.x * 2 + 1, 0.08, 0.05, "#d3bf9a"); b.box(g, s * (YARD.x + 0.66), y, 0, 0.05, 0.08, YARD.z * 2 + 1, "#d3bf9a"); }
      }
      for (const [x, z, wall, roof] of [[-9, -17, "#f0d9b0", "#b5523c"], [0, -18, "#cfe0dc", "#5f7f9c"], [9.5, -17, "#f3c9b0", "#8a5f3d"]] as const) {
        b.box(g, x, 1.5, z, 5.4, 3, 3.4, wall); const top = b.taper(g, x, 3.7, z, 4.2, 0.4, 1.5, roof, 4); top.rotation.y = Math.PI / 4; top.scale.z *= 0.72;
        b.box(g, x, 0.95, z + 1.72, 0.95, 1.9, 0.06, "#7a5638"); for (const k of [-1, 1]) { b.box(g, x + k * 1.7, 1.75, z + 1.72, 1, 0.9, 0.06, "#fff8e8"); b.box(g, x + k * 1.7, 1.75, z + 1.76, 0.82, 0.72, 0.04, "#8fc0d0"); }
      }
      for (let i = 0; i < 40; i++) { const a = i * 0.157, r = 20 + (i % 4) * 2; plantTree(b, g, Math.cos(a) * r, 0, Math.sin(a) * r, 1.4 + (i % 3) * 0.35, i); }
      // Un volantín enredado y una pelota olvidada.
      b.sphere(g, -2.6, 0.2, 6.8, 0.2, "#e2543f"); b.hoop(g, -2.6, 0.2, 6.8, 0.2, 0.02, "#fff8e8"); const kite = b.box(g, BASE.x + 1.6, 4.9, BASE.z - 1.2, 0.6, 0.6, 0.03, "#5aa6d8"); kite.rotation.z = 0.6;
    });
  }
  private cover(g: THREE.Group, { x, z, w, d, h, kind }: Spot, i: number) {
    const { builder: b } = this.host;
    if (kind === "hay") { b.soft(g, x, h / 2, z, w, h, d, "#e3bd5c", 0.1); for (const k of [-0.3, 0.3]) b.box(g, x + k * w, h / 2, z, 0.05, h + 0.03, d + 0.03, "#a9744a"); for (let k = 0; k < 9; k++) b.box(g, x + rand(-w, w) * 0.5, h + 0.01, z + rand(-d, d) * 0.4, 0.2, 0.02, 0.02, "#f3d684"); }
    else if (kind === "barrels") for (const k of [-1, 1]) { b.cylinder(g, x + k * w * 0.25, h / 2, z, d / 2, h, k > 0 ? "#9a6a42" : "#a97a4e"); for (const y of [0.16, 0.5, 0.82]) b.hoop(g, x + k * w * 0.25, y, z, d / 2, 0.025, "#6d7378").rotation.x = Math.PI / 2; b.cylinder(g, x + k * w * 0.25, h, z, d / 2 - 0.05, 0.03, "#7a5638"); }
    else if (kind === "kennel") { b.soft(g, x, 0.38, z, w, 0.76, d, "#d9573f", 0.03); for (const k of [-1, 1]) { const r = b.box(g, x + k * w * 0.27, 0.88, z, w * 0.66, 0.07, d + 0.16, "#7a4a36"); r.rotation.z = -k * 0.52; } b.cylinder(g, x, 0.36, z - d / 2 - 0.01, 0.26, 0.04, "#3a2a22").rotation.x = Math.PI / 2; b.box(g, x, 0.15, z - d / 2 - 0.01, 0.52, 0.32, 0.04, "#3a2a22"); b.cylinder(g, x + 0.75, 0.05, z - 0.95, 0.17, 0.1, "#5aa6d8"); }
    else if (kind === "cart") { b.soft(g, x, 0.55, z, w, 0.42, d, "#b98350", 0.03); for (const k of [-1, 1]) { b.hoop(g, x + k * w * 0.28, 0.34, z - d / 2 - 0.05, 0.31, 0.045, "#7a5638"); b.hoop(g, x + k * w * 0.28, 0.34, z + d / 2 + 0.05, 0.31, 0.045, "#7a5638"); } for (let k = 0; k < 7; k++) b.sphere(g, x - 0.72 + (k % 4) * 0.46, 0.83, z + (k > 3 ? 0.24 : -0.2), 0.2, ["#ef8a33", "#d9483b", "#8bb060"][k % 3], 0.9); }
    else if (kind === "sheets") { for (const k of [-1, 1]) b.cylinder(g, x + k * w / 2, 0.95, z, 0.05, 1.9, "#7a5638"); b.box(g, x, 1.8, z, w, 0.02, 0.02, "#fff8e8"); ["#fff8f0", "#f4c6cf", "#bfe0ee"].forEach((c, k) => { b.soft(g, x - w / 3 + k * w / 3, 1, z, w / 3 - 0.05, 1.6, 0.05, c, 0.02); for (const s of [-1, 1]) b.box(g, x - w / 3 + k * w / 3 + s * 0.3, 1.8, z, 0.04, 0.12, 0.07, "#d9a62f"); }); }
    else if (kind === "tent") { const t = b.taper(g, x, h / 2, z, w * 0.72, 0.05, h, "#e2743d", 4); t.rotation.y = Math.PI / 4; const door = b.taper(g, x, 0.5, z + d * 0.42, 0.45, 0.03, 1, "#4a3324", 3); door.scale.z *= 0.35; b.sphere(g, x, h, z, 0.07, "#ffd24a"); }
    else if (kind === "rock") { b.sphere(g, x, 0.42, z, 0.86, "#8f959c", 0.78); b.sphere(g, x + 0.42, 0.34, z + 0.3, 0.5, "#a3a9af", 0.8); b.sphere(g, x - 0.4, 0.7, z - 0.12, 0.48, "#9aa0a6", 0.85); b.sphere(g, x - 0.1, 0.98, z, 0.34, "#7ba352", 0.36); }
    else if (kind === "post") { b.box(g, x, h / 2, z, 0.12, h, 0.12, "#7a5638"); b.soft(g, x, h + 0.06, z, 0.34, 0.26, 0.26, "#d9483b", 0.05); b.box(g, x + 0.2, h + 0.16, z, 0.03, 0.22, 0.04, "#ffd24a"); }
    else if (kind === "logs") for (let k = 0; k < 7; k++) { const row = k < 4 ? 0 : 1; const [lz, ly] = [z - d / 2 + 0.16 + (row ? k - 4 + 0.5 : k) * 0.24, 0.2 + row * 0.34]; b.cylinder(g, x, ly, lz, 0.19, w, k % 2 ? "#8a6040" : "#7a5638").rotation.z = Math.PI / 2; for (const s of [-1, 1]) b.cylinder(g, x + s * w / 2, ly, lz, 0.14, 0.02, "#e3c08c").rotation.z = Math.PI / 2; if (k === 6) { const top = b.cylinder(g, x, 0.8, z, 0.18, w * 0.94, "#94694a"); top.rotation.z = Math.PI / 2; } }
    else if (kind === "crates") { for (const [dx, y, dz, s] of [[-0.34, 0.36, 0.1, 0.72], [0.4, 0.36, -0.2, 0.72], [0, 1, 0, 0.62]]) { b.soft(g, x + dx, y, z + dz, s, s * 0.92, s, "#c99a5e", 0.03); for (const k of [-1, 1]) b.box(g, x + dx, y + k * s * 0.3, z + dz, s + 0.03, 0.09, s + 0.03, "#a9744a"); } }
    else if (kind === "pot") { b.taper(g, x, 0.36, z, 0.42, 0.62, 0.72, "#c0563f", 14); b.hoop(g, x, 0.72, z, 0.6, 0.07, "#a8472f").rotation.x = Math.PI / 2; b.sphere(g, x, 0.95, z, 0.56, "#6f9a4c", 0.7); for (let k = 0; k < 6; k++) b.sphere(g, x + Math.cos(k * 1.05) * 0.4, 1.14, z + Math.sin(k * 1.05) * 0.4, 0.1, k % 2 ? "#f4a6b8" : "#fff3ea"); }
    else if (kind === "boat") { b.soft(g, x, 0.42, z, w, 0.56, d, "#3f8f86", 0.24); b.soft(g, x, 0.72, z, w * 0.96, 0.08, d * 0.92, "#fff3d6", 0.03); b.soft(g, x, 0.75, z, w * 0.8, 0.06, d * 0.66, "#7a5638", 0.02); for (const k of [-0.24, 0.24]) b.box(g, x + k * w, 0.8, z, 0.24, 0.05, d * 0.8, "#c99a5e"); }
    else if (kind === "shed") { b.soft(g, x, 0.85, z, w, 1.7, d, "#a9744a", 0.03); for (let k = 0; k < 6; k++) b.box(g, x - w / 2 + 0.2 + k * 0.42, 0.85, z + d / 2 + 0.01, 0.03, 1.66, 0.02, "#8a5f3d"); const r = b.box(g, x, 1.88, z, w + 0.4, 0.1, d + 0.4, "#5f7f9c"); r.rotation.x = 0.12; b.box(g, x + 0.4, 0.75, z + d / 2 + 0.03, 0.8, 1.4, 0.05, "#7a5638"); b.sphere(g, x + 0.12, 0.75, z + d / 2 + 0.08, 0.05, "#ffd24a"); }
    else { b.taper(g, x, h / 2, z, w / 2 + 0.08, w / 2 - 0.08, h, "#7a5638", 12); b.cylinder(g, x, h, z, w / 2 - 0.1, 0.03, "#e3c08c"); b.hoop(g, x, h + 0.01, z, 0.4, 0.02, "#c99a5e").rotation.x = Math.PI / 2; b.hoop(g, x, h + 0.01, z, 0.2, 0.02, "#c99a5e").rotation.x = Math.PI / 2; b.sphere(g, x + 0.6, 0.12, z + 0.72, 0.13, "#d9483b", 0.6); }
    if (i % 2) for (const s of [-1, 1]) b.taper(g, x + s * (w / 2 + 0.12), 0.1, z + d * 0.4, 0.06, 0.004, 0.26, "#6f9a4c", 5);
  }

  // ------------------------------------------------------------------ mandos
  protected aim() { return this.rules.phase === "seek" ? { x: 0.5, y: 0.5 } : null; }
  protected meter(): ActivityHud["meter"] { const { rules } = this; return rules.phase === "count" ? { value: rules.counted / SEEK.count, from: 0, to: 0, label: "Contando" } : { value: Math.max(0, rules.left / rules.level.seconds), from: 0, to: 0, label: "Hora de la once" }; }
  protected stats() { const { rules } = this; return [{ label: "Ronda", value: `${rules.round}/${LEVELS.length}` }, { label: "Faltan", value: String(rules.missing) }, { label: "Se salvaron", value: `${rules.saved}/${SEEK.lives}` }, { label: "Puntos", value: String(rules.score) }]; }
  hud(): ActivityHud {
    const base = super.hud(), { rules } = this;
    if (this.over) return { ...base, dual: false };
    return { ...base, dual: true, pad: [
      { id: "shout", icon: "cry", label: "¡Te vi!", at: "s", key: "␣", rest: rules.me.blush / SEEK.blush },
      { id: "listen", icon: "hand", label: "Aguzar el oído", at: "e", key: "E", rest: rules.ear / SEEK.ear },
    ] };
  }
  choose(id: string) {
    if (this.over) return;
    if (id === "listen") { if (this.rules.phase === "seek" && !this.rules.ear) this.host.sfx("click", 0.4); this.tellAll(this.rules.listen()); return; }
    if (id !== "shout" || this.rules.phase !== "seek") return;
    this.tellAll(this.rules.shout());
  }

  protected play(dt: number) {
    const { input, rules } = this, { me } = rules;
    if (!this.over) {
      const [dx, dy] = [input.drag.x * 2.9 + input.look.x * dt * 2.6, input.drag.y * 1.7 + input.look.y * dt * 1.5];
      if (rules.phase === "count") { this.spied += dx; if (Math.abs(this.spied) > 0.9) { this.spied = 0; this.tellAll(rules.cheat()); } this.spied *= Math.max(0, 1 - dt * 1.4); }
      else { me.yaw -= dx; this.pitch = clamp(this.pitch - dy, -0.5, 0.35); }
      const v = rules.walk(dt, input.move.x, input.move.y); this.pace += (v - this.pace) * Math.min(1, dt * 10);
      if (input.pressed && !input.at) this.choose("shout");
      this.tellAll(rules.update(dt));
    }
    this.cheer = Math.max(0, this.cheer - dt);
    this.daylight(dt); this.pose(dt); this.look(dt);
  }
  /** Lo que ocurrió, con su voz, su sonido y su gesto. */
  private tellAll(news: News[]) {
    const { host, rules } = this;
    for (const { kind, kid, n } of news) {
      const name = kid ? GANG[kid.id] : "", at = kid ?? rules.me;
      if (kind === "count") { this.note(NUMBERS[Math.min(9, n! - 1)] ?? "", true, 0.6); host.sfx("click", 0.35); if (n! % 4 === 2) this.tell(GANG[n! % rules.kids.length], pick(["¡Ese es mi escondite!", "¡Córrete!", "Ji, ji…", "¡Rápido, rápido!"])); }
      if (kind === "round") { this.note(`¡Listos o no, allá voy! ${rules.level.name}`, true, 2); host.bell(); this.hint = rules.round === 1 ? "Al ver a alguien: ¡Te vi!, y corre a la base." : null; }
      if (kind === "cheat") { host.sfx("thud", 0.4); this.tell(name, pick(TALK.cheat)); }
      if (kind === "laugh") { host.nature("chirp", 0.35); this.burst(at.x, 1.25, at.z, ["#ffe08a", "#fff3c4"], 5, 0.8, 0.04, 1); if (Math.random() < 0.4) this.tell(name, pick(TALK.laugh)); }
      if (kind === "peek") host.nature("flutter", 0.16);
      if (kind === "bolt") { host.nature("flutter", 0.6); this.tell(name, pick(TALK.bolt)); host.buzz(20); }
      if (kind === "miss") { host.sfx("thud", 0.35); this.note("No hay nadie…", false, 1); if (kid) this.tell(name, pick(TALK.miss)); }
      if (kind === "spot") { host.sfx("hit", 0.5); host.buzz(14); this.burst(at.x, 1.1, at.z, ["#ffd24a", "#fff3ea"], 10, 1.8, 0.05); this.note(`¡Te vi, ${name}! ¡A la base!`, true, 1.6); this.tell(name, kid!.trait === "disfrazada" ? "¡Pero si soy una mata!" : pick(TALK.spot)); }
      if (kind === "caught") { this.cheer = 1.4; host.sfx("rescue", 0.5); host.bell(); host.buzz([12, 30, 20]); this.burst(BASE.x, 1.6, BASE.z - 0.8, ["#ffd24a", "#8fc0e0", "#f08a8a"], 16, 2); this.note(`¡Un, dos, tres por ${name}, ${kid!.trait === "disfrazada" ? "que era una mata" : kid!.since >= 0 && this.where.get(kid!.id) || "a la carrera"}!`, true, 2.2); }
      if (kind === "safe") { host.sfx("thud", 0.45); host.buzz(45); this.tell(name, pick(TALK.safe)); this.note(`${name} se salvó`, false, 1.6); }
      if (kind === "over") { const best = host.keep(this.id, rules.score); this.finish(`${rules.won ? "¡A tomar once! Encontraste a toda la pandilla que pudiste." : "Se te salvó media pandilla: ahora cuenta otro."} ${rules.score} puntos.${best ? " ¡Tu mejor marca!" : ""}`, rules.score >= 15); }
    }
    for (const k of rules.kids) if (k.spot >= 0 && k.state === "hide") this.where.set(k.id, PLACE[SPOTS[k.spot].kind]);
  }
  private where = new Map<number, string>();

  // ------------------------------------------------------------------ dibujo
  private daylight(dt: number) {
    const [sky, top, sun] = SKY[Math.min(this.rules.round, SKY.length) - 1], k = Math.min(1, dt * 0.8), { dim } = this;
    dim.sky.lerp(new THREE.Color(sky), k); dim.top += (top - dim.top) * k; dim.sun += (sun - dim.sun) * k;
    (this.scene.background as THREE.Color).copy(dim.sky); this.scene.fog!.color.copy(dim.sky);
    for (const { light, full } of this.lights) light.intensity = full * (light instanceof THREE.DirectionalLight ? dim.sun : dim.top);
    if ((this.flies.visible = this.rules.round >= 5)) {
      for (let i = 0; i < 26; i++) { const t = this.time * 0.5 + i * 2.4, s = 0.6 + Math.max(0, Math.sin(this.time * 3 + i * 1.7)); this.matrix.makeScale(s, s, s).setPosition(Math.sin(t * 0.7 + i) * 11, 0.8 + Math.sin(t * 1.3) * 0.5 + (i % 4) * 0.35, Math.cos(t * 0.5 + i * 3) * 10); this.flies.setMatrixAt(i, this.matrix); }
      this.flies.instanceMatrix.needsUpdate = true;
    }
  }
  private pose(dt: number) {
    const { rules, hero, time } = this, { me } = rules, counting = rules.phase === "count" && !this.over;
    hero.root.position.set(me.x, 0, me.z); hero.root.rotation.y = me.yaw + Math.PI;
    if (counting) hero.root.position.z = BASE.z - 0.92;
    hero.animate({ speed: Math.min(1, this.pace / 3.6), pace: this.pace, spraying: false, heat: false, cheer: this.cheer > 0 || this.over && rules.won, blocked: false, dancing: false } as Parameters<HeroRig["animate"]>[0], time, dt);
    // Contando, los ojos tapados contra el tronco.
    if (counting) { hero.arm.rotation.set(-2.25, 0, 0.42); hero.armL.rotation.set(-2.25, 0, -0.42); }
    this.actors.forEach((actor, i) => {
      const kid: Kid | undefined = rules.kids[i], { rig, cloak, ha } = actor; rig.root.visible = !!kid; ha.visible = false; cloak.visible = false; if (!kid) return;
      const done = kid.state === "caught" || kid.state === "safe";
      // Quien ya terminó espera junto a la base, mirando el patio.
      const wx = BASE.x + (i % 2 ? 1 : -1) * (1.3 + Math.floor(i / 2) * 0.75), wz = BASE.z + 0.2;
      let walk = kid.walk;
      if (done) { const far = Math.hypot(wx - kid.x, wz - kid.z); if (far > 0.08) { const s = Math.min(far, dt * 2.6); kid.facing = Math.atan2(wx - kid.x, wz - kid.z); kid.x += (wx - kid.x) / far * s; kid.z += (wz - kid.z) / far * s; walk = 2.6; } else { kid.facing = Math.PI; walk = 0; } kid.crouch = 0; }
      const mood: CritterAction | undefined = kid.state === "safe" ? "cheer" : kid.startle > 0 && kid.state === "dash" ? "heat" : done && kid.since < 3 ? undefined : done ? "dance" : undefined;
      animateRabbit(rig, "walk", kid.state === "dash" && kid.seen, walk, time + i, dt, mood);
      const giggle = kid.laugh > 0 ? Math.sin(time * 26) * 0.03 : 0;
      rig.root.position.set(kid.x, 0, kid.z); rig.root.rotation.y = kid.facing; const wide = actor.tall;
      rig.root.scale.set(wide, wide * (1 - kid.crouch * 0.42 + giggle), wide);
      // La despistada se tapa los ojos: si no ve, no la ven.
      if (kid.state === "hide" && kid.trait === "despistada") { rig.armR.rotation.set(-2.3, 0, 0.36); rig.armL.rotation.set(-2.3, 0, -0.36); }
      if (kid.trait === "disfrazada" && !done && rules.phase !== "count") {
        cloak.visible = true; const running = kid.state === "dash"; cloak.position.set(kid.x, running ? 0.42 + Math.abs(Math.sin(time * 13)) * 0.08 : walk > 0.1 ? 0.13 : 0, kid.z); cloak.rotation.set(0, i, giggle * 2 + (walk > 0.1 ? Math.sin(time * 11) * 0.08 : 0)); rig.root.scale.y = wide * (running ? 0.8 : 0.5);
      }
      if (kid.laugh > 0 && !done) { ha.visible = true; ha.position.set(kid.x + Math.sin(time * 5) * 0.1, 1.5 + (1 - kid.laugh) * 0.5, kid.z); ha.quaternion.copy(this.camera.quaternion); }
    });
  }
  /** Sobre el hombro; al contar, pegada al árbol. */
  private look(dt: number) {
    const { me, phase } = this.rules, close = phase === "count" && !this.over;
    this.zoom += ((close ? 1 : 0) - this.zoom) * Math.min(1, dt * 5);
    const k = 1 - this.zoom, yaw = close ? Math.PI + this.spied * 0.5 : me.yaw, pitch = close ? 0.02 : this.pitch, [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    const back = 1.7 + k * 1.9, x = me.x + sin * back * Math.cos(pitch) + cos * 0.5, z = me.z + cos * back * Math.cos(pitch) - sin * 0.5;
    this.eye.set(clamp(x, -YARD.x - 0.4, YARD.x + 0.4), Math.max(0.5, 1.25 + k * 0.75 - Math.sin(pitch) * back), clamp(z, -YARD.z - 0.4, YARD.z + 0.4));
    if (close) this.camera.position.copy(this.eye); else this.camera.position.lerp(this.eye, Math.min(1, dt * 16));
    this.camera.lookAt(this.camera.position.x - sin * Math.cos(pitch), this.camera.position.y + Math.sin(pitch) - (close ? 0.05 : 0.14), this.camera.position.z - cos * Math.cos(pitch));
    this.hero.root.scale.y = this.stand;
  }
}

import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { SpawnPoint } from "../world/levelTypes";
import { mergeSolid } from "../render/mergeSolid";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import { BASE_LOOK, COATS, type RabbitLook } from "../actors/rabbitCast";
import { CLOUD_LOOK } from "./damCast";
import { DOWNTOWN_FURNITURE } from "./downtownFurniture";

/**
 * El desafío de la Reserva: los focos nacen de uno en uno, cada vez más
 * seguidos. Entre medio hay animales que sacar, gente que calmar y empleados
 * de Nube Oscura con bidones que conviene mojar. Con nueve focos, se pierde.
 */
export const BLAZE = { limit: 9, span: 200, first: 9, last: 3.4, guests: 11 } as const;
export interface TrialPlan { name: string; /** Lo que se dice al empezar. */ call: string; /** Con tantos focos, se acabó. */ limit: number; span: number; first: number; last: number; guests: number; /** Vienen empleados de Nube Oscura con bidones. */ set: boolean }
/** Los tres desafíos, de menos a más: chispas sueltas, viento y el incendio que alguien provoca. */
export const TRIALS: readonly TrialPlan[] = [
  { name: "Chispas", call: "Agua lista. Un minuto de chispas: que nunca haya cinco focos.", limit: 5, span: 60, first: 10, last: 7, guests: 24, set: false },
  { name: "Viento puelche", call: "Se levantó el puelche. Dos minutos: que nunca haya siete focos.", limit: 7, span: 115, first: 9, last: 4.8, guests: 16, set: false },
  { name: "El gran incendio", call: "Esto no es el viento: Nube Oscura quiere el terreno vacío. Moja los bidones y que nunca haya nueve focos.", ...BLAZE, set: true },
];
/** Segundos hasta el foco siguiente, según lo que se lleva jugado. */
export const pace = (time: number, plan: Pick<TrialPlan, "first" | "last" | "span"> = BLAZE) => plan.first + (plan.last - plan.first) * Math.min(1, time / plan.span) ** 0.8;

/** «Reserva en apuros»: no se gana. Los focos llegan cada vez más seguidos, hasta que no alcanzan las patas. */
export const DOOM = { first: 7, last: 0.9, span: 210, guests: 7, points: { animal: 250, person: 250, worker: 350 } } as const;
export const doomPace = (time: number) => DOOM.first + (DOOM.last - DOOM.first) * Math.min(1, time / DOOM.span) ** 0.7;

type Role = "animal" | "person" | "worker";
interface Guest { role: Role; name: string; x: number; z: number; age: number; rig: RabbitRig; extra: THREE.Object3D | null; gone: number; line: number }
const ANIMALS: ReadonlyArray<readonly [string, Partial<RabbitLook>, number]> = [
  ["pudú asustado", { species: "mara", ...COATS.mara, eyes: "wide", brows: -1 }, 0.66], ["monito del monte", { species: "monito", ...COATS.monito, eyes: "wide" }, 0.5],
  ["zorro culpeo", { species: "fox", ...COATS.culpeo, eyes: "wide" }, 0.68], ["güiña", { species: "cat", ...COATS.guina, eyes: "wide" }, 0.6],
];
const PEOPLE: ReadonlyArray<Partial<RabbitLook>> = [
  { outfit: "tropic", cloth: "#5fb8cf", trim: "#fff6e4", head: "straw", headColor: "#e3c078", gear: ["camera"], eyes: "wide" },
  { species: "goat", fur: "#e6dccb", light: "#fffaf0", mark: "#b3a084", outfit: "vest", cloth: "#c9573f", head: "beanie", headColor: "#3f8f86", eyes: "wide" },
  { species: "mouse", ears: "mouse", fur: "#d8b48a", light: "#fff4e0", mark: "#a5784c", outfit: "stripes", cloth: "#e8709a", eyes: "wide", height: 0.86 },
];
const SHOUT: Record<Role, readonly string[]> = {
  animal: ["!", "!!", "…"],
  person: ["¿Por dónde se sale? ¡Todo es árbol!", "¡Se me olvidó cómo se respira!", "¡Dejé la carpa! ¡Y a mi cuñado!"],
  worker: ["Un poquito de bencina por aquí…", "«Limpieza de terreno», dice la orden.", "Nadie me vio. ¿Verdad, árbol?"],
};
const DONE: Record<Role, readonly [string, string, number]> = {
  animal: ["+20", "¡A salvo!", 20], person: ["+20", "¡Respira, ya sale!", 20], worker: ["+40", "¡Bidón mojado!", 40],
};

export interface BlazeHost {
  group: THREE.Group; builder: Builder; mobile: boolean;
  player: { x: number; z: number };
  spawns: () => readonly SpawnPoint[];
  burning: (id: string) => boolean;
  fires: () => number;
  ignite: (spawn: SpawnPoint) => void;
  free: (x: number, z: number) => { x: number; z: number } | null;
  sign: (i: number, text: string | null, x: number, y: number, z: number) => void;
  toast: (text: string, kind: "good" | "fire" | "info") => void;
  reward: (text: string, note: string, x: number, z: number, points: number) => void;
  sound: (name: "pickup" | "clear" | "thud" | "splash" | "spread" | "sizzle", volume?: number) => void;
  puff: (x: number, y: number, z: number, color: number, size: number) => void;
  lose: () => void;
  win: (saved: number, points: number) => void;
}

export class Blaze {
  time = 0;
  saved = 0;
  points = 0;
  over = false;
  private next = 3;
  private call = 12;
  private turn = 0;
  private guests: Guest[] = [];
  private material = new THREE.MeshLambertMaterial({ vertexColors: true });
  private warned = 0;
  constructor(private host: BlazeHost, private random: () => number = Math.random, private endless = false, private plan: TrialPlan = TRIALS[2]) {}

  get tracker() {
    if (this.endless) return `Aguanta ${Math.floor(this.time / 60)}:${String(Math.floor(this.time % 60)).padStart(2, "0")} · Focos ${this.host.fires()} de ${this.plan.limit} · A salvo ${this.saved}`;
    const left = Math.max(0, this.plan.span - this.time), fires = this.host.fires();
    return left > 0 ? `Focos: ${fires} de ${this.plan.limit}. Resiste ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, "0")}` : `¡Ya no nacen más! Quedan ${fires}.`;
  }
  /** Lo más urgente que no es fuego. */
  get beacon() { const g = this.guests.find((q) => !q.gone && q.role === "worker") ?? this.guests.find((q) => !q.gone); return g ? { x: g.x, z: g.z } : null; }

  options() {
    const { player } = this.host;
    return this.guests.filter((g) => !g.gone && Math.hypot(g.x - player.x, g.z - player.z) < 2).map((g) => ({
      id: `blaze-${g.name}`, x: g.x, z: g.z, name: g.role === "worker" ? "Mojar" : g.role === "animal" ? "Rescatar" : "Calmar",
      label: g.role === "worker" ? "Mojar el bidón con agua" : g.role === "animal" ? `Sacar al ${g.name}`.replace("al güiña", "a la güiña") : "Calmar y mostrar la salida",
      run: () => this.help(g),
    }));
  }
  private help(g: Guest) {
    if (g.gone) return;
    g.gone = 0.01;
    const [, note, base] = DONE[g.role], points = this.endless ? DOOM.points[g.role] : base, text = `+${points}`;
    this.saved++; this.points += points;
    this.host.reward(text, note, g.x, g.z, points);
    this.host.sound(g.role === "worker" ? "splash" : "pickup", 0.7);
    if (g.role === "worker") { this.host.toast("Bidón inservible. «Qué pena más grande», dice, y se va silbando.", "good"); for (let i = 0; i < 8; i++) this.host.puff(g.x, 0.5, g.z, 0xbfe6f4, 0.3); }
  }

  /** Falso cuando el desafío terminó. */
  update(dt: number, t: number): boolean {
    if (this.over) return false;
    const { host, random, plan } = this;
    this.time += dt;
    const fires = host.fires();
    if (fires >= plan.limit) { this.over = true; host.lose(); return false; }
    if (!this.endless && this.time >= plan.span && fires === 0) { this.over = true; host.win(this.saved, this.points); return false; }
    const tight = plan.limit - 3;
    if (fires >= tight && this.warned < fires) host.toast(fires >= plan.limit - 1 ? `¡${fires} focos! ¡Uno más y se pierde!` : `${fires} focos. Con ${plan.limit} no hay brigada que alcance.`, "fire");
    this.warned = fires < tight ? 0 : fires;
    if ((this.endless || this.time < plan.span) && (this.next -= dt) <= 0) { this.next = this.endless ? doomPace(this.time) : pace(this.time, plan); this.spark(host.player, 8); }
    if ((this.endless || this.time < plan.span - 15) && (this.call -= dt) <= 0) { this.call = this.endless ? DOOM.guests : plan.guests + random() * 5; if (this.guests.length < 3) this.invite(); }
    this.guests = this.guests.filter((g, i) => this.live(g, i, dt, t));
    return true;
  }
  /** Prende las ramas libres más a mano: lejos de quien juega, pero no en la otra punta. */
  private spark(at: { x: number; z: number }, away: number) {
    const { host } = this;
    const free = host.spawns().filter((s) => s.fireType === "A" && !host.burning(s.furnitureId)).map((s) => ({ s, d: Math.hypot(s.x - at.x, s.z - at.z) })).filter(({ d }) => d >= away).sort((a, b) => a.d - b.d).slice(0, 6);
    if (!free.length) return;
    host.ignite(free[Math.floor(this.random() * free.length)].s);
    host.sound("spread", 0.5);
  }
  private invite() {
    const { host, random } = this;
    const roles = this.plan.set ? ["person", "worker", "animal"] as const : ["person", "animal"] as const, role = roles[this.turn++ % roles.length];
    const near = host.spawns().filter((s) => s.fireType === "A").map((s) => ({ s, d: Math.hypot(s.x - host.player.x, s.z - host.player.z) })).filter(({ d }) => d > 6 && d < 22);
    if (!near.length) return;
    const { s } = near[Math.floor(random() * near.length)], at = host.free(s.x + 1.8, s.z + 1.4);
    if (!at || this.guests.some((g) => Math.hypot(g.x - at.x, g.z - at.z) < 3)) return;
    const animal = ANIMALS[Math.floor(random() * ANIMALS.length)];
    const part = role === "animal" ? animal[1] : role === "worker" ? CLOUD_LOOK : PEOPLE[Math.floor(random() * PEOPLE.length)];
    const rig = createRabbit(host.mobile, { look: { ...BASE_LOOK, ...part } });
    rig.root.scale.setScalar(role === "animal" ? animal[2] : 0.95);
    rig.root.position.set(at.x, 0, at.z);
    host.group.add(rig.root);
    this.guests.push({ role, name: role === "animal" ? animal[0] : `${role}${this.turn}`, ...at, age: 0, rig, extra: role === "worker" ? this.barrel(at) : null, gone: 0, line: Math.floor(random() * 3) });
  }
  private barrel(at: { x: number; z: number }) {
    const raw = new THREE.Group(), { builder: b } = this.host;
    b.cylinder(raw, 0, 0.26, 0, 0.18, 0.5, "#c23a2c"); b.cylinder(raw, 0, 0.26, 0, 0.186, 0.12, "#f2c14e"); b.cylinder(raw, 0.06, 0.54, 0, 0.04, 0.08, "#33343a");
    const mesh = solid(raw, this.material, !this.host.mobile);
    mesh.position.set(at.x + 0.6, 0, at.z + 0.2);
    this.host.group.add(mesh);
    return mesh;
  }
  private live(g: Guest, i: number, dt: number, t: number): boolean {
    const { host } = this, { player } = host;
    g.age += dt;
    const { root } = g.rig;
    if (g.gone) {
      g.gone += dt;
      // Se va al trote hacia el paradero, y se encoge al perderse de vista.
      root.position.z += dt * 3.4; root.rotation.y = 0;
      animateRabbit(g.rig, "walk", false, 1.4, t, dt);
      root.scale.multiplyScalar(g.gone > 1.4 ? Math.max(0.5, 1 - dt * 4) : 1);
      host.sign(i, null, 0, 0, 0);
      if (g.gone > 2.2) { this.drop(g, i); return false; }
      return true;
    }
    const patience = g.role === "worker" ? 26 : 40;
    root.rotation.y = g.role === "worker" ? t * 0.6 : Math.atan2(player.x - g.x, player.z - g.z);
    animateRabbit(g.rig, "safe", g.role !== "worker", 0, t, dt);
    if (g.role !== "worker") root.position.x = g.x + Math.sin(t * 26) * 0.025;
    const close = Math.hypot(player.x - g.x, player.z - g.z) < 15;
    host.sign(i, close ? g.role === "animal" ? "!" : g.age % 8 < 4 ? SHOUT[g.role][g.line] : g.role === "worker" ? "…" : "!!" : null, g.x, 1.4 * root.scale.y, g.z);
    if (g.age < patience) return true;
    if (g.role === "worker") { host.toast("¡Volcaron un bidón! Dos focos de golpe.", "fire"); this.spark(g, 0); this.spark(g, 0); }
    // Quien espera de más encuentra la salida por su cuenta: aquí nadie sale herido.
    g.gone = 0.01;
    return true;
  }
  private drop(g: Guest, i: number) {
    this.host.sign(i, null, 0, 0, 0);
    g.rig.root.removeFromParent(); g.rig.dispose();
    if (g.extra) { g.extra.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); g.extra.removeFromParent(); }
  }
  dispose() { this.guests.forEach((g, i) => this.drop(g, i)); this.guests = []; for (let i = 0; i < 4; i++) this.host.sign(i, null, 0, 0, 0); this.material.dispose(); }
}

function solid(raw: THREE.Object3D, material: THREE.Material, shadow: boolean): THREE.Group {
  raw.updateMatrixWorld(true);
  const parts: THREE.Mesh[] = []; raw.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
  const group = new THREE.Group(), geometry = mergeSolid(parts);
  if (geometry) { const mesh = new THREE.Mesh(geometry, material); mesh.castShadow = shadow; group.add(mesh); }
  return group;
}
const CREW = (cloth: string, helmet: readonly [string, string]): Partial<RabbitLook> => ({ outfit: "turnout", cloth, trim: "#f2d43f", helmet });
type Extra = Pick<BlazeHost, "group" | "builder" | "mobile" | "player" | "puff">;

/**
 * Quien acude cuando el bosque ya no se puede salvar: los carros de la 19 y la
 * 33, y su gente entrando y saliendo del humo. Sirve en la retirada y después,
 * mientras la Reserva está cerrada. Con `plant`, son voluntarios replantando.
 */
export class Brigade {
  private trucks: THREE.Group[] = [];
  private rigs: Array<{ rig: RabbitRig; seed: number }> = [];
  private sprouts: THREE.Group[] = [];
  private material = new THREE.MeshLambertMaterial({ vertexColors: true });
  time = 0;
  private acc = 0;
  constructor(private host: Extra, private mode: "arrive" | "hold" | "plant") {
    const { builder, group, mobile } = host;
    if (mode !== "plant") for (const variant of [0, 1]) {
      const raw = new THREE.Group();
      DOWNTOWN_FURNITURE.firetruck!(builder, raw, { id: `carro-${variant}`, kind: "firetruck", x: 0, z: 0, w: 4.4, d: 1.9, h: 2, rot: 0, room: 0, burnable: false, variant });
      const truck = solid(raw, this.material, !mobile);
      truck.rotation.y = variant ? Math.PI : 0;
      group.add(truck); this.trucks.push(truck);
    }
    const looks: Partial<RabbitLook>[] = mode === "plant"
      ? [{ ...COATS.coipo, species: "beaver", outfit: "overalls", cloth: "#5f8a45", head: "straw", headColor: "#e3c078" }, { fur: "#f4eee3", outfit: "vest", cloth: "#c9573f", head: "bandana", headColor: "#f2c14e" }, { ...COATS.guina, species: "cat", outfit: "sweater", cloth: "#4f86b8" }, { species: "goat", fur: "#e6dccb", outfit: "apron", cloth: "#7fae55", head: "flower", headColor: "#e8536a" }, { species: "koala", fur: "#a7a3b4", outfit: "overalls", cloth: "#a8743c" }, { ...COATS.culpeo, species: "fox", outfit: "vest", cloth: "#5f8a45" }]
      : [CREW("#c0463a", ["#d9402f", "#f2c14e"]), CREW("#c0463a", ["#d9402f", "#f2c14e"]), CREW("#2f5a44", ["#2f9460", "#f2d43f"]), CREW("#2f5a44", ["#2f9460", "#f2d43f"])];
    looks.forEach((part, i) => {
      const rig = createRabbit(mobile, { look: { ...BASE_LOOK, ...part } });
      rig.root.scale.setScalar(0.95); group.add(rig.root); this.rigs.push({ rig, seed: i });
      if (mode === "plant") { const raw = new THREE.Group(); builder.cylinder(raw, 0, 0.03, 0, 0.3, 0.05, "#6b4a30"); builder.cylinder(raw, 0, 0.22, 0, 0.025, 0.36, "#7a5638"); for (const [y, r] of [[0.28, 0.17], [0.38, 0.12], [0.47, 0.06]]) builder.taper(raw, 0, y, 0, r, 0.02, 0.12, "#5f9a4a"); const s = solid(raw, this.material, false); group.add(s); this.sprouts.push(s); }
    });
    this.update(0, 0);
  }
  update(dt: number, t: number) {
    this.time += dt;
    const { mode, time, host } = this;
    this.trucks.forEach((truck, i) => {
      const k = mode === "hold" ? 1 : 1 - (1 - Math.min(1, Math.max(0, (time - 1.4 - i * 0.9) / 2.6))) ** 3;
      truck.position.set((i ? -1 : 1) * (30 - 24.6 * k), 0, 47.4 - i * 0.5);
      truck.position.y = k < 1 ? Math.abs(Math.sin(time * 17)) * 0.03 : 0;
    });
    this.rigs.forEach(({ rig, seed }, i) => {
      const { root } = rig;
      if (mode === "plant") {
        const x = -9 + i * 3.7, z = 37.4 + (i % 2) * 2.4, p = (time * 0.12 + seed * 0.17) % 1, walk = p > 0.82;
        root.position.set(x + (walk ? Math.sin((p - 0.82) / 0.18 * Math.PI) * 0.9 : 0), 0, z);
        root.rotation.set(walk ? 0 : 0.34 + Math.sin(t * 5 + seed) * 0.12, i % 2 ? 0.5 : -0.4, 0);
        animateRabbit(rig, walk ? "walk" : "safe", false, walk ? 0.6 : 0, t, dt);
        if (!walk) { rig.armL.rotation.set(-0.9 + Math.sin(t * 5 + seed) * 0.35, 0, 0.1); rig.armR.rotation.set(-0.9 - Math.sin(t * 5 + seed) * 0.35, 0, -0.1); }
        const s = this.sprouts[i]; s.position.set(x + (i % 2 ? 0.35 : -0.3), 0, z + 0.62); s.scale.setScalar(0.5 + Math.min(1, time / 40) * 0.6);
        return;
      }
      // Entran corriendo, el humo los traga y vuelven tosiendo a por más agua.
      const start = mode === "hold" ? -seed * 2 : 4 + seed * 0.4, p = ((Math.max(0, time - start)) * 0.11 + (mode === "hold" ? seed * 0.23 : 0)) % 1, inn = p < 0.4, out = p > 0.55 && p < 0.95;
      const z = inn ? 46 - p / 0.4 * 10 : out ? 36 + (p - 0.55) / 0.4 * 10 : p >= 0.95 ? 46 : 36;
      root.visible = time > start && !(p >= 0.4 && p <= 0.55);
      root.position.set(-3.4 + i * 2.2, 0, z);
      root.rotation.set(out ? 0.22 : 0.1, out ? 0 : Math.PI, 0);
      animateRabbit(rig, inn || out ? "walk" : "safe", false, inn ? 1.6 : out ? 0.8 : 0, t, dt);
      if (out && Math.random() < dt * 5) host.puff(root.position.x, 1, z, 0x7a736c, 0.3);
    });
    // El muro de humo: tapa el bosque sin necesidad de un solo foco de verdad.
    if (mode !== "plant") for (this.acc += dt * (host.mobile ? 22 : 44); this.acc > 1; this.acc--) {
      const x = (Math.random() - 0.5) * 34;
      host.puff(x, Math.random() * 2.4, 38 - Math.random() * 7, Math.random() < 0.22 ? 0xff8a3c : Math.random() < 0.5 ? 0x4a4541 : 0x7d766e, 1 + Math.random());
    }
  }
  dispose() {
    for (const { rig } of this.rigs) { rig.root.removeFromParent(); rig.dispose(); }
    for (const g of [...this.trucks, ...this.sprouts]) { for (const o of g.children) if (o instanceof THREE.Mesh) o.geometry.dispose(); g.removeFromParent(); }
    this.material.dispose();
  }
}
/** Hasta dónde se puede pasar con la Reserva cerrada. */
export const GATE_Z = 45;
export const AFTER_LOSS = [
  ["Doctora Matico", "A ver esas patas. Chamuscadas, pero enteras. Agua fresca, veinte minutos. Lo hiciste bien: salió todo el mundo, y eso es lo primero."],
  ["Capitán Arrayán", "La 19 y la 33 siguen adentro. Hay fuegos que no se ganan: se contienen, se aprende y se replanta. Hoy nadie se rinde. Hoy se descansa."],
] as const;
export const WHILE_CLOSED: readonly string[] = ["La Reserva está cerrada: el fuego sigue adentro.", "No se puede pasar. El bus azul espera en el paradero.", "Se oyen las mangueras. Hay que dejarlos trabajar."];

import { sceneOf, type Scene, type SceneSpot } from "../furniture/scenes";
import type { Verb } from "../actors/actions";
import { COUNTERS } from "./vendors";
import { BODEGAS, estates } from "../rules/estate";
import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureKind, LevelDef, SpawnPoint } from "../world/levelTypes";
import { mergeSolid } from "../render/mergeSolid";
import { PROOFS, type ProofId } from "../rules/proofs";
import { PROPS, type PropKind } from "./siteFurniture";
import { vibeOf } from "./vibe";

/**
 * Lo que distingue a los mapas de trabajo (gasolinera, cocina…): una ronda de
 * riesgos en calma, un peligro propio y un corte de emergencia en la oleada, y
 * un resumen al terminar. Cada mapa trae su plan; aquí solo está el motor.
 */
export interface Hazard { id: string; x: number; z: number; prop: PropKind; label: string; done: string; lesson: string }
export interface SitePlan {
  /** Con qué recibe el instructor. */
  open: string;
  /** Lo primero que hay que hacer en la oleada. */
  first?: string;
  /** Cuántos descuidos salen en cada ronda. */
  perRound: number;
  hazards: Hazard[];
  spills: Array<{ x: number; z: number }>;
  /** Sartenes que humean antes de prender, y el mueble de donde se cogen las tapas. */
  pans?: { kinds: FurnitureKind[]; tool: FurnitureKind };
  /** Equipos con corriente por filas: hasta cortar la suya, lo apagado vuelve a prender. */
  rows?: { of: (furnitureId: string) => number | null; names: readonly string[] };
  /** Metal fundido por turnos: canales, luces de aviso y dónde se coge la protección. Los charcos de `spills` son de agua. */
  pour?: { lanes: ReadonlyArray<Lane>; lamps: ReadonlyArray<readonly [x: number, z: number]>; suit: FurnitureKind };
  cut: { kinds: FurnitureKind[]; label: string; done: string; lesson: string };
  lessons: string[];
  /** Aquí están los papeles que salvan el bosque. */
  proofs?: boolean;
  /** Muebles que se pueden tocar en calma, con lo que pasa. */
  uses?: Partial<Record<FurnitureKind, { label: string; name: string; lines: string[]; /** Lo que hace el cuerpo mientras tanto. */ pose?: LoungePose }>>;
}
/** Descansos de verdad: sentarse, comer, estirarse o ver pasar vehículos. */
export type LoungePose = "sit" | "eat" | "stretch" | "watch" | "ride";
interface Lane { x0: number; x1: number; z0: number; z1: number }
interface Burning { id: string; age: number; spawn: { x: number; z: number } }
export interface SiteHost {
  level: LevelDef;
  group: THREE.Group;
  builder: Builder;
  player: { x: number; z: number };
  fires: () => readonly Burning[];
  ignite: (spawn: SpawnPoint) => void;
  /** Puntos y segundos extra, con su texto sobre el sitio. */
  reward: (text: string, note: string, x: number, z: number, points: number, seconds: number) => void;
  toast: (text: string, kind: "good" | "fire" | "info") => void;
  /** Un riesgo corregido. */
  mended?: () => void;
  /** Si alguien atiende ese mueble, qué se ofrece: se habla con esa persona. */
  attend?: (f: { kind: string; x: number; z: number; w: number; d: number }) => { label: string; name: string; run: () => void } | null;
  /** Lo que responde el mueble: algo asoma, cae o echa a volar. */
  scene?: (scene: Scene, at: SceneSpot) => void;
  /** Falso si no queda sitio: entonces no pasa nada más. */
  lounge?: (pose: LoungePose, at: { kind: string; x: number; z: number; w: number; d: number; rot: number }) => boolean;
  sound: (name: "pickup" | "clear" | "thud" | "splash" | "spread") => void;
  /** Descolgar un teléfono público. */
  call?: () => void;
  /** A qué paso avanza el peligro propio del mapa: 1, o menos con su mejora. */
  flow?: () => number;
  /** Pruebas contra Nube Oscura: las que ya se tienen y cómo guardar otra. */
  proofs?: { has: (id: ProofId) => boolean; add: (id: ProofId) => void };
}
export interface SiteOption { id: string; label: string; name: string; x: number; z: number; run: () => void; /** Gesto propio, si el texto del botón no lo dice todo. */ verb?: Verb }

export const SPILL = { start: 0.5, max: 2.8, grow: 0.11, first: 9, pause: 24, heat: 1.1, reach: 6.5 } as const;
/** Segundos que humea una sartén antes de prender, primera y descanso. */
export const PAN = { burn: 17, first: 7, pause: 15 } as const;
/** Segundos hasta que un equipo con corriente vuelve a prender, hasta que contagia al vecino, y multa por cortar una fila sana. */
export const LIVE = { back: 7, spread: 15, fine: 10 } as const;
/** Turnos de la colada, en segundos; lo que cuesta pisarla sin y con protección, y cada cuánto se puede repetir. */
export const POUR = { first: 6, idle: 12, warn: 3, run: 6, burn: 8, geared: 3, again: 1.2, edge: 0.45, reach: 11 } as const;
const inLane = (l: Lane, x: number, z: number, pad = 0) => x > l.x0 - pad && x < l.x1 + pad && z > l.z0 - pad && z < l.z1 + pad;
/** Por muchos riesgos que se corrijan, siempre queda oleada. */
export const waveAfter = (size: number, fixed: number) => Math.max(4, size - fixed);

interface Live { hazard: Hazard; group: THREE.Group; sign: THREE.Sprite; geometry: THREE.BufferGeometry | null }
interface Pan { id: string; x: number; z: number; heat: number; smoke: THREE.Group }
interface Spill { x: number; z: number; r: number; mesh: THREE.Group }

export class SiteLife {
  /** Corregidos en esta ronda. */
  fixed = 0;
  carrying = false;
  cut = false;
  spill: Spill | null = null;
  pan: Pan | null = null;
  /** Filas sin corriente en esta oleada. */
  readonly off = new Set<number>();
  /** Equipos apagados que aún tienen corriente, con lo que les queda para volver. */
  private embers = new Map<string, number>();
  private seen = new Map<string, { age: number; spread: boolean }>();
  private goodCuts = 0;
  private badCuts = 0;
  private pansSeen = 0;
  private pansSaved = 0;
  /** Colada: quieta, a punto o corriendo, y lo que queda de ese turno. */
  pour: { phase: "idle" | "warn" | "run"; left: number } = { phase: "idle", left: POUR.first };
  /** Con casco, careta, guantes, delantal y botas. */
  geared = false;
  private burns = 0;
  private sore = 0;
  private melt: { group: THREE.Group; lanes: THREE.Mesh[]; metal: THREE.MeshBasicMaterial; lamp: THREE.MeshBasicMaterial; shapes: THREE.BufferGeometry[]; pole: THREE.MeshLambertMaterial } | null = null;
  private puff = new THREE.SphereGeometry(1, 10, 7);
  private smokes = ["#e9e4dc", "#b9b2aa", "#6f6862"].map((color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false }));
  private live: Live[] = [];
  private wave = false;
  private away = false;
  private clock = 0;
  private spilled = 0;
  private contained = 0;
  private wrongs = 0;
  private lesson = 0;
  private lastHazards = new Set<string>();
  private time = 0;
  private material = new THREE.MeshLambertMaterial({ vertexColors: true });
  private signMaterial: THREE.SpriteMaterial;
  private disc = new THREE.CircleGeometry(1, 36);
  private oils = ["#3a332c", "#6d5a94", "#4f93b0"].map((color, i) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: i ? 0.55 : 0.82, depthWrite: false }));

  private waters = ["#4f93b0", "#7fc4dc", "#c9f0fa"].map((color, i) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: i ? 0.6 : 0.8, depthWrite: false }));

  constructor(private host: SiteHost, readonly plan: SitePlan, private random: () => number = Math.random) {
    this.signMaterial = new THREE.SpriteMaterial({ map: warningTexture(), transparent: true, depthWrite: false });
    if (plan.pour) this.buildMelt(plan.pour);
    this.newRound();
  }

  get left() { return this.live.length; }
  get hazards(): readonly Hazard[] { return this.live.map((l) => l.hazard); }

  /** Descuidos nuevos; se evita repetir los de la ronda anterior. */
  newRound() {
    this.clearHazards();
    this.fixed = 0;
    const order = [...this.plan.hazards].map((hazard) => ({ hazard, k: this.random() + (this.lastHazards.has(hazard.id) ? 0.6 : 0) })).sort((a, b) => a.k - b.k);
    for (const { hazard } of order.slice(0, this.plan.perRound)) this.place(hazard);
    this.lastHazards = new Set(this.live.map((l) => l.hazard.id));
  }

  private place(hazard: Hazard) {
    const group = new THREE.Group();
    PROPS[hazard.prop](this.host.builder, group);
    group.updateMatrixWorld(true);
    const parts: THREE.Mesh[] = [];
    group.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
    const geometry = mergeSolid(parts);
    group.clear();
    if (geometry) { const mesh = new THREE.Mesh(geometry, this.material); mesh.castShadow = !this.host.builder.mobile; group.add(mesh); }
    const sign = new THREE.Sprite(this.signMaterial);
    sign.scale.setScalar(0.46);
    group.add(sign);
    group.position.set(hazard.x, 0.03, hazard.z);
    this.host.group.add(group);
    this.live.push({ hazard, group, sign, geometry });
  }

  private remove(live: Live) {
    live.group.removeFromParent();
    live.geometry?.dispose();
    this.live = this.live.filter((l) => l !== live);
  }

  private fix(live: Live) {
    const { hazard } = live;
    this.remove(live);
    // Donde había un peligro queda un brillo: se nota que ya está bien.
    this.host.scene?.({ thing: "star", move: "orbit", fx: "sparks" }, { x: hazard.x, z: hazard.z, w: 0.5, d: 0.5, h: 0.3, rot: 0 });
    this.fixed += 1;
    this.host.mended?.();
    this.host.sound("pickup");
    this.host.reward("+15", hazard.done, hazard.x, hazard.z, 15, 0);
    this.host.toast(hazard.lesson, "good");
    if (this.left === 0) this.host.toast("¡Todo en orden! La próxima oleada traerá menos focos.", "good");
  }

  /** Lo que se puede hacer junto al jugador. `calm`: no arde nada ni hay oleada. */
  options(calm: boolean): SiteOption[] {
    const { x, z } = this.host.player;
    const near = (p: { x: number; z: number }, reach: number) => Math.hypot(p.x - x, p.z - z) < reach;
    const suit = this.suitUp(x, z);
    if (calm) {
      const risks = this.live.filter((l) => near(l.hazard, 1.35)).map((l) => ({
        id: `risk-${l.hazard.id}`, label: l.hazard.label, name: "Corregir", x: l.hazard.x, z: l.hazard.z, run: () => this.fix(l),
      }));
      // Primero lo que importa: con un riesgo a mano, no se ofrece nada más.
      return risks.length ? risks : suit.length ? suit : this.uses(x, z);
    }
    const list: SiteOption[] = [];
    if (!this.wave) return list;
    list.push(...suit);
    const { spill, pan } = this;
    if (pan && this.carrying && near(pan, 1.75)) list.push({ id: "pan-lid", label: "Tapar la sartén", name: "Tapar", x: pan.x, z: pan.z, run: () => this.cover() });
    if (spill && this.carrying && near(spill, spill.r + 0.9)) list.push({ id: "sand-drop", label: this.plan.pour ? "Echar arena al charco" : "Echar arena al derrame", name: "Echar arena", x: spill.x, z: spill.z, run: () => this.contain() });
    for (const f of this.host.level.furniture) {
      if (f.kind === "sandbin" && spill && !this.carrying && near(f, 1.5)) list.push({ id: `sand-${f.id}`, label: "Coger arena", name: "Arena", x: f.x, z: f.z, run: () => { this.carrying = true; this.host.sound("pickup"); this.host.toast("Llevas arena. ¡Al derrame!", "info"); } });
      if (pan && !this.carrying && f.kind === this.plan.pans?.tool && near(f, 1.7)) list.push({ id: `lid-${f.id}`, label: "Coger una tapa", name: "Tapa", x: f.x, z: f.z, run: () => { this.carrying = true; this.host.sound("pickup"); this.host.toast("Llevas la tapa. ¡A la sartén que humea!", "info"); } });
      if (f.kind === "breaker" && near(f, 1.45)) {
        const row = this.plan.rows?.of(f.id) ?? null;
        if (row !== null && !this.off.has(row)) list.push({ id: `row-${row}`, label: `Cortar la fila ${this.plan.rows!.names[row]}`, name: "Cortar", x: f.x, z: f.z, run: () => this.cutRow(row, f) });
      }
      if (f.kind === "estop" && !this.cut && near(f, 1.4)) list.push({ id: `cut-${f.id}`, label: this.plan.cut.label, name: "Cortar", x: f.x, z: f.z, run: () => this.stop(f) });
    }
    return list;
  }

  private suitUp(x: number, z: number): SiteOption[] {
    const kind = this.plan.pour?.suit;
    if (!kind || this.geared) return [];
    return this.host.level.furniture.filter((f) => f.kind === kind && Math.hypot(Math.max(0, Math.abs(x - f.x) - f.w / 2), Math.max(0, Math.abs(z - f.z) - f.d / 2)) < 0.8).slice(0, 1).map((f) => ({
      id: `suit-${f.id}`, label: "Ponerte la protección", name: "Vestirte", x: f.x, z: f.z, run: () => {
        this.geared = true;
        this.host.sound("pickup");
        this.host.reward("+10", "¡Equipo completo!", f.x, f.z, 10, 0);
        this.host.toast("Casco, careta, guantes, delantal y botas. Una salpicadura ya no es una tragedia.", "good");
      },
    }));
  }

  private used = new Map<string, number>();
  private uses(x: number, z: number): SiteOption[] {
    const out: SiteOption[] = [];
    for (const f of this.host.level.furniture) {
      const unit = f.kind === "bodega" ? BODEGAS.find((b) => b.n === f.variant) : undefined;
      const vibe = f.kind === "vibe" ? vibeOf(f) : undefined;
      const use = vibe ? { label: vibe.ask ?? `Mirar: ${vibe.label.toLowerCase()}`, name: vibe.ask ? vibe.label : "Mirar", lines: vibe.lines, pose: vibe.ride ? "ride" as const : undefined } : unit ? { label: `Mirar la bodega ${unit.n}`, name: "Mirar", lines: unit.lines, pose: undefined } : this.plan.uses?.[f.kind];
      if (!use && !COUNTERS.has(f.kind) || vibe && !vibe.lines.length) continue;
      const turned = Math.abs(Math.sin(f.rot)) > 0.7;
      const [w, d] = turned ? [f.d, f.w] : [f.w, f.d];
      if (Math.hypot(Math.max(0, Math.abs(x - f.x) - w / 2), Math.max(0, Math.abs(z - f.z) - d / 2)) > 0.7) continue;
      const proof = this.plan.proofs && this.host.proofs ? PROOFS.find((p) => p.kind === f.kind && !this.host.proofs!.has(p.id)) : undefined;
      if (proof) {
        out.push({ id: `proof-${proof.id}`, label: "Fotografiar la prueba", name: "Prueba", x: f.x, z: f.z, run: () => {
          this.host.proofs!.add(proof.id);
          this.host.sound("clear");
          this.host.reward("+25", proof.title, f.x, f.z, 25, 0);
          this.host.toast(`${this.proofCount()} ${proof.text}`, "good");
        } });
        continue;
      }
      const served = COUNTERS.has(f.kind) ? this.host.attend?.(f) : null;
      if (served) { out.push({ id: `use-${f.id}`, ...served, x: f.x, z: f.z }); continue; }
      if (!use) continue;
      if (vibe?.call && this.host.call) { out.push({ id: `use-${f.id}`, label: "Llamar: 1 moneda", name: "Teléfono", x: f.x, z: f.z, run: this.host.call }); continue; }
      const key = vibe ? `vibe-${vibe.label}` : f.kind, n = this.used.get(key) ?? 0, scene = sceneOf(vibe ? vibe.scene ?? `vibe-${vibe.zone}` : f.kind, n);
      out.push({ id: `use-${f.id}`, label: use.label, name: use.name, x: f.x, z: f.z, verb: scene?.verb, run: () => {
        if (use.pose && this.host.lounge?.(use.pose, f) === false) return;
        this.used.set(key, n + 1);
        // Lo que se come ya sale en las patas: aquí solo se paga.
        if (scene && this.host.scene) this.host.scene(use.pose === "eat" && scene.move === "take" ? { thing: "coin", move: "toss", sound: "coin" } : scene, f);
        else this.host.sound("pickup");
        if (unit && estates.find(unit.n)) this.host.reward("+15", unit.title, f.x, f.z, 15, 0);
        this.host.toast(use.lines[n % use.lines.length], "info");
      } });
    }
    return out;
  }

  /** Fila que pide corte: la que arde o la que está a punto de volver. */
  private hotRow(): number | null {
    const { rows } = this.plan;
    if (!rows) return null;
    for (const id of [...this.embers.keys(), ...this.host.fires().map((f) => f.id)]) { const row = rows.of(id); if (row !== null && !this.off.has(row)) return row; }
    return null;
  }

  private cutRow(row: number, at: { x: number; z: number }) {
    const { rows, cut } = this.plan;
    const hot = [...this.embers.keys(), ...this.host.fires().map((f) => f.id)].some((id) => rows!.of(id) === row);
    this.off.add(row);
    for (const id of [...this.embers.keys()]) if (rows!.of(id) === row) this.embers.delete(id);
    if (hot) {
      this.goodCuts += 1;
      this.host.sound("clear");
      this.host.reward("+8 s", cut.done, at.x, at.z, 20, 8);
      this.host.toast(cut.lesson, "good");
    } else {
      this.badCuts += 1;
      this.host.sound("thud");
      this.host.reward(`−${LIVE.fine}`, "Fila sana apagada", at.x, at.z, -LIVE.fine, 0);
      this.host.toast("Esa fila no ardía: has dejado a alguien sin servicio. Mira el color antes de cortar.", "fire");
    }
  }

  private updateRows(dt: number) {
    const { rows } = this.plan;
    const { spawns } = this.host.level;
    const now = new Set<string>();
    const live = (id: string) => { const row = rows!.of(id); return row !== null && !this.off.has(row); };
    const pace = this.host.flow?.() ?? 1;
    for (const f of [...this.host.fires()]) {
      now.add(f.id);
      this.embers.delete(f.id);
      const known = this.seen.get(f.id) ?? { age: 0, spread: false };
      known.age += dt * pace;
      this.seen.set(f.id, known);
      if (known.spread || known.age < LIVE.spread || !live(f.id)) continue;
      // El calor pasa al armario de al lado, una vez por foco.
      known.spread = true;
      const next = spawns.filter((s) => rows!.of(s.furnitureId) === rows!.of(f.id) && s.furnitureId !== f.id && !this.host.fires().some((o) => o.id === s.furnitureId)).sort((a, b) => Math.abs(a.x - f.spawn.x) - Math.abs(b.x - f.spawn.x))[0];
      if (next) { this.host.ignite(next); this.host.sound("spread"); this.host.toast("El calor pasó al servidor de al lado. ¡Corta esa fila!", "fire"); }
    }
    for (const id of [...this.seen.keys()]) if (!now.has(id)) {
      this.seen.delete(id);
      if (live(id)) { this.embers.set(id, LIVE.back); this.host.toast("Apagado, pero sigue con corriente. ¡Corta su fila o volverá!", "info"); }
    }
    for (const [id, left] of [...this.embers]) {
      if (left - dt * pace > 0) { this.embers.set(id, left - dt * pace); continue; }
      this.embers.delete(id);
      const spawn = spawns.find((s) => s.furnitureId === id);
      if (spawn) { this.host.ignite(spawn); this.host.sound("spread"); this.host.toast("Volvió a prender: tenía corriente.", "fire"); }
    }
  }

  private clearRows() { this.off.clear(); this.embers.clear(); this.seen.clear(); }

  private cover() {
    const { pan } = this;
    if (!pan) return;
    this.carrying = false;
    this.pansSaved += 1;
    this.host.sound("clear");
    this.host.reward("+8 s", "¡Sartén tapada!", pan.x, pan.z, 25, 8);
    this.host.toast("Sin aire no hay fuego. No levantes la tapa hasta que enfríe.", "good");
    this.coolPan();
  }

  private coolPan() {
    this.pan?.smoke.removeFromParent();
    this.pan = null;
    this.clock = PAN.pause;
  }

  private stop(at: { x: number; z: number }) {
    this.cut = true;
    // Sin gas, la sartén que humeaba se enfría sola.
    if (this.pan) { this.pansSaved += 1; this.carrying = false; this.coolPan(); }
    this.host.sound("clear");
    this.host.reward("+10 s", this.plan.cut.done, at.x, at.z, 20, 10);
    this.host.toast(this.plan.cut.lesson, "good");
  }

  private contain() {
    const { spill } = this;
    if (!spill) return;
    this.carrying = false;
    this.contained += 1;
    this.host.sound("splash");
    this.host.reward("+8 s", this.plan.pour ? "¡Charco seco!" : "¡Derrame contenido!", spill.x, spill.z, 25, 8);
    this.host.toast(this.plan.pour ? "Sin agua cerca, el metal fundido no salta. La arena, bien seca." : "La arena absorbe el combustible y corta el paso al fuego.", "good");
    this.drain();
  }

  private drain() {
    this.spill?.mesh.removeFromParent();
    this.spill = null;
    this.clock = SPILL.pause;
  }

  /** Puede prender: tras el corte, lo que se cortó ya no arde. */
  allows(spawn: SpawnPoint): boolean {
    const row = this.plan.rows?.of(spawn.furnitureId) ?? null;
    if (row !== null && this.off.has(row)) return false;
    if (!this.cut) return true;
    const item = this.host.level.furniture.find((f) => f.id === spawn.furnitureId);
    return !item || !this.plan.cut.kinds.includes(item.kind);
  }

  /** Empieza la oleada. Devuelve cuántos focos trae tras lo prevenido. */
  begin(size: number, out = false): number {
    this.wave = true;
    this.away = out;
    this.cut = this.carrying = false;
    this.spilled = this.contained = this.wrongs = 0;
    this.clearRows();
    this.goodCuts = this.badCuts = 0;
    this.pansSeen = this.pansSaved = 0;
    this.burns = this.sore = 0;
    this.pour = { phase: "idle", left: POUR.first };
    // Lejos del recinto no hay derrames ni sartenes que vigilar.
    this.clock = out ? Infinity : this.plan.pans ? PAN.first : SPILL.first;
    for (const { group } of this.live) group.visible = false;
    return waveAfter(size, this.fixed);
  }

  wrong() { if (this.wave) this.wrongs += 1; }

  /** Termina la oleada: resumen de lo hecho y una lección. */
  finish(): string {
    const parts = [`Riesgos corregidos: ${this.fixed}`];
    if (this.spilled) parts.push(`${this.plan.pour ? "charcos secados" : "derrames contenidos"}: ${this.contained} de ${this.spilled}`);
    if (this.pansSeen) parts.push(`sartenes a salvo: ${this.pansSaved} de ${this.pansSeen}`);
    if (this.plan.pour) parts.push(this.geared ? "protección puesta: sí" : "protección puesta: no", ...(this.burns ? [`quemaduras: ${this.burns}`] : []));
    if (this.plan.rows) { parts.push(`filas cortadas a tiempo: ${this.goodCuts}`); if (this.badCuts) parts.push(`filas sanas apagadas: ${this.badCuts}`); }
    else if (!this.away) parts.push(this.cut ? "parada de emergencia: sí" : "parada de emergencia: no la usaste");
    parts.push(this.wrongs ? `extintor equivocado: ${this.wrongs} ${this.wrongs === 1 ? "vez" : "veces"}` : "siempre con el extintor adecuado");
    const lesson = this.plan.lessons[this.lesson++ % this.plan.lessons.length];
    this.rest();
    return `${parts.join(", ")}. Recuerda: ${lesson}`;
  }

  /** De vuelta a la calma, se haya ganado o no. */
  rest() {
    this.wave = this.cut = this.carrying = this.geared = false;
    this.pour = { phase: "idle", left: POUR.first };
    this.clearRows();
    this.coolPan();
    this.drain();
    this.newRound();
  }

  private get taken() { return PROOFS.filter((p) => this.host.proofs?.has(p.id)).length; }
  private proofCount() { return this.taken === PROOFS.length ? "¡Las cinco pruebas! Llévaselas a Tronco." : `Prueba ${this.taken} de ${PROOFS.length}.`; }
  /** Qué toca ahora, para el banderín. */
  tracker(): string | null {
    const total = this.fixed + this.left;
    return this.left ? `Riesgos: ${this.fixed} de ${total}. Búscalos y corrígelos antes de la oleada.${this.plan.pour && !this.geared ? " Y vístete en el vestuario." : ""}` : this.plan.proofs && this.host.proofs && this.taken && this.taken < PROOFS.length ? `Pruebas: ${this.taken} de ${PROOFS.length}. Tronco sabe dónde mirar.` : null;
  }
  alert(): string | null {
    const row = this.wave ? this.hotRow() : null;
    if (row !== null) return `¡Fila ${this.plan.rows!.names[row]} con corriente! Corta su interruptor.`;
    if (this.pan) return this.carrying ? "¡Tapa la sartén que humea!" : "¡Una sartén humea! Coge una tapa o corta el gas.";
    if (this.wave && this.plan.pour && !this.spill) return this.pour.phase === "run" ? "Luz roja: baja metal fundido. No cruces el canal." : this.pour.phase === "warn" ? "Luz ámbar: ¡sal del canal!" : null;
    if (!this.spill) return null;
    if (this.plan.pour) return this.carrying ? "¡Echa la arena sobre el charco!" : "¡Agua junto al canal! Trae arena o para la colada.";
    return this.carrying ? "¡Echa la arena sobre el derrame!" : "¡Derrame! Coge arena de un cajón rojo.";
  }
  /** Sitio al que ir: el derrame, o el cajón de arena más cercano. */
  beacon(): { x: number; z: number } | null {
    const row = this.wave ? this.hotRow() : null;
    if (row !== null) return this.host.level.furniture.find((f) => f.kind === "breaker" && this.plan.rows!.of(f.id) === row) ?? null;
    const trouble = this.pan ?? this.spill;
    if (!trouble) return null;
    if (this.carrying) return trouble;
    const { x, z } = this.host.player;
    const tool = this.pan ? this.plan.pans!.tool : "sandbin";
    return this.host.level.furniture.filter((f) => f.kind === tool).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] ?? null;
  }

  update(dt: number) {
    this.time += dt;
    for (const { hazard, sign } of this.live) {
      // La señal aparece al acercarse: hay que buscar.
      sign.visible = Math.hypot(hazard.x - this.host.player.x, hazard.z - this.host.player.z) < 6;
      sign.position.y = 1.15 + Math.sin(this.time * 3 + hazard.x) * 0.07;
    }
    if (this.melt) this.updatePour(dt);
    if (!this.wave) return;
    if (this.plan.rows) { this.updateRows(dt); return; }
    if (this.plan.pans) { this.updatePan(dt); return; }
    const { spill } = this;
    if (!spill) {
      this.clock -= dt;
      // El agua aparece al acabar una colada: así hay un turno entero para secarla.
      if (this.clock <= 0 && !this.cut && (!this.plan.pour || this.pour.phase === "idle" && this.pour.left > POUR.idle - 1)) this.startSpill();
      return;
    }
    if (!this.cut) spill.r = Math.min(this.plan.pour ? 1.3 : SPILL.max, spill.r + SPILL.grow * (this.host.flow?.() ?? 1) * dt);
    spill.mesh.scale.set(spill.r, 1, spill.r);
    if (this.plan.pour) { if (this.pour.phase === "run") this.flash(spill); return; }
    if (this.host.fires().some((f) => f.age > 0 && Math.hypot(f.spawn.x - spill.x, f.spawn.z - spill.z) < spill.r + SPILL.heat)) this.flash(spill);
  }

  private updatePan(dt: number) {
    const { pan } = this;
    if (!pan) {
      this.clock -= dt;
      if (this.clock <= 0 && !this.cut) this.heatPan();
      return;
    }
    // Si el fogón ya arde por su cuenta, no hay sartén que salvar.
    if (this.host.fires().some((f) => f.id === pan.id || f.spawn.x === pan.x && f.spawn.z === pan.z)) { this.carrying = false; this.coolPan(); return; }
    pan.heat += dt / PAN.burn * (this.host.flow?.() ?? 1);
    pan.smoke.children.forEach((puff, i) => {
      const k = (this.time * 0.55 + i / 5) % 1;
      const mesh = puff as THREE.Mesh;
      mesh.position.set(Math.sin(k * 5 + i) * 0.16, 1.05 + k * 1.5, Math.cos(k * 4 + i) * 0.12);
      mesh.scale.setScalar((0.12 + k * 0.3) * (0.6 + pan.heat));
      mesh.material = this.smokes[Math.min(2, Math.floor(pan.heat * 3))];
    });
    if (pan.heat < 1) return;
    const spawn = this.host.level.spawns.find((s) => s.furnitureId === pan.id);
    this.carrying = false;
    this.coolPan();
    if (spawn) this.host.ignite(spawn);
    this.host.sound("spread");
    this.host.toast("La sartén prendió. Extintor K, y nada de agua.", "fire");
  }

  private heatPan() {
    const burning = this.host.fires();
    const free = this.host.level.furniture.filter((f) => this.plan.pans!.kinds.includes(f.kind) && burning.every((b) => Math.hypot(b.spawn.x - f.x, b.spawn.z - f.z) > 0.6));
    if (!free.length) { this.clock = 3; return; }
    const f = free[Math.floor(this.random() * free.length)];
    const smoke = new THREE.Group();
    for (let i = 0; i < 5; i++) smoke.add(new THREE.Mesh(this.puff, this.smokes[0]));
    smoke.position.set(f.x - f.w * 0.26, 0, f.z);
    this.host.group.add(smoke);
    this.pan = { id: f.id, x: f.x, z: f.z, heat: 0, smoke };
    this.pansSeen += 1;
    this.host.toast("¡Una sartén humea! Tápala o corta el gas antes de que prenda.", "fire");
  }

  private startSpill() {
    const burning = this.host.fires();
    // Nunca nace ya ardiendo: tiene que dar tiempo a contenerlo.
    const free = this.plan.spills.filter((p) => burning.every((f) => Math.hypot(f.spawn.x - p.x, f.spawn.z - p.z) > SPILL.start + SPILL.heat + 0.8));
    if (!free.length) { this.clock = 3; return; }
    const at = free[Math.floor(this.random() * free.length)];
    const mesh = new THREE.Group();
    for (const [i, size] of [1, 0.66, 0.34].entries()) {
      const layer = new THREE.Mesh(this.disc, this.plan.pour ? this.waters[i] : this.oils[i]);
      layer.rotation.x = -Math.PI / 2;
      layer.scale.setScalar(size);
      layer.position.y = 0.07 + i * 0.006;
      layer.renderOrder = 3 + i;
      mesh.add(layer);
    }
    mesh.position.set(at.x, 0, at.z);
    mesh.scale.set(SPILL.start, 1, SPILL.start);
    this.host.group.add(mesh);
    this.spill = { ...at, r: SPILL.start, mesh };
    this.spilled += 1;
    this.host.sound("splash");
    this.host.toast(this.plan.pour ? "¡Una gotera junto al canal! Sécala con arena antes de la próxima colada." : "¡Derrame de gasolina! Cúbrelo con arena antes de que llegue el fuego.", "fire");
  }

  /** El fuego alcanza el charco y salta a lo que haya cerca. */
  private flash(spill: Spill) {
    const burning = new Set(this.host.fires().map((f) => f.id));
    const far = (s: SpawnPoint) => Math.hypot(s.x - spill.x, s.z - spill.z);
    const next = this.host.level.spawns.filter((s) => !burning.has(s.furnitureId) && this.allows(s) && far(s) < (this.plan.pour ? POUR.reach : SPILL.reach)).sort((a, b) => far(a) - far(b)).slice(0, 2);
    this.carrying = false;
    this.drain();
    for (const spawn of next) this.host.ignite(spawn);
    this.host.sound("spread");
    this.host.toast(this.plan.pour ? "¡El metal tocó el agua y saltó por los aires! Arena primero, o parada de colada." : "El derrame llevó el fuego a otro sitio. La próxima vez, ¡arena primero!", "fire");
  }

  private buildMelt({ lanes, lamps }: NonNullable<SitePlan["pour"]>) {
    const group = new THREE.Group();
    const metal = new THREE.MeshBasicMaterial({ color: "#ff8a2a" });
    const lamp = new THREE.MeshBasicMaterial({ color: "#5ff0a0" });
    const pole = new THREE.MeshLambertMaterial({ color: "#3f444d" });
    const slab = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const bulb = new THREE.SphereGeometry(0.15, 14, 10);
    const post = new THREE.CylinderGeometry(0.05, 0.08, 1.3, 8);
    const meshes = lanes.map((l) => {
      const mesh = new THREE.Mesh(slab, metal);
      mesh.position.set((l.x0 + l.x1) / 2, 0.1, (l.z0 + l.z1) / 2);
      mesh.visible = false;
      group.add(mesh);
      return mesh;
    });
    for (const [x, z] of lamps) {
      const stick = new THREE.Mesh(post, pole);
      stick.position.set(x, 0.65, z);
      const light = new THREE.Mesh(bulb, lamp);
      light.position.set(x, 1.42, z);
      group.add(stick, light);
    }
    this.host.group.add(group);
    this.melt = { group, lanes: meshes, metal, lamp, pole, shapes: [slab, bulb, post] };
  }

  /** Turno de la colada: verde, ámbar y rojo. En calma, siempre verde. */
  private updatePour(dt: number) {
    const { pour, melt, plan } = this;
    if (!melt || !plan.pour) return;
    this.sore = Math.max(0, this.sore - dt);
    if (this.wave && !this.cut) {
      pour.left -= dt * (this.host.flow?.() ?? 1);
      if (pour.left <= 0) {
        const next = pour.phase === "idle" ? "warn" : pour.phase === "warn" ? "run" : "idle";
        this.pour = { phase: next, left: POUR[next] };
        if (next === "warn") this.host.sound("thud");
        if (next === "run") this.host.sound("spread");
      }
    } else if (pour.phase !== "idle") this.pour = { phase: "idle", left: POUR.idle };
    const { phase, left } = this.pour;
    const blink = Math.sin(this.time * 14) > 0;
    melt.lamp.color.set(phase === "run" ? "#ff3b2a" : phase === "warn" ? (blink ? "#ffc12e" : "#6a4a18") : "#5ff0a0");
    const flowing = phase === "run" ? Math.min(1, (POUR.run - left) / 0.8) : 0;
    melt.metal.color.setHSL(0.045 + Math.sin(this.time * 5) * 0.015, 1, 0.42 + Math.sin(this.time * 7.3) * 0.05);
    plan.pour.lanes.forEach((l, i) => {
      const mesh = melt.lanes[i];
      mesh.visible = flowing > 0;
      // El tramo largo baja del horno; los demás se abren desde el centro.
      const tall = l.z1 - l.z0 > l.x1 - l.x0;
      mesh.scale.set((l.x1 - l.x0) * (tall ? 1 : flowing), 1, (l.z1 - l.z0) * (tall ? flowing : 1));
      if (tall) mesh.position.z = l.z0 + (l.z1 - l.z0) * flowing / 2;
    });
    if (flowing < 1) return;
    const { player } = this.host;
    const lane = plan.pour.lanes.find((l) => inLane(l, player.x, player.z, 0.1));
    if (!lane) return;
    // Un salto atrás hasta el borde más cercano que no dé a otro canal.
    const { edge } = POUR;
    const outs = [{ x: lane.x0 - edge, z: player.z }, { x: lane.x1 + edge, z: player.z }, { x: player.x, z: lane.z0 - edge }, { x: player.x, z: lane.z1 + edge }]
      .filter((p) => !plan.pour!.lanes.some((l) => inLane(l, p.x, p.z, 0.1)))
      .sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z));
    if (outs[0]) { player.x = outs[0].x; player.z = outs[0].z; }
    if (this.sore > 0) return;
    this.sore = POUR.again;
    this.burns += 1;
    const cost = this.geared ? POUR.geared : POUR.burn;
    this.host.sound("thud");
    this.host.reward(`−${cost} s`, "¡Quema!", player.x, player.z, 0, -cost);
    this.host.toast(this.geared ? "El delantal aguantó, pero el metal quema. Espera la luz verde." : "¡Eso quema de verdad! Ponte la protección del vestuario y espera la luz verde.", "fire");
  }

  private clearHazards() { for (const l of [...this.live]) this.remove(l); }

  dispose() {
    this.clearHazards();
    this.spill?.mesh.removeFromParent();
    this.spill = null;
    this.pan?.smoke.removeFromParent();
    this.pan = null;
    this.puff.dispose();
    for (const smoke of this.smokes) smoke.dispose();
    this.disc.dispose();
    for (const water of this.waters) water.dispose();
    if (this.melt) {
      this.melt.group.removeFromParent();
      for (const item of [...this.melt.shapes, this.melt.metal, this.melt.lamp, this.melt.pole]) item.dispose();
      this.melt = null;
    }
    this.material.dispose();
    for (const oil of this.oils) oil.dispose();
    this.signMaterial.map?.dispose();
    this.signMaterial.dispose();
  }
}

function warningTexture(): THREE.Texture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(32, 8); ctx.lineTo(58, 54); ctx.lineTo(6, 54); ctx.closePath();
  ctx.fillStyle = "#f6b92c"; ctx.strokeStyle = "#3a2c21"; ctx.lineWidth = 5; ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#3a2c21"; ctx.font = "800 32px system-ui"; ctx.textAlign = "center"; ctx.fillText("!", 32, 49);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

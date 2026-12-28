/**
 * Las escondidas de siempre: se cuenta en el árbol, se busca por el patio y,
 * al ver a alguien, hay que gritar «¡te vi!» y llegar a la base antes. Los
 * infantes también juegan: rodean su escondite para que no los vean, se
 * asoman, se ríen, se cambian de sitio y corren a salvarse si te alejas.
 * Aquí van solo las reglas; `seek.ts` las dibuja.
 */
export interface Spot { x: number; z: number; w: number; d: number; h: number; kind: "hay" | "barrels" | "tent" | "sheets" | "kennel" | "cart" | "rock" | "pot" | "logs" | "crates" | "post" | "shed" | "boat" | "stump" }
export const YARD = { x: 13, z: 12 } as const;
/** El árbol donde se cuenta y se salva. */
export const BASE = { x: 0, z: 8.6, r: 1.55 } as const;
export const SPOTS: readonly Spot[] = [
  { x: -4.6, z: 5, w: 1.9, d: 1.1, h: 0.95, kind: "hay" }, { x: 4.8, z: 5.4, w: 1.7, d: 0.8, h: 0.95, kind: "barrels" },
  { x: -9.4, z: 6.6, w: 1.6, d: 1.3, h: 1.05, kind: "kennel" }, { x: 9.6, z: 6.8, w: 2, d: 1.1, h: 0.8, kind: "cart" },
  { x: 0.4, z: 2.2, w: 2.6, d: 0.24, h: 1.35, kind: "sheets" }, { x: -7.6, z: 0.8, w: 2.3, d: 2.1, h: 1.8, kind: "tent" },
  { x: 7.4, z: 1.4, w: 1.8, d: 1.5, h: 1.15, kind: "rock" }, { x: 3.9, z: -1.6, w: 0.3, d: 0.3, h: 1.4, kind: "post" },
  { x: -3.2, z: -2.4, w: 2.4, d: 0.9, h: 0.95, kind: "logs" }, { x: 11, z: -2.6, w: 1.5, d: 1.5, h: 1.3, kind: "crates" },
  { x: -11, z: -4, w: 1.4, d: 1.4, h: 1.1, kind: "pot" }, { x: 6.4, z: -5.8, w: 2.6, d: 1.1, h: 0.85, kind: "boat" },
  { x: 0.6, z: -7, w: 1.6, d: 1.6, h: 0.9, kind: "stump" }, { x: -6.4, z: -8.2, w: 2.5, d: 2, h: 2.1, kind: "shed" },
  { x: 10.4, z: -9, w: 1.9, d: 1.1, h: 0.95, kind: "hay" }, { x: 4.4, z: -10, w: 1.7, d: 0.8, h: 0.95, kind: "barrels" },
];
/** Matas de adorno: quien va disfrazado de mata se planta junto a ellas. */
export const BUSHES: ReadonlyArray<readonly [number, number]> = [[-1.8, 0.2], [5.6, -3.6], [-9.2, -1.6], [2.4, -4.6], [-4.8, -5.4], [8.8, -0.6], [-6.2, 3.4], [2.6, 4.2]];
export const LEVELS = [
  { kids: 2, seconds: 50, name: "Tarde de juegos" }, { kids: 3, seconds: 60, name: "Entró en confianza la pandilla" }, { kids: 4, seconds: 70, name: "Una mata sospechosa" },
  { kids: 5, seconds: 78, name: "Se pone el sol" }, { kids: 6, seconds: 86, name: "Noche de luciérnagas" },
] as const;
export const SEEK = { speed: 3.9, kid: 2.9, startle: 0.55, sight: 9.5, cone: 0.42, tag: 0.85, lives: 5, blush: 1.1, count: 10, beat: 0.5, ear: 7 } as const;

export type Trait = "timida" | "risuena" | "corredora" | "inquieta" | "despistada" | "disfrazada";
/** Uno por nivel nuevo: el elenco crece y siempre hay alguien que hace una payasada. */
export const TRAITS: readonly Trait[] = ["risuena", "despistada", "inquieta", "disfrazada", "corredora", "timida"];
export interface Kid {
  id: number; trait: Trait; x: number; z: number; facing: number; walk: number; crouch: number;
  state: "hide" | "move" | "dash" | "caught" | "safe";
  /** Escondite, y a qué ángulo de su centro está; −1 a campo abierto. */
  spot: number; angle: number; peek: number; wait: number; laugh: number; nerve: number; startle: number; seen: boolean; side: number; since: number;
  /** Adónde va cuando se cambia de sitio. */
  gx: number; gz: number;
}
export type News = { kind: "laugh" | "peek" | "bolt" | "caught" | "safe" | "miss" | "spot" | "round" | "over" | "cheat" | "count"; kid?: Kid; n?: number };
type P = { x: number; z: number };

/** Punto pegado a un escondite, en un ángulo de su centro. */
export function beside(s: Spot, angle: number, room = 0.36): P {
  const [c, k] = [Math.cos(angle), Math.sin(angle)], r = 1 / Math.max(Math.abs(c) / (s.w / 2 + room), Math.abs(k) / (s.d / 2 + room));
  return { x: s.x + c * r, z: s.z + k * r };
}
const solid = (x: number, z: number, room: number, skip = -1) => Math.abs(x) > YARD.x || Math.abs(z) > YARD.z || Math.hypot(x - BASE.x, z - BASE.z) < 0.75 || SPOTS.some((s, i) => i !== skip && Math.abs(x - s.x) < s.w / 2 + room && Math.abs(z - s.z) < s.d / 2 + room);
/** ¿Se ve el punto `b`, a una altura, desde los ojos en `a`? */
export function sees(a: P & { y: number }, b: P & { y: number }): boolean {
  return !SPOTS.some((s) => {
    let [t0, t1] = [0, 1];
    for (const [from, to, lo, hi] of [[a.x, b.x, s.x - s.w / 2, s.x + s.w / 2], [a.y, b.y, 0, s.h], [a.z, b.z, s.z - s.d / 2, s.z + s.d / 2]]) {
      const d = to - from;
      if (Math.abs(d) < 1e-9) { if (from < lo || from > hi) return false; continue; }
      t0 = Math.max(t0, Math.min((lo - from) / d, (hi - from) / d)); t1 = Math.min(t1, Math.max((lo - from) / d, (hi - from) / d));
    }
    return t0 <= t1;
  });
}
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export class SeekRules {
  round = 0; score = 0; caught = 0; saved = 0; left = 0; over = false; won = false;
  phase: "count" | "seek" | "rest" = "count";
  counted = 0;
  kids: Kid[] = [];
  me = { x: BASE.x, z: BASE.z - 1.3, yaw: Math.PI, blush: 0 };
  /** Lo que falta para volver a aguzar el oído. */
  ear = 0;
  private clock = 0;
  constructor(private random: () => number = Math.random) { this.start(); }
  get level() { return LEVELS[Math.min(this.round, LEVELS.length) - 1]; }
  get missing() { return this.kids.filter((k) => k.state !== "caught" && k.state !== "safe").length; }
  private pick<T>(list: readonly T[]): T { return list[Math.floor(this.random() * list.length)]; }
  private start() {
    this.round++; this.phase = "count"; this.counted = 0; this.clock = 0; this.left = this.level.seconds;
    Object.assign(this.me, { x: BASE.x, z: BASE.z - 1.3, yaw: Math.PI, blush: 0 });
    const free = SPOTS.map((_, i) => i).filter((i) => SPOTS[i].kind !== "post");
    this.kids = Array.from({ length: this.level.kids }, (_, id): Kid => {
      const trait = TRAITS[id], [bx, bz] = this.pick(BUSHES);
      const spot = trait === "disfrazada" ? -1 : trait === "despistada" && this.random() < 0.7 ? SPOTS.findIndex((s) => s.kind === "post") : free.splice(Math.floor(this.random() * free.length), 1)[0];
      const goal = spot < 0 ? { x: bx + 0.9, z: bz + 0.3 } : beside(SPOTS[spot], -Math.PI / 2);
      return { id, trait, x: -1.5 + id * 0.6, z: BASE.z - 2.6, facing: Math.PI, walk: 0, crouch: 0, state: "move", spot, angle: -Math.PI / 2, peek: 0, wait: 3 + this.random() * 3, laugh: 0, nerve: 5 + this.random() * 6, startle: 0, seen: false, side: 1, since: 0, gx: goal.x, gz: goal.z };
    });
  }
  private goal(k: Kid): P { return { x: k.gx, z: k.gz }; }
  private aim(k: Kid, p: P) { k.gx = p.x; k.gz = p.z; }
  /** Un paso hacia un sitio, bordeando lo que estorbe. */
  private step(at: { x: number; z: number; side: number; facing: number }, goal: P, length: number, skip = -1): number {
    const far = Math.hypot(goal.x - at.x, goal.z - at.z); if (far < 0.02) return 0;
    const heading = Math.atan2(goal.x - at.x, goal.z - at.z), go = Math.min(far, length);
    for (const off of [0, 0.5, 1, 1.5, 2, 2.6]) for (const s of off ? [at.side, -at.side] : [1]) {
      const a = heading + off * s, x = at.x + Math.sin(a) * go, z = at.z + Math.cos(a) * go, look = Math.min(far, 0.3);
      if (solid(x, z, 0.24, skip) || solid(at.x + Math.sin(a) * look, at.z + Math.cos(a) * look, 0.24, skip)) continue;
      at.x = x; at.z = z; at.facing = a; if (off) at.side = s; return go;
    }
    // Metido en una esquina: sale por donde pueda.
    at.x += Math.sin(heading) * go; at.z += Math.cos(heading) * go; return go;
  }
  /** ¿La persona que busca tiene ese punto a la vista? */
  watched(k: Kid, reach: number = SEEK.sight): boolean {
    const { me } = this, far = Math.hypot(k.x - me.x, k.z - me.z);
    if (far > reach) return false;
    if (far > 1 && Math.abs(turn(me.yaw, Math.atan2(-(k.x - me.x), -(k.z - me.z)))) > SEEK.cone + 0.5 / far) return false;
    const tall = 0.92 - k.crouch * 0.4, side = { x: -(k.z - me.z) / (far || 1) * 0.2, z: (k.x - me.x) / (far || 1) * 0.2 };
    // Basta con que asome la cabeza o un costado.
    return [[0, tall], [1, tall * 0.6], [-1, tall * 0.6]].some(([s, y]) => sees({ x: me.x, y: 1.02, z: me.z }, { x: k.x + side.x * s, y, z: k.z + side.z * s }));
  }
  /** «¡Te vi!» */
  shout(): News[] {
    if (this.phase !== "seek" || this.me.blush > 0) return [];
    const { me } = this, seen = this.kids.filter((k) => (k.state === "hide" || k.state === "move" || k.state === "dash") && !k.seen && this.watched(k)).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
    if (!seen.length) { me.blush = SEEK.blush; const kid = this.pick(this.kids.filter((k) => k.state === "hide")) as Kid | undefined; if (kid) kid.laugh = 1; return [{ kind: "miss", kid }]; }
    const kid = seen[0]; kid.seen = true; kid.startle = SEEK.startle; kid.state = "dash";
    return [{ kind: "spot", kid }];
  }
  /** Aguzar el oído: la risa más cercana se escapa. */
  listen(): News[] {
    if (this.phase !== "seek" || this.ear > 0) return [];
    this.ear = SEEK.ear; const { me } = this, kid = this.kids.filter((k) => k.state === "hide").sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
    if (!kid) return []; kid.laugh = 1.4; return [{ kind: "laugh", kid }];
  }
  /** Mover: adelante y de lado, según la mirada. */
  walk(dt: number, x: number, y: number): number {
    if (this.phase === "count" || this.over) return 0;
    const { me } = this, long = Math.max(1, Math.hypot(x, y)), v = SEEK.speed * (me.blush > 0 ? 0.55 : 1) / long, [sin, cos] = [Math.sin(me.yaw), Math.cos(me.yaw)];
    const [vx, vz] = [(x * cos - y * sin) * v, (-x * sin - y * cos) * v];
    if (!solid(me.x + vx * dt, me.z, 0.26)) me.x += vx * dt; if (!solid(me.x, me.z + vz * dt, 0.26)) me.z += vz * dt;
    return Math.hypot(vx, vz);
  }
  /** Girarse a mirar antes de terminar de contar. */
  cheat(): News[] { if (this.phase !== "count" || this.counted < 1) return []; this.counted = 0; this.clock = 0; return [{ kind: "cheat", kid: this.kids[0] }]; }

  update(dt: number): News[] {
    if (this.over) return [];
    const out: News[] = [], { me } = this;
    this.ear = Math.max(0, this.ear - dt); me.blush = Math.max(0, me.blush - dt);
    if (this.phase === "count") {
      for (const k of this.kids) this.settle(k, dt, 2.1);
      if ((this.clock += dt) >= SEEK.beat) { this.clock = 0; out.push({ kind: "count", n: ++this.counted }); }
      if (this.counted > SEEK.count) { this.phase = "seek"; me.yaw = 0; out.push({ kind: "round", n: this.round });
        // Quien no alcanzó, ya está en su sitio.
        for (const k of this.kids) if (k.state === "move") { const g = this.goal(k); k.x = g.x; k.z = g.z; this.hide(k); } }
      return out;
    }
    if (this.phase === "rest") { if ((this.clock -= dt) <= 0) { if (this.saved >= SEEK.lives || this.round >= LEVELS.length) { this.over = true; this.won = this.saved < SEEK.lives; out.push({ kind: "over" }); } else this.start(); } return out; }
    this.left -= dt;
    const home = Math.hypot(me.x - BASE.x, me.z - BASE.z);
    for (const k of this.kids) {
      k.walk = 0; k.laugh = Math.max(0, k.laugh - dt); k.since += dt;
      if (k.state === "caught" || k.state === "safe") continue;
      if (k.state === "move") { this.settle(k, dt, 1); }
      else if (k.state === "hide") out.push(...this.lurk(k, dt, home));
      else {
        k.crouch = Math.max(0, k.crouch - dt * 6);
        if ((k.startle -= dt) > 0) continue;
        k.walk = this.step(k, BASE, (SEEK.kid + this.round * 0.09) * dt, k.spot) / dt; if (Math.hypot(k.x - SPOTS[Math.max(0, k.spot)].x, k.z - SPOTS[Math.max(0, k.spot)].z) > 2.2) k.spot = -1;
      }
      if (k.state !== "dash") continue;
      const near = Math.hypot(k.x - me.x, k.z - me.z);
      // Tocar a quien ya viste también vale.
      if (k.seen && (home < BASE.r || near < SEEK.tag)) { k.state = "caught"; this.caught++; this.score += 4 + (k.since < 12 ? 2 : 0); out.push({ kind: "caught", kid: k }); }
      else if (Math.hypot(k.x - BASE.x, k.z - BASE.z) < BASE.r - 0.3) { k.state = "safe"; this.saved++; out.push({ kind: "safe", kid: k }); }
    }
    if (this.left <= 0) for (const k of this.kids) if (k.state !== "caught" && k.state !== "safe") { k.state = "safe"; this.saved++; out.push({ kind: "safe", kid: k }); }
    if (!this.missing || this.saved >= SEEK.lives) {
      if (this.kids.every((k) => k.state === "caught")) this.score += 5;
      this.phase = "rest"; this.clock = 3;
    }
    return out;
  }
  private hide(k: Kid) { k.state = "hide"; k.wait = 2 + this.random() * 3; if (k.spot >= 0) { const s = SPOTS[k.spot]; k.angle = Math.atan2(k.z - s.z, k.x - s.x); } }
  /** De camino a un escondite. */
  private settle(k: Kid, dt: number, hurry: number) {
    if (k.state !== "move") { k.walk = 0; k.crouch = Math.min(1, k.crouch + dt * 4); return; }
    const g = this.goal(k); k.crouch = Math.max(0, k.crouch - dt * 5);
    k.walk = this.step(k, g, 2.7 * hurry * dt, k.spot) / dt;
    if (Math.hypot(k.x - g.x, k.z - g.z) < 0.12) this.hide(k);
  }
  /** Escondido no es quieto: rodea, se asoma, se ríe y se arriesga. */
  private lurk(k: Kid, dt: number, home: number): News[] {
    const { me } = this, out: News[] = [], far = Math.hypot(k.x - me.x, k.z - me.z), seen = this.watched(k, 14);
    k.peek = Math.max(0, k.peek - dt);
    if (k.spot >= 0) {
      const s = SPOTS[k.spot], want = Math.atan2(s.z - me.z, s.x - me.x), gap = turn(k.angle, want), r = Math.max(s.w, s.d) / 2 + 0.36;
      // La despistada cree que si no te ve, tú tampoco.
      const quick = k.trait === "despistada" ? 0 : far < 6 ? 1.35 : 0.8, turnBy = Math.sign(gap) * Math.min(Math.abs(gap), quick / r * dt);
      k.angle += turnBy; const p = beside(s, k.angle); k.walk = Math.min(1.4, Math.hypot(p.x - k.x, p.z - k.z) / Math.max(dt, 1e-4)); k.x = p.x; k.z = p.z; k.facing = Math.atan2(me.x - k.x, me.z - k.z);
      const up = k.peek > 0; k.crouch = Math.max(0, Math.min(1, k.crouch + (up ? -dt * 4 : dt * 5)));
    } else {
      // La mata avanza de a poquito cuando no la miran.
      if (!seen && far > 2.5) { k.walk = 0.7; k.walk = this.step(k, { x: BASE.x, z: BASE.z - 1 }, 0.55 * dt) / dt; } else k.facing = Math.atan2(me.x - k.x, me.z - k.z);
      k.crouch = 0.75; if (Math.hypot(k.x - BASE.x, k.z - BASE.z) < 3.4) { k.state = "dash"; out.push({ kind: "bolt", kid: k }); return out; }
    }
    if ((k.wait -= dt) <= 0) {
      k.wait = (k.trait === "risuena" ? 2.6 : k.trait === "timida" ? 6 : 4) + this.random() * 2.5;
      if (this.random() < (k.trait === "risuena" ? 0.75 : k.trait === "timida" ? 0.25 : 0.45)) { k.laugh = 1; out.push({ kind: "laugh", kid: k }); } else { k.peek = 1.1; out.push({ kind: "peek", kid: k }); }
    }
    if ((k.nerve -= dt) <= 0 && !seen) {
      k.nerve = 4 + this.random() * 5; const mine = Math.hypot(k.x - BASE.x, k.z - BASE.z);
      // Si la base queda sola, a correr.
      if (home > mine * 0.95 + (k.trait === "corredora" ? 0.5 : 3.2)) { k.state = "dash"; out.push({ kind: "bolt", kid: k }); }
      else if (k.trait === "inquieta" && k.spot >= 0) {
        const taken = new Set(this.kids.map((o) => o.spot)), next = SPOTS.map((_, i) => i).filter((i) => !taken.has(i) && SPOTS[i].kind !== "post" && Math.hypot(SPOTS[i].x - k.x, SPOTS[i].z - k.z) < 7 && Math.hypot(SPOTS[i].x - me.x, SPOTS[i].z - me.z) > 3.5);
        if (next.length) { k.spot = this.pick(next); const s = SPOTS[k.spot]; this.aim(k, beside(s, Math.atan2(s.z - me.z, s.x - me.x))); k.state = "move"; }
      }
    }
    return out;
  }
}

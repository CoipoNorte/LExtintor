import type { Rect } from "../world/geometry";
import { clearLine } from "../world/geometry";
import type { FurnitureDef, LevelDef, SpawnPoint } from "../world/levelTypes";
import { findPath } from "../world/levelShape";
import { CAREFREE_LINES, COMFORT_LINES } from "./towerCast";

/**
 * Lo que pasa entre los trabajadores del edificio sin que el jugador medie:
 * un compañero tranquilo calma al alterado que lo ve, y las cabras
 * despreocupadas de la planta noble siguen a lo suyo, arda lo que arda.
 */
export interface CrowdNpc { id: string; name: string; x: number; z: number; vx: number; vz: number; facing: number; state: "panic" | "walk" | "safe"; busy?: boolean; carefree?: boolean; smoker?: boolean }
interface Fx { spawn: (x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, color: number, size: number, end: number, alpha?: number) => void }
export interface CrowdHost<N extends CrowdNpc> {
  level: LevelDef;
  npcs: () => N[];
  colliders: () => Rect[];
  player: { x: number; z: number };
  /** Nada arde: todos vuelven a lo suyo. */
  settled: () => boolean;
  fires: () => ReadonlyArray<{ id: string }>;
  /** Mueble en el que está ocupado. */
  item: (id: string) => FurnitureDef | null;
  say: (npc: N, text: string) => void;
  calm: (npc: N, by: N) => void;
  ignite: (spawn: SpawnPoint, by: N, how: string) => void;
  warn: (npc: N) => void;
  puffs: Fx; embers: Fx; confetti: Fx;
}
const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
/** Hasta dónde se reconoce a un compañero, y a cuánto se le habla. */
export const SEE_RANGE = 6;
const TALK_RANGE = 1.1;
/** Con más focos que estos, las cabras ya no empeoran nada. */
export const CAREFREE_MAX_FIRES = 6;
const SLIP_SECONDS = 4.5;
/** Dónde les gusta enredar. */
export const CAREFREE_LIKES: ReadonlySet<string> = new Set(["sportscar", "motorbike", "aicore", "rack", "execdesk", "roulette", "slots", "cash", "banquet", "champagne", "piano", "humidor", "gold", "bullion"]);
const SLIPS: Record<string, string> = { sportscar: "quemó rueda con el deportivo", motorbike: "aceleró la moto en el salón", aicore: "exprimió la IA hasta el humo", rack: "enchufó de más en el rack", slots: "sacudió la tragaperras", execdesk: "dejó el computador echando humo", banquet: "flambeó los manjares" };

interface Pair<N> { helper: N; scared: N; path: Array<{ x: number; z: number }>; cursor: number; talk: number; time: number; answered: boolean }

export class TowerCrowd<N extends CrowdNpc> {
  private pairs: Pair<N>[] = [];
  private scan = 0;
  private slip = rand(38, 55);
  private pending: { npc: N; spawn: SpawnPoint; left: number; how: string } | null = null;
  private chatter = 3;
  private show = 6;
  constructor(private host: CrowdHost<N>) {}

  /** Salas donde aún queda alguien alterado. */
  needy(): number[] {
    const { level } = this.host;
    return this.host.npcs().filter((n) => n.state === "panic").flatMap((n) => level.rooms.filter((r) => n.x >= r.x0 && n.x < r.x1 && n.z >= r.z0 && n.z < r.z1).map((r) => r.id));
  }

  /** True si ahora mismo está consolando o dejándose consolar: nadie más lo mueve. */
  holds(npc: N) { return this.pairs.some((p) => p.helper === npc || p.scared === npc && p.talk > 0); }

  /** Hablarle a una cabra la saca de su trastada. */
  distract(npc: N): boolean {
    if (this.pending?.npc !== npc) return false;
    this.pending = null;
    this.slip = rand(30, 45);
    return true;
  }

  update(dt: number) {
    this.comfort(dt);
    this.carefree(dt);
  }

  private comfort(dt: number) {
    const { host } = this;
    const npcs = host.npcs();
    if (!host.settled()) { this.pairs = []; return; }
    if ((this.scan -= dt) <= 0) {
      this.scan = 0.35;
      for (const scared of npcs) {
        if (scared.state !== "panic" || this.pairs.some((p) => p.scared === scared)) continue;
        const helper = npcs.filter((n) => n.state === "safe" && !this.pairs.some((p) => p.helper === n))
          .map((n) => ({ n, d: Math.hypot(n.x - scared.x, n.z - scared.z) }))
          .filter(({ n, d }) => d < SEE_RANGE && clearLine(host.level.walls, n.x, n.z, scared.x, scared.z))
          .sort((a, b) => a.d - b.d)[0]?.n;
        const path = helper && findPath(host.level, helper, scared, host.colliders());
        if (path) this.pairs.push({ helper, scared, path, cursor: 1, talk: 0, time: 0, answered: false });
      }
    }
    this.pairs = this.pairs.filter((p) => {
      const { helper, scared } = p;
      // El jugador llegó antes, o el camino se complicó.
      if (scared.state !== "panic" || !npcs.includes(scared) || !npcs.includes(helper) || (p.time += dt) > 16) return false;
      const dx = scared.x - helper.x;
      const dz = scared.z - helper.z;
      const d = Math.hypot(dx, dz);
      helper.busy = false;
      if (p.talk === 0 && d > TALK_RANGE) {
        const to = p.path[p.cursor];
        // Sin más camino y sin llegar: se vuelve a buscar en el siguiente vistazo.
        if (!to) return d < 1.9 ? this.startTalk(p) : false;
        const gap = Math.hypot(to.x - helper.x, to.z - helper.z);
        const step = 2.2 * dt;
        if (gap <= step) { helper.x = to.x; helper.z = to.z; p.cursor++; }
        else { helper.vx = (to.x - helper.x) / gap * 2.2; helper.vz = (to.z - helper.z) / gap * 2.2; helper.x += helper.vx * dt; helper.z += helper.vz * dt; }
        return true;
      }
      if (p.talk === 0) this.startTalk(p);
      p.talk += dt;
      helper.vx = helper.vz = scared.vx = scared.vz = 0;
      helper.facing = Math.atan2(dx, dz);
      scared.facing = Math.atan2(-dx, -dz);
      if (!p.answered && p.talk > 2.1) { p.answered = true; host.say(scared, pick(COMFORT_LINES.reply)); }
      if (p.talk < 4) return true;
      host.calm(scared, helper);
      return false;
    });
  }

  private startTalk(p: Pair<N>) {
    p.talk = 0.001;
    this.host.say(p.helper, pick(p.helper.carefree ? COMFORT_LINES.carefree : COMFORT_LINES.ask));
    return true;
  }

  private carefree(dt: number) {
    const { host } = this;
    const goats = host.npcs().filter((n) => n.carefree);
    if (!goats.length) return;
    const fires = host.fires();
    const near = goats.map((n) => ({ n, d: Math.hypot(n.x - host.player.x, n.z - host.player.z) })).sort((a, b) => a.d - b.d)[0];
    if ((this.chatter -= dt) <= 0) {
      this.chatter = rand(7, 11);
      if (near.d < 6.5) host.say(near.n, pick(fires.length ? CAREFREE_LINES.fire : CAREFREE_LINES.calm));
    }
    if (!fires.length) {
      // Sin focos no provocan más, pero el desmadre sigue: billetes al aire y acelerones.
      this.pending = null;
      this.slip = Math.max(this.slip, 38);
      if ((this.show -= dt) > 0) return;
      this.show = rand(4, 8);
      for (const goat of goats) {
        const item = goat.busy && Math.hypot(goat.x - host.player.x, goat.z - host.player.z) < 10 ? host.item(goat.id) : null;
        if (!item) continue;
        if (item.kind === "sportscar" || item.kind === "motorbike") for (let i = 0; i < 8; i++) host.puffs.spawn(item.x + rand(-0.6, 0.6), 0.2, item.z + rand(-0.6, 0.6), rand(-0.4, 0.4), 0.4, rand(-0.4, 0.4), 1.2, 0xcfcac2, 0.14, 0.5, 0.5);
        else for (let i = 0; i < 14; i++) host.confetti.spawn(goat.x, 1, goat.z, rand(-1.4, 1.4), rand(1.6, 3), rand(-1.4, 1.4), rand(1, 1.7), i % 3 ? 0x7fae7a : 0xe0b13c, 0.14, 0.08, 0.9);
      }
      return;
    }
    if (this.pending) {
      const { npc, spawn, how } = this.pending;
      // Humo que avisa: da tiempo a llegar y distraerla.
      if (Math.random() < dt * 14) host.puffs.spawn(spawn.x + rand(-0.2, 0.2), spawn.y, spawn.z + rand(-0.2, 0.2), rand(-0.1, 0.1), 0.7, rand(-0.1, 0.1), 1.2, 0x8a8580, 0.12, 0.4, 0.6);
      if (Math.random() < dt * 5) host.embers.spawn(spawn.x, spawn.y, spawn.z, rand(-0.5, 0.5), rand(0.6, 1.4), rand(-0.5, 0.5), 0.5, 0xff9a3c, 0.08, 0.02, 3);
      if ((this.pending.left -= dt) > 0) return;
      this.pending = null;
      this.slip = rand(42, 64);
      if (!fires.some((f) => f.id === spawn.furnitureId) && fires.length < CAREFREE_MAX_FIRES) host.ignite(spawn, npc, how);
      return;
    }
    if ((this.slip -= dt) > 0) return;
    this.slip = 1.5;
    if (fires.length >= CAREFREE_MAX_FIRES) return;
    const free = host.level.spawns.filter((s) => !fires.some((f) => f.id === s.furnitureId));
    for (const npc of goats.sort(() => Math.random() - 0.5)) {
      const item = npc.busy ? host.item(npc.id) : null;
      if (!item) continue;
      const own = SLIPS[item.kind] ? free.find((s) => s.furnitureId === item.id) : undefined;
      // Las fumadoras, además, sueltan la colilla en lo primero que arda cerca.
      const butt = npc.smoker ? free.map((s) => ({ s, d: Math.hypot(s.x - npc.x, s.z - npc.z) })).filter(({ d }) => d < 2.4).sort((a, b) => a.d - b.d)[0]?.s : undefined;
      const useButt = !!butt && (!own || Math.random() < 0.5);
      const spawn = useButt ? butt : own;
      if (!spawn) continue;
      this.pending = { npc, spawn, left: SLIP_SECONDS, how: useButt ? "soltó una colilla encendida" : SLIPS[item.kind] };
      host.say(npc, pick(useButt ? CAREFREE_LINES.butt : CAREFREE_LINES.slip));
      host.warn(npc);
      return;
    }
  }
}

import type { NavGrid, NavPoint } from "../world/navgrid";

/**
 * Cabeza de Nickolai. Pasea por el campamento, acompaña a quien se lo pide y
 * compite en el desafío. Solo decide y se mueve; el motor aplica los efectos.
 */
export type FoxMode = "roam" | "follow" | "rival";

export interface FoxBody { x: number; z: number; vx: number; vz: number; facing: number }
interface FoxFire { id: string; hp: number; age: number; spawn: NavPoint }
interface FoxRabbit extends NavPoint { id: string }

export interface FoxWorld {
  nav: NavGrid;
  player: NavPoint & { facing: number };
  /** Foco al que está rociando el jugador, si hay alguno. */
  playerFire: string | null;
  fires: readonly FoxFire[];
  rabbits: readonly FoxRabbit[];
  /** Hay oleada o desafío en marcha. */
  active: boolean;
  home: NavPoint;
  canShoot: (x: number, z: number, tx: number, tz: number) => boolean;
  move: (body: FoxBody, dt: number) => void;
  hitFire: (id: string, damage: number) => void;
  calm: (id: string) => void;
  warp: (body: FoxBody, to: NavPoint) => void;
}

/** Ritmo del rival por dificultad: velocidad, daño por segundo y reflejos. */
export interface FoxSkill { speed: number; power: number; reaction: number }
export const HELPER_SKILL: FoxSkill = { speed: 4.1, power: 34, reaction: 0.35 };

const SHOOT = 2.75;
const SAFE = 2.05;

export class FoxAlly {
  mode: FoxMode = "roam";
  skill: FoxSkill = HELPER_SKILL;
  /** Conejos que aún necesita en el desafío; en compañía siempre ayuda. */
  wantsRabbits = true;
  spraying: NavPoint | null = null;
  private path: NavPoint[] = [];
  private goal: NavPoint | null = null;
  private repath = 0;
  private think = 0;
  private rest = 1.5;
  private task: { kind: "fire" | "rabbit"; id: string } | null = null;
  private stuck = 0;
  private last: NavPoint = { x: 0, z: 0 };

  constructor(readonly body: FoxBody) {}

  setMode(mode: FoxMode, skill = HELPER_SKILL) {
    this.mode = mode;
    this.skill = skill;
    this.wantsRabbits = true;
    this.task = null;
    this.path = [];
    this.goal = null;
    this.spraying = null;
    this.rest = mode === "roam" ? 2 : 0;
  }

  stop() {
    this.body.vx = this.body.vz = 0;
    this.spraying = null;
  }

  update(dt: number, world: FoxWorld) {
    this.spraying = null;
    this.think -= dt;
    if (this.mode !== "roam" && world.active) {
      if (this.think <= 0 || !this.taskAlive(world)) {
        this.think = this.skill.reaction;
        this.chooseTask(world);
      }
      if (this.task) {
        this.work(dt, world);
        return;
      }
    } else this.task = null;
    if (this.mode === "follow") this.accompany(dt, world);
    else this.wander(dt, world);
  }

  private taskAlive(world: FoxWorld) {
    const { task } = this;
    if (!task) return false;
    return task.kind === "fire" ? world.fires.some((f) => f.id === task.id) : world.rabbits.some((r) => r.id === task.id);
  }

  private chooseTask(world: FoxWorld) {
    const { body } = this;
    let best: FoxAlly["task"] = null;
    let bestCost = Infinity;
    const consider = (kind: "fire" | "rabbit", id: string, at: NavPoint, extra: number) => {
      const fromPlayer = Math.hypot(at.x - world.player.x, at.z - world.player.z);
      // De acompañante se queda cerca; de rival va por todo el mapa.
      if (this.mode === "follow" && fromPlayer > (kind === "fire" ? 9.5 : 7)) return;
      // Lo que ya empezó tiene preferencia: así no duda entre dos objetivos.
      const keep = this.task?.id === id ? -2.5 : 0;
      const cost = Math.hypot(at.x - body.x, at.z - body.z) + extra + keep;
      if (cost < bestCost) { bestCost = cost; best = { kind, id }; }
    };
    for (const fire of world.fires) {
      if (fire.age < 0) continue;
      // Acompañante: refuerza el foco del jugador. Rival: busca los suyos.
      const shared = fire.id === world.playerFire ? (this.mode === "follow" ? -4 : 5) : 0;
      consider("fire", fire.id, fire.spawn, shared);
    }
    if (this.wantsRabbits) for (const rabbit of world.rabbits) consider("rabbit", rabbit.id, rabbit, this.mode === "follow" ? 2 : -1);
    this.task = best;
  }

  private work(dt: number, world: FoxWorld) {
    const { body, task } = this;
    if (!task) return;
    if (task.kind === "rabbit") {
      const rabbit = world.rabbits.find((r) => r.id === task.id)!;
      if (Math.hypot(rabbit.x - body.x, rabbit.z - body.z) < 1.15) {
        this.halt(dt, world);
        this.face(rabbit, dt);
        world.calm(rabbit.id);
        this.task = null;
        return;
      }
      this.travel(rabbit, this.skill.speed, dt, world);
      return;
    }
    const fire = world.fires.find((f) => f.id === task.id)!;
    const dist = Math.hypot(fire.spawn.x - body.x, fire.spawn.z - body.z);
    if (dist < SAFE) {
      // Demasiado cerca: da un paso atrás, como manda el manual.
      const away = { x: body.x + ((body.x - fire.spawn.x) / Math.max(0.1, dist)) * 1.2, z: body.z + ((body.z - fire.spawn.z) / Math.max(0.1, dist)) * 1.2 };
      this.steer(away, 2.2, dt, world);
      this.face(fire.spawn, dt * 2);
      return;
    }
    if (dist <= SHOOT + 0.25 && world.canShoot(body.x, body.z, fire.spawn.x, fire.spawn.z)) {
      this.halt(dt, world);
      this.face(fire.spawn, dt);
      this.spraying = fire.spawn;
      world.hitFire(fire.id, this.skill.power * dt);
      return;
    }
    // Punto de tiro en la línea entre el foco y el zorro.
    const spot = { x: fire.spawn.x + ((body.x - fire.spawn.x) / dist) * SHOOT * 0.92, z: fire.spawn.z + ((body.z - fire.spawn.z) / dist) * SHOOT * 0.92 };
    this.travel(spot, this.skill.speed, dt, world);
  }

  private accompany(dt: number, world: FoxWorld) {
    const { body } = this;
    const { player } = world;
    const dist = Math.hypot(player.x - body.x, player.z - body.z);
    if (dist > 15) {
      const near = world.nav.nearestFree(player.x - Math.sin(player.facing) * 1.6, player.z - Math.cos(player.facing) * 1.6);
      if (near) world.warp(body, near);
      return;
    }
    if (dist > 2.1) this.travel({ x: player.x, z: player.z }, Math.min(this.skill.speed, 1.2 + (dist - 1.6) * 2.2), dt, world);
    else {
      this.path = [];
      this.halt(dt, world);
      this.face(player, dt * 0.6);
    }
  }

  private wander(dt: number, world: FoxWorld) {
    if (this.rest > 0) {
      this.rest -= dt;
      this.halt(dt, world);
      return;
    }
    if (!this.goal) {
      const a = Math.random() * Math.PI * 2;
      const r = 2.5 + Math.random() * 7;
      this.goal = world.nav.nearestFree(world.home.x + Math.cos(a) * r, world.home.z + Math.sin(a) * r);
      this.path = [];
      if (!this.goal) { this.rest = 1; return; }
    }
    if (Math.hypot(this.goal.x - this.body.x, this.goal.z - this.body.z) < 0.5) {
      this.goal = null;
      this.path = [];
      this.rest = 2 + Math.random() * 4;
      return;
    }
    this.travel(this.goal, 1.35, dt, world);
  }

  /** Va hacia un punto: recto si puede y, si no, rodeando obstáculos. */
  private travel(to: NavPoint, speed: number, dt: number, world: FoxWorld) {
    const { body } = this;
    this.repath -= dt;
    if (this.repath <= 0) {
      this.repath = 0.5;
      this.path = world.nav.clear(body.x, body.z, to.x, to.z) ? [to] : world.nav.path(body, to) ?? [to];
    }
    while (this.path.length > 1 && Math.hypot(this.path[0].x - body.x, this.path[0].z - body.z) < 0.35) this.path.shift();
    this.steer(this.path[0] ?? to, speed, dt, world);
    // Si apenas avanza, recalcula; si sigue atascado, salta a un sitio libre.
    const moved = Math.hypot(body.x - this.last.x, body.z - this.last.z);
    this.last = { x: body.x, z: body.z };
    this.stuck = moved < speed * dt * 0.25 ? this.stuck + dt : Math.max(0, this.stuck - dt * 2);
    if (this.stuck > 0.6) this.path = world.nav.path(body, to) ?? this.path;
    if (this.stuck > 2.2) {
      this.stuck = 0;
      const next = this.path[Math.min(1, this.path.length - 1)] ?? to;
      const free = world.nav.nearestFree(next.x, next.z);
      if (free) world.warp(body, free);
      else this.goal = null;
    }
  }

  private steer(to: NavPoint, speed: number, dt: number, world: FoxWorld) {
    const { body } = this;
    const dx = to.x - body.x;
    const dz = to.z - body.z;
    const d = Math.max(0.001, Math.hypot(dx, dz));
    const v = Math.min(speed, d / Math.max(dt, 0.001));
    const k = 1 - Math.exp(-11 * dt);
    body.vx += ((dx / d) * v - body.vx) * k;
    body.vz += ((dz / d) * v - body.vz) * k;
    world.move(body, dt);
    this.turn(Math.atan2(dx, dz), dt * 10);
  }

  private halt(dt: number, world: FoxWorld) {
    const k = Math.exp(-12 * dt);
    this.body.vx *= k;
    this.body.vz *= k;
    world.move(this.body, dt);
  }

  private face(at: NavPoint, dt: number) {
    this.turn(Math.atan2(at.x - this.body.x, at.z - this.body.z), dt * 9);
  }

  private turn(angle: number, k: number) {
    const d = ((angle - this.body.facing + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    this.body.facing += d * Math.min(1, k);
  }
}

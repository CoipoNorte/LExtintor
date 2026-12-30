import { BERRY, CAN, LOG, TRASH } from "./petArt";

/** Los dos juegos movidos de MiPudu, en puntos de su pantalla: 48 de ancho y 24 hasta el suelo. */
export const FIELD = { w: 48, floor: 24 } as const;
export type Put = (art: readonly string[], x: number, y: number, flip?: boolean) => void;
export interface PetGame {
  /** Lo conseguido: troncos saltados o bayas atrapadas. */
  count: number;
  readonly goal: number;
  done: boolean;
  /** `dir`: hacia dónde se pide ir, de −1 a 1. */
  step(dt: number, tap: boolean, dir: number): "good" | "bad" | "tick" | null;
  draw(put: Put, art: readonly string[], beat: number): void;
}

/** «Salta troncos»: un toque, un salto. Un tropezón y se acaba. */
const JUMP = { v: 40, g: 80, x: 4 } as const;
export class LogRun implements PetGame {
  count = 0; done = false; y = 0; private v = 0;
  readonly goal = 10;
  logs: Array<{ x: number; can: boolean; passed: boolean }> = [{ x: 50, can: false, passed: false }];
  constructor(private random: () => number) {}
  get speed() { return Math.min(32, 20 + this.count * 0.8); }
  step(dt: number, tap: boolean) {
    if (this.done) return null;
    let cue: "good" | "tick" | null = null;
    if (tap && this.y === 0) { this.v = JUMP.v; cue = "tick"; }
    if (this.v || this.y) { this.y += this.v * dt; this.v -= JUMP.g * dt; if (this.y <= 0) this.y = this.v = 0; }
    for (const log of this.logs) {
      log.x -= this.speed * dt;
      if (log.x < JUMP.x + 9 && log.x + 3 > JUMP.x + 3 && this.y < 2.6) { this.done = true; return "bad"; }
      if (!log.passed && log.x + 4 < JUMP.x + 3) { log.passed = true; this.count++; cue = "good"; }
    }
    this.logs = this.logs.filter((log) => log.x > -6);
    const last = this.logs[this.logs.length - 1];
    if (!last || last.x < 12) this.logs.push({ x: Math.max(50, (last?.x ?? 0) + 38 + this.random() * 20), can: this.random() < 0.4, passed: false });
    if (this.count >= 20) this.done = true;
    return cue;
  }
  draw(put: Put, art: readonly string[], beat: number) {
    put(art, JUMP.x, FIELD.floor - art.length - Math.round(this.y) - (this.y ? 0 : beat), true);
    for (const { x, can } of this.logs) put(can ? CAN : LOG, Math.round(x), FIELD.floor - 3);
  }
}

/** «Lluvia de bayas»: se corre a un lado y a otro; la basura resta. */
const RAIN = { time: 18, every: 0.8, fall: 13, pace: 26, wide: 12 } as const;
export class BerryRain implements PetGame {
  count = 0; done = false; x = 18;
  readonly goal = 7;
  left: number = RAIN.time; private wait = 0.2; private side = 1;
  drops: Array<{ x: number; y: number; bad: boolean }> = [];
  constructor(private random: () => number) {}
  step(dt: number, _tap: boolean, dir: number) {
    if (this.done) return null;
    let cue: "good" | "bad" | null = null;
    this.x = Math.max(0, Math.min(FIELD.w - RAIN.wide, this.x + dir * RAIN.pace * dt)); if (dir) this.side = Math.sign(dir);
    this.left -= dt;
    if ((this.wait -= dt) <= 0 && this.left > 2) { this.wait = RAIN.every; this.drops.push({ x: 1 + Math.floor(this.random() * (FIELD.w - 5)), y: -3, bad: this.random() < 0.24 }); }
    this.drops = this.drops.filter((d) => {
      d.y += RAIN.fall * dt;
      if (d.y > 10 && d.y < FIELD.floor - 2 && d.x + 3 > this.x + 1 && d.x < this.x + RAIN.wide - 1) { if (d.bad) { this.count = Math.max(0, this.count - 1); cue = "bad"; } else { this.count++; cue = "good"; } return false; }
      return d.y < FIELD.floor - 2;
    });
    if (this.left <= 0) this.done = true;
    return cue;
  }
  draw(put: Put, art: readonly string[], beat: number) {
    put(art, Math.round(this.x), FIELD.floor - art.length - beat, this.side > 0);
    for (const { x, y, bad } of this.drops) put(bad ? TRASH : BERRY, x, Math.round(y));
  }
}

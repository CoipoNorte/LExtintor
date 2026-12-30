import type { LevelDef } from "../world/levelTypes";

/** Lo que se mueve solo en los pisos altos: ceniceros, duchas, cafeteras, oro y proyectores que chispean. */
interface Fx { spawn: (x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, color: number, size: number, end: number, alpha?: number) => void }
export interface MoodHost { puffs: Fx; embers: Fx; player: { x: number; z: number }; spark: (near: number) => void; smokers: ReadonlyArray<{ x: number; z: number; facing: number }> }
const rand = (a: number, b: number) => a + Math.random() * (b - a);
/** Más allá no se ve: no se gasta. */
const SIGHT = 11;
export class TowerMood {
  private items: Array<{ kind: string; x: number; y: number; z: number; wait: number }>;
  private puff = 0;
  constructor(level: LevelDef) {
    this.items = level.furniture.filter((f) => ["ashtray", "shower", "bath", "espresso", "projector", "gold", "stove"].includes(f.kind))
      .map((f) => ({ kind: f.kind, x: f.x, y: (f.elevation ?? 0) + f.h, z: f.z, wait: rand(0.2, 3) }));
  }
  update(dt: number, host: MoodHost) {
    const { puffs, embers, player } = host;
    for (const item of this.items) {
      const far = Math.hypot(item.x - player.x, item.z - player.z);
      if ((item.wait -= dt) > 0 || far > SIGHT) continue;
      const { x, y, z } = item;
      if (item.kind === "projector") {
        // Chispazo corto y ruidoso: avisa de que ahí va a haber fuego eléctrico.
        item.wait = rand(2.4, 5.5);
        for (let i = 0; i < 9; i++) embers.spawn(x + rand(-0.1, 0.1), y, z + rand(-0.1, 0.1), rand(-1.5, 1.5), rand(0.8, 2.6), rand(-1.5, 1.5), rand(0.25, 0.6), i % 2 ? 0xfff0a8 : 0x9fdcff, 0.09, 0.01, 4);
        host.spark(far);
      } else if (item.kind === "gold") { item.wait = rand(0.7, 1.8); puffs.spawn(x + rand(-0.4, 0.4), y + rand(-0.2, 0.2), z + rand(-0.3, 0.3), 0, 0.16, 0, 0.8, 0xffeaa0, 0.06, 0.01, 0.9); }
      else {
        const smoke = item.kind === "ashtray";
        item.wait = smoke ? 0.5 : rand(0.35, 0.7);
        puffs.spawn(x + rand(-0.08, 0.08), y + 0.08, z + rand(-0.08, 0.08), rand(-0.06, 0.06), smoke ? 0.4 : 0.6, rand(-0.06, 0.06), smoke ? 1.8 : 1.2, smoke ? 0x9a9691 : 0xffffff, 0.07, 0.24, smoke ? 0.4 : 0.3);
      }
    }
    if ((this.puff -= dt) > 0) return;
    this.puff = 0.6;
    for (const s of host.smokers) if (Math.hypot(s.x - player.x, s.z - player.z) < SIGHT) puffs.spawn(s.x + Math.sin(s.facing + 0.6) * 0.34, 0.72, s.z + Math.cos(s.facing + 0.6) * 0.34, rand(-0.05, 0.05), 0.34, rand(-0.05, 0.05), 1.6, 0xa8a39d, 0.05, 0.2, 0.4);
  }
}

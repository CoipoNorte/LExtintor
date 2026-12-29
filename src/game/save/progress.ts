import { Store } from "./idb";
import { GENERATOR_VERSION } from "../world/level";
import { TOP_FLOOR } from "../tower/tower";
import { parseExtinguisherType, type ExtinguisherType } from "../rules/extinguishers";
import type { FloorClearInfo } from "../engine";

export interface RunSave {
  version: 1;
  generatorVersion: number;
  runId: string;
  savedAt: number;
  phase: "playing" | "floorclear";
  floor: number;
  seed: number;
  score: number;
  panic: number;
  elapsed: number;
  extinguished: number;
  streak: number;
  lastExtinguish: number;
  initialFires: number;
  spreadTotal: number;
  spreadRemaining: number;
  player: { x: number; z: number; facing: number };
  npcs: Array<{ id: string; x: number; z: number; state: "panic" | "walk" | "safe" }> | null;
  debris: Array<{ id: string; cleared: boolean; progress: number }> | null;
  fires: Array<{ id: string; hp: number; maxHp: number; age: number; seed: number }>;
  extinguisher?: ExtinguisherType;
  /** Qué extintor queda en cada sitio del piso, tras los cambios. */
  stations?: Array<{ id: string; extinguisher: ExtinguisherType }>;
  /** Se usó el Tipo X: el turno no cuenta para los récords. */
  xUsed?: boolean;
  cleared: boolean;
  floorClear: FloorClearInfo | null;
}

const SLOT = "active";
const store = new Store("raton-bombero-progress", "checkpoints");

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object";
const number = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;

export function validSave(v: unknown): v is RunSave {
  if (!record(v)) return false;
  const fail = (why: string) => {
    if (typeof process !== "undefined" && process.env?.RATON_DEBUG) console.error("[validSave]", why);
    return false;
  };
  // Los pisos 1 a 10 no cambiaron con los de la torre: esos turnos siguen valiendo.
  const known = v.generatorVersion === GENERATOR_VERSION || [18, 19, 20].includes(v.generatorVersion as number) && number(v.floor, 1, 10);
  if (v.version !== 1 || !known) return fail("version");
  if (typeof v.runId !== "string" || !v.runId || !number(v.savedAt)) return fail("runId/savedAt");
  if (v.phase !== "playing" && v.phase !== "floorclear") return fail("phase");
  if (!number(v.floor, 1, TOP_FLOOR) || !Number.isInteger(v.floor) || !number(v.seed, 0, 2 ** 32 - 1)) return fail("floor/seed");
  if (!number(v.score) || !number(v.panic, 0, 100) || !number(v.elapsed) || !number(v.extinguished)) return fail("score/panic");
  if (!number(v.streak, 1, 5) || !number(v.lastExtinguish, -100) || !number(v.initialFires, 1, 8)) return fail("streak");
  if (!number(v.spreadTotal, 1, 300) || !number(v.spreadRemaining, 0, v.spreadTotal)) return fail("spread");
  if (!record(v.player) || !number(v.player.x, -19, 19) || !number(v.player.z, -14.5, 14.5) || !number(v.player.facing, -10000, 10000)) return fail("player");
  if (!Array.isArray(v.fires) || v.fires.length > 12) return fail("fires");
  if (!v.fires.every((f: unknown) => record(f) && typeof f.id === "string" && number(f.hp, 0.001) && number(f.maxHp, 1) && f.hp <= f.maxHp && number(f.age, -1) && number(f.seed, 0, 1))) return fail("fire fields");
  if (new Set(v.fires.map((f) => f.id)).size !== v.fires.length) return fail("fire dupes");
  if (v.extinguisher !== undefined && parseExtinguisherType(String(v.extinguisher)) !== v.extinguisher) return fail("extinguisher");
  if (v.stations !== undefined) {
    if (!Array.isArray(v.stations) || v.stations.length > 8) return fail("stations");
    if (!v.stations.every((s: unknown) => record(s) && typeof s.id === "string" && parseExtinguisherType(String(s.extinguisher)) === s.extinguisher)) return fail("station fields");
    if (new Set(v.stations.map((s) => s.id)).size !== v.stations.length) return fail("station dupes");
  }
  if (v.cleared !== (v.fires.length === 0)) return fail("cleared");
  if (v.debris != null) {
    if (!Array.isArray(v.debris) || v.debris.length > 12) return fail("debris");
    if (!v.debris.every((d: unknown) => record(d) && typeof d.id === "string" && typeof d.cleared === "boolean" && number(d.progress, 0, 1))) return fail("debris fields");
    if (new Set(v.debris.map((d) => d.id)).size !== v.debris.length) return fail("debris dupes");
  }
  if (v.npcs != null) {
    if (!Array.isArray(v.npcs) || v.npcs.length > 12) return fail("npcs");
    if (!v.npcs.every((n: unknown) => record(n) && typeof n.id === "string" && number(n.x, -19, 19) && number(n.z, -14.5, 14.5) && (n.state === "panic" || n.state === "walk" || n.state === "safe"))) return fail("npc fields");
    if (new Set(v.npcs.map((n) => n.id)).size !== v.npcs.length) return fail("npc dupes");
  }
  if (v.phase === "floorclear") {
    const f = v.floorClear;
    if (!v.cleared || !record(f) || f.floor !== v.floor || f.nextFloor !== v.floor + 1 || f.score !== v.score ||
      !number(f.bonus) || !number(f.time) || !number(f.extinguished)) return fail("floorClear");
  } else if (v.floorClear !== null) return fail("floorClear present");
  return true;
}

export async function readProgress(): Promise<RunSave | null> {
  const value = await store.read<unknown>((s) => s.get(SLOT));
  if (value === undefined) return null;
  if (validSave(value)) return value;
  // Un turno viejo o incompatible no debe bloquear el juego: se borra y se empieza otro.
  await store.write((s) => s.delete(SLOT)).catch(() => undefined);
  return null;
}

export const wipeProgress = () => store.wipe();
/** El borrado no llegó a completarse: se vuelve a guardar. */
export const keepProgress = () => store.unseal();

export function writeProgress(save: RunSave | null): Promise<void> {
  if (save && !validSave(save)) return Promise.reject(new Error("La partida no pudo validarse para guardar."));
  return store.write((s) => save ? s.put(save, SLOT) : s.delete(SLOT));
}

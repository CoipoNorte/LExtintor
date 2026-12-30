import { campSpots, type CampSpotKind } from "../rules/campSpots";
import type { LevelDef } from "./levelTypes";
import { lodgeName } from "./lodgeLevel";

/** Marcas del mapa del Forestal: qué se puede hacer y dónde, sacado de los propios objetos del nivel. */
export type MapIconId = "fire" | "grill" | "bow" | "fish" | "tower" | "canoe" | "tent" | "snail" | "bird" | "bee" | "picnic" | "paddles" | "clouds" | "carrot" | "grape" | "fruit" | "food" | "well" | "stall" | "ants" | "house" | "exit" | "bridge" | "water";
export type MapGroup = "play" | "food" | "place";
export interface MapMark { id: string; icon: MapIconId; group: MapGroup; name: string; x: number; z: number }

const SPOT: Partial<Record<CampSpotKind, [MapIconId, MapGroup, string]>> = {
  fire: ["fire", "play", "Fogata"], grill: ["grill", "food", "Parrilla"], archery: ["bow", "play", "Tiro con arco"], fishing: ["fish", "play", "Pesca"],
  tower: ["tower", "play", "Mirador"], canoe: ["canoe", "play", "Canoa"], gallery: ["bow", "play", "Galería de arco"], race: ["snail", "play", "Carrera de caracoles"],
  birds: ["bird", "play", "Vuelo de pájaros"], bees: ["bee", "play", "Salto de abejas"], picnic: ["picnic", "play", "Pícnic"], paddles: ["paddles", "play", "Tenis"],
  clouds: ["clouds", "play", "Mirar nubes"], tent: ["tent", "place", "Carpa"],
};
const THING: Record<string, [MapIconId, MapGroup, string]> = {
  carrots: ["carrot", "food", "Cosecha de zanahorias"], vine: ["grape", "food", "Lluvia de uvas"], fruittree: ["fruit", "food", "Árbol frutal"], longtable: ["food", "food", "Sándwiches"],
  stall: ["stall", "food", "Puesto de canastas"], well: ["well", "place", "Pozo"], cabin: ["house", "place", "Casona de Anya"], crossing: ["bridge", "place", "Puente"],
};
/** Lo repetido y cercano se marca una sola vez: fogatas vecinas, bancales, hileras. */
const NEAR: Partial<Record<MapIconId, number>> = { fire: 11, tent: 9, fish: 12, canoe: 12, carrot: 14, grape: 14, fruit: 8, food: 12, picnic: 5 };

export function mapMarks(level: LevelDef, extra: ReadonlyArray<Omit<MapMark, "id">> = []): MapMark[] {
  const marks: MapMark[] = [];
  const add = (icon: MapIconId, group: MapGroup, name: string, x: number, z: number) => {
    if (marks.some((m) => m.icon === icon && Math.hypot(m.x - x, m.z - z) < (NEAR[icon] ?? 2.5))) return;
    marks.push({ id: `${icon}-${marks.length}`, icon, group, name, x, z });
  };
  for (const m of extra) add(m.icon, m.group, m.name, m.x, m.z);
  for (const spot of campSpots(level)) {
    const def = SPOT[spot.kind];
    if (!def) continue;
    const lodge = spot.item.kind === "lodge";
    add(lodge ? "house" : def[0], def[1], lodge ? lodgeName(spot.item.variant) : def[2], spot.x, spot.z);
  }
  for (const f of level.furniture) { const def = THING[f.kind]; if (def) add(...def, f.x, f.z); }
  return marks;
}

/** El Mapa de Lola se gana paseando con ella: después enseña a todo el mundo, estén donde estén. */
export const LOLA_MAP = { seconds: 120, key: "raton-bombero:lola-map:v1" };
export class LolaMap {
  time = 0;
  constructor() {
    try { const n = Number(localStorage.getItem(LOLA_MAP.key)); if (Number.isFinite(n) && n > 0) this.time = Math.min(LOLA_MAP.seconds, n); } catch { /* sin almacenamiento */ }
  }
  get open() { return this.time >= LOLA_MAP.seconds; }
  get left() { return Math.max(0, Math.ceil(LOLA_MAP.seconds - this.time)); }
  /** Segundos en compañía de Lola. Devuelve true justo cuando se consigue. */
  walk(dt: number): boolean {
    if (this.open) return false;
    const before = Math.floor(this.time / 10);
    this.time = Math.min(LOLA_MAP.seconds, this.time + dt);
    if (Math.floor(this.time / 10) !== before || this.open) this.store();
    return this.open;
  }
  unlock() { this.time = LOLA_MAP.seconds; this.store(); }
  private store() { try { localStorage.setItem(LOLA_MAP.key, String(Math.floor(this.time))); } catch { /* sin almacenamiento */ } }
}

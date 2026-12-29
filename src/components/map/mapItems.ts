import type { HudState, KeyFolk, LevelInfo } from "../../game/engine";
import { EXTINGUISHER_NAMES } from "../../game/rules/extinguishers";
import type { MapGroup, MapIconId } from "../../game/world/worldMap";

export type MapLayer = MapGroup | "folk" | "picnic" | "key";
type Folk = NonNullable<HudState["folk"]>[number];
/** Algo del mapa que se puede tocar, buscar y marcar. */
export interface MapItem {
  key: string; name: string; x: number; z: number;
  layer: MapLayer | "zone" | "tool" | "goal";
  icon?: MapIconId; folk?: Folk; picnic?: { id: string; muted: boolean };
  /** Personaje que importa, y para qué. */
  who?: KeyFolk; note?: string;
  /** Ancho del edificio, en metros: su nombre va escrito en el techo. */
  built?: number;
}
/** Campistas y bomberos de relleno: se ven, pero sin rótulo. */
export const nameless = (name: string) => /Campista|^Bombero/.test(name);

export function mapItems(hud: HudState, level: LevelInfo): MapItem[] {
  const list: MapItem[] = [];
  if (hud.goal) list.push({ key: "goal", name: "Tu encargo", note: hud.goalName ?? undefined, layer: "goal", ...hud.goal });
  hud.people.forEach((who) => list.push({ key: `key-${who.name}`, name: who.name, note: who.note, x: who.x, z: who.z, layer: "key", folk: who, who }));
  level.plan?.builds.forEach((b, i) => { if (b.name && !level.marks?.some((m) => m.name === b.name)) list.push({ key: `built-${i}`, name: b.name, x: b.x, z: b.z, layer: "zone", built: Math.max(b.w, 3) }); });
  for (const m of level.marks ?? []) list.push({ key: m.id, name: m.name, x: m.x, z: m.z, layer: m.group, icon: m.icon });
  hud.picnics.forEach((p) => list.push({ key: `picnic-${p.id}`, name: "Pícnic servido", x: p.x, z: p.z, layer: "picnic", icon: "picnic", picnic: p }));
  hud.folk?.forEach((who, i) => !hud.people.some((p) => p.name === who.name) && list.push({ key: `folk-${i}`, name: who.name, x: who.x, z: who.z, layer: "folk", folk: who }));
  for (const m of level.landmarks ?? []) if (!list.some((o) => (o.built || o.icon && o.name.startsWith(m.name)) && (o.name === m.name || Math.hypot(o.x - m.x, o.z - m.z) < 4.5))) list.push({ key: `zone-${m.name}`, name: m.name, x: m.x, z: m.z, layer: "zone" });
  if (!level.landmarks) {
    if (!hud.scenario && !hud.tutorial) list.push({ key: "stairs", name: hud.cleared ? "Escalera abierta" : "Escalera cerrada", ...hud.stairs, layer: "tool" });
    level.stations.forEach((s, i) => list.push({ key: `station-${i}`, name: `Extintor ${s.extinguisher} · ${EXTINGUISHER_NAMES[s.extinguisher]}`, x: s.x, z: s.z, layer: "tool" }));
    for (const r of level.rooms) if (!r.hall) list.push({ key: `room-${r.id}`, name: r.name, x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, layer: "zone" });
  }
  return list;
}

export interface Pin { key: string; /** En píxeles de pantalla. */ x: number; y: number; r: number; label?: string; always?: boolean; /** El icono sale siempre; el rótulo, si cabe. */ soft?: boolean }
/** Qué iconos y rótulos caben sin pisarse: los primeros de la lista mandan. */
export function declutter(pins: readonly Pin[], taken: ReadonlyArray<{ x: number; y: number; w: number; h: number }> = []): { icons: Set<string>; labels: Set<string> } {
  const icons: Pin[] = [];
  const boxes = taken.map(({ x, y, w, h }) => ({ x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 }));
  for (const pin of pins) if (pin.always || !icons.some((o) => Math.hypot(o.x - pin.x, o.y - pin.y) < (o.r + pin.r) * 0.86)) icons.push(pin);
  const labels = new Set<string>();
  for (const pin of icons) {
    if (!pin.label) continue;
    const half = pin.label.length * 3.4 + 3;
    const box = { x0: pin.x - half, x1: pin.x + half, y0: pin.y + pin.r + 1, y1: pin.y + pin.r + 16 };
    if ((!pin.always || pin.soft) && (boxes.some((b) => b.x0 < box.x1 && b.x1 > box.x0 && b.y0 < box.y1 && b.y1 > box.y0)
      || icons.some((o) => o !== pin && o.x + o.r > box.x0 && o.x - o.r < box.x1 && o.y + o.r > box.y0 && o.y - o.r < box.y1))) continue;
    boxes.push(box);
    labels.add(pin.key);
  }
  return { icons: new Set(icons.map((p) => p.key)), labels };
}

import { expect, it } from "vitest";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders } from "../src/game/world/level";
import { NavGrid } from "../src/game/world/navgrid";
import { checkScenarioNavigation, generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { getScenario, type ScenarioId } from "../src/game/world/scenarios";
import { groundLayers, siteOf } from "../src/game/sites";
import { LOOKS, SECTORS } from "../src/game/sites/venueLooks";
import { LAYOUTS } from "../src/game/sites/venueRooms";

const ZONE = new Map<string, ScenarioId>([...SECTORS.map((v) => [v.id, v.zone as ScenarioId] as const), ["atrio", "laboratorio"]]);
it("todos los locales tienen su reparto", () => expect(LOOKS.map((v) => v.id).filter((id) => id !== "juegos" && !LAYOUTS[id])).toEqual([]));
it.each(Object.keys(LAYOUTS))("%s: nada choca y se llega a todo", (wing) => {
  const zone = ZONE.get(wing) ?? "centro", level = generateScenarioLevel(zone, wing), room = siteOf(zone, wing)!, solids = levelColliders(level), nav = new NavGrid(level.width, level.depth, solids), bad: string[] = [];
  const size = (f: { rot: number; w: number; d: number }) => Math.abs(Math.sin(f.rot)) > 0.7 ? [f.d, f.w] : [f.w, f.d];
  const flat = level.furniture.filter((f) => f.h > 0.12 && f.kind !== "doorway").map((f) => { const [w, d] = size(f); return { n: `${f.kind}(${f.x.toFixed(1)}, ${f.z.toFixed(1)})`, x: f.x, z: f.z, w, d }; });
  const all = [...flat, ...level.walls.filter((w) => (w.h ?? 1) > 0.2).map((w) => ({ n: `muro(${w.x}, ${w.z.toFixed(1)})`, ...w }))];
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => { if (!(a.n.startsWith("muro") && b.n.startsWith("muro")) && Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 0.12 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 0.12) bad.push(`${a.n} choca con ${b.n}`); }));
  const reach = (n: string, x: number, z: number, max: number) => { const at = nav.nearestFree(x, z); if (!at || Math.hypot(at.x - x, at.z - z) > max || !nav.path(level.playerStart, at)) bad.push(`no se llega: ${n} (${x}, ${z})`); };
  for (const s of level.npcSpots) reach("visita", s.x, s.z, 0.5);
  for (const s of level.extinguisherStations) reach("extintor", s.x, s.z, 0.9);
  for (const s of level.extinguisherStations) if (blocksPoint(solids, s.x, s.z, 0.3)) bad.push(`extintor tapado (${s.x}, ${s.z})`);
  for (const s of room.folk) reach("persona", s.x, s.z, 0.9);
  // Quien atiende la zona y las visitas se paran en suelo libre, no dentro de un mueble.
  const crew = getScenario(zone)!.center.rabbits.map((r, i) => ({ x: room.crew?.[i][0] ?? r.x, z: room.crew?.[i][1] ?? r.z }));
  for (const s of [...crew, ...room.folk, ...level.npcSpots]) if (blocksPoint(solids, s.x, s.z, 0.3)) bad.push(`persona metida en algo (${s.x}, ${s.z}): ${level.furniture.filter((f) => f.h > 0.12 && Math.hypot(f.x - s.x, f.z - s.z) < 1.6).map((f) => `${f.kind} ${f.x.toFixed(1)}, ${f.z.toFixed(1)}`).join("; ")}`);
  for (const s of room.plan.hazards) reach("riesgo", s.x, s.z, 0.5);
  for (const s of level.doors ?? []) reach("puerta", s.x, s.z, 0.8);
  for (const f of level.furniture.filter((f) => f.play)) reach(`juego ${f.kind}`, f.x, f.z, Math.max(...size(f)) / 2 + 0.8);
  if (blocksPoint(solids, level.playerStart.x, level.playerStart.z, 0.34)) bad.push("inicio tapado");
  bad.push(...checkScenarioNavigation(level).unreachableSpawns.map((s) => `foco sin acceso: ${JSON.stringify(s).slice(0, 80)}`));
  const layers = Math.max(...groundLayers(room.ground)); if (layers > 6) bad.push(`capas de piso: ${layers}`);
  expect(bad).toEqual([]);
});

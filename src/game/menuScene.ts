import { blocksPoint, clearLine, type Rect } from "./geometry";
import type { LevelDef } from "./level";

/**
 * Escenas del fondo de la portada: la oficina trabajando o en apuros, y el
 * campamento en calma o con focos. Cambia en cada visita, nunca dos iguales
 * seguidas. El laboratorio del tutorial no sale: destriparía la sorpresa.
 */
export interface MenuScene { place: "office" | "forest"; fire: boolean; floor: number }
export type MenuAct = "work" | "talk" | "walk" | "rest";
export interface MenuActor { act: MenuAct; x: number; z: number; facing: number; path?: [{ x: number; z: number }, { x: number; z: number }] }

const LAST_KEY = "raton-bombero:portada:v1";
export function pickMenuScene(random = Math.random): MenuScene {
  const scenes = ["office", "office-fire", "forest", "forest-fire"];
  let last: string | null = null;
  try { last = localStorage.getItem(LAST_KEY); } catch { /* sin almacenamiento */ }
  const options = scenes.filter((scene) => scene !== last);
  const id = options[Math.floor(random() * options.length)];
  try { localStorage.setItem(LAST_KEY, id); } catch { /* sin almacenamiento */ }
  return { place: id.startsWith("office") ? "office" : "forest", fire: id.endsWith("fire"), floor: 1 + Math.floor(random() * 40) };
}

const WORKPLACES: Record<string, MenuAct> = { desk: "work", printer: "work", rack: "work", counter: "work", cabinet: "work", shelf: "work", cooler: "rest", table: "rest", plant: "rest" };

/** Reparte tareas por la oficina: quien teclea, quien charla y quien va de un lado a otro. */
export function officeActors(level: LevelDef, colliders: Rect[], count: number): MenuActor[] {
  const actors: MenuActor[] = [];
  const free = (x: number, z: number, gap = 1.1) => !blocksPoint(colliders, x, z, 0.3) && actors.every((a) => Math.hypot(a.x - x, a.z - z) > gap);
  const perRoom = new Map<number, number>();
  for (const item of level.furniture) {
    const act = WORKPLACES[item.kind];
    if (!act || actors.length >= count - 6 || (perRoom.get(item.room) ?? 0) >= 2) continue;
    const reach = item.d / 2 + 0.42;
    const x = item.x + Math.sin(item.rot) * reach;
    const z = item.z + Math.cos(item.rot) * reach;
    if (!free(x, z)) continue;
    actors.push({ act, x, z, facing: act === "work" ? item.rot + Math.PI : item.rot });
    perRoom.set(item.room, (perRoom.get(item.room) ?? 0) + 1);
  }
  for (const spot of level.npcSpots) {
    if (actors.length >= count) break;
    // Una pareja que charla cara a cara; si no caben dos, alguien que pasea.
    if (actors.length % 2 === 0 && free(spot.x - 0.42, spot.z, 0.8) && free(spot.x + 0.42, spot.z, 0.8)) {
      actors.push({ act: "talk", x: spot.x - 0.42, z: spot.z, facing: Math.PI / 2 }, { act: "rest", x: spot.x + 0.42, z: spot.z, facing: -Math.PI / 2 });
      continue;
    }
    if (!free(spot.x, spot.z)) continue;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const to = { x: spot.x + Math.sin(a) * 2.4, z: spot.z + Math.cos(a) * 2.4 };
      if (!free(to.x, to.z) || !clearLine(colliders, spot.x, spot.z, to.x, to.z)) continue;
      actors.push({ act: "walk", x: spot.x, z: spot.z, facing: a, path: [{ x: spot.x, z: spot.z }, to] });
      break;
    }
  }
  return actors;
}

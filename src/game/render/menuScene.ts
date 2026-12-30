import { blocksPoint, clearLine, type Rect } from "../world/geometry";
import type { LevelDef } from "../world/levelTypes";
import type { ScenarioId } from "../world/scenarios";

/**
 * Escenas del fondo de la portada: la oficina, los diez mapas y sus edificios
 * más vistosos, en calma o con focos. Cambia en cada visita y no repite hasta
 * haberlas mostrado casi todas. El laboratorio del tutorial no sale: destriparía la sorpresa.
 */
export interface MenuScene { place: "office" | ScenarioId; fire: boolean; floor: number; /** Sala de un edificio de la zona. */ wing?: string }
const ZONES: readonly ScenarioId[] = ["forest", "gasolinera", "cocina", "servidores", "fundidora", "centro", "laboratorio", "playa", "represa", "reserva", "basural"];
/** Edificios que merecen salir en la portada. */
export const MENU_ROOMS: ReadonlyArray<readonly [ScenarioId, string]> = [["centro", "hospital"], ["centro", "panaderia"], ["centro", "teatro"], ["centro", "mercado"], ["centro", "biblioteca"], ["servidores", "dragon"], ["servidores", "monono"], ["cocina", "fideos"], ["gasolinera", "bajitos"], ["fundidora", "reciclaje"], ["represa", "potable"], ["playa", "caleta"], ["playa", "puerto"]];
/** `lugar`, `lugar/sala` y, si arde, `-fire`. En la Reserva y bajo techo, siempre en calma. */
export const MENU_SCENES: readonly string[] = ["office", "office-fire", ...ZONES.flatMap((z) => z === "reserva" ? [z] : [z, `${z}-fire`]), ...MENU_ROOMS.map(([z, w]) => `${z}/${w}`)];
export type MenuAct = "work" | "talk" | "walk" | "rest";
export interface MenuActor { act: MenuAct; x: number; z: number; facing: number; path?: [{ x: number; z: number }, { x: number; z: number }] }

const LAST_KEY = "raton-bombero:portada:v1";
/** Cuántas escenas se recuerdan para no repetir. */
const MEMORY = 20;
/** Bajo techo se monta diez veces más rápido que un mapa abierto: es lo que sale al abrir el juego. */
const QUICK = MENU_SCENES.filter((id) => id.startsWith("office") || id.includes("/"));
export function pickMenuScene(random = Math.random, quick = false): MenuScene {
  let last: string[] = [];
  try { last = (localStorage.getItem(LAST_KEY) ?? "").split(",").filter((s) => MENU_SCENES.includes(s)); } catch { /* sin almacenamiento */ }
  const pool = quick ? QUICK : MENU_SCENES, fresh = pool.filter((scene) => !last.includes(scene));
  // Si ya salieron todas, entre las que hace más que no se ven.
  const options = fresh.length ? fresh : [...pool].sort((a, b) => last.indexOf(b) - last.indexOf(a)).slice(0, 4), id = options[Math.floor(random() * options.length)];
  try { localStorage.setItem(LAST_KEY, [id, ...last.filter((s) => s !== id)].slice(0, MEMORY).join(",")); } catch { /* sin almacenamiento */ }
  return sceneOf(id, random);
}
export function sceneOf(id: string, random = Math.random): MenuScene {
  const fire = id.endsWith("-fire"), [place, wing] = id.replace(/-fire$/, "").split("/");
  return { place: place as MenuScene["place"], fire, floor: 1 + Math.floor(random() * 40), ...(wing && { wing }) };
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

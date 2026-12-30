import type { ArcadeId } from "../arcade";
import { flatName, isFlat } from "../arcade/flat";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";

/**
 * Muebles que traen un juego dentro. Basta con ponerlos en cualquier mapa
 * (piso, casona, carpa o cabaña) para que se pueda jugar al acercarse.
 */
export interface Playable { game: ArcadeId; label: string; name: string }
export const PLAYABLES: Partial<Record<FurnitureKind, Playable>> = {
  perch: { game: "falcon", label: "Volar con Felipito", name: "Volar" },
  pingpong: { game: "pingpong", label: "Jugar al ping-pong", name: "Ping-pong" },
  teaset: { game: "matcha", label: "Preparar algo rico", name: "Preparar" },
  roulette: { game: "roulette", label: "Jugar a la ruleta", name: "Jugar" },
  lids: { game: "pans", label: "Practicar con las tapas", name: "Tapas" },
  range: { game: "rush", label: "Cocinar en hora punta", name: "Cocinar" },
  fryer: { game: "hood", label: "Limpiar la campana", name: "Limpiar" },
  woodoven: { game: "pizza", label: "Hacer pizzas", name: "Pizza" },
  prep: { game: "chop", label: "Cortar verduras", name: "Cortar" },
  streetpiano: { game: "piano", label: "Tocar el piano", name: "Piano" },
  piano: { game: "piano", label: "Tocar el piano", name: "Piano" },
  coffeebar: { game: "coffee", label: "Preparar algo rico", name: "Preparar" },
  netpost: { game: "stream", label: "Limpiar el arroyo", name: "Red" },
  compost: { game: "sort", label: "Separar los restos", name: "Separar" },
  telescope: { game: "stars", label: "Mirar las estrellas", name: "Cielo" },
  suitrack: { game: "dress", label: "Vestirse a contrarreloj", name: "Vestirse" },
  ladle: { game: "cast", label: "Practicar la colada", name: "Colada" },
  mold: { game: "cast", label: "Llenar moldes", name: "Colada" },
  scrap: { game: "powder", label: "Practicar con polvo D", name: "Polvo D" },
  pump: { game: "fuel", label: "Atender el surtidor", name: "Repostar" },
  sandbin: { game: "spill", label: "Practicar con la arena", name: "Practicar" },
  tanker: { game: "unload", label: "Descargar la cisterna", name: "Descargar" },
  washer: { game: "wash", label: "Lavar coches", name: "Lavar" },
  lift: { game: "tires", label: "Cambiar ruedas", name: "Boxes" },
  serverbank: { game: "wires", label: "Ordenar los cables", name: "Cables" },
  breaker: { game: "breakers", label: "Practicar con los interruptores", name: "Practicar" },
  chiller: { game: "air", label: "Repartir el aire frío", name: "Aire frío" },
  ups: { game: "thermal", label: "Pasar la cámara térmica", name: "Cámara" },
  anvil: { game: "forge", label: "Forjar con Fragua", name: "Forjar" },
  forgefire: { game: "forge", label: "Encender la fragua", name: "Forjar" },
  laundry: { game: "sort", label: "Separar la ropa y lo demás", name: "Separar" },
  burgerbar: { game: "stack", label: "Armar la torre más alta", name: "Armar" },
  flowerstand: { game: "bees", label: "Volar con las abejas", name: "Abejas" },
  gadgets: { game: "thermal", label: "Probar la cámara térmica", name: "Cámara" },
  tirerack: { game: "kart", label: "Correr en kart", name: "Kart" },
  pcdesk: { game: "retro", label: "Jugar en el computador", name: "Jugar" },
  slots: { game: "slots", label: "Jugar a las tragaperras", name: "Jugar" },
};
/** Alcance desde el borde del mueble, en metros. */
export const PLAY_REACH = 0.75;
/** Qué se juega en un mueble concreto: lo suyo propio o lo de su tipo. */
export function playOf(item: Pick<FurnitureDef, "kind" | "play">): Playable | undefined {
  const { play } = item;
  if (!play) return PLAYABLES[item.kind];
  if (isFlat(play)) return { game: play, label: flatName(play), name: "Jugar" };
  // El mismo texto que lleva el mueble que ya trae ese juego. Sin importar los juegos: haría un ciclo con los mapas.
  return Object.values(PLAYABLES).find((p) => p.game === play) ?? { game: play, label: "Jugar una partida", name: "Jugar" };
}

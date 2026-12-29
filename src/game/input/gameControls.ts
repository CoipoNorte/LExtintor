import type { ArcadeId } from "../arcade";
import type { PadButtonHud } from "../rules/campActivities";

/**
 * Cómo se maneja cada minijuego. Cada uno ofrece solo los modos que le van
 * bien; el primero es el de fábrica. Teclado y mando valen siempre.
 */
export type GameMode = "drag" | "touch" | "tilt" | "gyro";
/** Los del campamento que se miran en primera persona también se eligen aquí. */
export type PlayId = ArcadeId | "archery" | "tower" | "clouds";
export type GameGroup = "look" | "move" | "tap";
export interface GameControl { group: GameGroup; modes: readonly GameMode[]; how: string; /** También sube y baja al inclinar. */ tall?: boolean }

const LOOK = ["drag", "gyro"] as const;
const MOVE = ["drag", "touch", "tilt"] as const;
const FLY = ["drag", "tilt"] as const;
const TAP = [] as const;
export const GAME_CONTROLS: Record<PlayId, GameControl> = {
  metro: { group: "tap", modes: TAP, how: "Anda por el andén y el vagón. El altavoz avisa: sube y baja por las puertas." },
  vista: { group: "look", modes: ["drag", "gyro"], how: "Arrastra para mirar la ciudad; un toque acerca la vista." },
  bow: { group: "look", modes: LOOK, how: "Izquierda mira; derecha tensa, apunta y suelta." },
  archery: { group: "look", modes: LOOK, how: "Mantén para tensar y suelta en lo verde." },
  water: { group: "look", modes: LOOK, how: "Izquierda anda, derecha mira. Dispara solo; botones para saltar, cubrirse, mira y globo." },
  ants: { group: "look", modes: LOOK, how: "Mira la fila y toca para bajar el tarro." },
  photo: { group: "look", modes: LOOK, how: "Encuadra y toca para hacer la foto." },
  tower: { group: "look", modes: LOOK, how: "Mira alrededor con los binoculares." },
  clouds: { group: "look", modes: LOOK, how: "Recorre el cielo y di qué ves." },
  bees: { group: "move", modes: MOVE, how: "Lleva la abeja de lado a lado." },
  dive: { group: "move", modes: FLY, tall: true, how: "La palanca nada en todas direcciones. Botón: foto con el marco puesto." },
  kayak: { group: "move", modes: FLY, how: "La palanca gira la proa. Mantén el botón para remar; suéltalo para respirar." },
  crossing: { group: "move", modes: FLY, how: "Pulsa el botón muy rápido para nadar río arriba. Con la palanca esquivas los troncos." },
  olympic: { group: "tap", modes: TAP, how: "Un botón por brazo: izquierda, derecha, izquierda… Cambia cuando la marca llegue a lo verde." },
  canoe: { group: "move", modes: FLY, how: "La palanca esquiva. Botón: remar; suéltalo para tomar aire." },
  stream: { group: "move", modes: MOVE, how: "Lleva la red de lado: basura sí, animales no." },
  sort: { group: "tap", modes: TAP, how: "Elige el cubo de cada cosa antes de que caiga." },
  stars: { group: "tap", modes: TAP, how: "Mira la figura y une sus estrellas en orden." },
  dress: { group: "tap", modes: TAP, how: "Elige lo que falta, de los pies a la cabeza." },
  cast: { group: "tap", modes: TAP, how: "Mantén para verter y suelta en lo verde." },
  crane: { group: "move", modes: MOVE, how: "Lleva la carga de lado y suéltala con el botón cuando no se balancee." },
  powder: { group: "move", modes: FLY, tall: true, how: "Pasa despacio por encima del metal que arde." },
  grapes: { group: "move", modes: MOVE, how: "Corre de lado con la canasta." },
  falcon: { group: "move", modes: FLY, tall: true, how: "Vuela y dispara solo. Botones: grito y voltereta." },
  kite: { group: "move", modes: FLY, tall: true, how: "La palanca lleva el volantín. Botón: dar hilo." },
  pingpong: { group: "move", modes: FLY, tall: true, how: "Arrastra la paleta hasta la pelota." },
  tennis: { group: "move", modes: FLY, tall: true, how: "La palanca corre. Los botones dicen adónde va la bola." },
  retro: { group: "move", modes: FLY, tall: true, how: "La palanca mueve. Botón: disparar." },
  birds: { group: "tap", modes: TAP, how: "Toca para aletear." },
  snails: { group: "tap", modes: TAP, how: "Toca muchas veces seguidas." },
  skip: { group: "tap", modes: TAP, how: "Toca con la marca en lo verde." },
  stack: { group: "tap", modes: TAP, how: "Toca para soltar cada capa." },
  carrots: { group: "tap", modes: TAP, how: "Desliza el dedo por encima." },
  chop: { group: "tap", modes: TAP, how: "Desliza para cortar en el aire." },
  coffee: { group: "tap", modes: TAP, how: "Sin prisa: mantén, gira y pinta con el dedo en la taza." },
  piano: { group: "tap", modes: TAP, how: "Un toque por nota, a tu ritmo: la canción te espera. Si mantienes, suena sola." },
  cocoa: { group: "tap", modes: TAP, how: "Sin prisa: pica, remueve y adorna tu taza." },
  herbal: { group: "tap", modes: TAP, how: "Elige hierbas, respira y adorna con flores." },
  matcha: { group: "tap", modes: TAP, how: "Sin prisa: tamiza, bate de lado a lado y adorna el cuenco." },
  roulette: { group: "tap", modes: TAP, how: "Elige la apuesta y gira." },
  pans: { group: "tap", modes: TAP, how: "Elige la tapa de la sartén que humea." },
  rush: { group: "tap", modes: TAP, how: "Toca cada plato con el aro en verde." },
  hood: { group: "tap", modes: TAP, how: "Frota la grasa con el dedo." },
  pizza: { group: "tap", modes: TAP, how: "Toca cuando la masa vuelva a las manos." },
  wires: { group: "tap", modes: TAP, how: "Arrastra de una clavija a la de su color." },
  breakers: { group: "tap", modes: TAP, how: "Sigue el cable y toca su interruptor." },
  air: { group: "tap", modes: TAP, how: "Toca cada tramo para girarlo." },
  thermal: { group: "look", modes: LOOK, how: "Mira alrededor y toca al apuntar al equipo caliente." },
  forge: { group: "move", modes: FLY, tall: true, how: "La palanca apunta el martillo. Botones: fuego, golpe, agua y entregar." },
  maze: { group: "move", modes: FLY, tall: true, how: "Marca la dirección: gira en el próximo cruce." },
  frenzy: { group: "move", modes: FLY, tall: true, how: "La palanca anda. Botones: coger o dejar, y cortar o lavar." },
  kart: { group: "move", modes: MOVE, how: "Gira: acelera solo. Botones: objeto y derrape." },
  tray: { group: "move", modes: MOVE, how: "Endereza la bandeja de lado a lado." },
  fuel: { group: "tap", modes: TAP, how: "Mantén para cargar y suelta a tiempo." },
  spill: { group: "tap", modes: TAP, how: "Dibuja con el dedo un cerco de arena." },
  unload: { group: "tap", modes: TAP, how: "Elige los pasos en orden." },
  wash: { group: "tap", modes: TAP, how: "Frota con el dedo y luego enjuaga." },
  tires: { group: "tap", modes: TAP, how: "Toca rápido y luego a tiempo." },
  slots: { group: "tap", modes: TAP, how: "Toca para tirar de la palanca." },
  // Los de pantalla plana.
  blocks: { group: "move", modes: FLY, tall: true, how: "Desliza a los lados para mover y abajo para soltar. Un toque gira." },
  sweets: { group: "tap", modes: TAP, how: "Toca una gema y luego su vecina." },
  pairs: { group: "tap", modes: TAP, how: "Destapa dos y recuerda dónde estaban." },
  sums: { group: "tap", modes: TAP, how: "Toca el resultado correcto." },
  english: { group: "tap", modes: TAP, how: "Toca la palabra en inglés." },
  words: { group: "tap", modes: TAP, how: "Toca la primera letra y después la última." },
  pet: { group: "tap", modes: TAP, how: "Atiende sus llamadas: toca los iconos del huevo o usa A, B y C." },
  dash: { group: "tap", modes: TAP, how: "Toca para saltar; mantén para saltar más." },
  lanes: { group: "move", modes: FLY, how: "Desliza a los lados para cambiar de carril y hacia arriba para saltar." },
  jumper: { group: "move", modes: FLY, tall: true, how: "La palanca corre. Botón: saltar; mantén para llegar más alto." },
  sonic: { group: "move", modes: FLY, tall: true, how: "La palanca corre. Botón: saltar; mantén para llegar más alto." },
  castle: { group: "move", modes: FLY, tall: true, how: "La palanca anda. Dos botones: saltar y manguera." },
  slug: { group: "move", modes: FLY, tall: true, how: "La palanca anda. Dos botones: saltar y espuma." },
  bridge: { group: "move", modes: FLY, tall: true, how: "La palanca anda y atacas al acercarte. Botón: gran ola." },
  gym: { group: "tap", modes: TAP, how: "Toca con la marca en lo verde." },
  swim: { group: "tap", modes: TAP, how: "Una brazada en cada zona azul." },
  dogs: { group: "tap", modes: TAP, how: "Muerde en la zona dorada." },
  cafe: { group: "tap", modes: TAP, how: "Toca los ingredientes en el orden del pedido." },
  burger: { group: "tap", modes: TAP, how: "Toca los ingredientes en el orden del pedido." },
  sushi: { group: "tap", modes: TAP, how: "Toca los rellenos en el orden del pedido." },
  bento: { group: "tap", modes: TAP, how: "Llena la cajita en el orden del pedido." },
  pantry: { group: "tap", modes: TAP, how: "Toca el pasillo de cada producto." },
  hide: { group: "look", modes: LOOK, how: "Izquierda anda, derecha mira. ¡Te vi! al ver a alguien, y corre a la base antes que él. Otro botón aguza el oído." },
  flag: { group: "move", modes: FLY, tall: true, how: "La palanca corre. Botón: carrera." },
  talk19: { group: "tap", modes: TAP, how: "Pasa las diapositivas y responde." },
  talk33: { group: "tap", modes: TAP, how: "Pasa las diapositivas y responde." },
  dig: { group: "tap", modes: TAP, how: "Toca la arena para quitar capas. Lo que ya asoma no se golpea." },
  tides: { group: "tap", modes: TAP, how: "Toca la basura, deja pasar a los animales y libera a quien venga enredado." },
  volley: { group: "move", modes: FLY, tall: true, how: "La palanca corre. Botón: saltar." },
  brawl: { group: "move", modes: FLY, tall: true, how: "Palanca: andar, y abajo para cubrirse. Botones: golpe y salto." },
  dune: { group: "move", modes: FLY, tall: true, how: "La palanca hunde y levanta al gusano. Botón: rugido." },
  saber: { group: "move", modes: FLY, tall: true, how: "La palanca pone tu luz arriba, al medio o abajo. Para y golpea." },
  chase: { group: "move", modes: FLY, tall: true, how: "La palanca acelera y esquiva. Botón: sirena." },
  braid: { group: "move", modes: FLY, tall: true, how: "Mantén el botón para trepar y muévete con la palanca. Con viento, suelta." },
  belt: { group: "move", modes: FLY, tall: true, how: "La palanca lleva cada cosa a su contenedor; hacia abajo cae antes. Botón: enjuagar." },
  drops: { group: "move", modes: FLY, tall: true, how: "La palanca cambia de etapa. Botón: accionarla cuando pasa la gota." },
  nets: { group: "tap", modes: TAP, how: "Toca para soltar el gancho cuando apunte a la basura." },
  royale: { group: "move", modes: FLY, tall: true, how: "La palanca mueve. Mantén el botón: moja solo a quien tengas a tiro." },
  cup: { group: "move", modes: FLY, tall: true, how: "La palanca avanza y tu chorro apunta solo. Botón: la gran ola." },
  squad: { group: "tap", modes: TAP, how: "Toca los focos que asoman y las chispas que vuelan. A los vecinos, no." },
  quarter: { group: "tap", modes: TAP, how: "Toca al ver el verde para salir, y en la zona verde para cambiar de marcha." },
  tour: { group: "tap", modes: TAP, how: "Pasa las diapositivas y responde." },
};
/**
 * Qué hacen los dedos en cada juego:
 * `stick`, palanca a la izquierda y acción a la derecha, sin estorbarse;
 * `swipe`, deslizar por pasos y tocar para la acción;
 * `slide`, arrastrar lo que se lleva y soltarlo con su botón;
 * `finger`, tocar la cosa misma: sobran flechas y botón;
 * `drag`, arrastrar en dos ejes: sobran las flechas.
 */
export type Hands = "stick" | "swipe" | "slide" | "finger" | "drag";
interface Grip { hands: Hands; icon?: PadButtonHud["icon"]; /** Salta con botón propio, aparte del principal. */ jump?: true }
const FINGER: Grip = { hands: "finger" };
export const GRIPS: Readonly<Partial<Record<PlayId, Grip>>> = {
  dive: { hands: "stick", icon: "scope" }, kayak: { hands: "stick", icon: "oar" }, crossing: { hands: "stick", icon: "hand" },
  canoe: { hands: "stick", icon: "oar" }, kite: { hands: "stick", icon: "spool" }, retro: { hands: "stick", icon: "spray" },
  jumper: { hands: "stick", icon: "jump" }, sonic: { hands: "stick", icon: "jump" }, volley: { hands: "stick", icon: "jump" },
  castle: { hands: "stick", icon: "spray", jump: true }, slug: { hands: "stick", icon: "foam", jump: true },
  bridge: { hands: "stick", icon: "tub" }, flag: { hands: "stick", icon: "boost" },
  brawl: { hands: "stick", icon: "fist", jump: true }, dune: { hands: "stick", icon: "cry" }, saber: { hands: "stick", icon: "saber" }, chase: { hands: "stick", icon: "siren" }, braid: { hands: "stick", icon: "up" },
  belt: { hands: "stick", icon: "tub" }, drops: { hands: "stick", icon: "hand" }, royale: { hands: "stick", icon: "spray" }, cup: { hands: "stick", icon: "foam" },
  blocks: { hands: "swipe", icon: "roll" }, lanes: { hands: "swipe", icon: "jump" },
  crane: { hands: "slide", icon: "down" },
  falcon: { hands: "drag" }, pingpong: { hands: "drag" },
  carrots: FINGER, chop: FINGER, hood: FINGER, wash: FINGER, spill: FINGER, stars: FINGER, wires: FINGER, breakers: FINGER, air: FINGER, powder: FINGER, rush: FINGER, pans: FINGER, unload: FINGER, sort: FINGER,
};
export type GameModes = Partial<Record<PlayId, GameMode>>;

/** Modos guardados, sin lo que ya no exista. `bee` es el ajuste antiguo de la abeja. */
export function readModes(raw: unknown, bee?: unknown): GameModes {
  const out: GameModes = {};
  const saved = { bees: bee, ...(raw && typeof raw === "object" ? raw : {}) } as Record<string, unknown>;
  for (const [id, def] of Object.entries(GAME_CONTROLS) as Array<[PlayId, GameControl]>) {
    const mode = saved[id] as GameMode;
    if (def.modes.includes(mode)) out[id] = mode;
  }
  return out;
}
/** Modo en uso. Los de mirar siguen el giroscopio general mientras no se elija otra cosa. */
export function modeOf(id: PlayId, modes: GameModes, gyro: boolean): GameMode {
  return modes[id] ?? (GAME_CONTROLS[id].group === "look" && gyro ? "gyro" : "drag");
}
export const needsMotion = (modes: GameModes) => Object.values(modes).some((mode) => mode === "tilt" || mode === "gyro");
/** Recordatorio al empezar, cuando no se juega con el modo de fábrica. */
export const MODE_HINT: Partial<Record<GameMode, string>> = {
  touch: "Mantén pulsado el lado al que quieras ir.", tilt: "Inclina el teléfono para moverte.", gyro: "Mueve el teléfono para mirar.",
};

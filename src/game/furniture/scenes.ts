import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { Verb } from "../actors/actions";
import { easeOutBack } from "../render/juice";

/**
 * Escenas de un vistazo: lo que responde el mundo cuando se toca algo. Cada
 * mueble tiene la suya (algo asoma, cae, salta o echa a volar) y, si la hay,
 * una segunda para quien insiste. El texto cuenta; esto lo enseña.
 */
export type ThingId = "coin" | "pebble" | "duck" | "bird" | "gull" | "bunny" | "cat" | "hen" | "frog" | "penguin" | "crab" | "snail" | "fish" | "bee" | "butterfly" | "ant" | "note" | "can" | "snack" | "page" | "book"
  | "cloud" | "star" | "gem" | "gear" | "coconut" | "board" | "helmet" | "paw" | "carrot" | "tomato" | "pennant" | "brush" | "pawn" | "bolt" | "feather" | "key";
/** Asoma, vuela hacia dentro, viene a la pata, da vueltas, se va volando, pasa andando, salta como un pez, cae de lo alto o se hunde. */
export type SceneMove = "peek" | "toss" | "take" | "orbit" | "fly" | "stroll" | "leap" | "fall" | "sink";
export type SceneFx = "drops" | "steam" | "cold" | "smoke" | "dust" | "sparks" | "petals" | "leaves" | "paint" | "embers" | "sweat" | "light";
export type SceneSound = "coin" | "splash" | "thud" | "chime" | "page" | "bubbles" | "bowl" | "honk" | "pop" | "step" | "click" | "clear";
export interface Scene { verb?: Verb; thing?: ThingId; move?: SceneMove; fx?: SceneFx; sound?: SceneSound }
export interface SceneSpot { x: number; z: number; w: number; d: number; h: number; rot: number }

const same = (...scenes: Scene[]) => scenes;
const WIND = same({ verb: "listen", thing: "feather", move: "orbit", fx: "leaves", sound: "chime" }, { verb: "listen", thing: "bird", move: "fly", fx: "leaves", sound: "pop" });
const VIEW = same({ verb: "gaze", thing: "bird", move: "fly", fx: "leaves", sound: "pop" });
const REST = same({ thing: "butterfly", move: "orbit" }, { thing: "bird", move: "peek", sound: "pop" }, { thing: "snail", move: "stroll" });
const FOOD = same({ verb: "pay", fx: "steam", thing: "coin", move: "toss", sound: "coin" });
const ENGINE = same({ verb: "listen", fx: "smoke", sound: "thud" }, { verb: "listen", fx: "smoke", thing: "cat", move: "peek", sound: "pop" });
const GLASS = same({ verb: "look", thing: "butterfly", move: "orbit", fx: "leaves" }, { verb: "smell", thing: "tomato", move: "take", fx: "leaves", sound: "pop" });
const LETTER = same({ verb: "read", thing: "page", move: "take", sound: "page" }, { verb: "read", thing: "bird", move: "peek", sound: "pop" });

export const SCENES: Readonly<Record<string, readonly Scene[]>> = {
  // Al aire libre
  fountain: [{ verb: "pay", thing: "coin", move: "toss", fx: "drops", sound: "splash" }, { verb: "wave", thing: "frog", move: "peek", fx: "drops", sound: "pop" }],
  well: [{ verb: "pay", thing: "pebble", move: "toss", fx: "drops", sound: "splash" }, { verb: "look", thing: "frog", move: "peek", fx: "drops", sound: "pop" }],
  guardtower: VIEW, lookout: VIEW, pylon: VIEW, seat: REST, beachspot: [{ thing: "crab", move: "stroll" }, { thing: "gull", move: "orbit" }],
  flagpost: [{ verb: "gaze", thing: "pennant", move: "peek", fx: "leaves", sound: "page" }], sandcastle: [{ verb: "look", thing: "crab", move: "peek", fx: "dust", sound: "pop" }],
  rowboat: [{ verb: "look", thing: "fish", move: "leap", fx: "drops", sound: "splash" }], driftwood: [{ verb: "look", thing: "snail", move: "stroll" }, { verb: "look", thing: "crab", move: "peek", sound: "pop" }],
  lighthouse: [{ verb: "wave", thing: "gull", move: "orbit", fx: "light", sound: "chime" }], surfrack: [{ verb: "pick", thing: "board", move: "take", sound: "thud" }],
  palm: [{ verb: "gaze", thing: "coconut", move: "fall", fx: "leaves", sound: "thud" }], parasol: [{ thing: "gull", move: "orbit" }, { thing: "ant", move: "stroll" }, { thing: "butterfly", move: "orbit" }],
  vending: [{ verb: "pay", thing: "can", move: "take", sound: "thud" }, { verb: "pay", thing: "snack", move: "take", sound: "thud" }],
  snackcart: FOOD, table: [{ verb: "stir", fx: "steam" }], picnic: [{ thing: "ant", move: "stroll" }, { thing: "bird", move: "peek", sound: "pop" }],
  menuboard: LETTER, signpost: [{ verb: "read", thing: "bird", move: "peek", sound: "pop" }], totem: [{ verb: "look", fx: "light", thing: "page", move: "take", sound: "click" }],
  dam: [{ verb: "gaze", fx: "drops", thing: "fish", move: "leap", sound: "splash" }], turbine: WIND, windmill: WIND,
  transformer: [{ verb: "read", thing: "bolt", move: "peek", fx: "sparks", sound: "click" }], charger: [{ verb: "check", thing: "bolt", move: "peek", fx: "light", sound: "click" }],
  hive: [{ verb: "wave", thing: "bee", move: "orbit", sound: "chime" }], greenhouse: GLASS, haybale: [{ verb: "check", thing: "hen", move: "peek", fx: "leaves", sound: "pop" }],
  playground: [{ verb: "climb", fx: "paint", sound: "clear" }], quilt: [{ thing: "cloud", move: "fly" }],
  araucaria: [{ verb: "warm", thing: "bird", move: "fly", fx: "leaves", sound: "pop" }], telescope: [{ verb: "look", thing: "star", move: "orbit", sound: "chime" }],
  log: [{ verb: "look", thing: "snail", move: "stroll" }, { verb: "look", thing: "bunny", move: "peek", fx: "leaves", sound: "pop" }],
  busstop: [{ verb: "look", thing: "snail", move: "stroll", sound: "page" }], busgarden: [{ verb: "smell", thing: "butterfly", move: "orbit", fx: "petals" }, { verb: "look", thing: "hen", move: "peek", sound: "pop" }],
  waterplant: [{ verb: "look", fx: "drops", thing: "fish", move: "leap", sound: "bubbles" }], mural: [{ verb: "look", thing: "brush", move: "take", fx: "paint", sound: "pop" }, { verb: "look", thing: "butterfly", move: "orbit", fx: "paint" }],
  solar: [{ verb: "wipe", fx: "light", thing: "star", move: "peek", sound: "chime" }], home: [{ verb: "knock", thing: "paw", move: "peek", sound: "bowl" }, { verb: "knock", thing: "cat", move: "peek", sound: "pop" }],
  carrots: [{ verb: "look", thing: "carrot", move: "sink", fx: "dust", sound: "pop" }], hutch: [{ verb: "look", thing: "bunny", move: "peek", sound: "pop" }], burrow: [{ verb: "knock", thing: "bunny", move: "peek", fx: "dust", sound: "pop" }],
  cloudtank: [{ verb: "wave", thing: "cloud", move: "peek", fx: "cold", sound: "bubbles" }], gearflower: [{ verb: "smell", thing: "gear", move: "orbit", fx: "petals", sound: "click" }],
  fibertree: [{ verb: "listen", thing: "note", move: "orbit", fx: "light", sound: "chime" }], dish: [{ verb: "listen", thing: "note", move: "orbit", sound: "chime" }], market: [{ verb: "pick", thing: "tomato", move: "take", sound: "pop" }],
  belltower: [{ verb: "gaze", thing: "bird", move: "fly", fx: "dust", sound: "bowl" }],
  // Deporte y juego
  stretchbar: [{ verb: "climb", fx: "sweat", thing: "star", move: "orbit" }], treadmill: [{ verb: "climb", fx: "sweat", sound: "step" }], weights: [{ verb: "lift", fx: "dust", sound: "thud" }],
  firetruck: [{ verb: "climb", fx: "light", sound: "honk" }], jewels: [{ verb: "look", thing: "gem", move: "peek", fx: "sparks", sound: "chime" }],
  // Fundidora
  slag: [{ verb: "look", fx: "embers", sound: "thud" }], minecart: [{ verb: "smell", fx: "petals", thing: "cat", move: "peek", sound: "pop" }], furnace: [{ verb: "warm", fx: "embers", sound: "thud" }],
  ladle: [{ verb: "knock", fx: "sparks", sound: "bowl" }], suitrack: [{ verb: "dress", thing: "helmet", move: "take", sound: "thud" }], mold: [{ verb: "wipe", thing: "gear", move: "peek", fx: "dust", sound: "thud" }],
  quench: [{ verb: "look", fx: "steam", thing: "duck", move: "peek", sound: "bubbles" }], controldesk: [{ verb: "type", fx: "light", thing: "page", move: "peek", sound: "click" }],
  truck: [{ verb: "look", thing: "hen", move: "peek", fx: "dust", sound: "pop" }],
  // Tiendas y talleres
  freezer: [{ verb: "open", fx: "cold", sound: "thud" }, { verb: "open", fx: "cold", thing: "penguin", move: "peek", sound: "pop" }], gondola: [{ verb: "pick", thing: "snack", move: "take", sound: "page" }, { verb: "pick", thing: "can", move: "take", sound: "click" }],
  till: [{ verb: "knock", thing: "note", move: "orbit", sound: "bowl" }], sofa: [{ verb: "look", thing: "cat", move: "peek", fx: "dust", sound: "pop" }], car: [{ verb: "wrench", fx: "smoke", sound: "click" }, { verb: "wrench", thing: "hen", move: "peek", fx: "smoke", sound: "pop" }],
  workbench: [{ verb: "wrench", thing: "gear", move: "take", fx: "sparks", sound: "click" }], tires: [{ verb: "check", thing: "bird", move: "peek", sound: "pop" }], drums: [{ verb: "read", thing: "page", move: "peek", sound: "bowl" }],
  dumpster: [{ verb: "sort", thing: "page", move: "take", fx: "dust", sound: "page" }, { verb: "sort", thing: "cat", move: "peek", fx: "dust", sound: "pop" }], gascage: [{ verb: "check", thing: "star", move: "peek", sound: "chime" }],
  diner: [{ verb: "smell", fx: "steam", sound: "bowl" }], shelf: [{ verb: "read", thing: "book", move: "take", fx: "dust", sound: "page" }, { verb: "pick", thing: "key", move: "take", sound: "click" }],
  bodega: [{ verb: "open", thing: "cat", move: "peek", fx: "dust", sound: "pop" }, { verb: "open", thing: "paw", move: "peek", fx: "dust", sound: "bowl" }],
  // Interiores que se visitan
  longtable: [{ verb: "stir", fx: "steam", sound: "bowl" }], sushibar: [{ verb: "look", thing: "fish", move: "leap", sound: "pop" }], popcorn: [{ verb: "pay", thing: "coin", move: "toss", fx: "sparks", sound: "coin" }],
  chesterfield: REST, cineseats: [{ fx: "light", thing: "cat", move: "peek", sound: "pop" }], schooldesk: [{ thing: "page", move: "fly", sound: "page" }], guestbed: [{ verb: "warm", thing: "feather", move: "fly", sound: "thud" }],
  trophies: [{ verb: "wipe", thing: "star", move: "orbit", fx: "sparks", sound: "chime" }], medbed: [{ verb: "wave", thing: "bunny", move: "peek", sound: "pop" }], medshelf: [{ verb: "pick", thing: "star", move: "take", sound: "click" }],
  mailboxes: [{ verb: "open", thing: "page", move: "take", sound: "page" }, { verb: "open", thing: "bird", move: "peek", sound: "pop" }], flasks: [{ verb: "smell", fx: "steam", sound: "bubbles" }, { verb: "smell", thing: "frog", move: "peek", fx: "steam", sound: "pop" }],
  fireplace: [{ verb: "warm", fx: "embers", sound: "thud" }], anvil: [{ verb: "knock", fx: "sparks", sound: "bowl" }], bookwall: [{ verb: "read", thing: "book", move: "take", fx: "dust", sound: "page" }],
  clothesrack: [{ verb: "look", thing: "cat", move: "peek", sound: "pop" }, { verb: "smell", thing: "butterfly", move: "orbit" }], mannequin: [{ verb: "wave", thing: "paw", move: "peek", sound: "pop" }], extrack: [{ verb: "check", thing: "star", move: "orbit", sound: "chime" }],
  propboard: [{ verb: "look", thing: "bird", move: "peek", sound: "pop" }], dreamhoop: [{ verb: "warm", thing: "feather", move: "orbit", fx: "sparks", sound: "chime" }], motorbike: [{ verb: "dress", thing: "helmet", move: "take", sound: "thud" }],
  desk: [{ verb: "wipe", thing: "page", move: "peek", fx: "leaves", sound: "page" }], fridge: [{ verb: "open", fx: "cold", sound: "thud" }, { verb: "open", fx: "cold", thing: "penguin", move: "peek", sound: "pop" }], canoe: [{ verb: "knock", thing: "duck", move: "peek", sound: "pop" }],
  // Nube Oscura
  archive: [{ verb: "sort", thing: "page", move: "take", sound: "page" }], maquette: [{ verb: "look", thing: "cloud", move: "peek", fx: "drops", sound: "bubbles" }], screenwall: [{ verb: "type", fx: "light", thing: "page", move: "peek", sound: "click" }],
  accessgate: [{ verb: "pay", fx: "light", sound: "chime" }], chiller: [{ verb: "warm", fx: "cold", sound: "thud" }, { verb: "warm", fx: "cold", thing: "penguin", move: "peek", sound: "pop" }], genset: ENGINE,
  // Puerto, reciclaje, garaje y juegos
  recyclebins: [{ verb: "sort", thing: "can", move: "toss", sound: "click" }, { verb: "sort", thing: "cat", move: "peek", fx: "dust", sound: "pop" }], bale: [{ verb: "knock", thing: "can", move: "fall", fx: "dust", sound: "thud" }],
  conveyor: [{ verb: "sort", thing: "can", move: "stroll", sound: "click" }], baler: [{ verb: "check", fx: "dust", sound: "thud" }], settler: [{ verb: "look", fx: "drops", thing: "frog", move: "peek", sound: "bubbles" }],
  fishstall: [{ verb: "look", thing: "fish", move: "leap", fx: "drops", sound: "splash" }, { verb: "look", thing: "gull", move: "peek", sound: "pop" }], container: [{ verb: "knock", thing: "cat", move: "peek", fx: "dust", sound: "bowl" }],
  portcrane: [{ verb: "gaze", thing: "gull", move: "orbit", sound: "thud" }], pier: [{ verb: "look", thing: "fish", move: "leap", fx: "drops", sound: "splash" }], tunedcar: [{ verb: "listen", fx: "smoke", sound: "honk" }, { verb: "wipe", fx: "light", thing: "star", move: "orbit", sound: "chime" }],
  lantern: [{ verb: "look", fx: "light", thing: "butterfly", move: "orbit", sound: "chime" }], plushwall: [{ verb: "look", thing: "bunny", move: "peek", sound: "pop" }], clawmachine: [{ verb: "pay", thing: "duck", move: "fall", fx: "light", sound: "coin" }],
  foodtruck: FOOD, ring: [{ verb: "warm", thing: "feather", move: "orbit", fx: "leaves", sound: "chime" }],
  // La feria del Centro
  "feria-noria": [{ verb: "gaze", thing: "bird", move: "orbit", fx: "light", sound: "chime" }, { verb: "wave", thing: "cloud", move: "fly", sound: "pop" }], "feria-carrusel": [{ verb: "climb", thing: "note", move: "orbit", fx: "light", sound: "chime" }, { verb: "wave", thing: "star", move: "orbit", fx: "petals", sound: "clear" }],
  "feria-patos": [{ verb: "pick", thing: "duck", move: "leap", fx: "drops", sound: "splash" }, { verb: "pick", thing: "duck", move: "take", fx: "drops", sound: "pop" }], "feria-algodon": [{ verb: "pay", thing: "cloud", move: "take", fx: "petals", sound: "coin" }], "feria-boletos": [{ verb: "pay", thing: "page", move: "take", fx: "light", sound: "coin" }],
  // Lo propio de cada zona (sites/vibe.ts)
  "vibe-fundidora": [{ verb: "knock", thing: "bolt", move: "fall", fx: "sparks", sound: "bowl" }, { verb: "wipe", thing: "gear", move: "peek", fx: "dust", sound: "thud" }], "vibe-gasolinera": [{ verb: "wrench", fx: "smoke", sound: "honk" }, { verb: "check", thing: "pennant", move: "peek", fx: "dust", sound: "click" }],
  "vibe-cocina": [{ verb: "smell", fx: "steam", thing: "tomato", move: "leap", sound: "bowl" }, { verb: "look", thing: "snack", move: "take", sound: "pop" }], "vibe-servidores": [{ verb: "wave", fx: "light", thing: "bolt", move: "orbit", sound: "chime" }, { verb: "listen", fx: "light", thing: "note", move: "orbit", sound: "click" }],
  "vibe-playa": [{ verb: "look", thing: "crab", move: "stroll" }, { verb: "gaze", thing: "gull", move: "orbit", sound: "pop" }], "vibe-represa": [{ verb: "look", thing: "fish", move: "leap", fx: "drops", sound: "splash" }, { verb: "look", thing: "frog", move: "peek", fx: "drops", sound: "pop" }],
  "vibe-laboratorio": [{ verb: "look", fx: "steam", sound: "bubbles" }, { verb: "look", thing: "star", move: "orbit", fx: "light", sound: "chime" }], "vibe-centro": [{ verb: "look", thing: "bird", move: "fly", sound: "pop" }, { verb: "read", thing: "page", move: "take", sound: "page" }], "vibe-reserva": [{ verb: "gaze", thing: "bird", move: "fly", fx: "leaves", sound: "chime" }],
};
/** Ratos con muebles de interior: el gesto ya lo pone cada uno. */
export const INDOOR_SCENES: Readonly<Record<string, readonly Scene[]>> = {
  art: [{ thing: "butterfly", move: "orbit" }, { thing: "brush", move: "peek", fx: "paint" }], terrarium: [{ thing: "snail", move: "peek" }, { thing: "frog", move: "peek", sound: "pop" }], trophies: [{ thing: "star", move: "orbit", fx: "sparks", sound: "chime" }],
  map: [{ thing: "pennant", move: "peek", sound: "page" }], dream: [{ thing: "feather", move: "orbit", fx: "sparks", sound: "chime" }], gear: [{ thing: "key", move: "take", sound: "click" }, { thing: "helmet", move: "take", sound: "thud" }],
  cask: [{ thing: "note", move: "orbit" }], fridge: [{ fx: "cold", thing: "snack", move: "take" }, { fx: "cold", thing: "penguin", move: "peek", sound: "pop" }], mail: [{ thing: "page", move: "fly", sound: "page" }, { thing: "star", move: "peek", sound: "chime" }],
  chess: [{ thing: "pawn", move: "leap", sound: "click" }], lamp: [{ thing: "butterfly", move: "orbit" }],
};
/** La escena que toca, y el gesto con que empieza. */
export const sceneOf = (kind: string, n: number): Scene | undefined => { const list = SCENES[kind]; return list?.[n % list.length]; };

const face = (b: Builder, g: THREE.Object3D, y: number, z: number, wide: number, r = 0.016) => { for (const s of [-1, 1]) b.sphere(g, s * wide, y, z, r, "#2b2320"); };
type Make = (b: Builder, g: THREE.Object3D) => void;
const bird = (body: string, belly: string, beak: string): Make => (b, g) => {
  b.sphere(g, 0, 0.09, 0, 0.09, body, 0.95); b.sphere(g, 0, 0.075, 0.035, 0.07, belly, 0.9); b.sphere(g, 0, 0.19, 0.045, 0.06, body); face(b, g, 0.2, 0.095, 0.028, 0.012);
  b.box(g, 0, 0.18, 0.115, 0.03, 0.022, 0.045, beak, false); b.box(g, 0, 0.11, -0.11, 0.07, 0.016, 0.09, body, false);
  for (const s of [-1, 1]) { const wing = new THREE.Group(); wing.name = "wing"; wing.userData.side = s; wing.position.set(s * 0.07, 0.12, 0); g.add(wing); b.soft(wing, s * 0.065, 0, -0.01, 0.13, 0.024, 0.1, body, 0.011); }
};
/** Figuras sencillas, con el suelo en y = 0 y mirando a +z. */
const THINGS: Record<ThingId, Make> = {
  coin: (b, g) => { b.cylinder(g, 0, 0.06, 0, 0.06, 0.016, "#f3b83a").rotation.x = Math.PI / 2; b.cylinder(g, 0, 0.06, 0, 0.04, 0.022, "#ffd978").rotation.x = Math.PI / 2; },
  pebble: (b, g) => { b.sphere(g, 0, 0.04, 0, 0.05, "#9a948a", 0.75); },
  duck: (b, g) => { b.sphere(g, 0, 0.1, 0, 0.13, "#f7cf4a", 0.8); b.sphere(g, 0, 0.26, 0.06, 0.09, "#f7cf4a"); b.soft(g, 0, 0.245, 0.155, 0.09, 0.03, 0.07, "#ee8a3a", 0.012); face(b, g, 0.285, 0.135, 0.04); },
  bird: bird("#5f86ad", "#f4e3c4", "#e9a23b"), gull: bird("#f7f4ec", "#ffffff", "#ee9a3a"),
  hen: (b, g) => { bird("#c9743f", "#f0cf9c", "#e9a23b")(b, g); for (let i = -1; i < 2; i++) b.sphere(g, 0, 0.255, 0.045 + i * 0.026, 0.02, "#d6402f"); },
  bunny: (b, g) => { b.sphere(g, 0, 0.13, 0, 0.13, "#f1e6d6", 0.92); for (const s of [-1, 1]) { b.sphere(g, s * 0.055, 0.32, -0.01, 0.036, "#f1e6d6", 3); b.sphere(g, s * 0.055, 0.32, 0.018, 0.02, "#f0b3ac", 3.6); } b.sphere(g, 0, 0.115, 0.125, 0.018, "#e08a86"); face(b, g, 0.155, 0.112, 0.048, 0.018); },
  cat: (b, g) => { b.sphere(g, 0, 0.13, 0, 0.13, "#e2a15c", 0.9); for (const s of [-1, 1]) b.taper(g, s * 0.075, 0.255, 0, 0.045, 0.004, 0.09, "#c98242"); b.sphere(g, 0, 0.1, 0.11, 0.045, "#fbeedb", 0.8); b.sphere(g, 0, 0.12, 0.152, 0.014, "#c9605a"); face(b, g, 0.155, 0.112, 0.05, 0.018); },
  frog: (b, g) => { b.sphere(g, 0, 0.08, 0, 0.11, "#7fb158", 0.75); for (const s of [-1, 1]) { b.sphere(g, s * 0.055, 0.17, 0.03, 0.036, "#7fb158"); b.sphere(g, s * 0.055, 0.175, 0.058, 0.018, "#2b2320"); } b.box(g, 0, 0.07, 0.108, 0.08, 0.01, 0.01, "#4d7a35", false); },
  penguin: (b, g) => { b.sphere(g, 0, 0.15, 0, 0.12, "#33424f", 1.25); b.sphere(g, 0, 0.13, 0.035, 0.1, "#fffaf0", 1.2); b.sphere(g, 0, 0.31, 0, 0.09, "#33424f"); b.soft(g, 0, 0.3, 0.095, 0.04, 0.025, 0.05, "#ee9a3a", 0.01); face(b, g, 0.33, 0.076, 0.035); b.soft(g, 0, 0.235, 0.01, 0.2, 0.045, 0.2, "#e8584a", 0.02); },
  crab: (b, g) => { b.sphere(g, 0, 0.07, 0, 0.1, "#e2604a", 0.6); for (const s of [-1, 1]) { b.sphere(g, s * 0.14, 0.1, 0.05, 0.045, "#e2604a", 0.8); b.cylinder(g, s * 0.035, 0.14, 0.04, 0.008, 0.05, "#e2604a"); b.sphere(g, s * 0.035, 0.17, 0.045, 0.018, "#2b2320"); for (let i = 0; i < 3; i++) b.box(g, s * 0.11, 0.025, -0.05 + i * 0.045, 0.06, 0.014, 0.014, "#c74c38", false); } },
  snail: (b, g) => { b.soft(g, 0, 0.03, 0.02, 0.07, 0.05, 0.22, "#d9c39a", 0.022); b.sphere(g, 0, 0.1, -0.02, 0.08, "#b9764a"); b.sphere(g, 0, 0.105, -0.02, 0.055, "#d79a66", 1.5); for (const s of [-1, 1]) { b.cylinder(g, s * 0.02, 0.085, 0.115, 0.006, 0.07, "#d9c39a"); b.sphere(g, s * 0.02, 0.125, 0.115, 0.012, "#2b2320"); } },
  fish: (b, g) => { b.sphere(g, 0, 0.06, 0, 0.06, "#5fb0c4", 1).scale.z *= 2; b.box(g, 0, 0.06, -0.14, 0.014, 0.1, 0.06, "#e9a23b", false); face(b, g, 0.075, 0.08, 0.04, 0.012); },
  bee: (b, g) => { b.sphere(g, 0, 0.05, 0, 0.045, "#f3c43a").scale.z *= 1.4; b.sphere(g, 0, 0.05, -0.012, 0.047, "#3a2f28").scale.z *= 0.4; for (const s of [-1, 1]) { const wing = new THREE.Group(); wing.name = "wing"; wing.userData.side = s; wing.position.set(s * 0.02, 0.09, 0); g.add(wing); b.sphere(wing, s * 0.035, 0, 0, 0.035, "#e8f4f8", 0.3); } },
  butterfly: (b, g) => { b.soft(g, 0, 0.05, 0, 0.016, 0.016, 0.1, "#4a3a30", 0.007); for (const s of [-1, 1]) { const wing = new THREE.Group(); wing.name = "wing"; wing.userData.side = s; wing.position.set(s * 0.008, 0.055, 0); g.add(wing); b.sphere(wing, s * 0.05, 0, 0.025, 0.05, "#ef8f4a", 0.14); b.sphere(wing, s * 0.04, 0, -0.035, 0.036, "#f6c25a", 0.14); } },
  ant: (b, g) => { for (let n = 0; n < 4; n++) { const z = -n * 0.13; for (const [dz, r] of [[0.03, 0.018], [0, 0.014], [-0.032, 0.022]]) b.sphere(g, 0, 0.025, z + dz, r, "#3a2a24"); if (n % 2 === 0) b.box(g, 0, 0.056, z, 0.045, 0.022, 0.035, "#e8c98a", false); } },
  note: (b, g) => { b.sphere(g, -0.035, 0.03, 0, 0.034, "#4a5f8f", 0.8); b.cylinder(g, -0.004, 0.11, 0, 0.007, 0.16, "#4a5f8f"); b.box(g, 0.025, 0.175, 0, 0.06, 0.03, 0.012, "#4a5f8f", false); },
  can: (b, g) => { b.cylinder(g, 0, 0.07, 0, 0.045, 0.13, "#4a9aa8"); b.cylinder(g, 0, 0.07, 0, 0.0465, 0.05, "#fff6e4"); b.cylinder(g, 0, 0.138, 0, 0.038, 0.01, "#c8ced2"); },
  snack: (b, g) => { b.soft(g, 0, 0.09, 0, 0.13, 0.18, 0.05, "#e8584a", 0.02); b.soft(g, 0, 0.09, 0.004, 0.1, 0.07, 0.052, "#ffd978", 0.018); },
  page: (b, g) => { b.box(g, 0, 0.13, 0, 0.2, 0.26, 0.008, "#fffaf0", false); for (let i = 0; i < 4; i++) b.box(g, i === 3 ? -0.03 : 0, 0.2 - i * 0.045, 0.006, i === 3 ? 0.09 : 0.15, 0.012, 0.004, "#9a9084", false); },
  book: (b, g) => { b.soft(g, 0, 0.12, 0, 0.18, 0.24, 0.05, "#3f7f8f", 0.01); b.box(g, 0.008, 0.12, 0, 0.17, 0.225, 0.038, "#fffaf0", false); b.box(g, 0, 0.16, 0.027, 0.1, 0.03, 0.004, "#f3c43a", false); },
  cloud: (b, g) => { for (const [x, y, r] of [[0, 0.13, 0.13], [-0.14, 0.1, 0.09], [0.14, 0.1, 0.095], [0.06, 0.2, 0.09]]) b.sphere(g, x, y, 0, r, "#ffffff"); face(b, g, 0.13, 0.122, 0.045); },
  star: (b, g) => { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; b.taper(g, Math.sin(a) * 0.055, 0.1 + Math.cos(a) * 0.055, 0, 0.034, 0.004, 0.08, "#f7cf4a").rotation.z = -a; } b.sphere(g, 0, 0.1, 0, 0.045, "#f7cf4a"); },
  gem: (b, g) => { b.taper(g, 0, 0.06, 0, 0.005, 0.07, 0.1, "#7fd0e6"); b.taper(g, 0, 0.125, 0, 0.07, 0.045, 0.03, "#b8ecf6"); },
  gear: (b, g) => { b.cylinder(g, 0, 0.1, 0, 0.075, 0.03, "#b08a4a").rotation.x = Math.PI / 2; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.box(g, Math.sin(a) * 0.085, 0.1 + Math.cos(a) * 0.085, 0, 0.03, 0.03, 0.03, "#b08a4a", false).rotation.z = -a; } b.cylinder(g, 0, 0.1, 0, 0.026, 0.034, "#5a4630").rotation.x = Math.PI / 2; },
  coconut: (b, g) => { b.sphere(g, 0, 0.08, 0, 0.08, "#8a5f3c"); for (const [x, y] of [[-0.02, 0.1], [0.02, 0.1], [0, 0.07]]) b.sphere(g, x, y, 0.074, 0.01, "#3a2a20"); },
  board: (b, g) => { b.soft(g, 0, 0.3, 0, 0.17, 0.62, 0.03, "#f6c65a", 0.014); b.box(g, 0, 0.3, 0.017, 0.022, 0.56, 0.004, "#e8584a", false); },
  helmet: (b, g) => { b.sphere(g, 0, 0.07, 0, 0.12, "#f3b83a", 0.75); b.cylinder(g, 0, 0.045, 0.02, 0.15, 0.018, "#f3b83a"); b.box(g, 0, 0.15, 0, 0.03, 0.03, 0.18, "#e09a24", false); },
  paw: (b, g) => { b.soft(g, 0, 0.1, 0, 0.09, 0.2, 0.09, "#3f7fb5", 0.03); b.sphere(g, 0, 0.24, 0, 0.065, "#e9d3b4"); for (const x of [-0.04, 0, 0.04]) b.sphere(g, x, 0.295, 0.01, 0.024, "#e9d3b4"); b.sphere(g, 0, 0.235, 0.055, 0.022, "#e39a94", 0.8); },
  carrot: (b, g) => { b.taper(g, 0, 0.1, 0, 0.008, 0.055, 0.2, "#ee8a3a"); for (const s of [-1, 0, 1]) b.taper(g, s * 0.025, 0.25, 0, 0.016, 0.004, 0.12, "#6fa348").rotation.z = -s * 0.35; },
  tomato: (b, g) => { b.sphere(g, 0, 0.07, 0, 0.075, "#e2503c", 0.88); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; b.sphere(g, Math.sin(a) * 0.026, 0.136, Math.cos(a) * 0.026, 0.018, "#5f9440", 0.4); } },
  pennant: (b, g) => { b.cylinder(g, 0, 0.18, 0, 0.01, 0.36, "#8a5f3c"); b.box(g, 0.09, 0.29, 0, 0.17, 0.11, 0.01, "#6fbf6a", false); b.sphere(g, 0, 0.37, 0, 0.018, "#f3c43a"); },
  brush: (b, g) => { b.cylinder(g, 0, 0.09, 0, 0.012, 0.2, "#b98a5a"); b.cylinder(g, 0, 0.2, 0, 0.018, 0.04, "#aeb6bb"); b.taper(g, 0, 0.255, 0, 0.022, 0.004, 0.08, "#4a9ac0"); },
  pawn: (b, g) => { b.cylinder(g, 0, 0.015, 0, 0.05, 0.03, "#3a2f28"); b.taper(g, 0, 0.075, 0, 0.04, 0.018, 0.1, "#3a2f28"); b.sphere(g, 0, 0.145, 0, 0.036, "#3a2f28"); },
  bolt: (b, g) => { b.box(g, 0.02, 0.2, 0, 0.055, 0.12, 0.025, "#f7cf4a", false).rotation.z = -0.35; b.box(g, 0, 0.14, 0, 0.12, 0.035, 0.025, "#f7cf4a", false); b.box(g, -0.02, 0.08, 0, 0.05, 0.12, 0.025, "#f7cf4a", false).rotation.z = -0.35; },
  feather: (b, g) => { b.sphere(g, 0, 0.1, 0, 0.032, "#f4ead6", 2.8); b.cylinder(g, 0, 0.05, 0.004, 0.005, 0.13, "#b98a5a"); },
  key: (b, g) => { b.hoop(g, 0, 0.15, 0, 0.035, 0.012, "#c9a24a"); b.box(g, 0, 0.06, 0, 0.018, 0.12, 0.014, "#c9a24a", false); for (const y of [0.01, 0.045]) b.box(g, 0.022, y, 0, 0.03, 0.014, 0.014, "#c9a24a", false); },
};
export const THING_IDS = Object.keys(THINGS) as ThingId[];
const SPAN: Record<SceneMove, number> = { peek: 3, toss: 1.1, take: 2.1, orbit: 4.5, fly: 2.8, stroll: 4.6, leap: 1.1, fall: 2.4, sink: 2.2 };
const FLOCK: Partial<Record<ThingId, number>> = { bee: 4, bird: 3, note: 3, butterfly: 2, star: 3, page: 3, feather: 3, gear: 2 };
const SIZE: Partial<Record<ThingId, number>> = { bee: 1.3, butterfly: 1.25, ant: 1.2, note: 1.4, coin: 1.1, board: 1.1 };
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

type Spawn = { spawn: (x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, color: number, size0: number, size1: number, alpha?: number) => void };
export interface SceneHost {
  group: THREE.Object3D; builder: Builder; readonly player: { x: number; z: number };
  water: Spawn; puffs: Spawn; confetti: Spawn; embers: Spawn;
  glow: (x: number, y: number, z: number, size: number, alpha: number, flat?: boolean) => void;
  sound: (name: SceneSound) => void;
}
/** Dónde ocurre: arriba si es bajo; si es alto, por el costado que da a quien mira. */
export function stageOf(at: SceneSpot, player: { x: number; z: number }) {
  const turned = Math.abs(Math.sin(at.rot)) > 0.7, hw = (turned ? at.d : at.w) / 2, hd = (turned ? at.w : at.d) / 2;
  const x = Math.max(at.x - hw, Math.min(at.x + hw, player.x)), z = Math.max(at.z - hd, Math.min(at.z + hd, player.z));
  let dx = player.x - x, dz = player.z - z;
  const gap = Math.hypot(dx, dz);
  if (gap > 0.01) { dx /= gap; dz /= gap; } else { dx = Math.sin(at.rot); dz = Math.cos(at.rot); }
  return { x, z, dx, dz, low: at.h <= 1.25, top: at.h, deep: Math.min(hw, hd, 0.35) };
}

interface Show { scene: Scene; at: ReturnType<typeof stageOf>; actors: THREE.Group[]; time: number; span: number; cue: number; hit: boolean }
export class ScenePlayer {
  private show: Show | null = null;
  private made = new Map<string, THREE.Group>();
  constructor(private host: SceneHost) {}
  get playing() { return this.show !== null; }

  play(scene: Scene, spot: SceneSpot) {
    this.clear();
    const { thing, move } = scene;
    const actors = thing && move ? Array.from({ length: move === "orbit" || move === "fly" ? FLOCK[thing] ?? 1 : 1 }, (_, i) => this.actor(thing, i)) : [];
    this.show = { scene, at: stageOf(spot, this.host.player), actors, time: 0, span: move ? SPAN[move] : 1.8, cue: 0, hit: false };
    // Lo que cae o salta suena al llegar; lo demás, al empezar.
    if (scene.sound && !(move === "toss" || move === "fall")) this.host.sound(scene.sound);
    this.pose();
  }
  update(dt: number) {
    const { show, host } = this;
    if (!show) return;
    show.time += dt;
    if (show.time >= show.span) { this.clear(); return; }
    this.pose();
    const { scene, at, time } = show;
    const landed = scene.move === "toss" ? time > 0.62 : scene.move === "fall" ? time > 0.5 : true;
    if (landed && !show.hit) {
      show.hit = true;
      if (scene.move === "toss" || scene.move === "fall") { if (scene.sound) host.sound(scene.sound); }
    }
    if (scene.fx === "light") host.glow(at.x, at.low ? at.top + 0.15 : 1.1, at.z, 1.5 + Math.sin(time * 6) * 0.15, 0.4 * Math.min(1, time * 4, (show.span - time) * 3));
    if (!landed || !scene.fx || scene.fx === "light" || time > Math.min(show.span, 1.9) || (show.cue -= dt) > 0) return;
    show.cue = 0.07;
    this.emit(scene.fx, at);
  }
  clear() { for (const actor of this.show?.actors ?? []) actor.removeFromParent(); this.show = null; }

  private actor(thing: ThingId, i: number) {
    const key = `${thing}-${i}`;
    let group = this.made.get(key);
    if (!group) { group = new THREE.Group(); THINGS[thing](this.host.builder, group); group.traverse((o) => { o.castShadow = false; }); this.made.set(key, group); }
    group.position.set(0, 0, 0); group.rotation.set(0, 0, 0); group.scale.setScalar(0.001);
    this.host.group.add(group);
    return group;
  }
  private pose() {
    const { show, host } = this;
    if (!show) return;
    const { scene, at, actors, time, span } = show, k = time / span, { player } = host;
    const size = (SIZE[scene.thing!] ?? 1) * 1.85, ends = Math.min(easeOutBack(Math.min(1, time / 0.3)), smooth((span - time) / 0.3)), home = Math.atan2(at.dx, at.dz);
    actors.forEach((actor, i) => {
      const { position: p, rotation: r } = actor, phase = i / actors.length * Math.PI * 2;
      actor.scale.setScalar(Math.max(0.001, ends * size));
      actor.traverse((o) => { if (o.name === "wing") o.rotation.z = o.userData.side * (scene.move === "peek" ? 1.1 + (k > 0.35 && k < 0.6 ? Math.sin(time * 26) * 0.5 : 0) : Math.sin(time * 22 + i) * 0.8); });
      switch (scene.move) {
        // Sube, mira a un lado, al otro, saluda y se esconde.
        case "peek": {
          const up = Math.min(easeOutBack(Math.min(1, time / 0.4)), smooth((span - time) / 0.35));
          if (at.low) p.set(at.x - at.dx * at.deep, at.top - 0.46 + up * 0.44, at.z - at.dz * at.deep);
          else p.set(at.x + at.dx * (up * 0.3 - 0.15) + at.dz * 0.85, 0.5 + Math.abs(Math.sin(time * 9)) * 0.05 * (k > 0.4 && k < 0.65 ? 1 : 0), at.z + at.dz * (up * 0.3 - 0.15) - at.dx * 0.85);
          r.set(0, home + Math.sin(time * 2.6) * 0.55, k > 0.4 && k < 0.7 ? Math.sin(time * 12) * 0.16 : 0);
          break;
        }
        case "toss": {
          const c = Math.min(1, time / 0.62), [ex, ez] = [at.x - at.dx * at.deep, at.z - at.dz * at.deep];
          p.set(player.x + (ex - player.x) * c, 0.75 + (Math.min(at.top, 0.8) - 0.75) * c + Math.sin(c * Math.PI) * 0.75, player.z + (ez - player.z) * c);
          r.set(time * 15, 0, 0); actor.visible = c < 1;
          break;
        }
        // Sale del mueble y queda a la altura de los ojos, para mirarlo bien.
        case "take": { const c = smooth(time / 0.5), h = at.low ? at.top : 0.9; p.set(at.x + (player.x - at.dx * 0.1 + at.dz * 0.62 - at.x) * c, h + (0.95 - h) * c + Math.sin(c * Math.PI) * 0.25 + Math.sin(time * 3) * 0.015, at.z + (player.z - at.dz * 0.1 - at.dx * 0.62 - at.z) * c); r.set(0, home + Math.PI + c * Math.PI + Math.sin(time * 2) * 0.3, 0); break; }
        case "orbit": { const a = time * (scene.thing === "bee" ? 2.6 : 1.5) + phase, wide = 0.6 + (i % 2) * 0.18; p.set(at.x + Math.sin(a) * wide, (at.low ? at.top + 0.35 : 1.45) + Math.sin(time * 3 + phase) * 0.12 + i * 0.08, at.z + Math.cos(a) * wide); r.set(0, scene.thing === "note" || scene.thing === "star" || scene.thing === "gear" ? home : a + Math.PI / 2, scene.thing === "gear" ? time * 2 : Math.sin(time * 4 + i) * 0.15); break; }
        case "fly": { const c = k * k; p.set(at.x + (-at.dz * 1.8 + (i - 1) * 0.5) * c + (i - 1) * 0.28, (at.low ? at.top : 1.2) + c * 2.6 + i * 0.1, at.z + (at.dx * 1.8 - i * 0.4) * c + i * 0.12); r.set(-0.25, Math.atan2(-at.dz, at.dx), Math.sin(time * 6 + i) * 0.08); break; }
        case "stroll": { const along = -0.75 + k * 1.5, hop = scene.thing === "crab" ? Math.abs(Math.sin(time * 11)) * 0.03 : 0; p.set(at.x + at.dx * 0.28 + at.dz * along, 0.02 + hop, at.z + at.dz * 0.28 - at.dx * along); r.set(0, scene.thing === "crab" ? home : Math.atan2(at.dz, -at.dx), 0); break; }
        case "leap": { const c = Math.min(1, time / 0.95), along = -0.3 + c * 0.6; p.set(at.x + at.dz * along, Math.min(at.top, 0.9) + Math.sin(c * Math.PI) * 0.6, at.z - at.dx * along); r.set(-Math.cos(c * Math.PI) * 0.9, Math.atan2(at.dz, -at.dx), 0); break; }
        // Bota dos veces y rueda hasta los pies.
        case "fall": { const c = Math.min(1, time / 0.5), after = Math.max(0, time - 0.5), bounce = after < 0.5 ? Math.abs(Math.sin(after / 0.5 * Math.PI)) * 0.4 : after < 0.8 ? Math.sin((after - 0.5) / 0.3 * Math.PI) * 0.13 : 0, roll = Math.min(0.5, after * 0.45); p.set(at.x + at.dz * (0.25 + roll), Math.max(0.01, 2.4 * (1 - c * c)) + bounce, at.z - at.dx * (0.25 + roll)); r.set(0, home, -roll * 9); break; }
        // Alguien tira desde abajo.
        case "sink": { const tug = k < 0.55 ? Math.abs(Math.sin(time * 9)) * 0.05 : 0; p.set(at.x + at.dx * 0.1, Math.min(at.top, 0.35) * 0.4 + 0.06 - tug - smooth((k - 0.55) / 0.2) * 0.6, at.z + at.dz * 0.1); r.set(0, home, k < 0.55 ? Math.sin(time * 16) * 0.12 : 0); break; }
      }
    });
  }
  private emit(fx: SceneFx, at: Show["at"]) {
    const { host } = this, y = at.low ? at.top + 0.05 : 1.3, x = at.x - at.dx * at.deep * 0.6 + rand(-0.34, 0.34), z = at.z - at.dz * at.deep * 0.6 + rand(-0.34, 0.34), { player } = host;
    const front = at.low ? 0 : 0.18, [fx0, fz0] = [x + at.dx * front, z + at.dz * front];
    switch (fx) {
      case "drops": for (let i = 0; i < 2; i++) host.water.spawn(fx0, Math.min(y, 0.9), fz0, rand(-0.8, 0.8), rand(1.2, 2.4), rand(-0.8, 0.8), 0.7, 0xaee4f5, 0.07, 0.04, 1); break;
      case "steam": host.puffs.spawn(fx0, y, fz0, rand(-0.08, 0.08), 0.5, rand(-0.08, 0.08), 1.1, 0xffffff, 0.09, 0.26, 0.4); break;
      case "cold": host.puffs.spawn(fx0, Math.min(y, 0.9), fz0, at.dx * 0.5, -0.05, at.dz * 0.5, 1.2, 0xdff2fa, 0.12, 0.36, 0.42); break;
      case "smoke": host.puffs.spawn(fx0, y, fz0, rand(-0.1, 0.1), 0.6, rand(-0.1, 0.1), 1.2, 0x8f8a84, 0.1, 0.34, 0.4); break;
      case "dust": host.puffs.spawn(x + at.dx * 0.2, 0.12, z + at.dz * 0.2, rand(-0.4, 0.4), rand(0.2, 0.5), rand(-0.4, 0.4), 0.7, 0xd8c6a4, 0.09, 0.28, 0.4); break;
      case "sparks": host.confetti.spawn(fx0, y, fz0, rand(-0.9, 0.9), rand(1, 2), rand(-0.9, 0.9), 0.6, 0xffe08a, 0.06, 0.02, 0.9); break;
      case "embers": host.embers.spawn(fx0, y, fz0, rand(-0.25, 0.25), rand(0.5, 1.1), rand(-0.25, 0.25), 1, 0xff9a4a, 0.08, 0.02, 0.9); break;
      case "sweat": host.water.spawn(player.x + rand(-0.16, 0.16), 1.05, player.z + rand(-0.16, 0.16), rand(-0.9, 0.9), rand(0.8, 1.4), rand(-0.9, 0.9), 0.45, 0xaee4f5, 0.05, 0.03, 0.9); break;
      default: {
        const colors = fx === "petals" ? [0xf6b3c4, 0xffe3ea, 0xf7cf4a] : fx === "leaves" ? [0x8fbf5f, 0xc9b04a, 0x6f9f4a] : [0xe8584a, 0xf7cf4a, 0x4a9ac0, 0x6fbf6a];
        host.confetti.spawn(fx0, y + 0.35, fz0, rand(-0.7, 0.7), rand(0.4, 1.4), rand(-0.7, 0.7), 1.2, colors[Math.floor(Math.random() * colors.length)], 0.09, 0.05, 0.95);
      }
    }
  }
}

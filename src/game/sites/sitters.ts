import type { FurnitureDef, FurnitureKind, LevelDef } from "../world/levelTypes";
import { BASE_LOOK, type RabbitLook } from "../actors/rabbitCast";

/** Gente sentada en los interiores: ocupa sofás, mesas y butacas, y deja siempre sitio libre. */
export interface Sitter { name: string; job: string; look: RabbitLook; lines: string[]; x: number; z: number; y: number; facing: number }
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
type Person = Omit<Sitter, "x" | "z" | "y" | "facing">;
const POOL: readonly Person[] = [
  { name: "Almohadón", job: "Solo se sentó un segundo", look: look({ species: "bear", fur: "#a3805f", light: "#f0dcc2", mark: "#6d5038", ears: "short", eyes: "sleepy", girth: 1.14, outfit: "sweater", cloth: "#4f7f8e", trim: "#fff0c9", tempo: 0.7 }), lines: ["Me senté un segundo. Eso fue ayer.", "Desde aquí veo las dos salidas. No es flojera: es estrategia.", "Si suena la alarma me levanto primero. Promesa de oso."] },
  { name: "Puntada", job: "Teje mientras espera", look: look({ species: "sheep", fur: "#efe6d6", light: "#fffaf0", mark: "#b9a78c", eyes: "happy", outfit: "vest", cloth: "#9b5f7f", trim: "#f6d9e4", gear: ["glasses"] }), lines: ["Voy por la manga. Es la cuarta. No pregunten para quién.", "La lana, lejos de la estufa. Lo aprendí con una bufanda corta.", "Uno del derecho, dos del revés y un ojo en la puerta."] },
  { name: "Crucigrama", job: "Siete letras, y no sale", look: look({ species: "owl", fur: "#9c7a55", light: "#f0dfc2", mark: "#5f452e", eyes: "round", outfit: "shirt", cloth: "#5f7f4f", trim: "#fff6e4" }), lines: ["Siete letras: «evita incendios». ¿Bombero? ¿Cuidado? ¡Los dos!", "Llevo tres días en la doce horizontal. Vivo aquí.", "Lápiz, siempre. La tinta es para gente segura."] },
  { name: "Mochila", job: "De paso, con todo encima", look: look({ species: "chinchilla", fur: "#a9afb8", light: "#f4f4f2", mark: "#747b85", eyes: "wide", outfit: "vest", cloth: "#d98a3a", trim: "#fff0c9", height: 0.92 }), lines: ["Voy a la cordillera. O vengo. Depende del mapa.", "Traigo linterna, agua y silbato. Y un queso con historia.", "El Metro me deja cerca; el bus, más cerca; las patas, donde yo quiera."] },
  { name: "Susurra", job: "Lee en voz bajísima", look: look({ species: "mouse", fur: "#d9c2a6", light: "#fff6ea", mark: "#a1805f", eyes: "lashes", height: 0.9, outfit: "dress", cloth: "#5f6fa8", trim: "#fff6e4", head: "bow", headColor: "#f0b04a" }), lines: ["(…y entonces el dragón pidió perdón y apagó la vela.)", "Shhh. Va en la mejor parte. Siempre va en la mejor parte.", "En este libro nadie corre en un incendio. Por eso todos llegan al final."] },
  { name: "Tramo", job: "Descansa entre dos turnos", look: look({ species: "dog", fur: "#c99a68", light: "#fff0da", mark: "#7f5636", marking: "blaze", eyes: "sleepy", outfit: "overalls", cloth: "#3f6f9a", trim: "#f2c14e" }), lines: ["Diez minutos. El cuerpo también tiene que enfriarse.", "Un trabajador cansado y una herramienta caliente: mala pareja.", "Cierro los ojos, pero oigo todo. Sobre todo el pan."] },
  { name: "Trenza", job: "Dibuja lo que ve", look: look({ fur: "#8a6a58", light: "#e9d3c2", mark: "#5a4034", marking: "socks", ears: "lop", eyes: "wide", outfit: "stripes", cloth: "#d9573f", trim: "#fff6e4" }), lines: ["Quieto… quieto… Listo. Te saqué con casco y con hoyuelos.", "Dibujo salidas de emergencia. Son las puertas más lindas.", "El verde se me acabó. Hay mucho árbol nuevo."] },
  { name: "Merlín Sopa", job: "Opina de todo, con cariño", look: look({ species: "goat", fur: "#d6d0c4", light: "#fbf7ee", mark: "#8f877a", eyes: "stern", brows: 0, outfit: "vest", cloth: "#7a5a3a", trim: "#f2d9a5" }), lines: ["En mis tiempos había un solo extintor y se llamaba balde.", "Nube Oscura me ofreció un seguro. Decía «no cubre fuego». ¡Era contra incendios!", "Muy bonito todo. Un poquito más de sal."] },
  { name: "Botita", job: "No le llegan los pies al suelo", look: look({ species: "monito", fur: "#b98f66", light: "#f6e4c8", mark: "#7a5a3c", eyes: "round", height: 0.86, girth: 0.92, outfit: "overalls", cloth: "#6fae5c", trim: "#fff6e4" }), lines: ["Mira: ¡vuelan! (Son mis pies.)", "De grande quiero ser bombero o sándwich.", "Conté los extintores. Hay más que galletas. Eso está mal."] },
];
const pair = (k: number) => (w: number) => [[-w * k, 0], [w * k, 0]] as const;
/** Por asiento: a qué altura, cuánto hacia delante y a los lados. Giros: `rot` del mueble. */
const SEAT: Partial<Record<FurnitureKind, { y: number; ahead: number; /** Lado, según el ancho: siempre un asiento de verdad, con sitio al lado. */ sides?: (w: number) => readonly (readonly [x: number, turn: number])[] }>> = {
  diner: { y: 0.41, ahead: 0, sides: (w) => [[-w * 0.4, Math.PI / 2], [w * 0.4, -Math.PI / 2]] },
  sofa: { y: 0.36, ahead: 0.08, sides: pair(0.2) }, chesterfield: { y: 0.36, ahead: 0.06, sides: pair(0.2) }, cineseats: { y: 0.38, ahead: 0.05, sides: (w) => { const end = (Math.floor(w / 0.72) - 1) * 0.36; return [[-end, 0], [end, 0]]; } }, seat: { y: 0.36, ahead: 0.04, sides: pair(0.24) },
};
export function sittersOf(level: LevelDef, seed: number, most = 4): Sitter[] {
  const places = level.furniture.flatMap((f: FurnitureDef) => {
    const seat = SEAT[f.kind];
    if (!seat) return [];
    const sides = seat.sides?.(f.w) ?? [[0, 0] as const], [side, turn] = sides[(seed + Math.round(f.x * 3)) % sides.length < 0 ? 0 : Math.abs(seed + Math.round(f.x * 3)) % sides.length], [s, c] = [Math.sin(f.rot), Math.cos(f.rot)];
    return [{ x: f.x + side * c + seat.ahead * s, z: f.z - side * s + seat.ahead * c, y: seat.y, facing: f.rot + turn }];
  }).filter((p) => level.extinguisherStations.every((s) => Math.hypot(s.x - p.x, s.z - p.z) > 1));
  return places.slice(0, most).map((p, i) => ({ ...POOL[(seed * 2 + i) % POOL.length], ...p }));
}

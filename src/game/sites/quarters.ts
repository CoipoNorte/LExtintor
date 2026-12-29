import { COATS } from "../actors/rabbitCast";
import { bed, lamp, seat, who } from "./cornerKit";
import type { SiteFolk } from "./gasCast";
import type { OutPiece } from "./outskirts";
import type { Patch } from "./patch";
import type { SectorId } from "./venueLooks";

/**
 * Barrios nuevos: cada mapa se ensancha por los dos lados para que quepan sus
 * edificios sin apretar lo que ya había. Aquí va lo que hay en esas franjas; los
 * locales se declaran con los demás en venueLooks.ts.
 */
const Q = Math.PI / 2;
interface Quarter { /** Metros que crece hacia cada lado. */ by: number; bare: Array<{ x: number; z: number; w: number; d: number }>; paths: Array<Array<[number, number]>>; pieces: OutPiece[]; ground: Patch[]; folk: SiteFolk[]; marks: Array<{ name: string; x: number; z: number }> }
const planks = (x0: number, n: number, z: number, d: number, color: string): Patch[] => Array.from({ length: n }, (_, i): Patch => [x0 + i * 3, z, 1.4, d, color]);

export const QUARTERS: Partial<Record<SectorId, Quarter>> = {
  gasolinera: {
    by: 14, bare: [{ x: 62, z: -9, w: 13, d: 18.4 }, { x: 0, z: 17.3, w: 140, d: 5.6 }],
    // La explanada: pasto no, asfalto con sus rayas y mucha luz de colores.
    ground: [[62, -9, 13, 18.4, "#3f414c"], [62, -9, 4, 18, "#4a4c58"], ...[-16.2, -12.6, -9, -5.4, -1.8].flatMap((z): Patch[] => [[57.6, z, 3.8, 0.12, "#e9e2d0"], [66.4, z, 3.8, 0.12, "#e9e2d0"]]), [0, 17.3, 140, 5.2, "#4d4f55"],
      ...[-68, -64, -60, -56, 56, 60, 64, 68].map((x): Patch => [x, 17.3, 1.8, 0.16, "#f4e9c8"])],
    paths: [[[47, -2], [54, 0.6], [62, 1.6], [62, -9], [62, -19], [62, -21.6]], [[62, 1.6], [62, 12.6], [56, 13]], [[-45, -3], [-54, -4.4], [-62, -5], [-63, -18], [-55, -26], [-45, -25]]],
    pieces: [
      ["tunedcar", 57.7, -14.4, 3.2, 1.5, 1.1, { variant: 0, fire: "B", name: "motor recalentado" }], ["tunedcar", 57.7, -7.2, 3.2, 1.5, 1.1, { variant: 3 }], ["tunedcar", 57.7, -3.6, 3.2, 1.5, 1.1, { variant: 5 }],
      ["tunedcar", 66.3, -14.4, 3.2, 1.5, 1.1, { variant: 1, rot: Math.PI }], ["tunedcar", 66.3, -10.8, 3.2, 1.5, 1.1, { variant: 2, rot: Math.PI, fire: "C", name: "batería del equipo de música" }], ["tunedcar", 66.3, -3.6, 3.2, 1.5, 1.1, { variant: 4, rot: Math.PI }],
      ["bunting", 62, -17.6, 9, 0.3, 2.8, { variant: 2 }], lamp(56.4, -17.4, 0), lamp(67.6, -17.4, 1), lamp(56.4, -0.6, 2), lamp(67.6, -0.6, 0), ["trophies", 66.6, -7.2, 1.15, 0.45, 1.05, { rot: -Q, play: "quarter" }], ["bin", 57.2, -10.8, 0.7, 0.6, 1],
      ["picnic", -59, -11, 2.1, 1.5, 0.74], ["lookout", -66, -12, 1.8, 0.7, 0.9, { rot: Q }], seat(-59, -22, Q), ["birdhouse", -58, 2, 0.6, 0.6, 1.9], ["fruittree", 66, 8, 1, 1, 2.7, { variant: 1 }]],
    folk: [
      who("Don Bujía", "Primer auto: 1968", 61.2, -13, { species: "dog", fur: "#cbb59a", light: "#fff6e4", mark: "#8a6f52", eyes: "sleepy", brows: 1, outfit: "jumpsuit", cloth: "#e8a53a", trim: "#fff6e4", head: "cap", headColor: "#8a5f36", gear: ["badge"], tempo: 0.8 }, "Este lo armé con mi hijo. Tardamos once años y una sola pelea.", "El extintor va atornillado, no suelto. Suelto es un proyectil.", "Aquí se viene a mirar, a conversar y a no molestar a la señora del frente.", "¿Correr? En la pista. Con casco, permiso y testigos."),
      who("Turbina", "Reina del cuarto de milla", 62.8, -5.8, { species: "mara", ...COATS.mara, eyes: "sly", outfit: "stripes", cloth: "#8a5fc9", trim: "#fff6e4", head: "bandana", headColor: "#e8536a", gear: ["scarf"], tempo: 1.35, bounce: 1.2 }, "La salida lo es todo. Bueno: la salida, los cambios y no asustarse.", "Se cambia en lo verde. En lo rojo se cambia el motor. Entero.", "Gané doce veces. Perdí treinta. De las treinta aprendí a ganar doce."),
      who("La Sombra", "Habla poco, brilla mucho", 61, -1.4, { species: "cat", fur: "#4a4650", light: "#d9d4e0", mark: "#2c2932", eyes: "sleepy", outfit: "vest", cloth: "#3a3f48", trim: "#9aff6a", head: "none", gear: ["scarf"], tempo: 0.7 }, "…", "Batería sin fusible. Mala idea. Lo aprendí de noche.", "Ruido bajo. La gente duerme.")],
    marks: [{ name: "Explanada de los Bajitos", x: 62, z: -9 }, { name: "Loma del Descanso", x: -60, z: -10 }],
  },
  servidores: {
    by: 14, bare: [{ x: 62, z: -4.6, w: 13, d: 5 }, { x: 63, z: 21.6, w: 14, d: 4.4 }],
    ground: [[62, -5, 13, 5.4, "#d9c0a0"], [62, -5, 12.4, 4.8, "#e8d3b4"], [62, -5, 3.4, 3.4, "#c0302f", true], [62, -5, 2.8, 2.8, "#f2c14e", true], [62, -5, 2.2, 2.2, "#c0302f", true], [63, 21.6, 14, 4.4, "#aeb4ba"], ...planks(57.6, 4, 21.6, 3.8, "#c1c7cc")],
    paths: [[[47, -3], [54, -4.6], [62, -5]], [[54.6, -4.6], [55, 4], [55, 12], [62, 12.2]], [[-47, -20], [-60, -21], [-62, -7], [-46, -6]]],
    pieces: [
      ["paifang", 56.8, -4.8, 5, 0.8, 4, { rot: Q }], ["lantern", 57.4, -7.9, 0.6, 0.6, 2.4], ["lantern", 66.8, -7.9, 0.6, 0.6, 2.4, { variant: 1 }], ["lantern", 67.2, -2.6, 0.6, 0.6, 2.4], ["teaset", 65, -5.4, 1.1, 0.9, 0.6], ["clawmachine", 56.4, 12.6, 1.2, 1.2, 2, { fire: "C", name: "máquina de peluches" }], bed(66.8, 12.6, 1),
      ["snackcart", 65.6, 16.4, 1.9, 1, 2.3, { variant: 2 }], seat(-57, -13, Q), ["lookout", -66, -14, 1.8, 0.7, 0.9, { rot: Q }], ["solar", 60, 30, 2.8, 1.3, 1.5]],
    folk: [
      who("Abuela Mei", "Juega damas chinas y gana", 63, -5.9, { species: "vizcacha", ...COATS.vizcacha, eyes: "sleepy", height: 0.94, outfit: "sweater", cloth: "#2f7a5f", trim: "#f2c14e", head: "flower", headColor: "#e04a34", gear: ["glasses"], tempo: 0.65 }, "Siéntate. Una partida. Media hora. Bueno, dos.", "Mis faroles llevan ampolla fría. La vela, para la torta y con alguien mirando.", "Mi nieto juega con treinta personas a la vez. Yo, con una. Pero la miro a los ojos.", "El té no se apura. El incendio tampoco avisa. Por eso se mira antes.")],
    marks: [{ name: "Pasaje de los Faroles", x: 62, z: -4.8 }],
  },
  cocina: {
    by: 14, bare: [{ x: 60, z: 13, w: 12.6, d: 14 }], ground: [[60, 13, 13, 14, "#c9a97c", true], [60, 13, 12.2, 13.2, "#ecd9b4", true], [60, 13, 5, 5, "#e8b45a", true], [60, 13, 4.4, 4.4, "#f6e8c8", true]],
    paths: [[[45, -18], [52, -17.2], [60, -16.4]], [[46, 10], [53, 12.6], [60, 12.4], [60, 4], [60, -0.6]], [[-46, -10], [-60, -10], [-61, 6], [-52, 5], [-44.6, 4]]],
    pieces: [["parasol", 57, 14.6, 1.7, 1.7, 2.6, { variant: 1 }], ["parasol", 60, 17, 1.7, 1.7, 2.6, { variant: 3, fire: "A", name: "mesa con servilletas" }], ["recyclebins", 56.6, 18.4, 4, 0.9, 1.2, { play: "sort" }], ["bunting", 60, 5.6, 5, 0.3, 2.8, { variant: 0 }], lamp(54.6, 10.4, 1), lamp(65, 18.8, 2), ["picnic", -57, -3, 2.1, 1.5, 0.74], ["hive", -65, 0, 0.8, 0.8, 1.2]],
    folk: [], marks: [{ name: "Patio de los Food Trucks", x: 60, z: 13 }],
  },
  fundidora: {
    by: 14, bare: [{ x: -62, z: 8.4, w: 13, d: 11 }, { x: -63, z: 21.6, w: 14, d: 4.4 }], ground: [[-62, 8.4, 13, 11, "#b8b4a4"], [-62, 8.4, 12.4, 10.4, "#cbc7b6"], [-62, 6.6, 6.4, 0.3, "#4f9a56"], [-63, 21.6, 14, 4.4, "#a08c7c"], ...planks(-68.4, 4, 21.6, 3.8, "#b39e8c")],
    paths: [[[-48, -2], [-54, 1.6], [-62, 2.4], [-62, 9], [-54, 10], [-46, 9]], [[46, -6], [60, -6], [61, 8], [46, 15]]],
    pieces: [["recyclebins", -65.4, 5.4, 4.6, 1, 1.3, { play: "sort" }], ["bale", -57.4, 6.6, 1.6, 1.2, 1.2, { fire: "A", name: "fardos de cartón al sol" }], ["bale", -57.4, 12.6, 1.6, 1.2, 1.2, { variant: 1 }], ["bale", -59.4, 12.8, 1.6, 1.2, 1.2, { variant: 2 }], ["truck", -65, 12.4, 4.4, 1.9, 2.2, { variant: 1 }], lamp(-56.4, 9, 0),
      ["picnic", 57, 1, 2.1, 1.5, 0.74], ["gearflower", 64, 0, 0.9, 0.9, 2.4], ["gearflower", 65, 4, 0.9, 0.9, 2, { variant: 1 }]],
    folk: [who("Tito Cartón", "Junta cartón en triciclo", -60.6, 7.6, { species: "monito", ...COATS.monito, eyes: "happy", outfit: "vest", cloth: "#e8953a", trim: "#fff6e4", head: "straw", headColor: "#e3c078", gear: ["satchel"], tempo: 1.2 }, "Cuarenta kilos de cartón son un árbol que sigue parado.", "Aplanado ocupa diez veces menos. La caja y yo, después de almuerzo.", "Mojado no sirve. Al sol, tampoco se deja amontonado: se calienta.", "La gente me saluda por la ventana. Antes no miraban.")],
    marks: [{ name: "Patio de Separación", x: -62, z: 8.4 }],
  },
  playa: {
    by: 16, bare: [{ x: 64, z: -4, w: 15, d: 18 }, { x: -64, z: 8, w: 16, d: 4.4 }], ground: [[-64, 8, 16, 4.4, "#d9b98a"], ...Array.from({ length: 5 }, (_, i): Patch => [-70 + i * 3, 8, 1.5, 3.9, "#e8cda0"]), [64, -4, 15, 18, "#a9a598"], [64, -4, 14.4, 17.4, "#bdb8aa"], [64, 4.4, 14.4, 0.3, "#f2c14e"], [58, -4, 0.3, 16, "#f2c14e"]],
    paths: [[[-50, 8], [-58, 8], [-64, 8], [-64, 1]], [[-50, 24], [-57, 22.6], [-64, 21.4]], [[48, 8], [57, 8], [62, 7], [62, 2.6]], [[50, 22], [57, 21.8], [64, 21.4]]],
    pieces: [
      // La caleta: botes en la arena, muelle y lanchas a flote.
      ["pier", -64, -21, 2.4, 10, 1.3], ["trawler", -69, -23.6, 4.4, 2, 2.6, { variant: 0 }], ["trawler", -58.6, -25, 4.4, 2, 2.6, { variant: 1 }], ["trawler", -59, -20, 4.4, 2, 2.6, { variant: 2 }], ["rowboat", -68, -6, 3.6, 1.7, 0.9, { play: "nets" }], ["rowboat", -59, -7, 3.6, 1.7, 0.9, { variant: 1, fire: "A", name: "bote con redes secas" }],
      ["fishstall", -69, 2.6, 2.8, 1.2, 2, { variant: 1 }], ["netpost", -60, -1.6, 1.4, 0.5, 1.2], ["crate", -57.6, 3.8, 1, 0.9, 0.8, { variant: 1 }], lamp(-58, 11.4, 1), lamp(-70, 11.4, 2),
      // El puerto: contenedores, grúa y un barco enorme.
      ["portcrane", 65, -10, 5, 3.6, 8.6], ["cargoship", 62, -25, 17, 4.6, 5], ["container", 68.6, 1, 4.4, 1.9, 2], ["container", 68.6, -1.8, 4.4, 1.9, 2, { variant: 1, fire: "A", name: "contenedor con cartones" }], ["container", 68.6, -4.6, 4.4, 1.9, 2, { variant: 2 }], ["container", 59.6, -5, 1.9, 4.4, 2, { variant: 3 }], ["drums", 59.4, -0.6, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "petróleo de los barcos" }], lamp(58.4, 3.6, 0)],
    folk: [
      who("Tío Boya", "Remienda redes", -61.8, -0.6, { species: "bear", fur: "#9a8b7c", light: "#f0e6d6", mark: "#6e6258", ears: "short", eyes: "sleepy", girth: 1.14, outfit: "stripes", cloth: "#2f8fb0", trim: "#fff6e4", head: "beanie", headColor: "#e2574a", gear: ["scarf"], tempo: 0.7 }, "Punto, nudo, punto. La red buena deja pasar a los chicos.", "Una red perdida pesca sola veinte años. Si se te suelta una, avisas dónde.", "Salí con neblina una vez. Una.", "La bencina va en bidón rojo, con tapa y lejos del mate."),
      who("Guinche", "Maneja la grúa", 62.4, 0.8, { species: "austral", ...COATS.austral, eyes: "round", outfit: "vest", cloth: "#f2b53a", trim: "#34363f", head: "explorer", headColor: "#f2b53a", gear: ["badge"], tempo: 0.95 }, "Desde arriba los barcos parecen zapatos. Los zapatos, no sé.", "Carga colgada: nadie abajo. Ni yo, que la quiero mucho.", "Lo que más viaja es aire. Contenedores y contenedores de aire.", "Con viento fuerte bajo, tomo once y espero.")],
    marks: [{ name: "Caleta El Congrio", x: -64, z: -4 }, { name: "Puerto Puelche", x: 64, z: -4 }],
  },
  represa: {
    by: 0, bare: [], ground: [], paths: [], pieces: [["settler", -11.8, 9.8, 3.4, 3.4, 1.2], lamp(-9.4, 12.6, 1)], folk: [], marks: [],
  },
};
interface Land { w: number; folk: SiteFolk[]; bare: Quarter["bare"]; map: { paths: Quarter["paths"] }; pieces: unknown[]; marks: Quarter["marks"]; grow: { tree: number; rock: number; undergrowth: number; flower: number } }
/** Ensancha un mapa y le suma lo que hay en sus franjas nuevas. */
export function grown<T extends Land>(out: T, zone: SectorId): T {
  const q = QUARTERS[zone];
  if (!q) return out;
  // Lo que crece solo aumenta un poco menos que el terreno: son barrios, no bosque.
  const k = 1 + q.by * 2 / out.w * 0.6, more = (n: number) => Math.round(n * k);
  return { ...out, w: out.w + q.by * 2, folk: [...out.folk, ...q.folk], bare: [...out.bare, ...q.bare], map: { ...out.map, paths: [...out.map.paths, ...q.paths] }, pieces: [...out.pieces, ...q.pieces], marks: [...out.marks, ...q.marks], grow: { tree: more(out.grow.tree), rock: more(out.grow.rock), undergrowth: more(out.grow.undergrowth), flower: more(out.grow.flower) } };
}
export const quarterGround = (zone: SectorId): Patch[] => QUARTERS[zone]?.ground ?? [];

import { BASE_LOOK, type RabbitLook } from "../actors/rabbitCast";
import type { LevelDef } from "../world/levelTypes";
import type { SiteFolk } from "./gasCast";
import { QUIET_VIBES } from "./quietVibes";
import { vibeOf } from "./vibe";

/** Quien sigue cuidando cada cosa callada del mundo. Hablan de otra cosa, y se les nota. */
type Keeper = Omit<SiteFolk, "x" | "z">;
const who = (name: string, job: string, part: Partial<RabbitLook>, ...lines: string[]): Keeper => ({ name, job, look: { ...BASE_LOOK, ...part }, lines });
export const KEEPERS: Readonly<Record<string, Keeper>> = {
  fundidora: who("Doña Remache", "Hacía el turno de noche", { species: "sheep", fur: "#e6dfd2", light: "#fffaf0", mark: "#8d8478", eyes: "sleepy", girth: 1.1, height: 0.94, outfit: "overalls", cloth: "#6f8791", trim: "#f2bf3d", head: "bandana", headColor: "#c0563f", gear: ["glasses"], tempo: 0.8 },
    "Los lunes traigo flor. Los martes digo que fue el viento.", "Éramos ocho en el turno. Cantábamos tan mal que las máquinas bajaban el volumen.", "Revisa siempre a quién tienes al lado antes de prender nada. Eso no lo dice el manual: lo digo yo.", "El casco le quedaba grande. Decía que era para guardar el almuerzo."),
  gasolinera: who("Piñón", "Infla ruedas ajenas", { species: "mouse", fur: "#b98f6a", light: "#fbe9d2", mark: "#7d5a3c", eyes: "wide", girth: 0.94, height: 0.9, outfit: "stripes", cloth: "#c97a5a", trim: "#fff6e4", head: "cap", headColor: "#5f8fa8", gear: ["satchel"], tempo: 1.15 },
    "Mi hermana mayor me enseñó a andar en ésta. Vuelve en verano. No dijo cuál.", "Le pongo aire cada domingo. Si llega apurada, que salga rodando.", "En el canasto planté flores para que no se aburra. La bici, digo.", "Ya le escribí que aprendí a frenar. Con los zapatos, pero aprendí."),
  cocina: who("Don Anís", "Cliente de las dos en punto", { species: "beaver", fur: "#8f6a4c", light: "#efd9bb", mark: "#5f4430", eyes: "happy", girth: 1.12, height: 0.95, outfit: "vest", cloth: "#5a6f8f", trim: "#f3dcc0", head: "none", gear: ["bowtie", "mug"], tempo: 0.8 },
    "Pido dos postres. Uno me lo como yo y el otro también, pero más despacio.", "A ella le gustaba el puesto de la ventana. Ahora miro yo por los dos.", "Siéntate si quieres. La bufanda se corre: es muy educada.", "Cincuenta años y nunca nos pusimos de acuerdo en la sal. Qué buena discusión."),
  servidores: who("Pixelina", "Pega carteles desde los siete", { fur: "#cfd3dc", light: "#ffffff", mark: "#8d93a3", marking: "socks", ears: "lop", eyes: "lashes", height: 1.02, outfit: "sweater", cloth: "#c98f8f", trim: "#ffffff", head: "headphones", headColor: "#5f8fa8", gear: ["satchel"] },
    "Se llama Estática. Gris, chiquita, y te mira como si le debieras plata.", "El platito amanece vacío. Puede ser cualquier gato. Puede ser ella.", "Con los carteles ya encontré a otros once. Todos tienen casa. Alguien tenía que buscar.", "Cambio el papel cuando llueve. La foto no: ahí salió bostezando."),
  laboratorio: who("Doctora Avena", "Cerró un experimento", { species: "goat", fur: "#efe6d6", light: "#ffffff", mark: "#a08f78", eyes: "round", brows: -1, height: 1.06, outfit: "coat", cloth: "#ffffff", trim: "#8fc0e0", head: "none", gear: ["glasses", "clipboard"], tempo: 0.9 },
    "Un día anoté: «el sujeto canta mejor con la puerta abierta». Fue mi último informe.", "Me retaron. Después me ascendieron. Después me retaron de nuevo.", "Las semillas las pongo yo. Es investigación. Investigo si vuelven.", "Hay una pluma azul. No la muevo: es la firma."),
  represa: who("Olmo Correa", "Cartero del pueblo de abajo", { species: "dog", fur: "#c9a57c", light: "#fff0d6", mark: "#8a6844", marking: "patch", eyes: "happy", height: 1.02, outfit: "vest", cloth: "#5f8fa8", trim: "#f7cf6b", head: "cap", headColor: "#d9574a", gear: ["satchel"], tempo: 1.05 },
    "Reparto en todas las calles, también en las que se mojaron.", "Ésta es de una prima que pregunta cómo está la casa. Le contesto: fresca.", "Cuando baja el agua se ve la punta de la escuela. Ese día no trabajo: saludo.", "Las cartas no se pierden. Se demoran."),
  playa: who("Conchita", "Colecciona casas vacías", { species: "chinchilla", fur: "#b8b4c4", light: "#f4f0f6", mark: "#7f7a90", eyes: "wide", girth: 1.04, height: 0.86, outfit: "dress", cloth: "#4fa3d8", trim: "#fff3ea", head: "straw", headColor: "#e8c27a", gear: ["freckles"], tempo: 1.1, bounce: 1.15 },
    "Shhh. Se está probando la del medio con la mirada.", "Antes la gente se llevaba las conchas de recuerdo. Ellos se quedaron con las tapas.", "Yo devuelvo tres cada día. Mi mamá dice que así no se hace una colección. Yo digo que sí.", "Se llama Tapón. Él no lo sabe todavía."),
  centro: who("Migajas", "Portera de la cuadra", { species: "cat", fur: "#d9a05c", light: "#fff0d8", mark: "#a8703a", marking: "blaze", eyes: "lashes", girth: 1.12, height: 0.94, outfit: "apron", cloth: "#7f9fc4", trim: "#fff6e4", head: "bandana", headColor: "#d9574a", gear: ["mug"], tempo: 0.9 },
    "El Rucio tiene dieciséis casas. Ésta es la que tiene puerta propia.", "Los lunes el quiosco, los martes yo, los miércoles la del cuarto. Los domingos come tres veces.", "Una vez lo adoptaron. Volvió caminando y con collar nuevo.", "La caja se cambia cuando llueve. La letra la copia siempre el mismo niño. Ya va en la universidad."),
  basural: who("Doña Sepia", "Seca fotos de otros", { species: "owl", fur: "#b89a78", light: "#f3e6cf", mark: "#7f6448", ears: "up", eyes: "round", girth: 1.06, height: 0.94, outfit: "sweater", cloth: "#8f4f4a", trim: "#f3e2c0", head: "none", gear: ["glasses", "scarf"], tempo: 0.75 },
    "Se cuelgan a la sombra. Al sol se les va primero la cara.", "Ésta es de un cumpleaños. Hay ocho velas y siete niños. El octavo sacaba la foto.", "Una señora reconoció a su mamá. No dijo nada. Me ayudó a colgar el resto.", "La que quedó en blanco también la tiendo. Alguien se va a acordar de qué era."),
  reserva: who("Quilén", "Barre hojas de un solo lugar", { species: "mara", fur: "#a08d78", light: "#fbf4e8", mark: "#5e5147", ears: "up", eyes: "sleepy", height: 1.02, outfit: "vest", cloth: "#6f7f4a", trim: "#e8d3a0", head: "none", gear: ["scarf"], tempo: 0.8 },
    "Cuatro pasos. Iba sin apuro. Eso me tranquiliza.", "Mi abuelo los veía desde la puerta. Yo veo la puerta.", "Si un día aparece otra al lado, no le voy a contar a nadie. Bueno, a ti.", "Un perro suelto lo corre hasta que no puede más. Por eso el tuyo, con correa."),
};
/** Al lado de lo suyo, donde se pueda estar de pie. */
export function keeperIn(level: LevelDef, nav: { nearestFree: (x: number, z: number) => { x: number; z: number } | null }): SiteFolk | null {
  const zone = level.scenario, keeper = zone ? KEEPERS[zone] : undefined;
  if (!zone || !keeper || level.wing) return null;
  const at = level.furniture.find((f) => f.kind === "vibe" && vibeOf(f).label === QUIET_VIBES[zone].label);
  if (!at) return null;
  const spot = nav.nearestFree(at.x + at.w / 2 + 0.7, at.z + at.d / 2 + 0.4);
  return spot && Math.hypot(spot.x - at.x, spot.z - at.z) < 4.5 ? { ...keeper, x: spot.x, z: spot.z } : null;
}

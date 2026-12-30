/**
 * Reparto de conejos. Cada uno está diseñado a mano: pelaje, orejas, mirada,
 * ropa, accesorio y forma de moverse, para que se reconozca de un vistazo.
 */

export type EarStyle = "up" | "long" | "short" | "lop" | "half" | "fox" | "mouse";
export type Species = "rabbit" | "mouse" | "fox" | "dog" | "cat" | "bear" | "koala" | "beaver" | "komodo" | "goat" | "monkey" | "sheep" | "gorilla"
  /** Fauna de Chile. `beaver` es el coipo, `cat` el colocolo y `dog` el quiltro. */
  | "vizcacha" | "chinchilla" | "mara" | "owl" | "otaria" | "austral" | "monito";
export type EyeStyle = "round" | "wide" | "sleepy" | "happy" | "lashes" | "sly" | "stern";
export type Marking = "none" | "patch" | "blaze" | "spots" | "mask" | "socks";
export type Outfit = "turnout" | "vest" | "sweater" | "stripes" | "shirt" | "dress" | "overalls" | "coat" | "apron"
  | "office" | "tropic" | "jumpsuit" | "chef" | "sheet" | "plumage";
export type Headgear =
  | "none" | "bow" | "flower" | "headphones" | "beret" | "beanie" | "cap" | "pencil"
  | "nightcap" | "explorer" | "bandana" | "straw" | "crown" | "leaf";
export type Gear =
  | "glasses" | "tie" | "bowtie" | "scarf" | "satchel" | "badge" | "camera" | "mug"
  | "book" | "clipboard" | "brush" | "drum" | "ladle" | "teeth" | "freckles" | "cigarette"
  /** De la planta noble: gafas de sol, cadena de oro y puro. */
  | "shades" | "chain" | "cigar";

export interface RabbitLook {
  /** Especie: cambia cabeza, cola y forma de andar. Conejo si se omite. */
  species?: Species;
  /** Disfraz: diadema con orejas (y cola prendida) de otra especie. */
  cosplay?: "fox" | "rabbit";
  fur: string;
  /** Hocico y barriga. */
  light: string;
  /** Color de manchas, calcetines y puntas de las orejas. */
  mark: string;
  marking: Marking;
  /** Fauna de Chile: color del lomo y de la punta de la cola, y los rasgos de su especie. */
  native?: { coat: string; tail: string };
  ears: EarStyle;
  earTips?: boolean;
  eyes: EyeStyle;
  /** Cejas: preocupadas (-1), rectas (0) o decididas (1). Sin valor, no lleva. */
  brows?: -1 | 0 | 1;
  /** Anchura y altura del cuerpo respecto al conejo base (0.88 a 1.16). */
  girth: number;
  height: number;
  outfit: Outfit;
  /** Color principal y secundario de la ropa. */
  cloth: string;
  trim: string;
  /** Color del pantalón y largo extra de piernas, para los más altos. */
  pants?: string;
  legs?: number;
  head: Headgear;
  /** Casco de bombero: cúpula y ala. */
  helmet?: readonly [string, string];
  headColor: string;
  gear: Gear[];
  /** Carácter al moverse: ritmo, altura del salto y balanceo (1 = normal). */
  tempo: number;
  bounce: number;
  sway: number;
}

export interface RabbitCharacter {
  name: string;
  job: string;
  thanks: string;
  /** Lo que cuenta cuando ya está a salvo junto a la escalera. */
  lines: string[];
  /** Ni el fuego interrumpe lo suyo: no hay que calmarle. */
  carefree?: true;
  look: RabbitLook;
}

export const BASE_LOOK: RabbitLook = {
  fur: "#f4eee3", light: "#fffaf0", mark: "#c99a6b", marking: "none", ears: "up", eyes: "round",
  girth: 1, height: 1, outfit: "vest", cloth: "#7fae85", trim: "#e2f0cd", head: "none", headColor: "#d9694f",
  gear: [], tempo: 1, bounce: 1, sway: 1,
};
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });

type Coat = Pick<RabbitLook, "fur" | "light" | "mark" | "native"> & { marking?: Marking };
/** Pelajes de la fauna de Chile. */
export const COATS = {
  culpeo: { fur: "#c2703a", light: "#f8ead6", mark: "#4a3630", native: { coat: "#8d8278", tail: "#2c2422" } },
  chilla: { fur: "#ab9f90", light: "#f3eadb", mark: "#6b4f3f", native: { coat: "#857a70", tail: "#2f2a28" } },
  darwin: { fur: "#5b504b", light: "#dccdb8", mark: "#9c5a36", native: { coat: "#3b3431", tail: "#26201f" } },
  guina: { fur: "#b98a55", light: "#f8ead0", mark: "#33261e", marking: "spots", native: { coat: "#a67a48", tail: "#2f251f" } },
  colocolo: { fur: "#b7a184", light: "#f8eed8", mark: "#6d4126", marking: "spots", native: { coat: "#a08a6e", tail: "#5b4030" } },
  andino: { fur: "#b5b0a8", light: "#f6f2ea", mark: "#6b5142", marking: "spots", native: { coat: "#a39d94", tail: "#4a3b34" } },
  vizcacha: { fur: "#c3ae90", light: "#f8eedb", mark: "#7d6a56" },
  chinchilla: { fur: "#a9aeb9", light: "#f6f4f2", mark: "#6d7280" },
  mara: { fur: "#a08d78", light: "#fbf4e8", mark: "#5e5147", native: { coat: "#c08a55", tail: "#4a3f38" } },
  lechuza: { fur: "#fbf7ef", light: "#fffdf8", mark: "#a7a2a0", native: { coat: "#d9a862", tail: "#c08f4e" } },
  otaria: { fur: "#a87850", light: "#e0bd90", mark: "#6d4a30" },
  austral: { fur: "#6d6460", light: "#cbbba6", mark: "#443c3a" },
  monito: { fur: "#a08468", light: "#f7ecd9", mark: "#4b392d", native: { coat: "#84684f", tail: "#5d4838" } },
  coipo: { fur: "#6b4128", light: "#c99a6c", mark: "#2f231d", native: { coat: "#55331f", tail: "#2f231d" } },
  conejo: { fur: "#ad967a", light: "#f8efe0", mark: "#7d664e", native: { coat: "#8f7a62", tail: "#ffffff" } },
} satisfies Record<string, Coat>;
/** Los colores de antes: siguen disponibles como traje. */
export const CLASSIC = {
  fox: { fur: "#e2743a", light: "#fff3e2", mark: "#43302b", native: undefined },
  scientist: { species: "rabbit", ears: "half", earTips: true, legs: 0, fur: "#f6f0e6", light: BASE_LOOK.light, mark: "#c9b79f", native: undefined },
  flora: { species: "rabbit", ears: "long", earTips: true, fur: "#f3b3c1", light: "#fff1f1", mark: "#dd8ba0", native: undefined },
  canela: { fur: "#e8a45c", light: "#fff3e0", mark: "#b9692f", marking: "spots", native: undefined },
  totora: { fur: "#7f8f7a", light: "#f3efdf", mark: "#56654f", marking: "socks", native: undefined },
  pepino: { fur: "#e58a45", light: "#fff3e0", mark: "#5b3526", native: undefined },
  tronco: { fur: "#8a5a3b", light: "#e2bd92", mark: "#4f3324", native: undefined },
} satisfies Record<string, Partial<RabbitLook>>;

/** Plantilla del Edificio X. En un mismo piso nunca se repite nadie. */
export const OFFICE_CAST: RabbitCharacter[] = [
  { name: "Abril", job: "recepcionista", thanks: "¡Y sin perder ni una llamada!", lines: ["¿Edificio X, dígame? Ay, perdona, la costumbre. ¡Gracias por sacarme de ahí!", "Atiendo ochenta llamadas al día. La más rara: alguien que preguntaba si vendíamos humo.", "Si ves a Santi, dile que respire. Es su primer día y ya tiene una anécdota."], look: look({ fur: "#f7e6d2", mark: "#e0a878", earTips: true, eyes: "lashes", outfit: "dress", cloth: "#e58a86", trim: "#fff0dc", head: "bow", headColor: "#d9534f", tempo: 1.15, bounce: 1.1 }) },
  { name: "Nico", job: "programador", thanks: "Menos mal que guardé los cambios.", lines: ["Compilé, tosí, y entonces entendí que el humo no era metafórico.", "Los servidores no se apagan con agua. Se lo expliqué al jefe con un dibujo y todo.", "Tengo tres copias de seguridad. De mí, ninguna. Menos mal que estabas tú."], look: look({ fur: "#8d9299", light: "#dfe2e2", mark: "#5f656d", marking: "mask", ears: "half", eyes: "sleepy", girth: 0.92, height: 1.06, outfit: "sweater", cloth: "#4d6a8c", trim: "#a9c6dd", head: "headphones", headColor: "#e8743b", gear: ["glasses"], tempo: 0.85, bounce: 0.75 }) },
  { name: "Olga", job: "contable", thanks: "Todo cuadra: un conejo, una vida.", lines: ["Dos focos menos, un conejo más. Este balance sí me gusta.", "Guardo las facturas en el archivador ignífugo. Las galletas también, por si acaso.", "La prevención es la inversión más rentable que existe. Lo tengo calculado."], look: look({ fur: "#b98b62", light: "#f0dcc0", mark: "#8a6040", ears: "lop", eyes: "round", brows: 1, girth: 1.12, height: 0.95, outfit: "coat", cloth: "#6f5a86", trim: "#e6d5a8", gear: ["glasses", "clipboard"], tempo: 0.85, bounce: 0.7 }) },
  { name: "Teo", job: "diseñador", thanks: "¡Ese rojo fuego era demasiado!", lines: ["El naranja del fuego no combinaba nada con la alfombra.", "¿Has visto los cuadros del pasillo? El de la zanahoria es mío. Es un autorretrato.", "Voy a diseñarte un cartel: «Momo, siempre a tiempo». En letra redonda, claro."], look: look({ fur: "#fbf7ee", mark: "#3f3a3a", marking: "patch", ears: "long", girth: 0.9, height: 1.1, outfit: "stripes", cloth: "#f4f0e6", trim: "#33465f", head: "beret", headColor: "#c8463c", gear: ["scarf"], sway: 1.4 }) },
  { name: "Vera", job: "jefa de planta", thanks: "Le subo el sueldo. En zanahorias.", lines: ["Buen trabajo. Y cuando yo digo «buen trabajo», queda por escrito.", "Todas las salas tienen dos salidas. Lo exigí yo misma el primer día.", "Un equipo tranquilo sale antes. Nadie corre, nadie empuja, nadie vuelve por el móvil."], look: look({ fur: "#4c4648", light: "#cfc4bb", mark: "#2f2a2c", ears: "long", eyes: "lashes", brows: 1, height: 1.1, girth: 0.95, outfit: "coat", cloth: "#2f5d62", trim: "#f2c14e", gear: ["bowtie", "badge"], tempo: 0.9, bounce: 0.8, sway: 0.6 }) },
  { name: "Santi", job: "becario", thanks: "¡Era mi primer día!", lines: ["¿Esto pasa todos los días? Es para saber si traigo otra corbata.", "Me pidieron café, fotocopias y calma. Conseguí dos de tres.", "Cuando sea bombero quiero un casco como el tuyo. ¿Vienen en mi talla?"], look: look({ fur: "#e8c48f", light: "#fff3da", mark: "#c98f52", marking: "blaze", ears: "short", eyes: "wide", brows: -1, girth: 0.88, height: 0.86, outfit: "shirt", cloth: "#fbf8f0", trim: "#5c9bc4", gear: ["tie", "badge", "teeth"], tempo: 1.3, bounce: 1.35, sway: 1.3 }) },
  { name: "Carmela", job: "reina del café", thanks: "Le debo un café con zanahoria.", lines: ["El café se enfrió, pero con este calor nadie se dio cuenta.", "Aceite ardiendo y agua no se hablan. Si se quema la sartén, tapa y extintor K.", "A la próxima ronda invita la casa. Con zanahoria, que es como sabe bien."], look: look({ fur: "#7b5138", light: "#e5c7a2", mark: "#55351f", marking: "socks", ears: "up", eyes: "happy", girth: 1.14, height: 0.96, outfit: "apron", cloth: "#d8a04c", trim: "#fff4dd", gear: ["mug"], tempo: 1.05 }) },
  { name: "Lupe", job: "jardinera", thanks: "¡Y mis plantas también se salvan!", lines: ["¿Miraste si mi naranjo está bien? Se llama Don Cítrico.", "Las plantas también se asustan, pero lo disimulan mejor que nosotros.", "Riego los lunes. Si quieres, el martes riego el resto del edificio, por prevención."], look: look({ fur: "#d9b38c", light: "#fbeeda", mark: "#a9794f", marking: "spots", ears: "lop", eyes: "happy", girth: 1.06, outfit: "overalls", cloth: "#5b8a5a", trim: "#f4d9a0", head: "flower", headColor: "#f3a0b4", gear: ["freckles"], sway: 1.25 }) },
  { name: "Ramón", job: "mantenimiento", thanks: "Eso no se arregla con cinta.", lines: ["Yo dije: ese enchufe está muy cargado. ¿Y quién escucha a Ramón? Nadie.", "Reviso los extintores una vez al mes: aguja en verde, seguro puesto y nada que los tape.", "Dame una llave inglesa y diez minutos, y esto queda como nuevo. Bueno, veinte."], look: look({ fur: "#a7a29a", light: "#eae5da", mark: "#77716a", ears: "short", eyes: "round", brows: 0, girth: 1.16, height: 1.02, outfit: "overalls", cloth: "#4b6fa3", trim: "#e9a13b", head: "cap", headColor: "#e9a13b", tempo: 0.8, bounce: 0.65, sway: 0.8 }) },
  { name: "Iris", job: "analista", thanks: "Probabilidad de rescate: ¡100 %!", lines: ["Según mis datos, tus rescates suben un 100 % cuando alguien te sonríe. Por eso sonrío.", "El fuego necesita calor, oxígeno y combustible. Quita uno de los tres y se acabó.", "He hecho un gráfico de lo asustada que estaba. Se sale de la hoja."], look: look({ fur: "#cfd6e2", light: "#ffffff", mark: "#8f9db8", earTips: true, ears: "up", eyes: "wide", girth: 0.9, height: 1.04, outfit: "coat", cloth: "#f2f4f1", trim: "#7c8fc9", head: "pencil", headColor: "#f2b233", gear: ["glasses"], tempo: 1.1 }) },
  { name: "Félix", job: "del coro", thanks: "¡Bravo, bravísimo!", lines: ["Estaba calentando la voz y se calentó todo lo demás.", "La escalera tiene un eco precioso. Escucha: ¡la, la, laaa!", "En cuanto bajemos, te compongo una canción. Rima «extintor» con «valor»."], look: look({ fur: "#f1d9a8", light: "#fffbe9", mark: "#d2a75c", marking: "blaze", ears: "half", eyes: "happy", girth: 1.05, outfit: "vest", cloth: "#8a3f56", trim: "#f0c75e", gear: ["bowtie"], tempo: 1.1, bounce: 1.2, sway: 1.7 }) },
  { name: "Mora", job: "bibliotecaria", thanks: "Shhh… gracias.", lines: ["Salvé un libro. Solo uno. Elegir fue peor que el humo.", "El papel es fuego clase A. Lo sé porque lo leí… en papel.", "Me quedaría a leer aquí mismo, pero dicen que en las escaleras no se estorba."], look: look({ fur: "#96705f", light: "#ecd7c6", mark: "#6d4c3e", ears: "lop", eyes: "sleepy", girth: 0.98, height: 0.94, outfit: "sweater", cloth: "#7a4f7d", trim: "#d9b7da", gear: ["glasses", "book"], tempo: 0.75, bounce: 0.6, sway: 0.7 }) },
  { name: "Gael", job: "mensajero", thanks: "¡Entrega urgente: yo mismo!", lines: ["¡Paquete entregado! El paquete era yo. Firma aquí.", "Conozco todos los atajos: son las puertas de color turquesa.", "Si tienes que enviar algo urgente, avísame. Si está ardiendo, avisa a otro."], look: look({ fur: "#c4774a", light: "#f8dfc2", mark: "#8d4a29", marking: "socks", ears: "long", eyes: "round", brows: 1, girth: 0.92, height: 1.02, outfit: "vest", cloth: "#e3b23c", trim: "#6b4a2f", head: "cap", headColor: "#6b4a2f", gear: ["satchel"], tempo: 1.35, bounce: 1.3 }) },
  { name: "Dora", job: "costurera", thanks: "Un poco más y me chamusco la cola.", lines: ["Toca, toca: ni una costura chamuscada. Hechas a mano.", "La tela arde deprisa. Por eso nunca dejo la plancha sola.", "Te voy a coser un parche para la chaqueta. ¿Lo prefieres con queso o con llamas?"], look: look({ fur: "#f3cfc6", light: "#fff4ee", mark: "#dc9f94", ears: "short", eyes: "lashes", girth: 1.1, height: 0.9, outfit: "dress", cloth: "#5f9c96", trim: "#f7e3b2", head: "flower", headColor: "#f6cf57", gear: ["scarf"], sway: 1.2 }) },
  { name: "Hugo", job: "del turno de noche", thanks: "¿Eh? ¿Ya es de día?", lines: ["Soñé que hacía calor. Resulta que era un sueño muy realista.", "Trabajo de noche y duermo de día. El fuego no respeta horarios.", "Si me duermo de pie, no me despiertes. Solo empújame hacia la salida."], look: look({ fur: "#6f7f93", light: "#d5dde2", mark: "#4b586a", ears: "lop", eyes: "sleepy", girth: 1.1, height: 0.98, outfit: "stripes", cloth: "#dfe7ec", trim: "#6d8fb3", head: "nightcap", headColor: "#5b7fa8", tempo: 0.65, bounce: 0.55, sway: 1.5 }) },
  { name: "Pía", job: "fotógrafa", thanks: "¡Quieto, que esta sale en portada!", lines: ["¡Clic! Esa cara de héroe se va directa a la portada.", "Dejé la cámara grabando. Tengo tu rescate desde tres ángulos.", "La mejor foto del día: tú, el humo detrás y yo sin entrar en pánico. Casi."], look: look({ fur: "#fdf9f1", mark: "#c78754", marking: "spots", ears: "up", earTips: true, eyes: "wide", girth: 0.94, height: 0.97, outfit: "stripes", cloth: "#f6c7a0", trim: "#c65f3f", head: "beanie", headColor: "#3f7f78", gear: ["camera", "teeth"], tempo: 1.2, bounce: 1.15 }) },
];

/** Campistas del Forestal, en el orden de su nombre y vestidos según su oficio. */
export const CAMPER_CAST: Array<{ name: string; look: RabbitLook }> = [
  // cocinero
  { name: "Miga", look: look({ fur: "#f3dfbd", mark: "#cf9f62", ears: "lop", eyes: "happy", girth: 1.14, height: 0.94, outfit: "apron", cloth: "#d8654a", trim: "#fff4dd", head: "bandana", headColor: "#d8654a", gear: ["ladle"] }) },
  // lector
  { name: "Tomás", look: look({ fur: "#9b7a62", light: "#ead8c4", mark: "#6e513d", ears: "up", eyes: "round", brows: 0, girth: 0.9, height: 1.06, outfit: "sweater", cloth: "#b5893f", trim: "#f0dcae", gear: ["glasses", "book"], tempo: 0.8, bounce: 0.7 }) },
  // pintora
  { name: "Nube", look: look({ fur: "#ffffff", mark: "#b9cbe0", marking: "patch", ears: "long", eyes: "lashes", girth: 0.94, height: 1.05, outfit: "overalls", cloth: "#6f9fc4", trim: "#f3b1a0", head: "beret", headColor: "#6f9fc4", gear: ["brush"], sway: 1.3 }) },
  // bromista
  { name: "Pipo", look: look({ fur: "#e0a35c", light: "#fff0d2", mark: "#b0713a", marking: "blaze", ears: "half", eyes: "wide", brows: 1, girth: 0.92, height: 0.9, outfit: "stripes", cloth: "#f7e08a", trim: "#d5543f", head: "cap", headColor: "#d5543f", gear: ["teeth", "freckles"], tempo: 1.4, bounce: 1.5, sway: 1.6 }) },
  // dormilón
  { name: "Maní", look: look({ fur: "#c9a57c", light: "#f6e6cd", mark: "#9c774f", ears: "lop", eyes: "sleepy", girth: 1.16, height: 0.92, outfit: "sweater", cloth: "#7d8fb5", trim: "#d3dcee", head: "nightcap", headColor: "#8b6fae", tempo: 0.6, bounce: 0.5, sway: 1.6 }) },
  // senderista
  { name: "Lola", look: look({ fur: "#d58c5f", light: "#ffe6cf", mark: "#9d5836", marking: "socks", ears: "up", eyes: "lashes", brows: 1, height: 1.02, outfit: "vest", cloth: "#4f7f5e", trim: "#f0d58c", head: "explorer", headColor: "#9a7850", gear: ["satchel", "scarf"], tempo: 1.2, bounce: 1.15 }) },
  // tímido
  { name: "Bruno", look: look({ fur: "#6a4a38", light: "#d9bda2", mark: "#48301f", ears: "short", eyes: "wide", brows: -1, girth: 1.1, height: 1.04, outfit: "sweater", cloth: "#8fa86b", trim: "#dfe6bd", gear: ["scarf"], tempo: 0.8, bounce: 0.6, sway: 0.6 }) },
  // músico
  { name: "Ceniza", look: look({ fur: "#8f8f94", light: "#e4e2de", mark: "#5b5b61", marking: "spots", ears: "half", eyes: "happy", girth: 0.98, outfit: "vest", cloth: "#a8453d", trim: "#f2c65a", head: "straw", headColor: "#e3c06c", gear: ["drum"], tempo: 1.15, bounce: 1.1, sway: 1.9 }) },
  // cocinera
  { name: "Pepa", look: look({ fur: "#4f4542", light: "#cdbdb0", mark: "#2f2826", ears: "long", eyes: "lashes", girth: 1.08, height: 1.0, outfit: "apron", cloth: "#5f9a8a", trim: "#fdf1d6", head: "flower", headColor: "#ef8a5a", gear: ["ladle"] }) },
  // lector
  { name: "Tino", look: look({ fur: "#f6ecdc", mark: "#a88a6c", marking: "mask", ears: "lop", eyes: "wide", girth: 0.92, height: 0.88, outfit: "shirt", cloth: "#9ec5b0", trim: "#476b5b", head: "leaf", headColor: "#6f9c4e", gear: ["bowtie", "book"], tempo: 0.95 }) },
  // pintora
  { name: "Rita", look: look({ fur: "#e9b9a6", light: "#fff0e8", mark: "#c98672", earTips: true, ears: "up", eyes: "happy", girth: 1.04, height: 0.94, outfit: "dress", cloth: "#f0b84f", trim: "#7b5ea0", head: "bandana", headColor: "#7b5ea0", gear: ["brush"], sway: 1.3 }) },
  // bromista
  { name: "Boni", look: look({ fur: "#fbf5ea", mark: "#3a3432", marking: "spots", ears: "short", eyes: "happy", brows: 1, girth: 1.12, height: 0.92, outfit: "overalls", cloth: "#e07b39", trim: "#fbe3b0", head: "beanie", headColor: "#4a8fa8", gear: ["teeth"], tempo: 1.3, bounce: 1.4, sway: 1.5 }) },
  // dormilona
  { name: "Trufa", look: look({ fur: "#5d4038", light: "#d8b9a5", mark: "#3d2822", ears: "lop", eyes: "sleepy", girth: 1.12, height: 0.94, outfit: "dress", cloth: "#b7a3cf", trim: "#f4e6f4", head: "bow", headColor: "#f0c8d6", tempo: 0.65, bounce: 0.55, sway: 1.3 }) },
  // senderista
  { name: "Chispa", look: look({ fur: "#e2743d", light: "#ffe2c4", mark: "#fff4e0", marking: "socks", ears: "long", eyes: "round", brows: 1, girth: 0.9, height: 1.04, outfit: "vest", cloth: "#3f6d8c", trim: "#f5d25a", head: "explorer", headColor: "#5f7a4a", gear: ["satchel"], tempo: 1.4, bounce: 1.35 }) },
  // tímida
  { name: "Bruma", look: look({ fur: "#bcc6cc", light: "#f7fafa", mark: "#8c9aa4", marking: "blaze", ears: "lop", eyes: "lashes", brows: -1, girth: 0.92, height: 0.94, outfit: "coat", cloth: "#7fa6a0", trim: "#e8f0e4", head: "leaf", headColor: "#8fae5d", tempo: 0.8, bounce: 0.65, sway: 0.7 }) },
  // músico
  { name: "Coco", look: look({ fur: "#a86f48", light: "#fbe8cf", mark: "#fbe8cf", marking: "patch", ears: "half", eyes: "happy", girth: 1.06, height: 0.98, outfit: "stripes", cloth: "#fbf0d8", trim: "#3f8f7d", head: "crown", headColor: "#f3a0b4", gear: ["drum"], tempo: 1.15, sway: 1.9 }) },
];

/** Buu: una lechuza blanca. De noche, en un pasillo, cualquiera la toma por un fantasma. */
export const BUU_LOOK = look({ species: "owl", ...COATS.lechuza, ears: "up", eyes: "wide", girth: 1, outfit: "plumage", cloth: "#fbf7ef", trim: "#d9a862", gear: [], tempo: 0.7, bounce: 0.6, sway: 1.5 });
export const BUU_FLORAL = look({ ...BUU_LOOK, head: "crown", headColor: "#f3a0b4", gear: ["scarf"] });
const SHEET = { fur: "#f6f3fb", light: "#f6f3fb", mark: "#d9d2ea", native: undefined, outfit: "sheet", cloth: "#f6f3fb", trim: "#e3dcf2" } as const;

/** Como se presenta siempre: una lechuza bajo una sábana con un remiendo. */
export const BUU_SHEET = look({ ...BUU_LOOK, ...SHEET });
/** Si ya juegas como Buu, el fantasma es Momo con una sábana. */
export const BUU_COSPLAY = look({ ...BUU_LOOK, ...SHEET, species: "vizcacha", ...COATS.vizcacha, eyes: "happy" });

/** Conejos con papel fijo: llevan uniforme, pero cara y pelaje propios. */
export const CREW_LOOKS = {
  cientifico: look({ species: "mara", ...COATS.mara, ears: "up", eyes: "round", brows: 0, girth: 0.95, height: 1.06, legs: 0.05, outfit: "coat", cloth: "#eef2ee", trim: "#7f97a8", gear: ["glasses", "bowtie", "badge"] }),
  bombero: look({ fur: "#c98d5b", light: "#fbe6cc", mark: "#94613a", marking: "blaze", ears: "short", brows: 1, girth: 1.14, height: 1.04, outfit: "overalls", cloth: "#4f6f9e", trim: "#f5d25a", tempo: 0.9, bounce: 0.8 }),
  rescatista: look({ fur: "#fbf6ec", mark: "#6e625c", earTips: true, ears: "up", eyes: "lashes", girth: 0.98, outfit: "coat", cloth: "#d9483b", trim: "#fff3d6", gear: ["satchel"] }),
  instructor: look({ fur: "#9a9da0", light: "#f0efea", mark: "#e7e4dc", ears: "long", eyes: "round", brows: 1, height: 1.1, girth: 1.02, outfit: "vest", cloth: "#5d6b3e", trim: "#f0d58c", gear: ["glasses", "tie", "clipboard"], tempo: 0.8, bounce: 0.7 }),
  "nino-1": look({ fur: "#e9bf84", mark: "#bd8848", ears: "half", eyes: "wide", outfit: "stripes", cloth: "#fff3d8", trim: "#3f8fb0", head: "cap", headColor: "#3f8fb0", gear: ["teeth"], tempo: 1.4, bounce: 1.5, sway: 1.5 }),
  "nino-2": look({ fur: "#fff6ee", mark: "#efb7ae", earTips: true, ears: "lop", eyes: "lashes", outfit: "dress", cloth: "#f2a65a", trim: "#fff0d0", head: "crown", headColor: "#e77d9a", tempo: 1.25, bounce: 1.3, sway: 1.4 }),
  "nino-3": look({ fur: "#6d5a52", light: "#dcc8b6", mark: "#463833", marking: "socks", ears: "up", eyes: "happy", outfit: "overalls", cloth: "#7aa35a", trim: "#f5d98b", head: "leaf", headColor: "#7ab04f", gear: ["freckles"], tempo: 1.3, bounce: 1.4 }),
  vigiaNorte: look({ fur: "#8b6a58", light: "#ecd9c6", mark: "#f1e2d2", earTips: true, ears: "half", eyes: "lashes", height: 0.97, outfit: "vest", cloth: "#4f7fa0", trim: "#f7d774", head: "explorer", headColor: "#5d7f4d", gear: ["scarf"], tempo: 1.1 }),
  vigia: look({ fur: "#d9c3a0", mark: "#a5835a", marking: "mask", ears: "short", brows: 1, height: 1.02, outfit: "vest", cloth: "#5f8a52", trim: "#f5d25a", head: "explorer", headColor: "#8a6b45", gear: ["scarf"] }),
} satisfies Record<string, RabbitLook>;

/** Zorros del campamento. */
export const FOX_LOOKS = {
  nickolai: look({ species: "fox", ...COATS.culpeo, marking: "socks", ears: "fox", eyes: "sly", brows: 0, girth: 0.94, height: 1.06, legs: 0.05, pants: "#2f5066", outfit: "turnout", cloth: "#2f5066", trim: "#f5d25a", headColor: "#4f8a5a", gear: ["scarf"], tempo: 1, bounce: 0.6, sway: 1.1 }),
  nickolaiPaseo: look({ species: "fox", ...COATS.culpeo, marking: "socks", ears: "fox", eyes: "sly", brows: 0, girth: 0.92, height: 1.06, outfit: "tropic", cloth: "#5f9a5c", trim: "#dbe8a4", pants: "#c9ad7f", legs: 0.07, headColor: "#5a3f6b", tempo: 1, bounce: 0.6, sway: 1.1 }),
  anya: look({ species: "fox", ...COATS.chilla, marking: "socks", ears: "fox", eyes: "lashes", brows: 1, girth: 0.9, height: 1.06, outfit: "vest", cloth: "#4f7f5e", trim: "#f5d25a", head: "explorer", headColor: "#8a6b45", gear: ["scarf", "clipboard"], tempo: 1.05, bounce: 0.7, sway: 1.2 }),
} satisfies Record<string, RabbitLook>;

/** Quienes se encuentran al otro lado del arroyo y en el bosque antiguo. */
export const WILD_LOOKS: Record<string, RabbitLook> = {
  Alba: look({ fur: "#efe4d2", mark: "#b98f66", earTips: true, ears: "long", eyes: "lashes", height: 1.06, girth: 0.92, outfit: "vest", cloth: "#8a7a4e", trim: "#f0d58c", head: "explorer", headColor: "#7a6a46", gear: ["camera"], tempo: 0.8, bounce: 0.6 }),
  Fermín: look({ fur: "#8a5f45", light: "#ead2b8", mark: "#5f3d2a", marking: "socks", ears: "lop", eyes: "round", girth: 1.12, height: 0.96, outfit: "overalls", cloth: "#6b7f4a", trim: "#e8d9a8", head: "beanie", headColor: "#c1603f", gear: ["camera"], tempo: 0.8 }),
  Luz: look({ fur: "#f0c9a0", light: "#fff4e2", mark: "#d39a63", marking: "blaze", ears: "half", eyes: "sleepy", girth: 0.98, outfit: "coat", cloth: "#5f86a0", trim: "#f3e2b4", head: "straw", headColor: "#dcb964", gear: ["camera", "scarf"], tempo: 0.75, bounce: 0.6 }),
  Nilo: look({ fur: "#a9a39b", light: "#f1ece4", mark: "#75706a", marking: "patch", ears: "up", eyes: "wide", height: 0.8, girth: 0.96, outfit: "stripes", cloth: "#f6e6a4", trim: "#3f8f7d", head: "cap", headColor: "#3f8f7d", gear: ["camera", "teeth"], tempo: 1.4, bounce: 1.5 }),
  Encino: look({ fur: "#a8825f", light: "#efdcc2", mark: "#6e4f37", marking: "mask", ears: "half", eyes: "happy", brows: 0, girth: 1.12, height: 1.04, outfit: "vest", cloth: "#6b7f4a", trim: "#f0d58c", head: "flower", headColor: "#d9483b", gear: ["scarf", "clipboard"], tempo: 0.75, bounce: 0.6 }),
  Guisante: look({ fur: "#dfe3c6", light: "#fbfbee", mark: "#a9b583", marking: "spots", ears: "lop", eyes: "sleepy", girth: 1.06, height: 0.9, outfit: "overalls", cloth: "#8fb56b", trim: "#fff6d8", head: "leaf", headColor: "#6f9c4e", tempo: 0.7, bounce: 0.6 }),
  Violeta: look({ fur: "#cdbbe0", light: "#f8f2fc", mark: "#9a83bb", earTips: true, ears: "up", eyes: "lashes", girth: 0.94, outfit: "dress", cloth: "#7b5ea0", trim: "#f7e3b2", head: "none", gear: ["glasses", "book"], tempo: 1.1 }),
  Bellota: look({ fur: "#a86f43", light: "#f4dcb9", mark: "#6e4426", marking: "blaze", ears: "half", eyes: "wide", brows: 1, girth: 0.98, outfit: "vest", cloth: "#5f7a4a", trim: "#f5d25a", head: "explorer", headColor: "#8a6b45", gear: ["satchel", "teeth"], tempo: 1.4, bounce: 1.4 }),
  Risco: look({ species: "goat", fur: "#d9d2c4", light: "#f7f2e8", mark: "#8a7a66", eyes: "sly", brows: 0, girth: 0.98, height: 1.08, legs: 0.07, outfit: "vest", cloth: "#b5523c", trim: "#f0d58c", pants: "#5b5348", head: "none", gear: ["scarf", "satchel"], tempo: 0.85, bounce: 0.8 }),
  Brinca: look({ species: "goat", fur: "#8d6a4c", light: "#ecd9bf", mark: "#4f3b2b", marking: "blaze", eyes: "lashes", girth: 0.92, height: 1.02, legs: 0.05, outfit: "sweater", cloth: "#4f8a8a", trim: "#f5e3b0", pants: "#6b5a44", gear: ["satchel"], tempo: 1.25, bounce: 1.4 }),
  Presa: look({ species: "beaver", ...COATS.coipo, eyes: "lashes", girth: 1.08, height: 0.94, outfit: "coat", cloth: "#e9efe2", trim: "#6f9a5c", head: "leaf", headColor: "#6f9c4e", gear: ["glasses", "clipboard"], tempo: 0.9 }),
  Dique: look({ species: "beaver", ...COATS.coipo, fur: "#7d5133", eyes: "round", brows: -1, girth: 1.14, height: 0.98, outfit: "coat", cloth: "#e9e6da", trim: "#5f86a0", head: "explorer", headColor: "#8a6b45", gear: ["glasses", "clipboard"], tempo: 0.95 }),
  Canelo: look({ species: "monkey", fur: "#7a5136", light: "#f3ddc0", mark: "#3a2a22", eyes: "wide", girth: 0.88, height: 0.96, outfit: "vest", cloth: "#d08a3c", trim: "#fff0d0", gear: ["camera"], tempo: 1.35, bounce: 1.3, sway: 1.5 }),
  Moka: look({ species: "monkey", fur: "#54382c", light: "#f0d3b4", mark: "#271c18", eyes: "lashes", girth: 0.86, height: 0.92, outfit: "vest", cloth: "#8b6fae", trim: "#f4e6f4", gear: ["camera", "scarf"], tempo: 1.15, bounce: 1.1, sway: 1.4 }),
};

/** Vecinos de las afueras: viñedo, cocina, huerta, frutales y los peques del comedor. */
export const LAND_LOOKS: Record<string, RabbitLook> = {
  // La pandilla del agua: Charco y Remojo juegan en el centro.
  Charco: look({ fur: "#e8d3b0", light: "#fff6e4", mark: "#b88a5a", marking: "patch", ears: "half", eyes: "wide", brows: 1, girth: 1.02, height: 0.88, outfit: "stripes", cloth: "#5aa6d8", trim: "#fffaf0", head: "cap", headColor: "#e2543f", tempo: 1.2, bounce: 1.3 }),
  Remojo: look({ species: "beaver", ...COATS.coipo, fur: "#744a30", eyes: "round", brows: 1, girth: 1.12, height: 0.88, outfit: "overalls", cloth: "#7bc142", trim: "#ffe08a", head: "bandana", headColor: "#ffd24a", tempo: 1.1, bounce: 1.1 }),
  Gota: look({ species: "sheep", fur: "#fbf5ea", light: "#fffdf6", mark: "#cfc4b2", ears: "lop", eyes: "lashes", girth: 1.1, height: 0.88, outfit: "dress", cloth: "#f29ab0", trim: "#fff3ea", head: "bow", headColor: "#7fc4e0", tempo: 1.1, bounce: 1.1 }),
  Chubasco: look({ species: "cat", ...COATS.andino, eyes: "sly", brows: 1, girth: 0.96, height: 0.9, outfit: "sweater", cloth: "#f2c33c", trim: "#4a5a6a", head: "beanie", headColor: "#4a5a6a", tempo: 1.25 }),
  Parra: look({ fur: "#d8c3dc", light: "#fbf3fb", mark: "#8f6aa0", earTips: true, ears: "long", eyes: "lashes", girth: 0.98, height: 1.04, outfit: "dress", cloth: "#7a4f6a", trim: "#f0d9a8", head: "straw", headColor: "#dcb964", gear: ["satchel"], tempo: 0.8 }),
  Corcho: look({ fur: "#8a6a50", light: "#e9d5bb", mark: "#5b4231", marking: "socks", ears: "lop", eyes: "sleepy", brows: 0, girth: 1.14, height: 0.96, outfit: "apron", cloth: "#6b3f52", trim: "#f0d9a8", head: "beret", headColor: "#5d6c3c", gear: ["mug"], tempo: 0.65, bounce: 0.6 }),
  Cazuela: look({ fur: "#f0dcc0", light: "#fffaf0", mark: "#c98f5e", marking: "patch", ears: "half", eyes: "happy", girth: 1.16, height: 1, outfit: "chef", cloth: "#fffaf0", trim: "#d9573f", head: "bandana", headColor: "#d9573f", gear: ["ladle"], tempo: 0.95 }),
  Romero: look({ fur: "#a9a28e", light: "#f0ece0", mark: "#6f7a56", earTips: true, ears: "up", eyes: "round", girth: 1.05, height: 1.06, outfit: "chef", cloth: "#fffaf0", trim: "#6f9c4e", head: "bandana", headColor: "#6f9c4e", gear: ["ladle"], tempo: 0.8 }),
  Laurel: look({ fur: "#7c5a45", light: "#ecd3b8", mark: "#4d372a", marking: "blaze", ears: "lop", eyes: "wide", brows: -1, girth: 0.92, height: 1.04, outfit: "chef", cloth: "#fffaf0", trim: "#5f8fa8", head: "bandana", headColor: "#5f8fa8", gear: ["glasses"], tempo: 1.05 }),
  Pimienta: look({ fur: "#5b5560", light: "#e6dfe6", mark: "#35313a", marking: "mask", ears: "short", eyes: "sly", brows: 1, girth: 0.96, height: 0.92, outfit: "chef", cloth: "#fffaf0", trim: "#e8743b", head: "bandana", headColor: "#e8743b", gear: ["ladle"], tempo: 1.3, bounce: 1.2 }),
  "Tía Pehuenia": look({ species: "goat", fur: "#d9cfc0", light: "#fffaf0", mark: "#8f8272", eyes: "happy", girth: 1.06, height: 1.02, outfit: "sweater", cloth: "#5f7f5a", trim: "#f0d9a8", head: "none", gear: ["glasses", "scarf"], tempo: 0.8 }),
  Terrón: look({ fur: "#b98a5e", light: "#f4e1c3", mark: "#7a5638", marking: "socks", ears: "lop", eyes: "happy", girth: 1.12, height: 1.02, outfit: "overalls", cloth: "#5f86a0", trim: "#f0d58c", head: "straw", headColor: "#e2b75e", gear: ["scarf"], tempo: 0.75, bounce: 0.7 }),
  Membrillo: look({ fur: "#e9cf8a", light: "#fff8df", mark: "#c39a45", earTips: true, ears: "up", eyes: "round", girth: 0.96, height: 1.06, legs: 0.04, outfit: "vest", cloth: "#6f9c4e", trim: "#fff0d0", head: "leaf", headColor: "#6f9c4e", gear: ["satchel"], tempo: 0.85 }),
  Pecas: look({ fur: "#f2c79c", light: "#fff3e2", mark: "#c9703f", ears: "half", eyes: "wide", brows: 1, outfit: "stripes", cloth: "#fff6e4", trim: "#d9483b", head: "cap", headColor: "#d9483b", gear: ["freckles"], tempo: 1.2 }),
  Botón: look({ fur: "#b8b2aa", light: "#f6f1ea", mark: "#7d776f", marking: "patch", ears: "lop", eyes: "happy", outfit: "vest", cloth: "#5f8a5a", trim: "#f5e3b0", head: "explorer", headColor: "#8a6b45", gear: ["teeth"], tempo: 1.1 }),
  Garbanzo: look({ fur: "#eedcae", light: "#fffaf0", mark: "#cfa95e", ears: "short", eyes: "round", girth: 1.14, outfit: "overalls", cloth: "#e8a04a", trim: "#fff0d0", tempo: 0.8 }),
  Lila: look({ fur: "#d5c5ea", light: "#fbf7ff", mark: "#a78cc9", earTips: true, ears: "up", eyes: "lashes", outfit: "dress", cloth: "#f4a6b8", trim: "#fff6ec", head: "bow", headColor: "#8f6ab8", tempo: 1.15 }),
  Trébol: look({ fur: "#cfe0b4", light: "#fbffef", mark: "#8fb56b", marking: "spots", ears: "up", eyes: "wide", outfit: "sweater", cloth: "#4f8a5a", trim: "#f5e3b0", head: "beanie", headColor: "#6f9c4e", tempo: 1.4, bounce: 1.3 }),
  Rayo: look({ fur: "#f7e3a0", light: "#fffbe8", mark: "#e0b03a", marking: "blaze", ears: "long", eyes: "happy", outfit: "stripes", cloth: "#fff6e4", trim: "#5f8fa8", head: "headphones", headColor: "#5f8fa8", tempo: 1.5, bounce: 1.35 }),
};

/** Flora: rosada, con vestido claro y flores por todas partes. */
export const FLORA_LOOK = look({ species: "chinchilla", ...COATS.chinchilla, ears: "up", eyes: "lashes", girth: 0.94, height: 1.05, outfit: "dress", cloth: "#fff6ec", trim: "#f5b8a8", head: "flower", headColor: "#f7c64f", gear: ["freckles"], tempo: 1, bounce: 1.05, sway: 1.3 });
export const FLORA_GARDEN = look({ ...FLORA_LOOK, outfit: "overalls", cloth: "#9cc4a4", trim: "#fff3da", head: "straw", headColor: "#e8c878" });

/**
 * Momo disfrazado. Cuando el jugador elige a otro personaje, Momo ocupa el
 * puesto de ese personaje con diadema de orejas y mucha convicción.
 */
export const COSPLAY_LOOKS = {
  fox: look({ species: "vizcacha", cosplay: "fox", ...COATS.vizcacha, ears: "up", eyes: "wide", brows: 1, girth: 1.04, height: 0.98, outfit: "coat", cloth: "#2f5066", trim: "#f5d25a", headColor: "#4f8a5a", gear: ["scarf"], tempo: 1.1, bounce: 0.9, sway: 1.2 }),
  flora: look({ species: "vizcacha", cosplay: "rabbit", ...COATS.vizcacha, ears: "up", eyes: "happy", girth: 1.04, height: 0.98, outfit: "dress", cloth: "#fff6ec", trim: "#f5b8a8", head: "flower", headColor: "#f7c64f", tempo: 1.1, sway: 1.3 }),
  scientist: look({ species: "vizcacha", cosplay: "rabbit", ...COATS.vizcacha, ears: "up", eyes: "round", brows: -1, girth: 1.04, height: 0.96, outfit: "coat", cloth: "#eef2ee", trim: "#7f97a8", gear: ["glasses", "bowtie", "badge"], tempo: 1.1 }),
} satisfies Record<string, RabbitLook>;

/** Bomberos de apoyo que salen de los agujeros: mismo uniforme, distinta cara. */
export const HELPER_LOOKS: RabbitLook[] = [
  CREW_LOOKS.bombero,
  look({ fur: "#efe7da", mark: "#8b8178", marking: "patch", ears: "lop", eyes: "happy", girth: 1.08, height: 0.94, outfit: "overalls", cloth: "#4f6f9e", trim: "#f5d25a" }),
  look({ fur: "#5a5358", light: "#d0c8c4", mark: "#3b3539", ears: "long", eyes: "round", brows: 1, girth: 0.9, height: 1.08, outfit: "overalls", cloth: "#4f6f9e", trim: "#f5d25a", tempo: 1.2 }),
  look({ fur: "#e6a06a", light: "#ffeeda", mark: "#fff4e6", marking: "socks", ears: "half", eyes: "wide", girth: 0.94, height: 0.9, outfit: "overalls", cloth: "#4f6f9e", trim: "#f5d25a", gear: ["freckles"], tempo: 1.3, bounce: 1.3 }),
];

/** `count` índices distintos del reparto, siempre los mismos para una semilla. */
export function pickCast(seed: number, count: number, size: number): number[] {
  const order = Array.from({ length: size }, (_, i) => i);
  let a = (seed ^ 0x5bd1e995) >>> 0;
  for (let i = size - 1; i > 0; i--) {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((a / 4294967296) * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return Array.from({ length: count }, (_, i) => order[i % size]);
}

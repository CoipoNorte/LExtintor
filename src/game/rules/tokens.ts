import { FLAT } from "../arcade/flat";
import type { Haul } from "../furniture/landFurniture";

/**
 * Emblemas: cada vecino del Forestal paga con el suyo a quien hace sus
 * actividades, y solo con ese se canjea lo que ofrece. Los precios salen de
 * lo que cuesta ganarlos: una ronda da de uno a tres.
 */
export type TokenId = "araucaria" | "olla" | "uva" | "rosa" | "cobre" | "zanahoria" | "manzana" | "caracol" | "volantin" | "mariquita" | "tapa" | "gorro" | "chip" | "lingote"
  /** Vecinos del centro. */
  | "pesa" | "grano" | "quesito" | "burbuja" | "gema" | "circuito" | "ficha" | "casco" | "venda" | "estrella" | "sello" | "entrada" | "llave" | "silbato" | "clavo" | "cupon" | "grulla"
  /** Tiendas de los barrios y el laboratorio. */
  | "volante" | "almohada" | "pixel" | "tornillo" | "cucurucho" | "aji" | "escudo" | "campanita" | "probeta" | "perla" | "gota" | "pinon" | "corchea" | "lata";
export interface TokenInfo { id: TokenId; one: string; many: string; from: string; holders: readonly string[]; color: string; how: string }
export const TOKENS: Record<TokenId, TokenInfo> = {
  araucaria: { id: "araucaria", one: "araucaria", many: "araucarias", from: "Campamento Araucana", holders: ["Anya", "Nickolai"], color: "#3f7a52", how: "Galería de arco, carrera de canoas, guerra de agua y vuelos con Felipito." },
  olla: { id: "olla", one: "olla", many: "ollas", from: "Cazuela", holders: ["Cazuela", "Romero", "Laurel", "Pimienta"], color: "#c0563f", how: "Cortar verduras y armar sándwiches en la cocina." },
  uva: { id: "uva", one: "uva", many: "uvas", from: "Parra", holders: ["Parra", "Corcho"], color: "#7a4f9c", how: "La lluvia de uvas del viñedo y el ping-pong con Corcho." },
  rosa: { id: "rosa", one: "flor rosa", many: "flores rosas", from: "Flora", holders: ["Flora"], color: "#ee8fb0", how: "Las clases de jardinería y un buen matcha." },
  cobre: { id: "cobre", one: "flor de cobre", many: "flores de cobre", from: "Flora", holders: ["Flora"], color: "#b8733d", how: "Buscar y limpiar estatuillas." },
  zanahoria: { id: "zanahoria", one: "zanahoria", many: "zanahorias", from: "Terrón", holders: ["Terrón"], color: "#ef8a33", how: "La cosecha de la huerta." },
  manzana: { id: "manzana", one: "manzana", many: "manzanas", from: "Membrillo", holders: ["Membrillo"], color: "#d9483b", how: "Regar frutales y lanzar piedras al arroyo." },
  caracol: { id: "caracol", one: "caracol", many: "caracoles", from: "Lola", holders: ["Lola"], color: "#d99a4e", how: "Caracoles, pájaros, abejas y fotos de aves." },
  volantin: { id: "volantin", one: "volantín", many: "volantines", from: "Trébol y Rayo", holders: ["Trébol", "Rayo"], color: "#4f8fc9", how: "Encumbrar volantines y jugar al tenis en el prado." },
  tapa: { id: "tapa", one: "tapa de gasolina", many: "tapas de gasolina", from: "la Gasolinera", holders: ["Bidón", "Chispita"], color: "#d0342f", how: "Las carreras de karts y los minijuegos de la Gasolinera." },
  gorro: { id: "gorro", one: "gorro de chef", many: "gorros de chef", from: "el Restaurante", holders: ["Bruno Osorio", "Juan Chonguito"], color: "#c1452f", how: "El comedor lleno y los minijuegos del Restaurante." },
  chip: { id: "chip", one: "chip", many: "chips", from: "el Centro de datos", holders: ["Tronco"], color: "#3fae8c", how: "Los virus de la red y los minijuegos del Centro de datos." },
  lingote: { id: "lingote", one: "lingote", many: "lingotes", from: "la Fundidora", holders: ["Fragua", "Felipe"], color: "#c98a3a", how: "La forja, los minijuegos y los encargos de la Fundidora." },
  mariquita: { id: "mariquita", one: "chinita", many: "chinitas", from: "Caléndula", holders: ["Caléndula"], color: "#e0382f", how: "Rescatar bichitos y mirar hormigas." },
  pesa: { id: "pesa", one: "pesa", many: "pesas", from: "el Gimnasio", holders: ["Trueno"], color: "#3f6f9a", how: "Levantar con técnica y nadar los doscientos metros." },
  grano: { id: "grano", one: "grano de café", many: "granos de café", from: "la Cafetería", holders: ["Canelita"], color: "#7a4f36", how: "Atender la barra en la hora del café." },
  quesito: { id: "quesito", one: "quesito", many: "quesitos", from: "la Hamburguesería", holders: ["Quesillo"], color: "#e0a02f", how: "El mostrador a tope y el concurso de completos." },
  burbuja: { id: "burbuja", one: "burbuja", many: "burbujas", from: "la Lavandería", holders: ["Espumita"], color: "#4fb0c0", how: "Encontrar los calcetines perdidos." },
  gema: { id: "gema", one: "gema", many: "gemas", from: "la Joyería", holders: ["Quilate"], color: "#8a5fc0", how: "Las gemas de soda." },
  circuito: { id: "circuito", one: "circuito", many: "circuitos", from: "Electrónica", holders: ["Chicharra"], color: "#2f7f9a", how: "Cuidar al pudú de bolsillo y las excursiones." },
  ficha: { id: "ficha", one: "ficha", many: "fichas", from: "el Cibercafé", holders: ["Lag"], color: "#5a4fb0", how: "Cualquiera de los juegos del cibercafé." },
  casco: { id: "casco", one: "casquito", many: "casquitos", from: "la Compañía 19", holders: ["Capitana Raulí"], color: "#c9473a", how: "La charla de cada semana." },
  venda: { id: "venda", one: "venda", many: "vendas", from: "el Hospital", holders: ["Doctora Matico"], color: "#5fb09a", how: "Llevar botiquines en la ruta de emergencia." },
  estrella: { id: "estrella", one: "estrellita", many: "estrellitas", from: "el Colegio", holders: ["Profe Tiza"], color: "#f2b52f", how: "Cálculo relámpago e inglés." },
  sello: { id: "sello", one: "sello", many: "sellos", from: "la Biblioteca", holders: ["Señorita Tomo"], color: "#a0522f", how: "La sopa de letras." },
  entrada: { id: "entrada", one: "entrada", many: "entradas", from: "el Cine", holders: ["Palomita"], color: "#d9437a", how: "Las películas de la cartelera y las semillas al viento." },
  llave: { id: "llave", one: "llavecita", many: "llavecitas", from: "el Edificio Mirador", holders: ["Don Cerrojo"], color: "#b98a2f", how: "Jugar a las escondidas." },
  silbato: { id: "silbato", one: "silbato", many: "silbatos", from: "la Compañía 33", holders: ["Capitán Arrayán"], color: "#2f8f5f", how: "Captura la bandera y el encuentro semanal." },
  clavo: { id: "clavo", one: "clavito", many: "clavitos", from: "la Mueblería", holders: ["Maestro Roble"], color: "#8a6a4a", how: "Encajar una mudanza perfecta." },
  cupon: { id: "cupon", one: "cupón", many: "cupones", from: "el Supermercado", holders: ["Doña Etiqueta"], color: "#6fae3c", how: "Ordenar la despensa." },
  grulla: { id: "grulla", one: "grulla de papel", many: "grullas de papel", from: "Casa Grulla", holders: ["Umi"], color: "#e07a8a", how: "Los rollos y las cajitas de almuerzo." },
  volante: { id: "volante", one: "volantito", many: "volantitos", from: "Karts El Retén", holders: ["Doña Pista"], color: "#d0432f", how: "Correr en karts, cambiar ruedas y la ruta de emergencia, en su tienda." },
  almohada: { id: "almohada", one: "almohadita", many: "almohaditas", from: "la Posada del Camino", holders: ["Doña Frazada"], color: "#8a5a9a", how: "Las escondidas y las parejas de la posada." },
  pixel: { id: "pixel", one: "píxel", many: "píxeles", from: "el Salón Arcadia", holders: ["Ocho Bits"], color: "#6f5ad8", how: "Cualquier máquina del Salón Arcadia." },
  tornillo: { id: "tornillo", one: "tornillito", many: "tornillitos", from: "Segunda Vida", holders: ["Soldadura"], color: "#2f8f6f", how: "Reparar, separar y cuidar en Segunda Vida." },
  cucurucho: { id: "cucurucho", one: "cucurucho", many: "cucuruchos", from: "la Heladería Témpano", holders: ["Vainilla"], color: "#e07a9a", how: "Atender la heladería y juntar sabores." },
  aji: { id: "aji", one: "ajicito", many: "ajicitos", from: "la Casa de Especias", holders: ["Don Ají"], color: "#c9422a", how: "Ordenar, armar cajitas y servir en la Casa de Especias." },
  escudo: { id: "escudo", one: "escudito", many: "escuditos", from: "Equipo y Escudo", holders: ["Remache"], color: "#2f6fa8", how: "Vestirse a tiempo y cruzar con arnés." },
  campanita: { id: "campanita", one: "campanita", many: "campanitas", from: "el Taller del Cobre", holders: ["Filigrana"], color: "#b8662f", how: "Las piezas, las parejas y las gemas del taller." },
  probeta: { id: "probeta", one: "probeta", many: "probetas", from: "el Laboratorio Nube Oscura", holders: ["Doctora Nébula", "Mechero", "Probeta", "Don Traspié", "Mamá Pelusa", "Nana Trébola"], color: "#2fa58a", how: "Los juegos y los cuidados del Laboratorio." },
  perla: { id: "perla", one: "perla", many: "perlas", from: "la Playa", holders: ["Marejada", "Don Conchal", "Doctora Marea", "Don Cochayuyo"], color: "#e9b7c6", how: "Bucear, remar, el cruce a nado, excavar, rescatar en la marea, el vóley y los encargos de la playa." },
  pinon: { id: "pinon", one: "piñón", many: "piñones", from: "la Reserva", holders: ["Pehuén", "Abuela Piñón", "Humedal", "Chucao"], color: "#a5703a", how: "Los cuatro encargos de la Reserva de Araucarias." },
  gota: { id: "gota", one: "gota", many: "gotas", from: "la Represa", holders: ["Don Canelo", "Nevada", "Aspa", "Retoño"], color: "#4fa8d0", how: "Los cuatro encargos del cajón del Puelche." },
  lata: { id: "lata", one: "flor de lata", many: "flores de lata", from: "el Basural", holders: ["Mechas", "Clorinda", "Tía Compasión", "Lingote Segundo"], color: "#a9b0a0", how: "Limpiar el Basural, aunque no se acabe, y los cuatro encargos de su gente." },
  corchea: { id: "corchea", one: "corchea", many: "corcheas", from: "la Casa de Música", holders: ["Doña Clave"], color: "#7a4ac0", how: "Tocar cualquier piano, en cualquier mapa." },
};
export const TOKEN_IDS = Object.keys(TOKENS) as TokenId[];
export const tokensOf = (name: string): TokenInfo[] => TOKEN_IDS.map((id) => TOKENS[id]).filter((token) => token.holders.includes(name));
export const amount = (id: TokenId, count: number) => `${count} ${count === 1 ? TOKENS[id].one : TOKENS[id].many}`;

/** Marcas de bronce, plata y oro. Con `low` gana el número más pequeño. */
export interface Goal { token: TokenId | null; marks: readonly [number, number, number]; low?: boolean }
export const GOALS: Record<string, Goal> = {
  ...Object.fromEntries(Object.entries(FLAT).map(([id, game]): [string, Goal] => [id, { token: game.token, marks: game.marks }])),
  hide: { token: "llave", marks: [15, 45, 90] },
  dive: { token: "perla", marks: [30, 70, 125] }, kayak: { token: "perla", marks: [30, 70, 115] }, crossing: { token: "perla", marks: [64, 52, 33], low: true }, olympic: { token: "pesa", marks: [62, 46, 39], low: true },
  bow: { token: "araucaria", marks: [60, 130, 220] }, canoe: { token: "araucaria", marks: [90, 62, 52], low: true },
  water: { token: "araucaria", marks: [40, 120, 240] },
  chop: { token: "olla", marks: [15, 35, 60] }, stack: { token: "olla", marks: [5, 10, 16] },
  grapes: { token: "uva", marks: [8, 26, 48] }, carrots: { token: "zanahoria", marks: [10, 20, 36] },
  skip: { token: "manzana", marks: [8, 16, 26] }, kite: { token: "volantin", marks: [10, 22, 36] },
  snails: { token: "caracol", marks: [3, 2, 1], low: true }, birds: { token: "caracol", marks: [4, 10, 20] }, bees: { token: "caracol", marks: [15, 50, 100] },
  stream: { token: "tapa", marks: [25, 60, 100] }, kart: { token: "tapa", marks: [40, 60, 100] }, fuel: { token: "tapa", marks: [40, 65, 85] }, spill: { token: "tapa", marks: [25, 55, 80] }, unload: { token: "tapa", marks: [45, 85, 105] },
  wash: { token: "tapa", marks: [15, 32, 50] }, tires: { token: "tapa", marks: [60, 38, 26], low: true },
  sort: { token: "gorro", marks: [30, 80, 150] }, frenzy: { token: "gorro", marks: [50, 120, 210] }, pans: { token: "gorro", marks: [18, 34, 50] }, rush: { token: "gorro", marks: [20, 42, 60] }, hood: { token: "gorro", marks: [15, 40, 65] },
  pizza: { token: "gorro", marks: [35, 65, 90] }, tray: { token: "gorro", marks: [35, 70, 95] },
  ants: { token: "mariquita", marks: [8, 24, 45] },
  matcha: { token: "rosa", marks: [50, 75, 92] }, tennis: { token: "volantin", marks: [25, 55, 85] }, pingpong: { token: "uva", marks: [15, 35, 50] }, falcon: { token: "araucaria", marks: [200, 500, 1000] },
  stars: { token: "chip", marks: [20, 50, 85] }, dress: { token: "lingote", marks: [20, 45, 70] }, cast: { token: "lingote", marks: [24, 42, 64] }, crane: { token: "lingote", marks: [25, 55, 85] }, powder: { token: "lingote", marks: [15, 45, 80] }, forge: { token: "lingote", marks: [60, 180, 380] }, maze: { token: "chip", marks: [60, 180, 450] },
  wires: { token: "chip", marks: [24, 60, 110] }, breakers: { token: "chip", marks: [24, 50, 85] }, air: { token: "chip", marks: [16, 40, 70] }, thermal: { token: "chip", marks: [30, 80, 130] }, piano: { token: "corchea", marks: [0, 45, 80] }, coffee: { token: "grano", marks: [50, 75, 92] }, cocoa: { token: "grano", marks: [50, 75, 92] }, herbal: { token: "rosa", marks: [50, 75, 92] }, retro: { token: null, marks: [10, 25, 45] },
};
export const MEDALS = ["", "Bronce", "Plata", "Oro"] as const;
/** De cero a tres: también es lo que se gana. */
export function medal(game: string, value: number): number {
  const goal = GOALS[game];
  return goal ? goal.marks.filter((mark) => (goal.low ? value <= mark : value >= mark)).length : 0;
}

export interface Offer { id: string; token: TokenId; label: string; note: string; price: number; kind: "treat" | "pin" | "perk"; haul?: Haul; points?: number }
export const PRICE = { treat: 3, pin: 8, perk: 18 } as const;
const treat = (token: TokenId, label: string, note: string, gift: { haul?: Haul; points?: number }): Offer => ({ id: `${token}-treat`, token, label, note, price: PRICE.treat, kind: "treat", ...gift });
const perk = (token: TokenId, label: string, note: string): Offer => ({ id: `${token}-perk`, token, label, note, price: PRICE.perk, kind: "perk" });
/** Los del centro ofrecen, en vez de una maña, su tarjeta: cada ronda paga una insignia más. */
const loyal = (token: TokenId): Offer => perk(token, "Tarjeta de cliente", `Desde hoy, cada actividad que pague en ${TOKENS[token].many} te da una más.`);
const GOODS: Record<TokenId, [Offer, Offer?]> = {
  araucaria: [treat("araucaria", "Piñones tostados", "Recién salidos del rescoldo. Quitan el frío y dan ánimo.", { points: 15 }), perk("araucaria", "Temple araucano", "Las oleadas te dan veinte segundos más. Hay árboles que llevan mil años sin prisa.")],
  olla: [treat("olla", "Merienda de campeones", "Para quien trabaja con hambre. O sea, para ti.", { points: 15 }), perk("olla", "Bolsillo con fuelle", "Lo he cosido yo: ahora te caben dos cosas más.")],
  uva: [treat("uva", "Botella de la casa", "Ganada con sudor y un poco de mosto.", { haul: "wine" }), perk("uva", "Canasta de doble fondo", "Desde hoy, cada actividad que te salga de oro da un emblema más.")],
  rosa: [treat("rosa", "Ramo de bolsillo", "Pequeño, para que no te pese el día.", { points: 15 }), perk("rosa", "Semillas en las botas", "Pisa sin miedo: por donde andes, saldrán flores.")],
  cobre: [treat("cobre", "Moneda pulida", "No vale nada y brilla muchísimo. Son mis favoritas.", { points: 15 }), perk("cobre", "Ojo de arqueóloga", "Te he enseñado a mirar. Cada búsqueda te dará una flor de cobre más.")],
  zanahoria: [treat("zanahoria", "Canasta de la huerta", "Con tierra y todo. La tierra es de regalo.", { haul: "carrot" }), perk("zanahoria", "Mano de hortelano", "El agua te cunde el doble. Es la muñeca, no la manguera.")],
  manzana: [treat("manzana", "Canasta de frutas", "Cinco. Ni una más, ni una menos.", { haul: "fruit" }), perk("manzana", "Savia nueva", "Les he hablado de ti. Los árboles descansarán la mitad.")],
  caracol: [treat("caracol", "Hoja con dibujo", "La ha firmado un caracol. Se nota en el brillo.", { points: 15 }), perk("caracol", "Pasitos de Lola", "Ya sabes pisar. Las aves tardarán el doble en asustarse.")],
  volantin: [treat("volantin", "Cintas de colores", "De un volantín que se fue. Buen viaje, volantín.", { points: 15 }), perk("volantin", "Viento a favor", "Corres un poquito más rápido. ¡Pero a nosotros no nos ganas!")],
  tapa: [treat("tapa", "Café de guardia", "Cargado, como los surtidores. Pero este se bebe.", { points: 15 }), perk("tapa", "Olfato de mecánica", "Hueles la fuga antes que nadie: los derrames crecen a la mitad de velocidad.")],
  gorro: [treat("gorro", "Lomito al paso", "Con doble salsa. Cómetelo caliente y no me manches el casco.", { points: 15 }), perk("gorro", "Ojo de chef", "Ya hueles el humo antes de verlo: las sartenes tardan el doble en prender.")],
  chip: [treat("chip", "Galleta de madera", "Receta de mi abuela coipo. Cruje. Mucho.", { points: 15 }), perk("chip", "Vigilante de red", "Te avisan los sensores: lo apagado con corriente tarda el doble en volver a prender.")],
  lingote: [treat("lingote", "Pan de fragua", "Horneado junto al horno. Cruje como una armadura y sabe a domingo.", { points: 15 }), perk("lingote", "Oído de fundidor", "Escuchas el metal antes de verlo: las coladas y los charcos van a la mitad de velocidad.")],
  mariquita: [treat("mariquita", "Tirita con lunares", "No te pasa nada. Es por si acaso, y porque es bonita.", { points: 15 }), perk("mariquita", "Pulso firme", "La camilla se te moverá la mitad. Respiras mejor, ¿a que sí?")],
  pesa: [treat("pesa", "Toalla y agua", "Primero agua, después aplausos.", { points: 15 })],
  grano: [treat("grano", "Cortado de la casa", "A sesenta y cinco grados. Ni uno más.", { points: 15 })],
  quesito: [treat("quesito", "Doble queso", "El tamaño «eso ya es un problema».", { points: 15 })],
  burbuja: [treat("burbuja", "Pañuelo planchado", "Huele a sol. Es el secreto de la casa.", { points: 15 })],
  gema: [treat("gema", "Caramelo con forma de rubí", "Lo distingo de un rubí. Casi siempre.", { points: 15 })],
  circuito: [treat("circuito", "Pegatinas de robot", "Una dice «no pinchar». Es la más importante.", { points: 15 })],
  ficha: [treat("ficha", "Bebida de medianoche", "Es de las seis de la tarde, pero sabe a medianoche.", { points: 15 })],
  casco: [treat("casco", "Chocolate de guardia", "Se toma de pie y con una bota puesta.", { points: 15 })],
  venda: [treat("venda", "Parche de dinosaurio", "Cura el doble. Está comprobado por mis pacientes de cinco años.", { points: 15 })],
  estrella: [treat("estrella", "Manzana del profe", "Me traen tantas que las regalo.", { points: 15 })],
  sello: [treat("sello", "Marcapáginas", "Doblar esquinas de libros está penado por mi mirada.", { points: 15 })],
  entrada: [treat("entrada", "Cabritas saladas", "Las dulces se acabaron. Las dulces siempre se acaban.", { points: 15 })],
  llave: [treat("llave", "Té del hall", "Con galletas del tercero B. Son las mejores.", { points: 15 })],
  silbato: [treat("silbato", "Naranjas del entretiempo", "Cortadas en cuatro, como manda el reglamento.", { points: 15 })],
  clavo: [treat("clavo", "Juguete de madera", "Hecho con recortes. Aquí no sobra nada.", { points: 15 })],
  cupon: [treat("cupon", "Fruta de temporada", "Hoy está madura. Mañana, también.", { points: 15 })],
  volante: [treat("volante", "Limonada de boxes", "Fría y servida en la copa número doce.", { points: 15 })],
  almohada: [treat("almohada", "Cazuela de la posada", "Con choclo. El choclo no se discute.", { points: 15 })],
  pixel: [treat("pixel", "Vida extra", "Es un caramelo verde. Funciona igual.", { points: 15 })],
  tornillo: [treat("tornillo", "Llavero de engranajes", "Era un reloj. Ahora va siempre a la hora de tus llaves.", { points: 15 })],
  cucurucho: [treat("cucurucho", "Helado de lúcuma", "Bienvenida sea otra persona al club.", { points: 15 })],
  aji: [treat("aji", "Empanada con merkén", "Pica lo justo. Lo justo para mí.", { points: 15 })],
  escudo: [treat("escudo", "Par de guantes nuevos", "Sin agujeros. Revísalos igual.", { points: 15 })],
  campanita: [treat("campanita", "Aro de cobre", "No combina con el casco. Póntelo igual.", { points: 15 })],
  pinon: [treat("pinon", "Pan de piñón", "Tibio, denso y con miel. Receta de la Abuela.", { points: 15 })],
  gota: [treat("gota", "Mote con huesillo", "Helado y con cuchara larga. El durazno, para el final.", { points: 15 }), perk("gota", "Pie de cerro", "Ya conoces la cuesta: cada encargo de la Represa te da una gota más.")],
  perla: [treat("perla", "Empanada de alga", "Verde por dentro, dorada por fuera. Como la caleta.", { points: 15 }), perk("perla", "Pie de mar", "Ya lees las olas: cada actividad de la playa te da una perla más.")],
  lata: [treat("lata", "Sopa de Tía Compasión", "Caliente y sin preguntas. Hay para todos, siempre hay.", { points: 15 })],
  corchea: [treat("corchea", "Alfajor de media noche", "Se come entre canción y canción.", { points: 15 }), perk("corchea", "Oído absoluto", "Desde hoy, cada piano te da una corchea más.")],
  probeta: [treat("probeta", "Gelatina que brilla", "Es por la luz. Casi seguro.", { points: 15 }), perk("probeta", "Nube de bolsillo", "Va contigo a todas partes: las actividades del Laboratorio te dan una probeta más.")],
  grulla: [treat("grulla", "Onigiri de salmón", "Lo envolví como un regalo, porque lo es.", { points: 15 })],
};
export const offersOf = (token: TokenId): Offer[] => {
  const [small, big] = GOODS[token];
  const emblem = TOKENS[token];
  return [small, { id: `${token}-pin`, token, label: `Insignia de ${emblem.one}`, note: "Queda de maravilla en la chaqueta. Póntela y se te verá venir.", price: PRICE.pin, kind: "pin" }, big ?? loyal(token)];
};
export const findOffer = (id: string): Offer | undefined => TOKEN_IDS.flatMap(offersOf).find((offer) => offer.id === id);

export const TOKENS_KEY = "raton-bombero:tokens:v1";
export class Purse {
  readonly count: Partial<Record<TokenId, number>> = {};
  readonly owned = new Set<string>();
  pin: TokenId | null = null;

  static load(): Purse {
    const purse = new Purse();
    try {
      const raw = JSON.parse(localStorage.getItem(TOKENS_KEY) ?? "{}") as { count?: Record<string, unknown>; owned?: unknown; pin?: unknown };
      for (const id of TOKEN_IDS) { const n = raw.count?.[id]; if (typeof n === "number" && Number.isInteger(n) && n > 0) purse.count[id] = Math.min(999, n); }
      if (Array.isArray(raw.owned)) for (const id of raw.owned) if (typeof id === "string" && findOffer(id)) purse.owned.add(id);
      if (TOKEN_IDS.includes(raw.pin as TokenId) && purse.owned.has(`${raw.pin}-pin`)) purse.pin = raw.pin as TokenId;
    } catch { /* sin almacenamiento o dañado: bolsa vacía */ }
    return purse;
  }
  private store() { try { localStorage.setItem(TOKENS_KEY, JSON.stringify({ count: this.count, owned: [...this.owned], pin: this.pin })); } catch { /* sin almacenamiento */ } }
  of(id: TokenId) { return this.count[id] ?? 0; }
  has(token: TokenId) { return this.owned.has(`${token}-perk`); }
  earn(id: TokenId, count: number) { if (count > 0) { this.count[id] = Math.min(999, this.of(id) + count); this.store(); } }
  /** Lo que paga una ronda; se apunta y se devuelve. `host`: el emblema de quien invita, si no es el del juego. */
  award(game: string, value: number, host?: TokenId | null): { medal: number; token: TokenId | null; count: number } {
    const won = medal(game, value);
    const token = host ?? GOALS[game]?.token ?? null;
    const count = token && won ? won + (won === 3 && this.has("uva") ? 1 : 0) + ((!GOODS[token][1] || token === "probeta") && this.has(token) ? 1 : 0) : 0;
    if (token) this.earn(token, count);
    return { medal: won, token, count };
  }
  /** Paga con un emblema. Devuelve false si no alcanza. */
  spend(id: TokenId, count: number): boolean {
    if (this.of(id) < count) return false;
    this.count[id] = this.of(id) - count;
    this.store();
    return true;
  }
  buy(offer: Offer): boolean {
    if (this.of(offer.token) < offer.price || offer.kind !== "treat" && this.owned.has(offer.id)) return false;
    this.count[offer.token] = this.of(offer.token) - offer.price;
    if (offer.kind !== "treat") this.owned.add(offer.id);
    if (offer.kind === "pin") this.pin = offer.token;
    this.store();
    return true;
  }
  /** Pruebas: deja justo esa cantidad. */
  rig(id: TokenId, n: number) { this.count[id] = Math.min(999, n); this.store(); }
  wear(id: TokenId | null) { this.pin = id && this.owned.has(`${id}-pin`) ? id : null; this.store(); }
}

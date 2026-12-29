import type { Gear, Headgear, Outfit } from "./rabbitCast";
import type { Flair } from "./suitFlair";

/**
 * El armario: ropa de la modista y diseños de botella de ExtintoresXL. Se paga
 * con monedas, que se ganan en todas partes. Vestirse no cambia lo que se puede
 * hacer, y el color de la botella sigue diciendo qué fuego apaga.
 */
export const WARDROBE_KEY = "raton-bombero:wardrobe:v1";
export type Rack = "verano" | "invierno" | "elegante" | "calle" | "mundo" | "brigada" | "cine" | "mar" | "fantasia" | "amistad";
export const RACKS: Record<Rack, { label: string; note: string }> = {
  verano: { label: "Verano", note: "Tela clara, sombrero y agua a mano. El sol de mediodía también quema." },
  invierno: { label: "Invierno", note: "Abriga por capas y seca la ropa lejos de la estufa: a un metro, como mínimo." },
  elegante: { label: "Elegante", note: "Para el cine, para una cena o para regar las plantas con estilo." },
  calle: { label: "De la calle", note: "Cómoda para correr, cocinar y subir a los juegos. Bolsillos de verdad." },
  brigada: { label: "Trajes de la brigada", note: "No se venden: se ganan con las misiones de cada zona y en la Casa de Juegos." },
  mar: { label: "Percha del mar", note: "No se vende: se gana en el agua, con medalla de plata." },
  cine: { label: "Vestuario del Cine Halo", note: "No se vende: cada película regala el suyo con medalla de plata." },
  fantasia: { label: "Fantasía", note: "Para salvar el día sin dejar de jugar. Ninguno da superpoderes, pero la capa ayuda." },
  amistad: { label: "Percha de la amistad", note: "No se vende: la dan los vecinos cuando ya son amigos, y el curso de Primeros pasos." },
  mundo: { label: "Bomberos del mundo", note: "Cada país tiene su uniforme. Lo de dentro es igual: gente que va cuando los demás salen." },
};
export type Hat = "casco" | "paja" | "gorro" | "jockey" | "boina" | "copa";
export interface Suit {
  id: string; rack: Rack; label: string; price: number; note: string;
  /** Tela, oscuro de la tela, ribete y pañuelo. */
  cloth: string; dark: string; trim: string; scarf: string;
  hat: Hat; hatColor: string; hatDark: string;
  /** Corte en personajes que no son Momo. */
  cut: Outfit; gear?: Gear[];
  /** Capa, alas, cola o propulsores. */
  flair?: Flair;
}
const suit = (rack: Rack, id: string, label: string, price: number, cut: Outfit, [cloth, dark, trim, scarf]: [string, string, string, string], hat: Hat, [hatColor, hatDark]: [string, string], note: string, gear?: Gear[], flair?: Flair): Suit =>
  ({ rack, id, label, price, cut, cloth, dark, trim, scarf, hat, hatColor, hatDark, note, gear, flair });
export const SUITS: readonly Suit[] = [
  suit("verano", "palmeras", "Camisa de palmeras", 20, "tropic", ["#3fb8a8", "#2c8f84", "#fff3b8", "#f2705a"], "paja", ["#f0d28a", "#c65f3f"], "Huele a protector solar y a vacaciones."),
  suit("verano", "marinero", "Marinero de costa", 24, "stripes", ["#f7f4ea", "#3f6fa8", "#3f6fa8", "#d9483b"], "boina", ["#3f6fa8", "#2c5486"], "Con esto dan ganas de recoger redes y botellas de la playa."),
  suit("verano", "sandia", "Conjunto sandía", 22, "dress", ["#ef6a6a", "#5fa04e", "#d8f0c4", "#5fa04e"], "paja", ["#f7e3a8", "#5fa04e"], "Fresco por fuera y sin pepitas por dentro."),
  suit("invierno", "chaleca", "Chaleca de lana", 24, "sweater", ["#b5533f", "#8a3b2c", "#fff1d8", "#f2c14e"], "gorro", ["#b5533f", "#fff4de"], "Tejida por alguien que cuenta puntos en voz alta."),
  suit("invierno", "nieve", "Parka de nieve", 32, "coat", ["#5f9fd0", "#3f78a8", "#ffffff", "#f2705a"], "gorro", ["#f2705a", "#ffffff"], "Con ella, el invierno es solo un paisaje."),
  suit("invierno", "poncho", "Poncho del sur", 28, "sweater", ["#7a4f8f", "#5a3870", "#f2c14e", "#e0705a"], "gorro", ["#5a3870", "#f2c14e"], "Lana de oveja contenta. Lo dijo la oveja."),
  suit("elegante", "gala", "Traje de gala", 45, "office", ["#2f3148", "#1f2033", "#f2e4c0", "#b8345e"], "copa", ["#2f3148", "#b8345e"], "Se saluda distinto con sombrero de copa.", ["bowtie"]),
  suit("elegante", "esmeralda", "Vestido esmeralda", 45, "dress", ["#2f8f6f", "#1f6b52", "#f2dca0", "#f2dca0"], "boina", ["#1f6b52", "#f2dca0"], "Gira una vez y verás por qué cuesta lo que cuesta."),
  suit("elegante", "jazz", "Noche de jazz", 40, "office", ["#8a3b4a", "#642836", "#f7d9a8", "#2f3148"], "jockey", ["#642836", "#8a3b4a"], "Suena a contrabajo aunque nadie toque.", ["tie"]),
  suit("calle", "patio", "Polerón de patio", 18, "sweater", ["#f2b52f", "#c98f1c", "#fff6e4", "#3f6f9a"], "jockey", ["#3f6f9a", "#2c5274"], "Aprobado para trepar, correr y mancharse."),
  suit("calle", "taller", "Overol de taller", 20, "overalls", ["#4f7fa8", "#365f84", "#ffe3a8", "#e0705a"], "jockey", ["#e0705a", "#b8503f"], "Trece bolsillos. En uno siempre hay una tuerca."),
  suit("calle", "huerta", "Ropa de huerta", 18, "overalls", ["#6f9c4e", "#4f7a3a", "#fff1c8", "#ef8a33"], "paja", ["#e8c878", "#6f9c4e"], "Para plantar árboles nativos, que beben poco y duran mucho."),
  suit("mundo", "chile", "Voluntario de Chile", 40, "turnout", ["#2f3f58", "#1f2c40", "#f5d25a", "#c9302c"], "casco", ["#c9302c", "#8f1f1c"], "Aquí son voluntarios: nadie cobra por ir. Van igual."),
  suit("mundo", "japon", "Brigada de Japón", 40, "turnout", ["#e0802f", "#b5601c", "#f7f4ea", "#2f3f58"], "casco", ["#e6edef", "#aeb8bd"], "Practican tanto los terremotos que evacúan en silencio."),
  suit("mundo", "alemania", "Cuerpo de Alemania", 40, "turnout", ["#26324a", "#192236", "#d8ec5a", "#d9402f"], "casco", ["#d8ec5a", "#a8bc30"], "Casco que brilla en la oscuridad y puntualidad de tren."),
  suit("mundo", "francia", "Zapadores de Francia", 40, "turnout", ["#2f3148", "#20223a", "#d9402f", "#d9402f"], "casco", ["#dfe6ea", "#c8a24a"], "Casco plateado: refleja el calor y todas las fotos."),
  suit("mundo", "brasil", "Bomberos de Brasil", 40, "turnout", ["#c98f2f", "#9a6a1c", "#fff6c8", "#2f8f5f"], "casco", ["#f2c62f", "#c99a1c"], "Cuidan selvas enteras. Un árbol en pie también apaga."),
  suit("mundo", "canada", "Bosques de Canadá", 40, "jumpsuit", ["#e8c02f", "#b8921c", "#c9302c", "#c9302c"], "casco", ["#f2f0ea", "#c9302c"], "Cortan franjas sin ramas para que el incendio no tenga por dónde pasar."),
  suit("brigada", "coihue", "Ronda del Coihue", 0, "sweater", ["#6f7f3a", "#4f5c26", "#f2d27a", "#d9702f"], "boina", ["#4f5c26", "#f2d27a"], "Huele a leña apagada, que es como tiene que oler."),
  suit("brigada", "guardabosque", "Guardabosque mayor", 0, "turnout", ["#d9a52f", "#a87a1c", "#fff6c8", "#4f7a3a"], "casco", ["#4f7a3a", "#33552a"], "Amarillo para que te vean entre el humo. Y para que te vean las ardillas."),
  suit("brigada", "surtidor", "Turno del Retén", 0, "jumpsuit", ["#e8543f", "#b53a2a", "#ffffff", "#2f3148"], "jockey", ["#2f3148", "#1f2033"], "Sin bolsillos arriba: ahí se juntan los fósforos."),
  suit("brigada", "derrames", "Control de derrames", 0, "jumpsuit", ["#f0c02f", "#bf941a", "#2f3148", "#d0432f"], "casco", ["#f7f4ea", "#c9c0ae"], "Impermeable hasta la nariz. La nariz, por tu cuenta."),
  suit("brigada", "chefbombero", "Chef de guardia", 0, "chef", ["#fbf7ee", "#d8ccb8", "#d9483b", "#d9483b"], "boina", ["#fbf7ee", "#d9483b"], "Doble botonera: si una se mancha, se da vuelta."),
  suit("brigada", "brasero", "Señor de las brasas", 0, "apron", ["#8a2f26", "#642019", "#f2a03f", "#f5d25a"], "gorro", ["#2f2a2a", "#f2a03f"], "Cuero en los puños y nada que cuelgue sobre la llama."),
  suit("brigada", "circuito", "Cuadrilla eléctrica", 0, "overalls", ["#2f6f9a", "#20506f", "#8fe0f0", "#f2c14e"], "casco", ["#f2c14e", "#c0921f"], "Suela de goma. Es la parte más elegante."),
  suit("brigada", "neon", "Turno de neón", 0, "jumpsuit", ["#26283f", "#181a2c", "#5ff0d0", "#e85fb0"], "jockey", ["#5ff0d0", "#2fae94"], "De noche se ve la costura. De día, la confianza."),
  suit("brigada", "aluminio", "Traje aluminizado", 0, "turnout", ["#cfd6dc", "#9aa4ad", "#f2a03f", "#f2a03f"], "casco", ["#dfe5ea", "#9aa4ad"], "Devuelve el calor y todos los flashes."),
  suit("brigada", "forjador", "Maestranza", 0, "apron", ["#5a4438", "#3f2e25", "#e8a53a", "#c9422a"], "boina", ["#3f2e25", "#e8a53a"], "Cada quemadita del delantal tiene su cuento."),
  suit("brigada", "inspector", "Inspección municipal", 0, "coat", ["#3a5f8f", "#284468", "#f5d25a", "#f7f4ea"], "jockey", ["#284468", "#f5d25a"], "Con esto preguntas «¿y esta caja?» y la caja se va sola."),
  suit("brigada", "metropoli", "Rescate metropolitano", 0, "turnout", ["#c9302c", "#8f1f1c", "#d8ec5a", "#2f3148"], "casco", ["#2f3148", "#1b1d30"], "Reflectante de noche, discreto nunca."),
  suit("brigada", "quimico", "Bata a prueba de ideas", 0, "coat", ["#f2f6f4", "#c4d4ce", "#2fa58a", "#8a5fc0"], "gorro", ["#8a5fc0", "#f2f6f4"], "Manchas verdes, azules y una que no se sabe."),
  suit("brigada", "burbujas", "Espuma perfecta", 0, "dress", ["#a8dcec", "#7ab4c8", "#ffffff", "#f29ac0"], "copa", ["#ffffff", "#a8dcec"], "Leve, redonda y corta el aire. Como la espuma."),
  suit("brigada", "salvavidas", "Guardia de playa", 0, "stripes", ["#f2f0ea", "#e8543f", "#e8543f", "#2f8fb0"], "paja", ["#f0d28a", "#e8543f"], "Bolsillo para el silbato y otro para la arena, que entra igual."),
  suit("brigada", "corsario", "Corsario del Pacífico", 0, "coat", ["#22395a", "#16273f", "#f2d27a", "#c9302c"], "copa", ["#22395a", "#f2d27a"], "Botón dorado, alma salada, extintor al cinto."),
  suit("brigada", "andinista", "Cordada de altura", 0, "coat", ["#e87a2f", "#b8561a", "#4f86b5", "#4f86b5"], "gorro", ["#4f86b5", "#ffffff"], "Forro doble y un caramelo olvidado en el puño."),
  suit("brigada", "condor", "Vuelo del cóndor", 0, "sweater", ["#2b2a30", "#19181d", "#f7f4ea", "#f7f4ea"], "boina", ["#2b2a30", "#c9574a"], "Cuello blanco, espalda negra y mucha calma para bajar."),
  suit("brigada", "pehuen", "Manta del Pehuén", 0, "sweater", ["#4a5f3f", "#33442b", "#e8d8b0", "#a5703a"], "gorro", ["#a5703a", "#e8d8b0"], "Tejida con dibujos de escama, como el tronco."),
  suit("brigada", "ancestral", "Guardia de los mil años", 0, "sweater", ["#7a4a2f", "#55311d", "#f2c14e", "#4f7a4a"], "paja", ["#c9a05a", "#4f7a4a"], "No es viejo: es de los que duran."),
  suit("brigada", "arlequin", "Arlequín de la Casa", 0, "stripes", ["#7a4ac0", "#5a3494", "#f2c14e", "#e85f8a"], "copa", ["#e85f8a", "#f2c14e"], "Rombos por fuera, trampas por ningún lado."),
  suit("brigada", "campeon", "Gran campeonato", 0, "shirt", ["#f7f4ea", "#c9c0ae", "#e0a82f", "#7a4ac0"], "jockey", ["#e0a82f", "#b8841a"], "El número de la espalda es el tuyo. Aunque no lo diga."),
  suit("brigada", "recuperador", "Turno sin fin", 0, "jumpsuit", ["#5f6a3a", "#454e2a", "#f2d58a", "#c9573f"], "gorro", ["#c9573f", "#f2d58a"], "Los parches son de otros turnos. Ninguno terminó. Todos sirvieron."),
  suit("mundo", "reciclaje", "Retazos de Mechas", 0, "overalls", ["#4f7f8e", "#3a606c", "#e0b04a", "#c9573f"], "gorro", ["#c9573f", "#8f4030"], "Cuatro pantalones viejos hacen uno que dura."),
  suit("mundo", "jote", "Luto de gala", 0, "coat", ["#2b272c", "#19171a", "#b5483c", "#b5483c"], "copa", ["#2b272c", "#b5483c"], "Negro de plumas y cuello colorado. Modales incluidos."),
  suit("mundo", "lata", "Armadura de lata", 0, "vest", ["#a9b0a0", "#7f877a", "#d0342f", "#d9b14a"], "casco", ["#a9b0a0", "#d0342f"], "Trescientas cosas que alguien botó. Suena al caminar. Que suene."),
  suit("mar", "buzo", "Buzo de los huiros", 0, "jumpsuit", ["#26343f", "#17222b", "#f2b53a", "#2fb0a0"], "gorro", ["#26343f", "#f2b53a"], "Abriga mojado. Seco, suena a globo al caminar."),
  suit("mar", "remero", "Remo mayor", 0, "vest", ["#f0803c", "#b8561a", "#fff3da", "#2f8fb0"], "jockey", ["#fff3da", "#f0803c"], "Chaleco con bolsillo para el silbato y para una galleta seca."),
  suit("mar", "nadador", "Aguas abiertas", 0, "stripes", ["#2f8fb0", "#1f6480", "#fff8ea", "#ffd24a"], "gorro", ["#ffd24a", "#f0803c"], "El gorro chillón es para que te vean. Y te ven."),
  suit("mar", "olimpico", "Equipo de natación", 0, "jumpsuit", ["#d9382f", "#f7f4ea", "#2f5fa8", "#ffd24a"], "gorro", ["#d9382f", "#f7f4ea"], "Una estrella en el gorro y cloro en el corazón."),
  suit("brigada", "arqueologo", "Pala y pincel", 0, "vest", ["#c9a26b", "#8a6a48", "#f2e4c4", "#6f8a4a"], "paja", ["#e3c078", "#8a6a48"], "Bolsillos para todo lo que no se debe romper."),
  suit("brigada", "jardinero", "Manos verdes", 0, "overalls", ["#5f8a4a", "#44663a", "#f7d9e4", "#e2435a"], "paja", ["#e8d08a", "#e2435a"], "Trae tierra bajo las uñas de fábrica."),
  suit("cine", "reunido", "Cuadrilla del cerro", 0, "jumpsuit", ["#5f8a4a", "#44663a", "#f7f4ea", "#d9864f"], "casco", ["#d9864f", "#f7f4ea"], "Incluye pose de equipo. Practícala frente al espejo."),
  suit("cine", "dunas", "Amistad del culebrón", 0, "coat", ["#8a7458", "#645238", "#3f9fd0", "#c9a878"], "gorro", ["#c9a878", "#645238"], "Guarda cada gota de agua. Y mucha arena, sin querer."),
  suit("cine", "linterna", "Farolero del puerto", 0, "coat", ["#d9c8a4", "#a8906a", "#7a5638", "#6fd0ff"], "gorro", ["#7a5638", "#d9c8a4"], "Enciende la calle y apaga lo que no debe arder."),
  suit("cine", "patrulla", "Patrulla de las cabritas", 0, "turnout", ["#2f4f8f", "#1f3768", "#ffd24a", "#7ab0e8"], "jockey", ["#1f3768", "#ffd24a"], "Placa de cartón, honor de verdad."),
  suit("cine", "torre", "Vestido de la torre", 0, "dress", ["#a87ac8", "#7f54a0", "#f7d9f0", "#f2c14e"], "paja", ["#f2c14e", "#e88aa8"], "Falda larga, zapatos de correr."),
  suit("fantasia", "astronauta", "Astronauta de azotea", 60, "jumpsuit", ["#eef1f5", "#b9c2cc", "#f2803a", "#3f6fd0"], "casco", ["#ffffff", "#3f6fd0"], "Para mirar el barrio desde arriba, con baranda.", undefined, "propulsor"),
  suit("fantasia", "dragon", "Dragón arrepentido", 65, "jumpsuit", ["#3f9a5a", "#2a6f3f", "#f2c14e", "#e8543f"], "gorro", ["#3f9a5a", "#f2c14e"], "Antes echaba fuego. Ahora lo apaga. La gente cambia.", undefined, "dragon"),
  suit("fantasia", "mago", "Mago del agua", 55, "coat", ["#4a3f9a", "#32296f", "#ffd95a", "#7ad0f2"], "copa", ["#4a3f9a", "#ffd95a"], "Hace desaparecer focos. Necesita extintor, eso sí.", undefined, "capa"),
  suit("fantasia", "samurai", "Samurái de papel", 60, "turnout", ["#a82f35", "#6f1c22", "#e8c25a", "#2b2a30"], "casco", ["#2b2a30", "#e8c25a"], "Armadura doblada en casa. No la mojes. Uy.", undefined, "capa"),
  suit("fantasia", "pirata", "Pirata sin barco", 50, "stripes", ["#f2ece0", "#b8343f", "#2b2a30", "#b8343f"], "copa", ["#2b2a30", "#f2ece0"], "Busca tesoros. Encuentra salidas de emergencia, que valen más.", undefined, "capa"),
  suit("fantasia", "abeja", "Abeja obrera", 45, "stripes", ["#f7c62f", "#33302e", "#33302e", "#ffffff"], "gorro", ["#33302e", "#f7c62f"], "Zumba bajito y nunca llega tarde.", undefined, "alas"),
  suit("fantasia", "detective", "Detective del humo", 50, "coat", ["#b08a5c", "#7f6240", "#f2e4c4", "#7a3b4a"], "boina", ["#7f6240", "#b08a5c"], "El culpable siempre es el enchufe triple.", ["glasses"]),
  suit("fantasia", "heroina", "Capa de las tres", 60, "jumpsuit", ["#2f6fd0", "#1f4c94", "#ffd24a", "#e2354a"], "gorro", ["#e2354a", "#ffd24a"], "Se llama así porque a las tres hay siesta.", undefined, "capa"),
  suit("fantasia", "galactico", "Piloto galáctico", 70, "jumpsuit", ["#2a2750", "#191736", "#6ff0ff", "#ff6fc0"], "casco", ["#6ff0ff", "#2a2750"], "Brilla en los pasillos y en las cumbres.", undefined, "propulsor"),
  suit("fantasia", "helado", "Copa de tres bolas", 45, "dress", ["#f7b8cc", "#a8705a", "#c4f0dc", "#fff1c4"], "gorro", ["#fff1c4", "#e2435a"], "Se derrite por ayudar. Con cereza."),
  suit("fantasia", "dinosaurio", "Dinosaurio de recreo", 55, "sweater", ["#7a5fc0", "#55409a", "#a8f07a", "#a8f07a"], "gorro", ["#7a5fc0", "#a8f07a"], "Brazos cortos, abrazos largos.", undefined, "dino"),
  suit("fantasia", "realeza", "Realeza del barrio", 80, "coat", ["#b8303f", "#7f1c2a", "#f2d27a", "#ffffff"], "copa", ["#f2c62f", "#b8303f"], "Su reino mide una cuadra y ya tiene plan de evacuación.", undefined, "capa"),
  suit("fantasia", "volantinero", "Dieciocho en el cerro", 40, "vest", ["#2f4f8f", "#1f3768", "#ffffff", "#d9302f"], "paja", ["#e8d08a", "#d9302f"], "Para encumbrar volantines lejos de los cables."),
  suit("amistad", "egresado", "Primeros pasos", 0, "shirt", ["#ffe08a", "#d9a83a", "#ffffff", "#5f9ad0"], "jockey", ["#5f9ad0", "#ffffff"], "Todavía huele a nuevo. Tú, ya no."),
  suit("amistad", "vecino", "Vecino del barrio", 0, "sweater", ["#e88a5a", "#b5603a", "#fff1d8", "#5f9a8a"], "boina", ["#5f9a8a", "#fff1d8"], "Con este puesto te saludan desde la otra vereda."),
  suit("amistad", "abrazo", "Abrazo tejido", 0, "sweater", ["#f29ab0", "#c96a84", "#fff6e4", "#8a6ad0"], "gorro", ["#8a6ad0", "#fff6e4"], "Cada vecino puso un punto. Algunos, dos."),
];

export type Sticker = "raya" | "estrella" | "copihue" | "huella" | "lunar" | "copo" | "hoja" | "ola";
export interface Bottle { id: string; label: string; price: number; note: string; hoops: string[]; sticker: Sticker; ink: string; heart: string }
export const BOTTLES: readonly Bottle[] = [
  { id: "carrera", label: "De carrera", price: 15, note: "No corre más, pero lo parece.", hoops: ["#ffffff", "#2a2b30", "#ffffff"], sticker: "raya", ink: "#ffffff", heart: "#2a2b30" },
  { id: "huellas", label: "Huellitas", price: 15, note: "Pisadas de quien ayudó a pintarla.", hoops: ["#ffe3a8"], sticker: "huella", ink: "#fff6e4", heart: "#ffe3a8" },
  { id: "copihue", label: "Copihue", price: 22, note: "La flor de la selva húmeda, donde el agua hace su trabajo.", hoops: ["#5f9a5a", "#f7c9d6"], sticker: "copihue", ink: "#f2879a", heart: "#fff1b8" },
  { id: "noche", label: "Noche del desierto", price: 25, note: "Estrellas de verdad: se ven porque nadie dejó luces prendidas.", hoops: ["#3f4a8a", "#f5d25a"], sticker: "estrella", ink: "#ffe08a", heart: "#fffbe0" },
  { id: "lunares", label: "Lunares", price: 15, note: "Un clásico que no pasa de moda porque nunca estuvo.", hoops: ["#f7f4ea"], sticker: "lunar", ink: "#f7f4ea", heart: "#f7f4ea" },
  { id: "escarcha", label: "Escarcha", price: 22, note: "Da frío mirarla. Al fuego, también.", hoops: ["#bfe6f2", "#ffffff", "#bfe6f2"], sticker: "copo", ink: "#ffffff", heart: "#bfe6f2" },
  { id: "bosque", label: "Bosque nativo", price: 25, note: "Hojas de quillay, litre y peumo. Raíces que sujetan cerros.", hoops: ["#4f7a3a", "#a8cc7a"], sticker: "hoja", ink: "#a8cc7a", heart: "#e8f4c8" },
  { id: "marea", label: "Marea alta", price: 22, note: "Olas limpias, sin una sola bolsa.", hoops: ["#2f7fa8", "#8fdbe6"], sticker: "ola", ink: "#d8f4f8", heart: "#ffffff" },
];
export const findSuit = (id: string | null) => SUITS.find((s) => s.id === id) ?? null;
export const findBottle = (id: string | null) => BOTTLES.find((s) => s.id === id) ?? null;
/** Sombrero equivalente en quien no es Momo. */
export const HEADS: Record<Hat, Headgear> = { casco: "cap", paja: "straw", gorro: "beanie", jockey: "cap", boina: "beret", copa: "explorer" };
export const coinsText = (n: number) => `${n} ${n === 1 ? "moneda" : "monedas"}`;

export class Wardrobe {
  readonly owned = new Set<string>();
  suit: string | null = null;
  bottle: string | null = null;
  constructor() { this.load(); }
  load() {
    this.owned.clear(); this.suit = this.bottle = null;
    try {
      const raw = JSON.parse(localStorage.getItem(WARDROBE_KEY) ?? "{}") as Record<string, unknown>;
      if (Array.isArray(raw.owned)) for (const id of raw.owned) if (typeof id === "string" && (findSuit(id) || findBottle(id))) this.owned.add(id);
      if (typeof raw.suit === "string" && findSuit(raw.suit) && this.owned.has(raw.suit)) this.suit = raw.suit;
      if (typeof raw.bottle === "string" && findBottle(raw.bottle) && this.owned.has(raw.bottle)) this.bottle = raw.bottle;
    } catch { /* sin almacenamiento o dañado: armario vacío */ }
  }
  private store() { try { localStorage.setItem(WARDROBE_KEY, JSON.stringify({ owned: [...this.owned], suit: this.suit, bottle: this.bottle })); } catch { /* sin almacenamiento */ } }
  gain(id: string) { this.owned.add(id); this.wear(id); }
  /** Pruebas: se pierde. */
  lose(id: string) { this.owned.delete(id); if (this.suit === id) this.suit = null; if (this.bottle === id) this.bottle = null; this.store(); }
  /** Se pone lo que se tiene; si ya estaba puesto, se guarda. */
  wear(id: string) {
    if (!this.owned.has(id)) return;
    if (findSuit(id)) this.suit = this.suit === id ? null : id; else this.bottle = this.bottle === id ? null : id;
    this.store();
  }
  get dress(): Dress { return { suit: findSuit(this.suit), bottle: findBottle(this.bottle) }; }
}
export interface Dress { suit: Suit | null; bottle: Bottle | null }
export const wardrobe = new Wardrobe();

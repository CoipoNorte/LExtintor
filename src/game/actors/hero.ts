import { HEADS, wardrobe, type Bottle, type Dress } from "./wardrobe";
import { DOWNTOWN_FOLK, DOWNTOWN_HOST, MERKEN_LOOK } from "../sites/downtownCast";
import { MAREJADA_LOOK } from "../sites/beachCast";
import { NEVADA_LOOK } from "../sites/damCast";
import { NEBULA_LOOK } from "../sites/labCast";
import * as THREE from "three";
import { EXTINGUISHER_VISUALS, type ExtinguisherType } from "../rules/extinguishers";
import { FELIPE, FUTURE_CAST } from "./futureCast";
import { suitFlair } from "./suitFlair";
import { animateRabbit, createRabbit, type CritterAction, type RabbitCostume } from "./npc";
import { BUU_FLORAL, BUU_LOOK, BUU_SHEET, CLASSIC, FLORA_GARDEN, FLORA_LOOK, CREW_LOOKS, FOX_LOOKS, type RabbitLook } from "./rabbitCast";
import { PEPINO_LOOK } from "../sites/kitchenOutskirts";
import { COMETA_LOOK } from "../sites/serverOutskirts";
import { CHISPIN_LOOK } from "../sites/foundryOutskirts";
import { JOTE_LOOK } from "../sites/dumpCast";
import { PEHUEN_LOOK } from "../sites/reserveCast";
import { TOTORA_LOOK } from "../sites/gasOutskirts";
import { animateRat, createOutline, createRat, geo, Kit, spin, paintBottle, type MouseColorId, type RatPose } from "./rat";

/**
 * Personajes jugables. Los tres primeros son pelajes de Momo; los demás son
 * personajes distintos, con su modelo, sus andares y su propio final.
 */
export type HeroId = MouseColorId | "scientist" | "scientist-fire" | "fox" | "fox-casual" | "buu" | "buu-plumas" | "buu-floral" | "wood" | "flora" | "flora-garden" | "chispita" | "canela" | "tronco" | "chispita-campo" | "totora" | "canela-huerto" | "pepino" | "tronco-campo" | "cometa" | "merken" | "nebula" | "marejada" | "nevada" | "pehuen" | "felipe" | "felipe-taller" | "chispin" | "copihue" | "bidon" | "anya" | "rauli" | "jote"
  | "fox-clasico" | "scientist-clasico" | "flora-clasico" | "canela-clasico" | "totora-clasico" | "pepino-clasico" | "tronco-clasico";
/** Personaje, sin contar la ropa. Los trajes se ganan con su dueño. */
export type WhoId = "momo" | "scientist" | "fox" | "buu" | "flora" | "chispita" | "canela" | "tronco" | "totora" | "pepino" | "cometa" | "merken" | "nebula" | "marejada" | "nevada" | "pehuen" | "felipe" | "chispin" | "copihue" | "bidon" | "anya" | "rauli" | "jote";
/** El protagonista mide como sus vecinos: un metro escaso, orejas incluidas. */
export const HERO_SCALE = 1;
/** En retratos, cinemáticas y escenas de cerca, con su propio encuadre. */
export const HERO_CLOSE_UP = 1.26;
export type HeroKind = "mouse" | "rabbit" | "fox";

export interface HeroInfo {
  id: HeroId;
  who: WhoId;
  kind: HeroKind;
  /** Nombre del traje o pelaje. */
  outfit: string;
  name: string;
  title: string;
  about: string;
  /** Cómo se consigue. Sin texto, está disponible desde el principio. */
  unlock?: string;
  /** Mapa donde se consigue y por qué medio. Sin él, viene de serie. */
  from?: { map: string; how: string };
  /** Trajes que se ganan aparte de su dueño: qué hay que tener. */
  key?: string;
  /** Su golosina: la que encuentra por los pisos y la gigante de la azotea. */
  treat: { one: string; eaten: string; finale: string; finaleSub: string };
  color: string;
}

const CHEESE = { one: "¡Queso!", eaten: "¡Queso comido!", finale: "¡Queso gigante!", finaleSub: "Momo llegó a la cima y encontró su premio." };
export const HEROES: HeroInfo[] = [
  { id: "cream", who: "momo", outfit: "Natural", kind: "mouse", name: "Momo", title: "Vizcacha bombera", about: "Una vizcacha del cerro: orejas largas, valiente y con buen olfato para el queso.", treat: CHEESE, color: "#f4b63b" },
  { id: "gray", who: "momo", outfit: "Gris", kind: "mouse", name: "Momo", title: "Pelaje gris", about: "El mismo Momo, con ceniza de más de un rescate.", treat: CHEESE, color: "#9da5ab" },
  { id: "cocoa", who: "momo", outfit: "Cacao", kind: "mouse", name: "Momo", title: "Pelaje cacao", about: "El mismo Momo, versión chocolate caliente.", treat: CHEESE, color: "#8b6044" },
  {
    id: "scientist", who: "scientist", outfit: "Bata de laboratorio", kind: "rabbit", name: "Profesor Mara", title: "Mara patagónica y maestro",
    about: "Una mara con bata: corre como el viento y nunca se separa de sus gafas.", unlock: "Completa el tutorial «Tipos de extintores».", from: { map: "Tipos de Extintores", how: "Al completar el tutorial." },
    treat: { one: "¡Zanahoria!", eaten: "¡Zanahoria comida!", finale: "¡Zanahorias gigantes!", finaleSub: "La cosecha del siglo: suficiente para todo el laboratorio." }, color: "#7f97a8",
  },
  {
    id: "fox", who: "fox", outfit: "Uniforme de bombero", kind: "fox", name: "Nickolai", title: "Zorro bombero",
    about: "Zorro culpeo: joven, astuto y con más rescates de los que admite.", unlock: "Gana el desafío de Anya en la casona del Forestal.", from: { map: "Forestal", how: "Al ganar el desafío de Anya en la casona." },
    treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "Fría, roja y toda suya. Bueno, igual comparte." }, color: "#e2743a",
  },
  {
    id: "buu", who: "buu", outfit: "Sábana de fantasma", kind: "rabbit", name: "Sabanita", title: "Fantasma del Edificio X",
    about: "Una sábana con un remiendo y dos ojos enormes. Asusta poco y ayuda mucho. Se le ven los pies.", unlock: "Quédate un rato en un piso ya despejado, sin subir. Alguien aparece.", from: { map: "Edificio X", how: "Al conocer al fantasma de los pisos despejados." },
    treat: { one: "¡Zanahoria!", eaten: "¡Zanahoria comida!", finale: "¡Zanahorias gigantes!", finaleSub: "¿Una lechuza que come zanahorias? Buu. Digo… sí." }, color: "#a99bd0",
  },
];
const suit = (from: HeroId, extra: Pick<HeroInfo, "id" | "outfit" | "title" | "about">): HeroInfo => ({ ...HEROES.find((hero) => hero.id === from)!, ...extra });
HEROES.splice(4, 0, suit("scientist", { id: "scientist-fire", outfit: "Uniforme de bombero", title: "Profesor de guardia", about: "De la pizarra al pasillo: hoy la clase es práctica." }));
HEROES.splice(HEROES.length - 1, 0, suit("fox", { id: "fox-casual", outfit: "Tarde libre", title: "Zorro fuera de turno", about: "Camisa de hojas y corbata floja. El extintor, siempre a mano." }));

// Se quita la sábana cuando hay confianza: hay que seguir haciéndole caso.
HEROES.push({ ...suit("buu", { id: "buu-plumas", outfit: "Sin la sábana", title: "Lechuza blanca", about: "Debajo de la sábana había una lechuza. Vuela sin ruido y mira fijo. Solo se la quita con amistades." }),
  key: "buu-plumas", unlock: "Consigue a Sabanita y sigue conversando con él, hasta el final, en los pisos despejados.", from: { map: "Edificio X", how: "Al conversar seis veces con Buu." } });
HEROES.push({ ...suit("buu", { id: "buu-floral", outfit: "Corona de flores", title: "Fantasma de primavera", about: "Corona de flores y bufanda. Así no asusta ni queriendo." }),
  key: "buu-floral", unlock: "Cuando Sabanita se quite la sábana, conversa todavía más con él. Guarda una corona para alguien.", from: { map: "Edificio X", how: "Al conversar diez veces con Buu." } });

HEROES.splice(3, 0, suit("cream", { id: "wood", outfit: "Madera del Halo", title: "Tallado en madera de rayo", about: "Cruje un poco al andar y huele a bosque. La veta le brilla cuando está contento." }));
Object.assign(HEROES[3], { unlock: "Reúne las diecinueve tallas del Halo con Flora, en el sendero del Forestal.", from: { map: "Forestal", how: "Al reunir las diecinueve tallas del Halo con Flora." }, key: "wood", color: "#b5824f" });
HEROES.splice(4, 0, suit("cream", { id: "chick", outfit: "Disfraz de Ave", title: "Pollo de guardia", about: "Cosido a mano, muy suave y nada discreto. Las aves se fían. Los demás se ríen, pero con cariño." }));
Object.assign(HEROES[4], { unlock: "Fotografía las quince aves del Forestal con Lola o Anya.", from: { map: "Forestal", how: "Al fotografiar las quince aves con Lola o Anya." }, key: "chick", color: "#f7cf45" });
HEROES.splice(5, 0, suit("cream", { id: "mono", outfit: "Blanco y negro", title: "Momo malvado (un poco)", about: "Salió de un espejo sin señal. Jura que apaga incendios por llevar la contraria." }));
Object.assign(HEROES[5], { unlock: "En el tutorial hay algo escondido, justo enfrente de la salida. Encuentra a quien está en la jaula.", from: { map: "Tipos de Extintores", how: "Al liberar a quien estaba en la jaula del laboratorio secreto." }, key: "mono", color: "#4a4a4a" });
HEROES.push({
  id: "flora", who: "flora", outfit: "Vestido claro", kind: "rabbit", name: "Flora", title: "Florista del sendero",
  about: "Chinchilla de pelaje de nube. Adorna todo lo que se está quieto. Al fuego le habla bajito, y luego lo apaga.", unlock: "Completa las tres clases de jardinería de Flora, en el sendero del Forestal.", from: { map: "Forestal", how: "Al completar las tres clases de jardinería de Flora." },
  treat: { one: "¡Zanahoria!", eaten: "¡Zanahoria comida!", finale: "¡Zanahorias en flor!", finaleSub: "Nadie sabía que florecían así. Ella sí." }, color: "#f2a3b5",
});
HEROES.push(suit("flora", { id: "flora-garden", outfit: "Día de huerto", title: "Jardinera con sombrero", about: "Peto, sombrero de paja y tierra hasta los codos." }));

HEROES.push({
  id: "chispita", who: "chispita", outfit: "Mono de taller", kind: "fox", name: "Chispita", title: "Mecánica de guardia",
  about: "Quiltra de pura calle. Huele una fuga a tres manzanas. Y un bocadillo, a cuatro.", unlock: "Gana medalla en los cinco minijuegos de la Gasolinera.", from: { map: "Gasolinera", how: "Al ganar medalla en sus cinco minijuegos." },
  treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "Ni el motor más grande hace tanta ilusión." }, color: "#d5653a",
});
HEROES.push({
  id: "canela", who: "canela", outfit: "Uniforme de cocina", kind: "fox", name: "Canela", title: "Cocinera de guardia",
  about: "Gata colocolo de bosque y fogón. Tapa sartenes con los ojos cerrados. Los abre para probar la salsa.", unlock: "Gana medalla en los cinco minijuegos del Restaurante.", from: { map: "Restaurante", how: "Al ganar medalla en sus cinco minijuegos." },
  treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "Le falta una pizca de canela. A ella no." }, color: "#e8a45c",
});

HEROES.push({
  id: "tronco", who: "tronco", outfit: "Jersey de guardia", kind: "rabbit", name: "Tronco", title: "Informático de guardia",
  about: "Un coipo precavido. Hace copia de seguridad hasta del almuerzo. Si algo arde, primero corta la corriente.", unlock: "Gana medalla en los cuatro minijuegos pequeños del Centro de datos.", from: { map: "Centro de datos", how: "Al ganar medalla en sus cuatro minijuegos pequeños." },
  treat: { one: "¡Zanahoria!", eaten: "¡Zanahoria comida!", finale: "¡Zanahorias gigantes!", finaleSub: "Crujen casi como la madera. Casi." }, color: "#8a5a3b",
});
HEROES.push({ ...suit("chispita", { id: "chispita-campo", outfit: "Ropa de humedal", title: "Mecánica con botas", about: "Cosida con lonas recicladas. Impermeable. Casi." }),
  key: "chispita-campo", unlock: "Recoge la basura del humedal con Lata, junto a la Gasolinera.", from: { map: "Gasolinera", how: "Al dejar el humedal sin basura, con Lata." }, color: "#3f8f86" });
HEROES.push({
  id: "totora", who: "totora", outfit: "Botas de humedal", kind: "fox", name: "Totora", title: "Bióloga de patrulla",
  about: "Una gata colocolo que adora el agua. Conoce a cada rana por su nombre.", unlock: "Completa los cinco cuidados alrededor de la Gasolinera y habla con Doña Brasa.", from: { map: "Gasolinera", how: "Al completar los cinco cuidados de Villa Retén." },
  treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "Se derrite despacio. Ni una gota al arroyo." }, color: "#7f8f7a",
});
HEROES.push({ ...suit("canela", { id: "canela-huerto", outfit: "Ropa de huerto", title: "Cocinera de la tierra", about: "Del bancal a la olla en cuarenta pasos. Los ha contado." }),
  key: "canela-huerto", unlock: "Recoge las sobras del valle con Cáscara, junto al Restaurante.", from: { map: "Restaurante", how: "Al recoger las sobras del valle, con Cáscara." }, color: "#5f9a5c" });
HEROES.push({
  id: "pepino", who: "pepino", outfit: "Delantal de aprendiz", kind: "fox", name: "Pepino", title: "Chef bombero (en prácticas)",
  about: "Zorrito de Darwin. Sabe hacer pan con pan y apagar un fuego sin correr. Bueno, corriendo un poco.", unlock: "Completa los seis cuidados alrededor del Restaurante y habla con Cucharón.", from: { map: "Restaurante", how: "Al completar los seis cuidados de Vega del Perejil." },
  treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "De pepino. Alguien tenía que inventarla." }, color: "#e58a45",
});
HEROES.push({ ...suit("tronco", { id: "tronco-campo", outfit: "Ropa de embalse", title: "Informático al aire libre", about: "Bolsillos dentro de los bolsillos. En uno hay un pez. Está bien, tiene agua." }),
  key: "tronco-campo", unlock: "Recoge los aparatos viejos con Reciclón, junto al Centro de datos.", from: { map: "Centro de datos", how: "Al recoger los ocho aparatos viejos, con Reciclón." }, color: "#3fae8c" });
HEROES.push({
  id: "cometa", who: "cometa", outfit: "Abrigo de noche", kind: "rabbit", name: "Cometa", title: "Astrónoma de guardia",
  about: "Una monita del monte que ve un punto naranja en el monte antes que nadie. Si está despierta.", unlock: "Completa los cinco cuidados alrededor del Centro de datos y habla con Abuela Dial.", from: { map: "Centro de datos", how: "Al completar los cinco cuidados de la Colonia Antena." },
  treat: { one: "¡Zanahoria!", eaten: "¡Zanahoria comida!", finale: "¡Zanahorias gigantes!", finaleSub: "Una pasó volando. Pidió un deseo: siesta." }, color: "#6a5fb0",
});
HEROES.push({
  id: "merken", who: "merken", outfit: "Delantal y pañuelo", kind: "fox", name: "Merkén", title: "Pizzaiolo de guardia",
  about: "Una güiña que amasa rápido y evacúa más rápido. Su primer casco fue una olla.", unlock: "Completa los tres cuidados del Centro y habla con Burbuja.", from: { map: "Centro", how: "Al completar los tres cuidados del centro." },
  treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "Sabor a orégano. No preguntes." }, color: "#c9473a",
});
HEROES.push({
  id: "nebula", who: "nebula", outfit: "Delantal de laboratorio", kind: "fox", name: "Nébula", title: "Doctora en nubes",
  about: "Una coneja que cambió los sprays por extintores. Las nubes la siguen por si acaso.", unlock: "Completa los cuatro cuidados del Laboratorio y habla con Nana Trébola.", from: { map: "Laboratorio", how: "Al completar los cuatro cuidados del Laboratorio." },
  treat: { one: "¡Zanahoria!", eaten: "¡Zanahoria comida!", finale: "¡Zanahorias gigantes!", finaleSub: "Una por cada conejo. Bueno, media." }, color: "#8f7bd4",
});
HEROES.push({
  id: "marejada", who: "marejada", outfit: "Chaleco de salvavidas", kind: "fox", name: "Marejada", title: "Salvavidas de la caleta",
  about: "Loba marina que lee las olas como quien lee el diario. En tierra corre raro, pero llega.", unlock: "Completa los cuatro cuidados de la Playa y habla con Don Cochayuyo.", from: { map: "Playa", how: "Al completar los cuatro cuidados de la Playa." },
  treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "Sabor a mar. Con un poco de arena, claro." }, color: "#e2574a",
});
HEROES.push({
  id: "pehuen", who: "pehuen", outfit: "Chaleco de guardaparque", kind: "fox", name: "Pehuén", title: "Guardaparque de la Reserva",
  about: "Mara de pocas palabras y mucho silbato. Conoce cada araucaria y ellas, creo, también.", unlock: "Completa los cuatro encargos de la Reserva y habla con Pehuén.", from: { map: "Reserva", how: "Al completar los cuatro encargos de la Reserva." },
  treat: { one: "¡Piñón!", eaten: "¡Piñón comido!", finale: "¡Piñones gigantes!", finaleSub: "Tostados. Tardaron dos años, valió la pena." }, color: "#4f6f3a",
});
HEROES.push({
  id: "jote", who: "jote", outfit: "Plumas de siempre", kind: "fox", name: "Don Jote", title: "Carroñero con oficio",
  about: "Limpia lo que nadie quiere mirar, hace treinta años y con modales.", unlock: "Completa los cuatro encargos del Basural y habla con Don Jote.", from: { map: "Basural", how: "Al completar los cuatro encargos del Basural." },
  treat: { one: "¡Sobras!", eaten: "¡Sobras comidas!", finale: "¡Sobras gigantes!", finaleSub: "Nada se bota. Nunca." }, color: "#4a4048",
});
HEROES.push({
  id: "nevada", who: "nevada", outfit: "Chaleco de cordillera", kind: "fox", name: "Nevada", title: "Guardiana de la nieve",
  about: "Vizcacha que mide la nieve a ojo y acierta. Sube cerros sin apuro y los baja igual.", unlock: "Completa los cuatro encargos de la Represa y habla con Don Canelo.", from: { map: "Represa", how: "Al completar los cuatro encargos de la Represa." },
  treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "Nieve con miel de quillay. Receta de abuela." }, color: "#2f7fa8",
});
HEROES.push({
  id: "felipe", who: "felipe", outfit: "Camisa y corbata", kind: "fox", name: "Felipe", title: "Supervisor de guardia",
  about: "Lobo marino. Serio por fuera. Por dentro también, pero con chistes.", unlock: "Gana medalla en los cuatro minijuegos pequeños de la Fundidora.", from: { map: "Fundidora", how: "Al ganar medalla en sus cuatro minijuegos pequeños." },
  treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "Correcta. Es su mayor elogio." }, color: "#8d939b",
});
HEROES.push({ ...suit("felipe", { id: "felipe-taller", outfit: "Ropa de taller", title: "Supervisor sin corbata", about: "Se quitó la corbata un martes. En la Fundidora aún se habla de ello." }),
  key: "felipe-taller", unlock: "Recoge la chatarra con Chispín, junto a la Fundidora.", from: { map: "Fundidora", how: "Al recoger los ocho trozos de chatarra, con Chispín." }, color: "#c9573f" });
HEROES.push({
  id: "chispin", who: "chispin", outfit: "Peto de campanero", kind: "fox", name: "Chispín", title: "Aprendiz de todo lo bueno",
  about: "Casco, careta, guantes, delantal, botas y merienda. Nunca se deja la merienda.", unlock: "Completa los cinco cuidados alrededor de la Fundidora y habla con Tenaza.", from: { map: "Fundidora", how: "Al completar los cinco cuidados del Barrio Yunque." },
  treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "¡La sexta cosa de la lista!" }, color: "#e8a04a",
});
// Vecinos que se suman por amistad: ver `friends.ts`.
for (const [id, name, outfit, title, about, need, color, sub] of [
  ["copihue", "Copihue", "Abrigo rojo", "Administradora del centro", "Vizcacha que revisa puertas con una regla. Si no cabe una camilla, se mueve la maceta.", 3, "#b5414f", "La midió. Cabe por la puerta."],
  ["bidon", "Bidón", "Overol de estación", "Encargado de la bencinera", "Perro de costumbres: motor apagado, teléfono guardado y siesta a las tres.", 8, "#3f7f9e", "Sin plomo. Con chispas de chocolate, de las buenas."],
  ["anya", "Anya", "Chaleco campero", "Líder campista", "Zorra chilla que conoce el bosque de memoria. Apaga la fogata tres veces antes de dormir.", 12, "#4f7f5e", "La compartió con todo el campamento. Quedó el palito."],
  ["rauli", "Capitana Raulí", "Uniforme de la 19", "Capitana de la Compañía 19", "Saluda al miedo, le abrocha el cinturón y sale igual. Voz de sirena, corazón de sopa.", 16, "#c9473a", "¡VOLUNTARIOS, A FORMAR! Hay para todos."],
] as const) HEROES.push({
  id, who: id, outfit, kind: "fox", name, title, about, color, unlock: `Junta ${need} recuerdos de amistad: conversa con los vecinos especiales en días distintos.`,
  from: { map: "Todos los mapas", how: `Al juntar ${need} recuerdos de amistad.` },
  treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: sub },
});

HEROES.push({ ...suit("cream", { id: "degu", outfit: "Pelaje de degú", title: "Vigía de la colonia", about: "Café, de ojos grandes y siempre atento. Ha conocido a toda la fauna de Chile, y se le nota." }),
  key: "degu", unlock: "Observa los veintinueve animales de la fauna chilena, repartidos por todos los mapas.", from: { map: "Todos los mapas", how: "Al completar el álbum de la fauna chilena." }, color: "#a5814f" });
// La ropa y los colores de antes, para quien los eche de menos. Vienen con su dueño.
for (const [from, id, outfit, title, about] of [
  ["fox", "fox-clasico", "Nickolai clásico", "Zorro de cuento", "Naranja entero, como en los cuentos. Dice que era una fase."],
  ["scientist", "scientist-clasico", "Profesor clásico", "Conejo de pizarra", "De cuando iba disfrazado de conejo blanco. Coló varios años."],
  ["flora", "flora-clasico", "Flora clásica", "Florista rosada", "Una conejita rosada de orejas a cola. Las abejas la confundían con una flor."],
  ["canela", "canela-clasico", "Canela clásica", "Gata de fogón", "Del color de su nombre. Con una pizca más de especia."],
  ["totora", "totora-clasico", "Totora clásica", "Bióloga verdosa", "Verde junco: tanto tiempo en el humedal, algo se pega."],
  ["pepino", "pepino-clasico", "Pepino clásico", "Zorrito naranja", "Naranja zanahoria. Con ese nombre, nadie lo entendía."],
  ["tronco", "tronco-clasico", "Tronco clásico", "Coipo de peluche", "Más claro y con los dientes blancos. Se los cepillaba mucho."],
] as const) HEROES.push({ ...suit(from, { id, outfit, title, about }) });

export const isUnlocked = (hero: HeroInfo, owned: ReadonlySet<string>) => !hero.unlock || owned.has(hero.key ?? hero.who);
export const heroInfo = (id: HeroId): HeroInfo => HEROES.find((hero) => hero.id === id) ?? HEROES[0];
export const isHeroId = (value: unknown): value is HeroId => HEROES.some((hero) => hero.id === value);

export interface HeroRig {
  id: HeroId;
  root: THREE.Group;
  body: THREE.Object3D;
  head: THREE.Object3D;
  arm: THREE.Object3D;
  nozzleTip: THREE.Object3D;
  armL: THREE.Object3D;
  footL: THREE.Object3D;
  footR: THREE.Object3D;
  /** Pata izquierda y espalda, para llevar otras cosas. */
  hand: THREE.Object3D;
  back: THREE.Object3D;
  /** Enseña o guarda el extintor entero. */
  gear: (on: boolean) => void;
  marker: THREE.Mesh;
  /** Cola, de la base a la punta. `loose`: nadie más la mueve hueso a hueso. */
  bones: THREE.Object3D[];
  /** Boca y centro de cada pata, para sujetar lo que se come. */
  lips: THREE.Object3D;
  paws: readonly [THREE.Vector3, THREE.Vector3];
  loose: boolean;
  setExtinguisher: (type: ExtinguisherType) => void;
  /** `pace` es la velocidad real en m/s; `pose.speed`, la misma de 0 a 1. */
  animate: (pose: RatPose, t: number, dt: number) => void;
  dispose: () => void;
}

/** Botella a la espalda y boquilla en la pata derecha, sobre cualquier rig de conejo o zorro. */
export function equipFirefighter(rig: ReturnType<typeof createRabbit>, mobile: boolean, bottle: Bottle | null = null) {
  const disposables: Array<{ dispose: () => void }> = [];
  const toon = (color: string) => {
    const material = new THREE.MeshToonMaterial({ color });
    disposables.push(material);
    return material;
  };
  const piece = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, rx = 0) => {
    disposables.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = rx;
    mesh.castShadow = !mobile;
    parent.add(mesh);
    return mesh;
  };
  const tank = toon("#c1272d");
  const band = toon("#2456a6");
  const painted = new THREE.MeshToonMaterial({ vertexColors: true });
  disposables.push(painted);
  const back = -0.292;
  const onBody = new THREE.Group();
  const onArm = new THREE.Group();
  rig.body.add(onBody);
  rig.armR.add(onArm);
  // Botella de hombros redondos con su etiqueta, igual que la de Momo.
  piece(onBody, spin([[0, -0.15], [0.076, -0.15], [0.09, -0.136], [0.092, -0.08], [0.092, 0.08], [0.086, 0.12], [0.064, 0.152], [0.032, 0.17], [0, 0.172]], 24), tank, 0, 0.35, back, 0.1);
  piece(onBody, new THREE.CylinderGeometry(0.0945, 0.0945, 0.1, 24, 1, true), band, 0, 0.355, back, 0.1);
  const kit = new Kit();
  const lay = (g: THREE.BufferGeometry, color: string) => { kit.push(g, color, new THREE.Matrix4().compose(new THREE.Vector3(0, 0.35, back), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, 0, 0)), new THREE.Vector3(1, 1, 1))); g.dispose(); };
  lay(spin([[0, -0.166], [0.08, -0.166], [0.086, -0.158], [0.084, -0.142], [0, -0.142]], 22), "#2c2b29");
  lay(spin([[0.03, 0.166], [0.036, 0.172], [0.034, 0.2], [0.022, 0.212], [0, 0.212]], 16), "#d8b25a");
  // Palanca, manómetro y pasador.
  kit.add(geo.box, "#2c2b29", [0, 0.582, back - 0.03], [0.026, 0.014, 0.105], [0.32, 0, 0]);
  kit.add(geo.box, "#d8b25a", [0, 0.56, back - 0.03], [0.022, 0.012, 0.09], [0.02, 0, 0]);
  kit.add(geo.cylinder, "#e6edef", [0.036, 0.545, back + 0.004], [0.02, 0.014, 0.02], [0, 0, Math.PI / 2]);
  kit.add(geo.cylinder, "#57a55f", [0.045, 0.545, back + 0.004], [0.012, 0.004, 0.012], [0, 0, Math.PI / 2]);
  // Arnés de cincha con hebillas y manguera.
  const tube = (points: Array<[number, number, number]>, radius: number, color: string, segments = 24) => {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((at) => new THREE.Vector3(...at))), segments, radius, 6);
    kit.push(g, color); g.dispose();
  };
  for (const sx of [-1, 1]) {
    tube([[0.09, 0.2, -0.24], [0.115, 0.33, -0.215], [0.115, 0.45, -0.12], [0.108, 0.478, 0.01], [0.112, 0.44, 0.13], [0.128, 0.36, 0.198], [0.168, 0.26, 0.17], [0.215, 0.2, 0.06], [0.2, 0.18, -0.1], [0.1, 0.2, -0.235]].map(([x, y, z]): [number, number, number] => [sx * x, y, z]), 0.0105, "#3a3632", 34);
    kit.add(geo.box, "#d8b25a", [sx * 0.129, 0.36, 0.205], [0.034, 0.026, 0.012], [-0.3, sx * 0.55, 0]);
  }
  tube([[0.02, 0.548, back - 0.02], [0.13, 0.6, -0.22], [0.24, 0.52, -0.08], [0.235, 0.43, 0.02]], 0.018, "#2c2b29", 16);
  const rigging = kit.bake();
  piece(onBody, rigging, painted, 0, 0, 0);
  if (bottle) piece(onBody, paintBottle(bottle, [0, 0.35, back]), painted, 0, 0, 0);
  // El brazo cuelga hacia -y: la lanza lo prolonga y apunta al frente al levantarlo.
  kit.add(geo.cylinder, "#2c2b29", [0, -0.25, 0], [0.021, 0.12, 0.021]);
  kit.add(geo.cylinder, "#c1272d", [0, -0.212, 0], [0.026, 0.05, 0.026]);
  kit.add(geo.cylinder, "#d8b25a", [0, -0.31, 0], [0.027, 0.016, 0.027]);
  const horn = spin([[0.022, -0.31], [0.026, -0.33], [0.037, -0.378], [0.031, -0.378], [0, -0.345]], 18);
  kit.push(horn, "#2c2b29"); horn.dispose();
  kit.add(geo.torus, "#d8b25a", [0, -0.377, 0], [0.034, 0.034, 0.03], [Math.PI / 2, 0, 0]);
  piece(onArm, kit.bake(), painted, 0, 0, 0);
  const nozzleTip = new THREE.Object3D();
  nozzleTip.position.set(0, -0.385, 0);
  rig.armR.add(nozzleTip);
  return {
    nozzleTip,
    show: (on: boolean) => { onBody.visible = onArm.visible = on; },
    setExtinguisher: (type: ExtinguisherType) => {
      tank.color.set(EXTINGUISHER_VISUALS[type].body);
      band.color.set(EXTINGUISHER_VISUALS[type].band);
    },
    dispose: () => disposables.forEach((item) => item.dispose()),
  };
}

function createCritterHero(mobile: boolean, id: HeroId, plain: RabbitLook, uniform?: RabbitCostume): HeroRig {
  const { suit, bottle } = dressed ?? { suit: null, bottle: null };
  const look: RabbitLook = suit ? { ...plain, outfit: suit.cut, cloth: suit.cloth, trim: suit.trim, head: HEADS[suit.hat], headColor: suit.hatColor, helmet: [suit.hatColor, suit.hatDark], gear: [...new Set([...plain.gear.filter((g) => g === "glasses" || g === "freckles" || g === "teeth"), ...suit.gear ?? []])] } : plain;
  const costume = suit ? suit.hat === "casco" ? "overol" : undefined : uniform;
  const rig = createRabbit(mobile, { look, costume });
  const kit = equipFirefighter(rig, mobile, bottle);
  // Solo el protagonista lleva contorno, igual que Momo.
  const outline = createOutline();
  const solid: THREE.Mesh[] = [];
  rig.body.traverse((object) => { if (object instanceof THREE.Mesh && object !== rig.mouth && object !== rig.face.mesh && object !== rig.fine && object.parent !== rig.eyes) solid.push(object); });
  solid.push(rig.footL as THREE.Mesh, rig.footR as THREE.Mesh);
  for (const mesh of solid) mesh.add(new THREE.Mesh(mesh.geometry, outline));

  const hand = new THREE.Object3D();
  hand.position.set(0, -0.26, 0);
  hand.userData.held = true;
  rig.armL.add(hand);
  const lips = new THREE.Object3D();
  lips.position.copy(rig.mouth.position);
  rig.mouth.parent!.add(lips);
  const back = new THREE.Object3D();
  back.position.set(0, 0.38, -0.32);
  rig.body.add(back);

  const markerGeo = new THREE.RingGeometry(0.4, 0.47, 36);
  const markerMat = new THREE.MeshBasicMaterial({ color: "#fff1cf", transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
  const marker = new THREE.Mesh(markerGeo, markerMat);
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.03;
  marker.renderOrder = 3;
  rig.root.add(marker);
  rig.root.scale.setScalar(HERO_SCALE);
  return {
    id,
    root: rig.root,
    body: rig.body,
    head: rig.head,
    arm: rig.armR,
    nozzleTip: kit.nozzleTip,
    armL: rig.armL,
    hand,
    back,
    lips,
    paws: [new THREE.Vector3(0, -0.185, 0.01), new THREE.Vector3(0, -0.185, 0.01)],
    gear: kit.show,
    bones: rig.tail,
    loose: false, footL: rig.footL, footR: rig.footR,
    marker,
    setExtinguisher: kit.setExtinguisher,
    animate: (pose, t, dt) => {
      const action: CritterAction | undefined = pose.eating ? "eat" : pose.spraying ? "spray" : pose.cheer ? "cheer"
        : pose.heat || pose.blocked ? "heat" : pose.sit ? "sit" : pose.dancing ? "dance" : undefined;
      animateRabbit(rig, "walk", false, pose.speed * 3.9, t, dt, action);
      if (pose.asleep) rig.eyes.scale.y = 0.08;
      markerMat.opacity = 0.35 + Math.sin(t * 3) * 0.12;
      marker.scale.setScalar(1 + Math.sin(t * 3) * 0.04);
    },
    dispose: () => {
      rig.dispose();
      kit.dispose();
      outline.dispose();
      markerGeo.dispose();
      markerMat.dispose();
    },
  };
}

/** Lo que lleva puesto quien se está construyendo ahora. */
let dressed: Dress | null = null;
/** Con la ropa del armario; con `null`, tal cual es (retratos del menú). */
export function createHero(mobile: boolean, id: HeroId, dress: Dress | null = wardrobe.dress, look?: RabbitLook | null): HeroRig {
  dressed = dress;
  try {
    const rig = look ? createCritterHero(mobile, id, look) : makeHero(mobile, id), shape = !look && dress?.suit ? suitFlair(dress.suit) : null;
    if (!shape) return rig;
    const paint = new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide }), flair = new THREE.Mesh(shape, paint);
    flair.castShadow = !mobile;
    rig.body.add(flair);
    return { ...rig, dispose: () => { rig.dispose(); shape.dispose(); paint.dispose(); } };
  } finally { dressed = null; }
}
function makeHero(mobile: boolean, id: HeroId): HeroRig {
  if (id === "fox-clasico") return createCritterHero(mobile, id, { ...FOX_LOOKS.nickolai, ...CLASSIC.fox }, "overol");
  if (id === "scientist-clasico") return createCritterHero(mobile, id, { ...CREW_LOOKS.cientifico, ...CLASSIC.scientist });
  if (id === "flora-clasico") return createCritterHero(mobile, id, { ...FLORA_LOOK, ...CLASSIC.flora });
  if (id === "canela-clasico") return createCritterHero(mobile, id, { ...FUTURE_CAST.find((c) => c.id === "gata-chef")!.look, ...CLASSIC.canela }, "cocinero");
  if (id === "totora-clasico") return createCritterHero(mobile, id, { ...TOTORA_LOOK, ...CLASSIC.totora });
  if (id === "pepino-clasico") return createCritterHero(mobile, id, { ...PEPINO_LOOK, ...CLASSIC.pepino });
  if (id === "tronco-clasico") return createCritterHero(mobile, id, { ...FUTURE_CAST.find((c) => c.id === "castor-sistemas")!.look, ...CLASSIC.tronco });
  if (id === "scientist") return createCritterHero(mobile, id, CREW_LOOKS.cientifico);
  if (id === "scientist-fire") return createCritterHero(mobile, id, { ...CREW_LOOKS.cientifico, outfit: "turnout", cloth: "#c9483a", trim: "#f5d25a", gear: ["glasses"] }, "overol");
  if (id === "fox") return createCritterHero(mobile, id, FOX_LOOKS.nickolai, "overol");
  if (id === "fox-casual") return createCritterHero(mobile, id, FOX_LOOKS.nickolaiPaseo);
  if (id === "buu") return createCritterHero(mobile, id, BUU_SHEET);
  if (id === "buu-plumas") return createCritterHero(mobile, id, BUU_LOOK);
  if (id === "chispita") return createCritterHero(mobile, id, FUTURE_CAST.find((c) => c.id === "perra-gasolinera")!.look);
  if (id === "chispita-campo") return createCritterHero(mobile, id, { ...FUTURE_CAST.find((c) => c.id === "perra-gasolinera")!.look, outfit: "overalls", cloth: "#3f8f86", trim: "#f2d25a", head: "straw", headColor: "#e2b75e", gear: ["satchel"] });
  if (id === "totora") return createCritterHero(mobile, id, TOTORA_LOOK);
  if (id === "canela") return createCritterHero(mobile, id, FUTURE_CAST.find((c) => c.id === "gata-chef")!.look, "cocinero");
  if (id === "canela-huerto") return createCritterHero(mobile, id, { ...FUTURE_CAST.find((c) => c.id === "gata-chef")!.look, outfit: "overalls", cloth: "#5f9a5c", trim: "#f7e3a0", head: "straw", headColor: "#e2b75e", gear: ["satchel"] });
  if (id === "pepino") return createCritterHero(mobile, id, PEPINO_LOOK);
  if (id === "tronco-campo") return createCritterHero(mobile, id, { ...FUTURE_CAST.find((c) => c.id === "castor-sistemas")!.look, outfit: "vest", cloth: "#3fae8c", trim: "#fff3dc", head: "explorer", headColor: "#d9c08a", gear: ["satchel", "glasses"] });
  if (id === "merken") return createCritterHero(mobile, id, MERKEN_LOOK);
  if (id === "jote") return createCritterHero(mobile, id, JOTE_LOOK);
  if (id === "pehuen") return createCritterHero(mobile, id, PEHUEN_LOOK);
  if (id === "nevada") return createCritterHero(mobile, id, NEVADA_LOOK);
  if (id === "marejada") return createCritterHero(mobile, id, MAREJADA_LOOK);
  if (id === "nebula") return createCritterHero(mobile, id, NEBULA_LOOK);
  if (id === "cometa") return createCritterHero(mobile, id, COMETA_LOOK);
  if (id === "felipe") return createCritterHero(mobile, id, FELIPE.look);
  if (id === "felipe-taller") return createCritterHero(mobile, id, { ...FELIPE.look, outfit: "jumpsuit", cloth: "#c9573f", trim: "#f0c419", gear: ["badge"], head: "cap", headColor: "#3f4a5a" });
  if (id === "copihue") return createCritterHero(mobile, id, DOWNTOWN_HOST.look);
  if (id === "bidon") return createCritterHero(mobile, id, FUTURE_CAST.find((c) => c.id === "perro-gasolinera")!.look);
  if (id === "anya") return createCritterHero(mobile, id, FOX_LOOKS.anya);
  if (id === "rauli") return createCritterHero(mobile, id, DOWNTOWN_FOLK.find((f) => f.name === "Capitana Raulí")!.look, "overol");
  if (id === "chispin") return createCritterHero(mobile, id, CHISPIN_LOOK);
  if (id === "tronco") return createCritterHero(mobile, id, FUTURE_CAST.find((c) => c.id === "castor-sistemas")!.look);
  if (id === "flora") return createCritterHero(mobile, id, FLORA_LOOK);
  if (id === "flora-garden") return createCritterHero(mobile, id, FLORA_GARDEN);
  if (id === "buu-floral") return createCritterHero(mobile, id, BUU_FLORAL);
  const rig = createRat(mobile, id, dressed);
  rig.root.scale.setScalar(HERO_SCALE);
  return { ...rig, id, loose: true, animate: (pose, t, dt) => animateRat(rig, pose, t, dt) };
}

import { box, dot, flame, type Pen, pine, text } from "./base";
import type { Ask } from "./puzzle";

/** Charlas con diapositivas. Cada semana toca una en la Compañía 19 y otra en la 33. */
export interface Talk { id: string; title: string; by: string; color: string; slides: ReadonlyArray<{ title: string; body: string; art?: (c: Pen) => void }>; asks: readonly Ask[] }
const row = (_c: Pen, draw: (x: number, k: number) => void, n = 4) => { for (let k = 0; k < n; k++) draw(240 + (k - (n - 1) / 2) * 76, k); };
export const TALKS: readonly Talk[] = [
  { id: "equipo", title: "De pies a cabeza", by: "Capitana Raulí", color: "#f3ddd0", slides: [
    { title: "El equipo va completo o no va", body: "Casco, guantes, chaqueta y botas. Cada pieza cuida una parte de ti.", art: (c) => row(c, (x, k) => { const y = 190; if (k === 0) { c.fillStyle = "#f0a52a"; c.beginPath(); c.arc(x, y, 24, Math.PI, 0); c.fill(); box(c, x - 30, y - 3, 60, 8, "#d9831c", 4); } else if (k === 1) { box(c, x - 14, y - 12, 28, 30, "#6f8a4a", 8); box(c, x + 10, y - 4, 12, 8, "#6f8a4a", 4); } else if (k === 2) { box(c, x - 22, y - 26, 44, 48, "#2f3a4f", 8); box(c, x - 22, y - 4, 44, 7, "#f2d43f", 0); } else { box(c, x - 14, y - 26, 22, 44, "#33343a", 5); box(c, x - 14, y + 8, 38, 13, "#33343a", 6); } }) },
    { title: "Zapatos de seguridad", body: "Punta dura y suela que no resbala. Las zapatillas se quedan en el casillero." },
    { title: "Arnés: antes de subir", body: "Se revisa costura por costura y se engancha a un punto firme, más arriba de tu cabeza." },
  ], asks: [
    { q: "¿Cuándo se revisa el arnés?", right: "Antes de cada uso", wrong: ["Una vez al año", "Si se cae alguien", "Nunca"], note: "Antes de cada uso: una costura rota no avisa." },
    { q: "¿Qué protege la punta del pie?", right: "Zapato con puntera", wrong: ["Calcetín grueso", "Zapatilla", "Sandalia"], note: "La puntera aguanta el golpe que tu pie no." },
    { q: "Un guante tiene un agujero. ¿Qué haces?", right: "Lo cambio", wrong: ["Le pongo cinta", "Uso solo el otro", "Sigo igual"], note: "Un guante roto protege tanto como ninguno." },
    { q: "¿Dónde se engancha el arnés?", right: "Punto firme y alto", wrong: ["Una silla", "La baranda floja", "El cinturón"], note: "Arriba y firme: si resbalas, casi no caes." },
  ] },
  { id: "extintor", title: "Cuatro pasos y una salida", by: "Conejo Instructor", color: "#f7e3b0", slides: [
    { title: "Primero, avisa", body: "Da la alarma y mira tu salida. El extintor es para fuegos pequeños." },
    { title: "Tira, apunta, aprieta, barre", body: "Saca el seguro, apunta a la base, aprieta y mueve de lado a lado.", art: (c) => row(c, (x, k) => { box(c, x - 26, 160, 52, 52, ["#e8745a", "#f2c14e", "#6fae5c", "#5fa3cf"][k], 14); text(c, String(k + 1), x, 187, 26, "#fff8e8"); }) },
    { title: "Cada fuego, su letra", body: "A madera y papel. B líquidos. C con corriente. D metales. K grasas de cocina." },
  ], asks: [
    { q: "¿Adónde se apunta?", right: "A la base del fuego", wrong: ["A la punta de la llama", "Al humo", "Al techo"], note: "La base es lo que arde. Sin ella, la llama se acaba." },
    { q: "Arde el aceite de una sartén…", right: "Tapa y corta el gas", wrong: ["Agua fría", "La llevo afuera", "La soplo"], note: "¡Agua jamás! El aceite salta y el fuego crece." },
    { q: "¿Fuego en un enchufe?", right: "Cortar la corriente y CO₂", wrong: ["Un balde de agua", "Espuma", "Una toalla mojada"], note: "Sin corriente deja de ser un fuego eléctrico." },
    { q: "El fuego ya es más alto que tú", right: "Salgo y cierro la puerta", wrong: ["Uso dos extintores", "Espero adentro", "Abro ventanas"], note: "Si creció, ya no es tarea de un extintor. Se sale." },
  ] },
  { id: "bosque", title: "Un bosque se cuida antes", by: "Nickolai", color: "#dfe8c8", slides: [
    { title: "Casi siempre fuimos nosotros", body: "La mayoría de los incendios forestales empieza por descuido o intención humana.", art: (c) => { for (const x of [120, 170, 310, 360]) pine(c, x, 222, 56); flame(c, 240, 196, 24); } },
    { title: "Cortafuegos", body: "Una franja sin pasto seco detiene las llamas y deja pasar a las brigadas." },
    { title: "Volver a plantar", body: "Árboles nativos, en otoño o invierno, y agua el primer verano. Plantar es prometer." },
  ], asks: [
    { q: "¿Para qué sirve un cortafuegos?", right: "Frena el avance del fuego", wrong: ["Para acampar", "Da sombra", "Riega el bosque"], note: "Sin combustible en el suelo, el fuego no cruza." },
    { q: "¿Cuándo se planta en Chile central?", right: "Otoño e invierno", wrong: ["Pleno verano", "Da igual", "Solo de noche"], note: "Con las lluvias, la raíz se afirma antes del calor." },
    { q: "Terminó tu fogata permitida", right: "Agua, revolver y tocar frío", wrong: ["Tapar con hojas", "Dejarla morir", "Soplarla"], note: "Si quema al tacto, todavía está viva." },
    { q: "Ves humo en el cerro", right: "Llamo al 130", wrong: ["Subo una foto", "Voy a mirar", "Espero"], note: "130 es CONAF: incendios forestales. Bomberos es el 132." },
  ] },
  { id: "agua", title: "El río también es vecino", by: "Capitán Arrayán", color: "#cfe3e8", slides: [
    { title: "Todo desagüe llega a un río", body: "Aceite, pintura y remedios no van al lavaplatos. Se juntan y se llevan al punto limpio.", art: (c) => { box(c, 60, 186, 360, 34, "#5fa3cf", 14); for (const x of [120, 220, 320]) { dot(c, x, 202, 13, "#f0906a", 0.6); dot(c, x - 13, 202, 7, "#f0906a"); } } },
    { title: "Los humedales son esponjas", body: "Guardan agua en invierno, la sueltan en verano y evitan inundaciones. No son basurales." },
    { title: "Construir con cuidado", body: "Si se tapa una quebrada, el agua busca su camino de siempre. Y pasa por la casa." },
  ], asks: [
    { q: "¿Qué hago con el aceite usado?", right: "Botella y punto limpio", wrong: ["Al lavaplatos", "A la tierra", "Al río"], note: "Un litro ensucia miles de litros de agua." },
    { q: "¿Para qué sirve un humedal?", right: "Absorbe crecidas", wrong: ["Para rellenarlo", "Para nada", "Estacionamiento"], note: "Es la esponja de la ciudad. Y la casa de muchas aves." },
    { q: "Construir dentro de una quebrada…", right: "Es peligroso", wrong: ["Es más barato y ya", "No pasa nada", "Da mejor vista"], note: "El agua vuelve por donde siempre pasó." },
    { q: "Cae una lluvia muy fuerte", right: "Me alejo de los cauces", wrong: ["Cruzo rápido", "Miro desde el puente", "Me baño"], note: "Medio metro de agua corriendo arrastra un auto." },
  ] },
  { id: "malas", title: "Cómo no se hace", by: "Relaciones Públicas de Nube Oscura", color: "#d3d9e8", slides: [
    { title: "«Aquí no pasa nada»", body: "Salida con candado, extintor vencido y cajas en el pasillo. ¿Cuántos errores ves?", art: (c) => { box(c, 120, 146, 56, 82, "#8a8594", 4); box(c, 138, 184, 20, 18, "#f2c14e", 4); box(c, 226, 166, 24, 62, "#b0635a", 8); for (const [x, y] of [[300, 200], [334, 200], [317, 172]]) box(c, x, y, 32, 28, "#c98a55", 3); } },
    { title: "«Regar cuesta caro»", body: "Talaron la ladera para una bodega. Ese invierno, el barro llegó a la calle." },
    { title: "«El informe, mañana»", body: "Avisaron del olor a gas tres veces. Nadie anotó nada. Anotar salva." },
  ], asks: [
    { q: "Una salida de emergencia…", right: "Siempre abierta y libre", wrong: ["Con candado", "Para guardar cajas", "Solo para jefes"], note: "Se abre desde dentro, sin llave y sin pensar." },
    { q: "¿Qué sujetaba la ladera?", right: "Las raíces", wrong: ["La bodega", "El viento", "La cerca"], note: "Sin raíces, la lluvia se lleva la tierra." },
    { q: "Hueles gas. ¿Primero?", right: "Ventilar y cerrar la llave", wrong: ["Prender la luz", "Buscar con un fósforo", "Anotarlo mañana"], note: "Ni luces ni teléfonos: una chispa basta." },
    { q: "El extintor venció", right: "Se recarga ya", wrong: ["Se pinta", "Se esconde", "Se usa igual"], note: "Mantención cada año, y la aguja en verde." },
  ] },
  { id: "evacuar", title: "Todos a la zona segura", by: "Capitán Arrayán", color: "#d6e8dc", slides: [
    { title: "Sin correr, sin gritar, sin volver", body: "Las cosas se reponen. Tú no.", art: (c) => { box(c, 140, 158, 200, 66, "#5f9a4c", 12); text(c, "SALIDA →", 240, 192, 30, "#fff8e8"); } },
    { title: "Si hay humo, agáchate", body: "El aire bueno queda abajo. Toca la puerta con el dorso: si quema, no abras." },
    { title: "Terremoto y mar", body: "Si cuesta mantenerse de pie cerca de la costa, sube a la zona alta sin esperar la alarma." },
  ], asks: [
    { q: "En un incendio, el ascensor…", right: "No se usa", wrong: ["Es más rápido", "Solo de bajada", "De a uno"], note: "Se puede detener justo donde hay fuego. Escalera siempre." },
    { q: "Pasillo con humo", right: "Avanzo agachado", wrong: ["Corro de pie", "Respiro hondo", "Espero"], note: "Cerca del suelo hay aire y se ve mejor." },
    { q: "La puerta está caliente", right: "Busco otra salida", wrong: ["La abro rápido", "La mojo", "La pateo"], note: "Al otro lado hay fuego. Otra salida, o a la ventana." },
    { q: "Temblor fuerte en la playa", right: "Subo a la zona alta", wrong: ["Miro el mar", "Junto mis cosas", "Entro al agua"], note: "El mar puede venir en minutos. Primero arriba, después preguntas." },
  ] },
];
/** Número de semana, contado desde un lunes. */
export const weekOf = (day: number) => Math.floor((day + 3) / 7);
export const today = (now = new Date()) => Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
export const talkOfWeek = (place: "19" | "33" | "nube", day = today()): Talk => {
  if (place === "nube") return TALKS[4];
  const good = TALKS.filter((t) => t.id !== "malas" && (place === "33") === ["agua", "evacuar"].includes(t.id));
  return good[((weekOf(day) % good.length) + good.length) % good.length];
};

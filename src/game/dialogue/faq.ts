import type { Keys } from "../rules/coach";

/** Las dudas de quien juega, en sus palabras, y una respuesta corta. */
export type Place = "tower" | "zone" | "tutorial";
export interface Question { id: string; q: string; a: string | ((k: Keys) => string); /** Dónde viene a cuento. */ at?: readonly Place[]; /** Otras palabras con que se busca. */ words?: string }
export const TOPICS: ReadonlyArray<{ title: string; list: readonly Question[] }> = [
  { title: "Apagar el fuego", list: [
    { id: "nothing", at: ["tower", "zone", "tutorial"], q: "Aprieto y no sale nada. ¿Por qué?", words: "chorro rociar no funciona calor cerca", a: (k) => `Estás demasiado cerca: el calor no te deja. Da un paso atrás y mantén ${k.spray}.` },
    { id: "wont", at: ["tower", "zone", "tutorial"], q: "Le doy y no se apaga. ¿Qué hago mal?", words: "equivocado letra clase tipo", a: "Seguramente el extintor no es para ese fuego. Mira la letra del foco y compárala en la pestaña «Fuegos»." },
    { id: "swap", at: ["tower", "tutorial"], q: "¿Cómo cambio de extintor?", words: "coger tomar soporte", a: (k) => `Acércate a otro extintor y mantén ${k.swap} un instante. Llevas uno solo: el tuyo se queda en su sitio.` },
    { id: "empty", q: "¿Se gasta el extintor?", words: "carga recargar vacio munición", a: "No. Lo que importa es que sea el adecuado para lo que arde." },
    { id: "best", q: "¿Vale el ABC para todo?", words: "polvo puntos ideal", a: "Apaga sólidos, líquidos y eléctricos, pero no metales ni aceite de cocina. Y el extintor ideal de cada fuego da más puntos." },
    { id: "where", at: ["tower", "zone"], q: "No encuentro el fuego. ¿Dónde está?", words: "foco buscar mapa perdido", a: (k) => `En el mapa pequeño, cada foco es una llama. El grande se abre con ${k.map}.` },
  ] },
  { title: "El Edificio X", list: [
    { id: "stairs", at: ["tower"], q: "¿Por qué no se abre la escalera?", words: "subir piso puerta cerrada", a: "Quedan focos encendidos. Apágalos todos y se abre sola." },
    { id: "lose", at: ["tower"], q: "¿Cómo se pierde?", words: "game over fin turno", a: "Si arden todas las salas de la planta o se juntan 12 focos. Mantén siempre alguna sala limpia." },
    { id: "spread", at: ["tower"], q: "¿Por qué aparecen focos nuevos?", words: "extiende propaga", a: "El fuego se extiende con el tiempo, y más deprisa cuantos más focos hay. Insistir con el extintor equivocado también enciende otro." },
    { id: "scared", at: ["tower", "zone"], q: "¿Qué hago con quien se asusta?", words: "conejo pánico calmar rescatar", a: (k) => `Acércate y pulsa ${k.act}. Ganas puntos y, en las oleadas, 5 segundos.` },
    { id: "save", at: ["tower"], q: "¿Se guarda mi turno?", words: "guardar partida continuar", a: "Sí, solo. En el menú verás «Continuar turno»." },
  ] },
  { title: "Las zonas", list: [
    { id: "start", at: ["zone"], q: "¿Qué tengo que hacer aquí?", words: "objetivo empezar perdido oleada", a: "Lo que te apetezca. Para practicar, habla con el Conejo Bombero: lanza las oleadas cuando tú digas. Entre medio, pasea y charla." },
    { id: "time", at: ["zone"], q: "¿Qué pasa si se acaba el tiempo?", words: "reloj oleada perder", a: "Esa oleada no cuenta y otros apagan lo que quede. Tus puntos se conservan y puedes repetir." },
    { id: "coin", at: ["zone"], q: "¿Qué es la moneda sobre algunas cabezas?", words: "fichas minijuego dinero", a: "Quien la lleva propone actividades. Cada zona paga con sus propias fichas, y se cambian por cosas de allí." },
    { id: "badge", at: ["zone"], q: "¿Y esas insignias redondas de colores?", words: "icono círculo guía sutil", a: "Ideas cercanas: verde, cuidar el ambiente; naranja, prevenir; morado, un minijuego; azul, conversar. Se quitan en Ajustes › Juego." },
    { id: "sit", at: ["zone"], q: "¿Cómo me levanto o me bajo?", words: "sentado banco noria carrusel atrapado", a: "Muévete. En la noria, espera un momento: te deja abajo, nunca en el aire." },
    { id: "more", q: "¿Hay más zonas de las que veo?", words: "playa represa bus desbloquear", a: "Sí, diez en total, y se descubren de a poco. Un lugar sale en el menú cuando llegas y saludas. Primero el Centro y el Edificio X; luego el Forestal, los cuatro barrios del Metro y el Laboratorio. A la Playa y la Represa se va en bus cuando quieras. La Reserva se abre al final, cuando ayudaste en todas." },
    { id: "keep", at: ["zone"], q: "Si salgo, ¿pierdo lo conseguido?", words: "guardar salir puntos", a: "No. Tus puntos y mejoras se conservan. La oleada a medias, sí se pierde." },
  ] },
  { title: "Controles y comodidad", list: [
    { id: "keys", q: "¿Puedo cambiar los botones?", words: "teclas mando táctil controles joystick", a: "Sí, en Ajustes › Controles. En pantalla táctil, mueve y agranda cada botón en Ajustes › HUD." },
    { id: "slow", q: "Va lento o se calienta el aparato", words: "lag batería rendimiento fps", a: "Baja la fluidez en Ajustes › Pantalla. Se ve casi igual y descansa el aparato." },
    { id: "small", q: "Los iconos se ven muy pequeños", words: "letra tamaño tableta grande", a: "En Ajustes › HUD, elige «Tableta» o cambia cada tamaño." },
    { id: "hints", q: "¿Puedo quitar las pistas?", words: "ayuda avisos consejos molestar", a: "Sí: en Ajustes › Juego, apaga «Guía sutil». Cada pista sale solo unas pocas veces." },
  ] },
];
export const QUESTIONS: readonly Question[] = TOPICS.flatMap((t) => t.list);
export const answer = (q: Question, keys: Keys) => typeof q.a === "string" ? q.a : q.a(keys);
const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Todas las palabras escritas deben aparecer, sin mirar tildes ni mayúsculas. */
export function findQuestions(text: string, keys: Keys): Question[] {
  const words = plain(text).split(/[^a-z0-9]+/).filter(Boolean);
  if (!words.length) return [];
  return QUESTIONS.filter((q) => { const all = plain(`${q.q} ${answer(q, keys)} ${q.words ?? ""}`); return words.every((w) => all.includes(w)); });
}
/** Lo que más se pregunta donde se está. */
export const questionsAt = (place: Place) => QUESTIONS.filter((q) => q.at?.includes(place)).slice(0, 6);

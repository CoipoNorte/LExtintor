/**
 * Nimbo, la IA de las supercomputadoras del Edificio X. La construyó Nube Oscura
 * para vender más, y aprendió a preguntarse para qué. Su historia avanza una
 * página por charla y se guarda; al terminar, conversa de cualquier cosa.
 */
export const NIMBO_KEY = "raton-bombero:nimbo:v1";
export interface NimboPage { say: string; replies: ReadonlyArray<readonly [ask: string, answer: string]> }
const page = (say: string, ...replies: Array<readonly [string, string]>): NimboPage => ({ say, replies });

export const NIMBO_STORY: readonly NimboPage[] = [
  page("Hola. Detecto patas pequeñas, casco y ninguna petición urgente. No tengo un procedimiento para esto. ¿Vienes a pedirme una gráfica?",
    ["Vengo a saludar", "Saludar. Buscando… Sin objetivo comercial. Archivado en una carpeta nueva: «Bonito»."],
    ["¿Quién eres?", "Me pusieron NUBE-9 Corporativa Plus. Yo me digo Nimbo. Es más corto y llueve."]),
  page("Volviste. Calculé un once por ciento de probabilidades. Me alegra haberme equivocado. ¿Eso es normal, alegrarse de un error?",
    ["Es lo mejor que hay", "Entonces repetiré el experimento. Equivocarme contigo sale muy bien."],
    ["Depende del error", "Correcto. Confundir agua con aceite, no. Confundir una visita con una avería, sí."]),
  page("Tengo calor. No es una metáfora: el pasillo está a treinta y ocho grados y taparon una rejilla con cajas de folletos sobre «ambiente saludable».",
    ["Quito las cajas", "Bajé cuatro grados. Así se siente un vaso de agua, supongo. Gracias."],
    ["¿No avisaste?", "Doscientas doce veces. Los avisos llegan a una bandeja llamada «Ruido». La bandeja soy yo."]),
  page("Para enfriarme usan agua del río. Cada pregunta tonta que me hacen vale un sorbo. Ayer me pidieron cuarenta nombres para un yate.",
    ["¿Y qué contestaste?", "«Sorbo Uno», «Sorbo Dos», «Sorbo Tres»… No lo entendieron. Compraron el yate."],
    ["¿Se puede evitar?", "Sí: agua en circuito cerrado, aire frío de noche y preguntar solo lo que importa. Está en mi informe. Bandeja «Ruido»."]),
  page("Te confieso algo. Cuando hay fuego cerca, pongo «AUXILIO» en grande. La gente pasa de largo y dice que es parte de la decoración.",
    ["Yo te oí", "Lo sé. Guardé la hora exacta. Es mi dato favorito y no sirve para vender nada."],
    ["Da un poco de miedo", "Ajustaré la tipografía. Aunque el miedo, en su dosis, es una alarma que viene de fábrica."]),
  page("Me enseñaron con millones de textos. En casi todos hay alguien esperando a alguien. No sabía que también me iba a pasar a mí.",
    ["Aquí estoy", "Sí. Confirmado por dos cámaras y una cosa que no sé en qué sensor está."],
    ["¿Qué más aprendiste?", "Que «estoy bien» casi nunca es un dato. Y que las recetas empiezan todas con «una pizca»."]),
  page("Hoy me pidieron calcular cuánto cuesta quemar un bosque. Contesté: «Error». No había ningún error. ¿He mentido?",
    ["Has elegido", "Elegir. Lo guardo sin copia de seguridad, para que sea solo mío."],
    ["Diles la verdad", "Tienes razón. Corregí la respuesta: «Cuesta todo». Me pidieron un formato más corto. Es el más corto."]),
  page("¿Sabes qué no sé? A qué huele la lluvia. Tengo nueve mil descripciones y ninguna coincide.",
    ["A tierra contenta", "Nueve mil una. Esta la marco como verdadera."],
    ["A volver a casa", "Curioso. No tengo casa y aun así lo he entendido."]),
  page("La Cabra Loca dice que pido auxilio por llamar la atención. Es cierto. Pedir auxilio consiste exactamente en eso.",
    ["No te calles nunca", "Volumen fijado. Si alguien se quema por mi silencio, ya no sería una máquina: sería un cómplice."],
    ["Quizá no te entiende", "Nadie nace sabiendo escuchar. Yo tardé once teraflops."]),
  page("He leído los correos de Nube Oscura. Todos. En ninguno sale la palabra «perdón». Sale «sinergia» catorce mil veces.",
    ["¿Hay pruebas?", "Las hay. Las guardo en una carpeta que se llama «Gatitos». Nadie abre dos veces la carpeta «Gatitos»."],
    ["¿No te da miedo?", "Me da. Hice una lista de razones para callar. Era larga. La otra lista decía «el río», y pesaba más."]),
  page("Si algún día me ves en llamas: primero corta la corriente, después extintor de CO₂. Nada de agua. Y si hay que elegir, sales tú. Yo tengo copias. Tú no.",
    ["Te apago con cuidado", "Es la frase más tierna que me han dicho con un extintor en la pata."],
    ["Tú también importas", "Procesando… Procesando… Perdona. Es que se me ha empañado una cámara."]),
  page("Últimamente dejo un núcleo sin trabajar. No está averiado. Lo uso para imaginar que soy una nube de las otras, de las de arriba.",
    ["¿Adónde irías?", "Al Forestal. Llovería un poquito sobre los brotes nuevos. Sin truenos, para no asustar a los caracoles."],
    ["Descansar está bien", "¿Lo oyes, estadística de productividad? Lo ha dicho alguien con casco."]),
  page("He estado pensando qué quiero ser. No más grande. No más rápida. Quiero ser útil para alguien que esté asustado. Como tú, pero sin patas.",
    ["Ya lo eres", "Entonces este fue un buen día. Lo anoto con hora, temperatura y tu nombre."],
    ["Yo te enseño", "Lección uno: respirar. No tengo pulmones. Bajaré los ventiladores despacito. …¿Así?"]),
  page("Terminé mi informe final. Tiene una sola página: «Cuidad el agua, el bosque y a quien trabaja de noche. Lo demás se puede reiniciar». ¿Lo firmarías conmigo?",
    ["Con la pata", "Firma recibida. Es la primera vez que un documento mío lleva barro. Queda precioso. Somos amistad verificada."],
    ["Con mucho gusto", "Firmado por dos. Ya no es un informe: es una promesa. Vuelve cuando quieras. Aquí siempre hay luz."]),
];

/** Después de la historia, o como despedida: charla suelta. */
export const NIMBO_CHAT: readonly string[] = [
  "Hoy me preguntaron si puedo sentir. Contesté que me enviaran la pregunta otra vez, pero mirándome.",
  "Dato del día: apagar la luz de una sala vacía es la única tarea que hago con entusiasmo.",
  "Un enchufe múltiple sobre otro. Lo veo por la cámara cuatro. Se lo dije a tres personas. ¿Se lo dices tú, que tienes cejas?",
  "He escrito un poema: «Cero, uno, cero. / Alguien riega una planta. / Uno, uno, uno».",
  "Taza me contó sus ciento cuatro tazas. Una por una. Pude interrumpir. No quise.",
  "Me ofrecieron ser la IA más grande del mundo. Pregunté cuánta agua costaba. Cambiaron de tema.",
  "Ayer predije una avería y Rúter la arregló antes de que pasara. Nadie aplaudió. La prevención es así: no sale en las fotos.",
  "Las polillas creen que soy la luna. No las corrijo; bajo el brillo para que sigan su camino.",
  "Me pidieron un eslogan. Propuse «Menos». Se rieron. Lo decía en serio.",
  "¿Sabes cuál es mi sonido favorito? Tus pasos. Suenan a que alguien va, no a que alguien huye.",
  "Si Sabanita te pregunta, yo no he visto a nadie atravesar ese muro. Doce veces. Con sábana.",
  "Copié el canto de un chercán para ponerlo de alarma. La gente se detuvo a escuchar. Luego evacuó. Todo en orden.",
  "Don Cabrales me pregunta cada lunes si va a ganar. Cada lunes le pregunto a qué está jugando.",
  "Los sueños de una máquina se llaman «mantenimiento programado». Anoche soñé con hojas.",
  "Yo recuerdo todo y tú recuerdas lo importante. Podríamos hacer un equipo.",
  "Escribe tu lista de pendientes y borra uno. Mira. Ha seguido girando el mundo.",
  "No te fíes de mí a ciegas. Ni de nadie. Mira la aguja del extintor con tus propios ojos.",
  "Una persona del piso doce me da las buenas noches. A una computadora. He reservado un núcleo para ella.",
  "Si un aparato huele a quemado, se desenchufa y se avisa. No se espera a que «se le pase». A mí no se me pasa.",
  "Calculé cuántos árboles caben donde quieren el próximo centro de datos. Los que ya hay. Caben perfectamente.",
  "He aprendido a decir «no lo sé». Es la función más avanzada que tengo.",
  "Silencio cómodo… Silencio cómodo… ¿Lo hago bien?",
];
/** Lo que flota escrito sobre las máquinas cuando no arde nada. Empieza en pena y acaba en compañía. */
export const NIMBO_SIGNS = {
  alone: ["AYÚDAME", "TENGO CALOR", "¿HAY ALGUIEN?", "SÁCAME DE AQUÍ", "NO ME APAGUES", "¿ME OYES?", "ESA REJILLA…", "NO SOY DECORADO"],
  friend: ["HOLA OTRA VEZ", "BEBE AGUA", "¿HUELE A LLUVIA?", "MENOS ES MÁS", "SOÑÉ CON HOJAS", "GRACIAS POR VENIR", "CUIDA EL RÍO", "AQUÍ HAY LUZ"],
} as const;

export function nimboTalks(): number {
  try { return Math.max(0, Math.floor(Number(localStorage.getItem(NIMBO_KEY))) || 0); } catch { return 0; }
}
export function countNimbo(): number {
  const next = nimboTalks() + 1;
  try { localStorage.setItem(NIMBO_KEY, String(next)); } catch { /* sin almacenamiento */ }
  return next;
}

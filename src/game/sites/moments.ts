import type { Gesture } from "../actors/habits";
import type { ScenarioId } from "../world/scenarios";

/**
 * La jornada de cada zona, por turnos: suena algo, la gente cambia de ánimo y
 * comenta lo que toca. Da la vuelta entera cada pocos minutos.
 */
export interface Moment { name: string; call: string; gesture: Gesture; lines: readonly string[]; sound?: "bell" | "bowl" }
const m = (name: string, call: string, gesture: Gesture, ...lines: string[]): Moment => ({ name, call, gesture, lines });
export const MOMENTS: Partial<Record<ScenarioId, readonly Moment[]>> = {
  forest: [
    m("La hora de escuchar", "El bosque se queda callado un momento.", "listen", "Shhh. Un carpintero. De los que no cobran.", "¿Oyes eso? Nada. Qué maravilla.", "El arroyo dice algo. Creo que es «plic»."),
    m("Ronda de fogatas", "Hora de revisar las fogatas.", "warm", "La mía está fría. La toqué con el dorso.", "Agua, revolver, más agua. En ese orden.", "Fogata sola, fogata peligrosa."),
    m("La hora de la merienda", "Alguien abrió una olla. Todo el campamento lo sabe.", "taste", "¿Es sopa? Dime que es sopa.", "Traje pan. El pan trajo amigos.", "Las migas, a la bolsa. Los zorros ya comieron."),
  ],
  gasolinera: [
    m("Cambio de turno", "Suena la campanilla: cambio de turno.", "yawn", "Me voy. No, llego. ¿Qué hora es?", "El turno anterior dejó un charco y una nota: «suerte».", "Ocho horas y dos pies. Los dos se quejan."),
    m("Revisión de surtidores", "Toca revisar los surtidores.", "count", "Uno, bien. Dos, bien. Tres… tres está pensando.", "La manguera cuatro volvió a gotear. Dejé arena.", "Motor apagado y sin teléfono. Aunque sea un segundito."),
    m("La hora de Octano", "Suena la propaganda de Octano por el parlante.", "dance", "♪ ¡Oc-ta-no! ♪ Ay, se me pegó.", "Es jugo. Lo he dicho mil veces. Es jugo.", "Bailo, pero en desacuerdo."),
  ],
  cocina: [
    m("La hora punta", "¡Mesa llena! Empieza la hora punta.", "count", "Mesa seis, sin cebolla. Mesa siete, solo cebolla.", "Si cabe otra silla, cabe otro amigo. Pero no tapando la salida.", "Pedí hace rato. El olor ya me alimentó la mitad."),
    m("El aplauso", "Una llamarada en la cocina. La gente aplaude.", "laugh", "¡Qué espectáculo! ¿Es parte del menú?", "Perfectamente normal. Siempre hay humo entre el segundo y el postre.", "Yo no aplaudiría. Yo miraría dónde está la salida."),
    m("La sobremesa", "Llega la calma de la sobremesa.", "stretch", "Un tecito y me voy. Dije eso hace dos tés.", "El caldo sabía a llave. Pero a llave bien sazonada.", "El chef cocina precioso. Es el agua la que miente."),
  ],
  servidores: [
    m("Pausa de cuatro minutos", "Pausa autorizada: cuatro minutos.", "stretch", "Me quedan tres. Dos. Ya fue.", "Salí a ver una nube de verdad. Son mejores.", "¿Esto es el sol? Qué brillo sin ajustar."),
    m("Parpadeo", "Las luces de las máquinas parpadean todas a la vez.", "lookout", "Eso no fui yo. Creo.", "Si huele a plástico tibio, se avisa. No se termina el correo.", "Le pusieron otro ventilador. Al humo le encantó."),
    m("Riego suspendido", "Hoy no sale agua para los huertos: la usa el centro de datos.", "think", "La máquina toma más agua que mi calle.", "Mis tomates y un servidor comparten llave. Adivina quién gana.", "Con circuito cerrado alcanzaría para todos. Lo dice la alumna, no yo."),
  ],
  fundidora: [
    m("Sirena del descanso", "Suena la sirena: ¡descanso y helados!", "taste", "Lúcuma. No acepto discusión.", "El helado se derrite. El hierro también. Hoy gana el helado.", "Diez minutos. Me sobran nueve helados."),
    m("La colada", "Empieza la colada: caretas puestas y a mirar de lejos.", "lookout", "Naranjo bonito. Naranjo de lejos.", "Ni una gota de agua cerca del molde. Ni sudor, si puedes.", "Mi abuela decía que el hierro canta. Hoy desafina."),
    m("Turno de noche", "Entra el turno de noche.", "yawn", "Buenas noches. O días. Aquí adentro siempre es naranjo.", "Papas fritas a las tres: desayuno de campeones.", "Si te pesan los ojos, avisa. El horno no perdona pestañeos."),
  ],
  centro: [
    m("Campana del mediodía", "Dan las doce en la plaza.", "stretch", "¡Almuerzo! Corran con calma.", "La campana atrasa un minuto. La queremos igual.", "Un completo y una sombra. No pido más."),
    m("Músico invitado", "Alguien toca en una esquina de la plaza.", "dance", "Esa me la sé. Bueno, el «la la la».", "Bailo hasta que alguien me mire. Ah, hola.", "Deja una moneda. O un aplauso, que no pesa."),
    m("Hora de regar", "Los jardineros riegan las jardineras.", "sniff", "Olor a tierra mojada. Gratis. Increíble.", "Se riega cuando baja el sol: el agua dura el doble.", "Este peumo es más viejo que mi edificio. Y tiene mejor estructura."),
  ],
  laboratorio: [
    m("Pausa de ideas", "Pausa de ideas: prohibido tener razón cinco minutos.", "think", "¿Y si el agua fuera redonda? …Ya lo es, a ratos.", "Tuve una idea. Se fue. Era tímida.", "Anotar primero, encender después."),
    m("Prueba de alarma", "Prueba de alarma: esta vez avisaron.", "count", "Dos salidas. La de allá y la de allá.", "Salgo caminando. Correr es para los conejos. …Soy conejo.", "Las regaderas mojan más de lo que recordaba."),
  ],
  playa: [
    m("Baja la marea", "Baja la marea: pozas a la vista.", "lookout", "Se mira, no se saca. El erizo vive ahí.", "Encontré una estrella. La saludé y seguí.", "Si el mar se va de golpe, uno también. Hacia el cerro."),
    m("Hora de sombra", "Mediodía: sombra, agua y gorro.", "stretch", "Protector en las orejas. ¿Sabes cuánta oreja tengo?", "Una siesta bajo el quitasol es prevención.", "Tomé sol cinco minutos. Quedé tostado por un lado."),
    m("Viento de la tarde", "Entra el viento de la tarde.", "wave", "¡Agarra el sombrero! Ese no, ¡el mío!", "Con viento no hay fogata. Hay cuentos con chaleco.", "La turbina grande ya está bailando."),
  ],
  reserva: [
    m("Pasa el viento", "El viento pasa entre las araucarias.", "listen", "Suena a mar. Pero de árboles.", "Shhh. Está hablando el de mil años.", "Se me voló el mapa. Bueno, ahora exploro."),
    m("Ronda de guardaparques", "Ronda: se revisa el sendero, árbol por árbol.", "count", "Mochila cerrada, fósforos en casa y ganas de mirar.", "Conté doscientas araucarias. Una me contó a mí.", "Si no es sendero, es alguien. Pisa con permiso."),
    m("La hora del piñón", "Alguien tuesta piñones en la cocina de la guardería.", "taste", "Uno para mí, tres para el bosque. Bueno, dos para mí.", "Tostado en cocina, no en fogata. Sabe igual y duermo tranquilo.", "La cachaña me robó uno. Tenía más derecho que yo."),
  ],
  basural: [
    m("Llega el camión", "Suena un motor en la entrada. Todos bajan la mirada un segundo.", "count", "Conté las bolsas hasta cien. Después conté a los que limpian: seis.", "Ayer también llegó. Y anteayer. Barramos.", "El chofer saluda. Es buena gente. No es él."),
    m("La hora de la sopa", "Tía Compasión golpea la olla. Aparecen de todas partes, despacito.", "taste", "Hay para todos. No sé cómo lo hace.", "Hueso esperó a que comiera Migaja. Después comió él.", "Le puso zapallo. Hoy es un buen día."),
  ],
  represa: [
    m("Prueba de sirena", "Prueba de sirena en la central.", "listen", "Si suena de verdad, se sale del río. Sin foto.", "Hoy es prueba. Igual me subí a una piedra. Por práctica.", "Sirena larga: compuerta. Sirena corta: el almuerzo del operador."),
    m("La hora del lago quieto", "El viento para y el lago se vuelve espejo.", "photo", "Me vi en el agua. Me caí bien.", "No tires piedras todavía. …Ya, una.", "Abajo de este espejo hubo un valle. Mi abuela nació ahí."),
  ],
};
/** Segundos entre un momento y el siguiente. */
export const MOMENT_EVERY = [95, 140] as const;

/** Lo que suelta quien mira cuando se insiste con el extintor equivocado. */
export const WRONG_JOKES: readonly string[] = [
  "Al fuego le gustó. Pidió más.", "Casi. Era cualquiera de los otros.", "Yo tampoco leí la etiqueta. Por eso soy público.", "¿Probaste con el que SÍ es?",
  "Ese fuego acaba de decir «gracias».", "La letra del extintor no es la inicial de nadie. Es para mirarla.", "Tranquilidad. Una vez soplé uno. No lo cuentes.", "Mmm. No. Pero qué estilo.",
];
export const WRONG_AGAIN: readonly string[] = ["Con más ganas no cambia la letra.", "Insistir es una virtud. Aquí no.", "Voy a buscar una silla. Esto va para largo.", "El fuego ya sabe tu nombre."];

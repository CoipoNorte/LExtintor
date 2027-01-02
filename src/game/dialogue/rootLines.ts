import type { CrewName } from "../sites/acts/act6";
import type { SceneLine } from "./actLines";

/** Lo que se dice en el acto 6: la Reserva, la Represa y los tres aprendices. */
const close = (label: string) => [{ id: "close", label }] as const;

export const RANGER_HELLO: SceneLine = {
  text: [
    "Buenos días. Bolsillos, por favor. …Bien. Tres migas y un botón. Los anoto.",
    "Esto es la Reserva. No hay tiendas, no hay música y no se cava. Una vez alguien preguntó por el wifi. Un cóndor lo miró hasta que se fue.",
    "Hay árboles de mil años. Estaban aquí antes que el valle tuviera nombre, y no han pedido nunca una reunión.",
    "Empieza por lo difícil: quédate quieto. Hay tres claros con piedras. Entra, no hagas nada, y avísame cómo te fue con la nada.",
  ].join("\n"),
  options: close("Nada. Entendido"),
};
export const BREATH = {
  lines: ["Inhala…", "Aguanta…", "Exhala…"],
  done: {
    "Claro del viento": "El viento dio la vuelta para no interrumpirte.",
    "Silencio viejo": "Un árbol crujió. A su edad, eso es un saludo.",
    "Claro de los helechos": "Un helecho se estiró un milímetro. Lo viste. Casi nadie lo ve.",
  } as Record<string, string>,
} as const;
export const SMOKE_ASK: SceneLine = {
  text: [
    "¿Ves esa nube baja? Yo también quería que fuera neblina. La neblina no huele a bencina.",
    "Son varios focos, y el viento está de su lado. Ya llamé a la Compañía 33. Vienen, pero el cerro es largo y el camión tose.",
    "No te pido que lo apagues. No se puede, y quien te diga que sí te quiere vender algo. Te pido que lo aguantes.",
    "¿Cubres el sendero hasta que lleguen?",
  ].join("\n"),
  options: [{ id: "story:wildfire", label: "Cubro el sendero" }, { id: "close", label: "Voy por agua" }],
};
export const WILDFIRE = {
  start: "¡ARDE LA RESERVA! AGUANTA HASTA QUE LLEGUE LA 33", half: "Son demasiados. ¡Se oye el camión de la 33!", saved: "¡LLEGÓ LA COMPAÑÍA 33!",
} as const;
export const WILDFIRE_OVER: SceneLine = {
  text: [
    "Se contuvo. Fíjate que no digo «se apagó». Un fuego así se contiene y después se vigila, con frío y con café.",
    "Arrayán dejó a seis voluntarios de guardia. Uno se durmió de pie. Nadie lo despertó: sostenía la manguera.",
    "La araucaria grande está bien. Tiene la corteza negra por un lado. Ya tenía otras cinco marcas iguales.",
    "Se perdió un pedazo, y no vuelve mañana. Pero hay lengas en el vivero, y tú tienes patas.",
  ].join("\n"),
  options: close("Vamos a plantar"),
};
export const RANGER_BYE: SceneLine = {
  text: [
    "Bolsillos. …Migas, tres. Botón, uno. Tierra en las uñas: esa se te regala.",
    "Plantaste cuatro árboles que no vas a ver grandes. Es lo más parecido a escribirle a alguien que no conoces.",
    "¿Quieres saber cómo se pierde un lugar así? Sube a la Represa. Abajo del lago había otro valle. También decían «es solo un pedazo».",
    "El bus azul sale cuando Don Azulino termina su té. Nadie sabe cuándo es eso. Ni él.",
  ].join("\n"),
  options: close("Subo a la Represa"),
};
export const CANELO_HELLO: SceneLine = {
  text: [
    "¿Ese lago? Tiene mi edad. Yo nací el año que cerraron la compuerta. Salí más barato.",
    "Abajo había un bosque como el tuyo, con su estero y su gente. Dijeron que el agua era para todos. Después pusieron un medidor.",
    "Yo riego con lo que dejan pasar. Alcanza para las papas, si las papas no se entusiasman.",
    "No te lo cuento para que te enojes. Te lo cuento para que mires bien el Forestal cuando vuelvas.",
  ].join("\n"),
  options: close("Lo voy a mirar bien"),
};
export const NEVADA_HELLO: SceneLine = {
  text: [
    "Cuarenta centímetros menos que el año pasado. Lo anoto con lápiz de mina: es lo único que no se congela.",
    "Cuando el lago baja aparecen cosas. Escalones. Chiquititos. Mi primo dijo que eran de termitas. Mi primo vende lavadoras.",
    "Son de hormigas. Tuvieron una ciudad ahí abajo, y el agua les llegó un martes.",
    "Mira en la orilla oeste, con cuidado. Lo que esté escrito, léelo. Esperaron mucho a que alguien pasara.",
  ].join("\n"),
  options: close("Con cuidado, lo prometo"),
};
export const CAPTAIN_HELMETS: SceneLine = {
  text: [
    "Tres cascos. Los pinté anoche. Uno quedó con una huella de gato, y no tenemos gato.",
    "Se los di a tres que se presentaron ayer. Yesca se sabe la letra A de memoria. Mecha le tiene miedo a la gasolina, que es lo primero que hay que tenerle. Ohmio saluda a los enchufes.",
    "Te están esperando en la plaza. Llévate a uno por vez: tres aprendices juntos el primer día es un desfile.",
    "¿Que por qué tú? Porque te acuerdas de cómo era no saber. A mí ya se me olvidó, y se me nota.",
  ].join("\n"),
  options: close("Uno por vez"),
};
/** Cada aprendiz: su oficio, lo que dice mientras espera, y lo que dice al terminar. */
export const CREW_TALK: Readonly<Record<CrewName, { job: string; lines: string[]; ask: string; done: string }>> = {
  Yesca: {
    job: "Aprendiz de la letra A", lines: ["Madera, papel, tela. Madera, papel, tela. Lo digo hasta dormida."],
    ask: "¡Madera, papel y tela! Eso es A, y se enfría con agua. Lo practiqué toda la noche. Mi almohada está empapada, pero segura.\nYo voy por abajo: bajo tierra se llega antes, y no hay semáforos. Tú empieza una oleada y yo salgo donde haya A.",
    done: "Yesca: «¡Apagué uno! Bueno, dos. El segundo era una fogata con permiso».",
  },
  Mecha: {
    job: "Aprendiz de la letra B", lines: ["¿Eso que huele es gasolina? ¿No? ¿Seguro? Voy a oler otra vez."],
    ask: "Líquidos que arden. Espuma, suave, desde el borde. Nunca de frente, porque salta. Lo sé porque lo leí. Seis veces. Con linterna.\nMe da un poco de miedo. La capitana dice que eso es equipo de protección personal. Vamos.",
    done: "Mecha: «Me temblaban las patas, y la espuma salió pareja. Creo que ayudó».",
  },
  Ohmio: {
    job: "Aprendiz de la letra C", lines: ["Hola, enchufe. Hola, enchufe. Hola, farol."],
    ask: "Con corriente, jamás agua. Primero se corta la luz y después se conversa. Yo les hablo igual: un enchufe saludado avisa antes de fallar.\nTengo los guantes, el polvo y un chiste sobre cables. No lo cuento, que te corta la onda.",
    done: "Ohmio: «Corté la corriente antes que nada. También la del semáforo. Ya la devolví».",
  },
};
export const CREW_GO = "va contigo. Empieza una oleada con el instructor.", CREW_UP = "saldrá donde haga falta.", CREW_LOST = "Esa no cuenta, pero tu aprendiz quiere ir otra vez.";
export const GOAT_NO: SceneLine = {
  text: [
    "¿Gente? Tengo. ¿Prestarla? No.",
    "No pongas esa cara. Si te los mando, tus tres van a mirar cómo lo hacen los míos. Y mirar cansa igual, pero no enseña.",
    "Hazlo tú. Los tres a la vez, en el Laboratorio, donde arde de todo y hay quien tome nota.",
    "¿Y si sale mal? Sale mal y se repite. Yo repetí un año completo. Dos veces. La segunda, por gusto.",
  ].join("\n"),
  options: close("Los entreno yo"),
};
export const CREW_TRIO = "Yesca, Mecha y Ohmio están contigo. Cada cual, a su letra.";
export const CAPTAIN_RADIO: SceneLine = {
  text: [
    "Toma. Un walkie-talkie. Tiene antena, botón y un mordisco. El mordisco es de la época en que yo no dormía.",
    "Si una oleada te queda grande, aprietas y vienen los tres. Se quedan un minuto. Después necesitan cinco para recuperar el aliento y, Mecha, el ánimo.",
    "Funciona en las oleadas y en los incendios de la Reserva. No sirve para pedir pizza. Ya probamos.",
    "Cuando lo hayas usado, sigue el río hasta abajo. La Playa y el Basural reciben todo lo que nosotros soltamos. Conviene ir a mirar.",
  ].join("\n"),
  options: close("Entendido. Cambio"),
};
export const RADIO_TALK = {
  call: ["«¡Vamos! Cambio.» «No se dice cambio si ya te vas.» «Ah. Cambio.»", "«Recibido. Ohmio ya está en camino. Mecha está buscando el otro guante.»", "«¿Nos llamaste a nosotros? ¿De verdad? ¡Yesca, nos llamó!»"],
  bye: "El equipo vuelve a descansar. Listo otra vez en cinco minutos.", ready: "«Equipo listo. Mecha encontró el guante. Cambio.»",
} as const;

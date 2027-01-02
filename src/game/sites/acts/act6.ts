import type { Quest } from "../../rules/quests";
import type { CareSet } from "../care";

const spots = { giver: "", scene: "", ask: "", token: "casco", pay: 0 } as const;
/** Claros de la Reserva donde basta con quedarse quieto. */
export const CALM_SPOTS = [{ name: "Claro del viento", x: 3, z: 6 }, { name: "Silencio viejo", x: -25.5, z: 27 }, { name: "Claro de los helechos", x: 15, z: 30 }] as const;
/** Quienes se forman en la 19: cada cual con su letra, y dónde esperan en la plaza. */
export const CREW = [
  { name: "Yesca", bottle: "A", fires: ["A"], x: -3, z: 1 },
  { name: "Mecha", bottle: "B", fires: ["B"], x: 1, z: 2 },
  { name: "Ohmio", bottle: "BC", fires: ["C"], x: 5, z: 2 },
] as const;
export type CrewName = typeof CREW[number]["name"];
/** El walkie-talkie: cuánto se queda el equipo y cuánto tarda en volver a estar listo, en segundos. */
export const RADIO = { stay: 60, rest: 300 } as const;

export const ACT6_SPOTS: readonly CareSet[] = [
  { ...spots, id: "acto-replantar", quest: "res-plantar", title: "Lo que se llevó el fuego", label: "Plantar una lenga", name: "Plantar", work: 1.6, before: "hole", after: "sprout", spots: [[-10.5, 46.5], [-9, 36], [-27, 31.5], [7.5, 12]],
    lessons: ["Una lenga. Mide lo que mi zapato. Dale doscientos años.", "Se planta donde hubo fuego, no donde queda bonito.", "Agua, tierra suelta y una disculpa bajito."], done: "¡Cuatro lengas! El bosque hizo como que no le importaba." },
  { ...spots, id: "acto-rep-campo", quest: "rep-campo", title: "La ciudad bajo el agua", label: "Desenterrar con cuidado", name: "Cavar", work: 1.8, before: "slab", spots: [[-18, -33], [-13, -43], [-22.5, -42], [-20, -27]],
    finds: ["Seis tazas apiladas, del tamaño de un botón", "Una compuerta de juguete que sí cierra", "Un plano del valle, sin el lago", "Una balsa de corcho con noventa asientos"],
    lessons: ["El agua la taparon encima. Nadie les preguntó si sabían nadar.", "Tallaron: «Subir con calma. Primero, las reinas y los abuelos».", "Aquí hubo escaleras. Siguen bajando, hacia el lago."], done: "Alcanzaron a salir. Dejaron la mesa puesta, por si acaso." },
  { ...spots, id: "acto-rep-plantas", quest: "rep-plantas", title: "Orillas con raíces", label: "Plantar totora", name: "Plantar", work: 1.6, before: "hole", after: "sprout", spots: [[21, -33], [28.5, -33], [31, -36], [27, -28]],
    lessons: ["La totora filtra el agua y esconde patos. Trabaja en dos turnos.", "Con raíces, la orilla deja de mudarse al fondo.", "Me mojé los dos zapatos. La planta está contenta."], done: "¡Cuatro matas! Un pato ya preguntó por el arriendo." },
  { ...spots, id: "acto-rep-hongos", quest: "rep-hongos", title: "Los que aguantan", label: "Sembrar hongos", name: "Sembrar", work: 1.8, before: "hole", after: "mushroom", spots: [[13.5, 30], [19.5, 30], [25.5, 30], [31.5, 30]],
    lessons: ["Estos vienen de la ceniza. Un cerro seco les parece un balneario.", "Guardan agua como quien guarda galletas: para después.", "Debajo del polvo había tierra. Estaba esperando."], done: "¡Cuatro setas! El suelo gris tiene ahora cuatro opiniones." },
];

const wild = { act: 6, chapter: "libre", zone: "reserva" } as const, dam = { act: 6, chapter: "libre", zone: "represa" } as const, downtown = { act: 6, chapter: "libre", zone: "centro" } as const, world = { act: 6, chapter: "libre" } as const;
/** Acto 6 · Lo que queda y lo que se pierde: la Reserva, la Represa y un equipo propio. */
export const ACT6: readonly Quest[] = [
  { ...wild, id: "res-hola", title: "Aquí no se saca nada", brief: "Habla con Pehuén en la Reserva.", how: (k) => `Pehuén cuida la entrada de la Reserva. Habla con ${k.act}.`, event: "talk", want: ["Pehuén"], goal: 1, strict: true, go: "host", opens: [],
    done: "Regla de la casa: entras con las patas vacías y sales igual." },
  { ...wild, id: "res-calma", title: "Respirar", brief: "Quédate quieto en tres claros.", how: () => "Hay tres claros marcados con piedras. Entra en cada uno y no toques nada: ni un botón, ni una hoja.", event: "breath", want: CALM_SPOTS.map((s) => s.name), goal: CALM_SPOTS.length, distinct: true, strict: true, go: "breath", opens: [],
    done: "No hiciste nada tres veces. Te salió muy bien." },
  { ...wild, id: "res-fotos", title: "Solo se mira", brief: "Fotografía tres animales de la Reserva.", how: () => "De aquí lo único que se saca son fotos. Mochila, cámara y paso corto: tres animales distintos.", event: "wildshot", want: ["Pudú", "Huemul", "Zorro chilla", "Zorro de Darwin", "Carpintero negro", "Monito del monte", "Cóndor andino", "Choroy", "Puma"], goal: 3, distinct: true, strict: true, go: "beast", lit: "bag", opens: [],
    done: "Tres fotos. El bosque sigue completo: Pehuén lo contó." },
  { ...wild, id: "res-fuego", title: "Humo entre los mil años", brief: "Habla con Humedal, que vigila los humos.", how: (k) => `Humedal vio una columna de humo. Busca su puesto, al este, habla con ${k.act} y aguanta hasta que llegue la 33.`, event: "wildfire", goal: 1, strict: true, go: "host", who: ["Humedal"], opens: [],
    done: "La 33 lo contuvo. Apagarlo entero tomó toda la noche." },
  { ...wild, id: "res-plantar", title: "Lo que se llevó el fuego", brief: "Planta cuatro lengas en la Reserva.", how: (k) => `Donde ardió quedaron cuatro claros. Sigue la flecha y planta con ${k.act}.`, event: "spot", want: ["res-plantar"], goal: 4, strict: true, go: "spot", opens: [],
    done: "Cuatro palitos con hojas. Eso es un bosque, al principio." },
  { ...wild, id: "res-adios", title: "Revisión de bolsillos", brief: "Despídete de Pehuén.", how: (k) => `Nadie sale de la Reserva sin pasar por Pehuén. Habla con ${k.act}.`, event: "talk", want: ["Pehuén"], goal: 1, strict: true, go: "host", opens: [],
    done: "Nada en los bolsillos. Bueno, una pelusa. Era tuya." },
  { ...world, id: "represa", title: "Más arriba del río", brief: "Toma el bus azul a la Represa.", how: () => "", event: "arrive", want: ["represa"], goal: 1, go: null, ride: true, opens: ["zona:represa"],
    done: "Un lago enorme. En el mapa antiguo, ahí dice «pueblo»." },
  { ...dam, id: "rep-hola", title: "El espejo oscuro", brief: "Habla con Don Canelo y Nevada.", how: (k) => `Don Canelo riega al oeste del cajón; Nevada mide el agua junto al lago. Habla con ${k.act}.`, event: "talk", want: ["Don Canelo", "Nevada"], goal: 2, distinct: true, strict: true, go: "host", opens: [],
    done: "El agua tapó un valle como el del Forestal. Sin avisar." },
  { ...dam, id: "rep-campo", title: "La ciudad bajo el agua", brief: "Desentierra cuatro piezas junto al lago.", how: (k) => `El agua bajó y asoman piedras talladas en la orilla oeste. Desentiérralas con ${k.act}.`, event: "spot", want: ["rep-campo"], goal: 4, strict: true, go: "spot", opens: [],
    done: "Hormigas. Construyeron una balsa con noventa asientos y se llevaron a todas." },
  { ...dam, id: "rep-plantas", title: "Orillas con raíces", brief: "Planta totora en la orilla del lago.", how: (k) => `En la orilla este hay cuatro huecos sin una sola raíz. Planta totora con ${k.act}.`, event: "spot", want: ["rep-plantas"], goal: 4, strict: true, go: "spot", opens: [],
    done: "El agua se aclaró un poco. Los patos, no: siguen discutiendo." },
  { ...dam, id: "rep-hongos", title: "Los que aguantan", brief: "Siembra hongos en el cerro seco.", how: (k) => `Los hongos de la ceniza sirven también aquí. Siembra cuatro en el cerro seco, al sur, con ${k.act}.`, event: "spot", want: ["rep-hongos"], goal: 4, strict: true, go: "spot", opens: [],
    done: "Resisten sol, polvo y visitas de Nube Oscura." },
  { ...dam, id: "rep-fotos", title: "Vecinos de altura", brief: "Fotografía tres animales de la Represa.", how: () => "Guanaco, vizcacha, flamenco y garza se quedaron, aunque les cambiaron la casa. Mochila y cámara: tres bastan.", event: "wildshot", want: ["Guanaco", "Vizcacha", "Flamenco chileno", "Garza cuca"], goal: 3, distinct: true, strict: true, go: "beast", lit: "bag", opens: [],
    done: "El flamenco salió en una pata. Dice que la otra la guarda para la cena." },
  { ...dam, id: "rep-doble", title: "Encargo doble", brief: "Cumple dos misiones de brigada en la Represa.", how: (k) => `Con el río no alcanza una sola mano. Pide misiones a la brigada de aquí con ${k.act}: son dos.`, event: "mission", want: ["represa"], goal: 2, strict: true, go: "brigade", opens: [],
    done: "Dos. Y nadie dijo «ya que estás», que es como empieza la tercera." },

  { ...downtown, id: "cascos", title: "Tres cascos nuevos", brief: "Habla con la capitana en la 19.", how: (k) => `La capitana Raulí tiene tres cascos recién pintados. Habla con ${k.act} en la Estación 19.`, event: "talk", want: ["Capitana Raulí"], goal: 1, strict: true, go: "host", opens: [],
    done: "Hace poco, el casco prestado era el tuyo." },
  { ...downtown, id: "aprendices", title: "De a uno por vez", brief: "Supera una oleada en el Centro con cada aprendiz.", how: (k) => `Yesca, Mecha y Ohmio esperan en la plaza. Elige a uno con ${k.act} y supera una oleada en el Centro. Luego, con los otros dos.`, event: "crew", want: CREW.map((c) => c.name), goal: CREW.length, distinct: true, strict: true, go: "crew", opens: [],
    done: "Nadie se quemó, nadie corrió y Mecha pidió perdón a un basurero." },
  { ...world, id: "letras7", title: "Enseñar obliga a aprender", brief: "Sube A a 7, B a 5 y BC a 5.", how: () => "Para enseñar hay que saber más. A nivel 7 en el Forestal, B nivel 5 en la Gasolinera y BC nivel 5 en el Centro de datos.", event: "train", want: ["A7", "B5", "BC5"], goal: 3, distinct: true, go: "trainer", opens: [],
    done: "Ya no miras la letra del extintor. Ella te mira a ti." },
  { ...downtown, id: "juntos", title: "¿Nos prestan gente?", brief: "Pide refuerzos al capitán Arrayán.", how: (k) => `Falta entrenar a los tres juntos. Pregunta en la Compañía 33 con ${k.act}.`, event: "talk", want: ["Capitán Arrayán"], goal: 1, strict: true, go: "host", opens: [],
    done: "Arrayán dijo que no. Fue el mejor «no» del año." },
  { ...world, zone: "laboratorio", id: "abc", title: "Tres letras, tres personas", brief: "Supera una oleada en el Laboratorio con tu equipo.", how: (k) => `Yesca, Mecha y Ohmio ya están allá. Habla con el instructor usando ${k.act} y empieza una oleada: cada cual va por su letra.`, event: "crew", want: ["equipo"], goal: 1, strict: true, go: "coach", opens: [],
    done: "A, B y C. Por separado son letras. Juntas, son un equipo." },
  { ...world, id: "letras3", title: "Las que nadie pide", brief: "Sube K y D a nivel 3.", how: () => "Aceite y metal: los dos que no perdonan el agua. K nivel 3 en el Restaurante y D nivel 3 en la Fundidora.", event: "train", want: ["K3", "D3"], goal: 2, distinct: true, go: "trainer", opens: [],
    done: "Fragua y Bruno te saludan con la misma ceja." },
  { ...world, id: "general15", title: "Quince", brief: "Suma quince niveles generales.", how: () => "Con un bombero de cualquier barrio, suma 15 niveles entre Control de focos y Resistencia al calor.", event: "train", want: ["G15"], goal: 1, go: "trainer", opens: [],
    done: "Quince niveles. El casco prestado ya tiene tu forma." },
  { ...downtown, id: "radio", title: "¿Me copian?", brief: "Recoge el walkie-talkie en la 19.", how: (k) => `La capitana Raulí guardó algo para ti. Habla con ${k.act} en la Estación 19.`, event: "talk", want: ["Capitana Raulí"], goal: 1, strict: true, go: "host", opens: [],
    done: "Un botón. Tres personas al otro lado. Cambio." },
  { ...world, id: "pedir", title: "Pedir ayuda a tiempo", brief: "Llama a tu equipo en una oleada.", how: () => "En plena oleada, toca el walkie-talkie que aparece bajo el marcador. El equipo se queda un minuto y descansa cinco.", event: "radio", goal: 1, strict: true, go: "coach", opens: ["radio"],
    done: "Llegaron antes de que dijeras «cambio»." },
  { ...world, id: "costa", title: "Hacia donde baja el río", brief: "Toma el bus azul a la Playa o al Basural.", how: () => "", event: "arrive", want: ["playa", "basural"], goal: 1, go: null, ride: true, opens: ["zona:playa", "zona:basural"],
    done: "Todo lo que el río se lleva llega a alguna parte." },
];

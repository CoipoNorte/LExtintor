import type { Quest } from "../../rules/quests";
import type { CareSet } from "../care";

const spots = { giver: "", scene: "", ask: "", token: "casco", pay: 0 } as const;
/** Donde los animales huyen y nada brota hasta que se aprende otra manera. */
export const ASH_ZONES = ["fundidora", "laboratorio"] as const;
export type AshZone = typeof ASH_ZONES[number];
/** La pared que se mueve, al fondo del atrio, y la sala que esconde. */
export const WALL = { x: -3, z: -6.9 }, SECRET_WING = "pudoo";
/** La oficina veterinaria de cada zona: la carpa, y quién atiende delante. */
export const CLINICS: Readonly<Record<AshZone, { x: number; z: number; name: string }>> = { fundidora: { x: 8, z: 20, name: "Doctora Boldo" }, laboratorio: { x: 10, z: 20, name: "Practicante Maqui" } };
/** Zonas donde espera Lola para la ronda. */
export const ROUND = ["forest", "cocina", "gasolinera", "servidores", "centro"] as const;

const MUSH = { label: "Sembrar hongos", name: "Sembrar", work: 1.8, before: "hole", after: "mushroom" } as const;
export const ACT5_SPOTS: readonly CareSet[] = [
  // Lo que se planta aquí la primera vez se marchita. Los hongos ocupan después su lugar.
  { ...spots, id: "acto-fun-seco", quest: "fun-seco", gone: "ayuda", title: "Aquí no brota nada", label: "Plantar un brote", name: "Plantar", work: 1.6, before: "hole", after: "wilt", spots: [[-8, 20], [-12, 22], [-22, 20]],
    lessons: ["Aguantó tres segundos. Le puso ganas.", "La tierra está gris, y no de cansancio."], done: "Ninguno prendió. Aquí hace falta saber otra cosa." },
  { ...spots, id: "acto-cobre", quest: "cobre", title: "Cobre herido", label: "Desenterrar el metal", name: "Cavar", work: 1.8, before: "slagbit", spots: [[-44, -12], [-38, -10], [-32, -10], [-22, -2]],
    finds: ["Un casco para una cabeza muy chica", "Una campana sin badajo", "Un engranaje de seis dientes", "Un puente plegado, del tamaño de una cuchara"],
    lessons: ["Está verde, torcido y roto. Como yo los lunes.", "Ni un tornillo: todo encaja solo.", "Seis dientes. Ellas cuentan de seis en seis."], done: "Cuatro piezas, y las cuatro rotas. Fragua sabrá qué hacer." },
  { ...spots, ...MUSH, id: "acto-fun-hongos", quest: "fun-hongos", title: "Hongos en la ceniza", spots: [[-8, 20], [-12, 22], [-22, 20], [-28, 20]],
    lessons: ["No buscan sol. Buscan conversación con la tierra.", "Debajo, los hilos ya se están buscando.", "Este tiene cara de alcalde."], done: "¡Cuatro setas! La escoria tiene vecinos nuevos." },
  { ...spots, ...MUSH, id: "acto-lab-hongos", quest: "lab-hongos", title: "Un experimento que brota", spots: [[-12, 20], [-18, 22], [-24, 22], [-30, 22]],
    lessons: ["Sin protocolo y sin bata. Y funciona.", "Los hongos desarman venenos despacito, sin reunión previa.", "Sombra, humedad y que nadie los apure."], done: "¡Cuatro setas! Resultado: positivo. Muy positivo." },
];

const fun = { act: 5, chapter: "libre", zone: "fundidora" } as const, lab = { act: 5, chapter: "libre", zone: "laboratorio" } as const, downtown = { act: 5, chapter: "libre", zone: "centro" } as const;
/** La segunda vuelta se hace en el orden que se quiera: cada zona es una rama. */
const ash = { ...fun, branch: "ceniza" } as const, coat = { ...lab, branch: "bata" } as const;
/** Acto 5 · Zonas de sacrificio: la Fundidora (D) y el Laboratorio (ABC). */
export const ACT5: readonly Quest[] = [
  { ...downtown, id: "aviso", title: "Donde no crece nada", brief: "Habla con la capitana en la 19.", how: (k) => `La capitana Raulí tiene un mapa con dos manchas grises. Habla con ${k.act} en la Estación 19.`, event: "talk", want: ["Capitana Raulí"], goal: 1, strict: true, go: "host", opens: [],
    done: "Les dicen zonas de sacrificio. A nadie de ahí le preguntaron." },
  { act: 5, chapter: "libre", id: "fundidora", title: "Última parada: metal", brief: "Toma el Metro a la Fundidora.", how: () => "", event: "arrive", want: ["fundidora"], goal: 1, go: null, ride: true, opens: ["zona:fundidora"],
    done: "El aire sabe a moneda." },
  { ...fun, id: "fun-hola", title: "El metal no lee carteles", brief: "Habla con Felipe y Fragua.", how: (k) => `Felipe supervisa la entrada; Fragua trabaja dentro de la nave. Habla con ${k.act}.`, event: "talk", want: ["Felipe", "Fragua"], goal: 2, distinct: true, strict: true, go: "host", opens: [],
    done: "Regla de la D: al metal que arde, ni una gota de agua." },
  { ...fun, id: "fun-turno", title: "Vestirse para el calor", brief: "Viste el equipo y ayuda en el reciclaje.", how: () => "Vístete para el calor con Hebilla, en la nave, y la cinta de la Planta de Reciclaje. Medalla en cada uno.", event: "play", want: ["dress", "belt"], goal: 2, distinct: true, go: "game", opens: [],
    done: "Careta, guantes y paciencia. Lo que se recicla no se vuelve a cavar." },
  { ...fun, id: "fun-equipo", title: "Cuatro oficios y un horno", brief: "Forja, colada, grúa y manto en la nave.", how: () => "La forja y Colada perfecta, con Fragua. Grúa puente y Manto de polvo, con Limadura. Una medalla en cada uno.", event: "play", want: ["forge", "cast", "crane", "powder"], goal: 4, distinct: true, go: "game", opens: [],
    done: "Fragua dijo «no está mal». Aquí eso se celebra con pastel." },
  { ...fun, id: "fun-d", title: "La letra D", brief: "Sube el extintor D.", how: (k) => `D es metal ardiendo. Habla con un bombero de aquí usando ${k.act} y sube el extintor D.`, event: "train", want: ["D"], goal: 1, go: "trainer", opens: [],
    done: "Polvo suave, en capa, sin soplar. El agua, lejos." },
  { ...fun, id: "fun-ola", title: "Noche de chispas", brief: "Supera una oleada en la Fundidora.", how: (k) => `Habla con el instructor usando ${k.act}, elige una oleada y lleva el extintor D.`, event: "wave", want: ["fundidora"], goal: 1, go: "coach", opens: [],
    done: "Doscientos trece días sin accidentes. Felipe se rio por dentro." },
  { ...fun, id: "fun-seco", title: "Aquí no brota nada", brief: "Planta tres brotes en la Fundidora.", how: (k) => `Hay tres hoyos cavados al sur de la plaza. Planta con ${k.act} y mira qué pasa.`, event: "spot", want: ["fun-seco"], goal: 3, strict: true, go: "spot", opens: [],
    done: "Los tres se secaron. No fue culpa de los brotes." },
  { ...fun, id: "fun-huyen", title: "Huyen de cualquiera", brief: "Acércate a dos animales de la Fundidora.", how: () => "Alguien vive aquí todavía. Acércate despacio a dos animales distintos.", event: "flee", want: ["Lobo marino", "Elefante marino", "Pingüino de Humboldt", "Chungungo"], goal: 2, distinct: true, strict: true, go: "beast", opens: [],
    done: "Flacos, con hambre y con miedo. Así no hay foto que valga." },
  { act: 5, chapter: "libre", id: "laboratorio", title: "La Línea Roja", brief: "Toma el bus rojo al Laboratorio.", how: () => "", event: "arrive", want: ["laboratorio"], goal: 1, go: null, ride: true, opens: ["bus", "zona:laboratorio"],
    done: "Huele a limpio. Demasiado." },
  { ...lab, id: "lab-hola", title: "Batas y secretos", brief: "Habla con Bigotes y la doctora Nébula.", how: (k) => `Bigotes está en la portería; la doctora Nébula, en el edificio grande. Habla con ${k.act}.`, event: "talk", want: ["Bigotes", "Doctora Nébula"], goal: 2, distinct: true, strict: true, go: "host", opens: [],
    done: "Así que el extintor X existió. Y a alguien no le convino." },
  { ...lab, id: "lab-abc", title: "Las tres letras juntas", brief: "Supera una prueba del extintor ABC.", how: (k) => `Habla con un bombero de aquí usando ${k.act} y elige la prueba. Pide 2 misiones de brigada, de cualquier zona.`, event: "train", want: ["ABC"], goal: 1, go: "trainer", opens: [],
    done: "Sólidos, líquidos y corriente. El espejo aplaudió." },
  { ...lab, id: "lab-ola", title: "Fuga de ideas", brief: "Supera una oleada en el Laboratorio.", how: (k) => `Habla con el instructor usando ${k.act}, elige una oleada y lleva el extintor ABC.`, event: "wave", want: ["laboratorio"], goal: 1, go: "coach", opens: [],
    done: "Se quemó un informe. Era el que decía que nada podía quemarse." },
  { ...lab, id: "lab-huyen", title: "Huelen la bata", brief: "Acércate a dos animales del Laboratorio.", how: () => "Choroy, picaflor y lagartija viven junto al cerro. Acércate a dos distintos y mira qué hacen.", event: "flee", want: ["Choroy", "Picaflor chico", "Lagartija esbelta"], goal: 2, distinct: true, strict: true, go: "beast", opens: [],
    done: "Tienen tanto miedo que se empujan entre ellos para huir." },
  { ...lab, id: "pared", title: "La pared que se mueve", brief: "Inspecciona el fondo del atrio.", how: (k) => `En el atrio hay marcas en el suelo, al fondo, y corre aire. Empuja la pared con ${k.act}.`, event: "wall", goal: 1, strict: true, go: "wall", opens: [],
    done: "Detrás había luz, polvo y alguien tomando té." },
  { ...lab, id: "piezas", title: "¿Pudú u hormiga?", brief: "Ordena seis piezas con Juan Pudoo.", how: (k) => `Mira cada pieza de la sala secreta con ${k.act} y di quién la hizo. Juan Pudoo te da pistas.`, event: "sort", goal: 6, distinct: true, strict: true, go: "piece", opens: [],
    done: "Dos pueblos, un mismo valle. Y se prestaban las cosas." },
  { ...fun, id: "cobre", title: "Cobre herido", brief: "Desentierra cuatro piezas en la Fundidora.", how: (k) => `En las Lomas de Cobre, al oeste, asoma metal muy antiguo. Desentiérralo con ${k.act}.`, event: "spot", want: ["cobre"], goal: 4, strict: true, go: "spot", opens: [],
    done: "Metal de hormiga, roto y doblado. Todavía se puede salvar." },
  { ...fun, id: "remendar", title: "Lo roto se remienda", brief: "Restaura las cuatro piezas en la nave.", how: (k) => `Están en la nave, cerca de la forja. Mira cada una con ${k.act} y elige cómo repararla. Fragua te da pistas.`, event: "mend", goal: 4, distinct: true, strict: true, go: "piece", opens: [],
    done: "Pantiago fue cruce de caminos. Por eso cuidarlo nos toca a todos." },
  { act: 5, chapter: "libre", zone: "forest", id: "ayuda", title: "Volver por ayuda", brief: "Pide consejo a Lola y a Flora en el Forestal.", how: (k) => `Lola sabe de animales asustados y Flora, de tierra enferma. Habla con ${k.act}.`, event: "talk", want: ["Lola", "Flora", "Momo"], goal: 2, distinct: true, strict: true, go: "gifts", opens: [],
    done: "Quedarse quieto y sembrar hongos. Nadie dijo que fuera rápido." },

  { ...ash, id: "fun-hongos", title: "Hongos en la ceniza", brief: "Siembra hongos en la Fundidora.", how: (k) => `Vuelve a los hoyos del sur de la plaza. Esta vez siembra hongos con ${k.act}.`, event: "spot", want: ["fun-hongos"], goal: 4, strict: true, go: "spot", opens: [],
    done: "Donde nada brotaba, algo brotó. Y tiene sombrero." },
  { ...ash, id: "fun-animo", title: "Pizarra mira el suelo", brief: "Muéstrale los hongos a Pizarra.", how: (k) => `Pizarra, la geóloga, está en los cerros del norte y lleva días callada. Habla con ${k.act}.`, event: "talk", want: ["Pizarra"], goal: 1, strict: true, go: "host", opens: [],
    done: "Pizarra les puso nombre a las cuatro. Ya no las suelta." },
  { ...ash, id: "fun-fotos", title: "Quieto, como una piedra", brief: "Fotografía dos animales de la Fundidora.", how: () => "Acércate, detente y espera a que confíen. Después, mochila y cámara. Dos animales distintos.", event: "wildshot", want: ["Lobo marino", "Elefante marino", "Pingüino de Humboldt", "Chungungo"], goal: 2, distinct: true, strict: true, go: "beast", lit: "bag", opens: [],
    done: "Ahora hay pruebas de que aquí vive alguien." },
  { ...coat, id: "lab-hongos", title: "Un experimento que brota", brief: "Siembra hongos en el Laboratorio.", how: (k) => `Al sur del edificio hay cuatro hoyos en la sombra. Siembra hongos con ${k.act}.`, event: "spot", want: ["lab-hongos"], goal: 4, strict: true, go: "spot", opens: [],
    done: "El único experimento del año que salió como se esperaba." },
  { ...coat, id: "lab-animo", title: "Cuatro mil y ninguno", brief: "Muéstrale los hongos a la Doctora Eco.", how: (k) => `La Doctora Eco, en el Cerro Nuevo, dejó de contar árboles. Habla con ella usando ${k.act}.`, event: "talk", want: ["Doctora Eco"], goal: 1, strict: true, go: "host", opens: [],
    done: "Volvió a contar. Empezó por el uno, y se quedó a cuidarlo." },
  { ...coat, id: "lab-fotos", title: "Sin bata y sin ruido", brief: "Fotografía dos animales del Laboratorio.", how: () => "Acércate, detente y espera a que confíen. Después, mochila y cámara. Dos animales distintos.", event: "wildshot", want: ["Choroy", "Picaflor chico", "Lagartija esbelta"], goal: 2, distinct: true, strict: true, go: "beast", lit: "bag", opens: [],
    done: "El picaflor posó. Cobró en néctar." },

  { ...downtown, id: "oficina", title: "Una idea de la 33", brief: "Lleva las fotos al capitán Arrayán.", how: (k) => `El capitán Arrayán quiere ver las fotos en la Compañía 33. Habla con ${k.act}.`, event: "talk", want: ["Capitán Arrayán"], goal: 1, strict: true, go: "host", opens: [],
    done: "Dos carpas, dos botiquines y una lista de turnos. Empezó todo." },
  { ...ash, id: "fun-curar", title: "Primeros pacientes: río", brief: "Cura tres animales en la Fundidora.", how: (k) => `Cuando confíen en ti, acércate y cúralos con ${k.act}. La Doctora Boldo atiende en la carpa del sur.`, event: "heal", want: ["Lobo marino", "Elefante marino", "Pingüino de Humboldt", "Chungungo"], goal: 3, distinct: true, strict: true, go: "beast", opens: [],
    done: "Comida, vendas y descanso. El elefante marino pidió repetir la comida." },
  { ...coat, id: "lab-curar", title: "Primeros pacientes: cerro", brief: "Cura dos animales en el Laboratorio.", how: (k) => `Cuando confíen en ti, acércate y cúralos con ${k.act}. Practicante Maqui atiende en la carpa del sur.`, event: "heal", want: ["Choroy", "Picaflor chico", "Lagartija esbelta"], goal: 2, distinct: true, strict: true, go: "beast", opens: [],
    done: "Ya no se empujan. Hacen fila. Más o menos." },
  { ...downtown, id: "parte", title: "¿Y los demás?", brief: "Cuéntale a la capitana en la 19.", how: (k) => `La capitana Raulí quiere saber cómo están los animales de otras zonas. Habla con ${k.act}.`, event: "talk", want: ["Capitana Raulí"], goal: 1, strict: true, go: "host", opens: [],
    done: "Una ronda, cinco zonas y buena compañía." },
  { act: 5, chapter: "libre", id: "ronda", title: "Ronda con Lola", brief: "Busca a Lola en cinco zonas.", how: () => "Lola te espera en el Forestal, el Restaurante, la Gasolinera, el Centro de datos y el Centro. Habla con ella.", event: "round", want: ROUND, goal: ROUND.length, distinct: true, strict: true, go: "lola", opens: [],
    done: "Están bien. Necesitan que alguien los mire de vez en cuando." },
  { act: 5, chapter: "libre", id: "general9", title: "Oficio con canas", brief: "Suma nueve niveles generales.", how: () => "Con un bombero de cualquier barrio, suma 9 niveles entre Control de focos y Resistencia al calor.", event: "train", want: ["G9"], goal: 1, go: "trainer", opens: ["avistar"],
    done: "Nueve niveles. El casco ya no baila." },
  { act: 5, chapter: "libre", id: "horizonte", title: "Más allá del barrio", brief: "Toma el bus hacia la costa o el cerro.", how: () => "", event: "arrive", want: ["playa", "represa", "basural"], goal: 1, go: null, ride: true,
    opens: ["hallazgos", "zona:playa", "zona:represa", "zona:basural", "zona:reserva"],
    done: "Desde aquí, el camino lo eliges tú." },
];

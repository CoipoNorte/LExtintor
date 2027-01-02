import type { Quest } from "../../rules/quests";
import type { CareSet } from "../care";

const spots = { giver: "", scene: "", ask: "", token: "casco", pay: 0 } as const;
/** Plantas de secano. Al cavar cada hoyo aparece algo de los pudús. */
export const ACT3_SPOTS: readonly CareSet[] = [
  { ...spots, id: "acto-gas-campo", quest: "gas-campo", title: "Cactus con vista", label: "Plantar un cactus", name: "Plantar", work: 1.8, before: "hole", after: "cactus", spots: [[42, -11], [46, -6], [45, -17], [34, -5]],
    finds: ["Una cucharita de madera", "Medio pudú tallado", "El otro medio pudú", "Un silbato de caña"],
    lessons: ["Los cactus beben poco y guardan mucho. Como mi abuela.", "Los pudús también pasaron por aquí, y se les cayó algo.", "Se planta con guantes. Lo aprendí recién."], done: "¡Cuatro cactus y un pudú completo, de a pedazos!" },
  { ...spots, id: "acto-datos-campo", quest: "datos-campo", title: "Verde con poca agua", label: "Plantar un cactus", name: "Plantar", work: 1.8, before: "hole", after: "cactus", spots: [[44, 3], [35, 1], [33, -13], [40, -8]],
    finds: ["Una talla de pudú mirando al cielo", "Un cuenco para juntar lluvia", "Otra talla, ahora con bufanda", "Una tablita con rayas: llovió doce veces"],
    lessons: ["Antes aquí se juntaba la lluvia en cuencos. Hoy, en contratos.", "La tierra está dura. El cactus dice que ha visto peores.", "Doce lluvias en un año. Alguien las contó todas."], done: "¡Cuatro cactus! No piden contraseña." },
];

/** Las dos zonas se hacen en el orden que se quiera: cada una es una rama. */
const gas = { act: 3, chapter: "libre", zone: "gasolinera", branch: "gas" } as const, datos = { act: 3, chapter: "libre", zone: "servidores", branch: "datos" } as const;
/** Acto 3 · Dos incendios distintos: la Gasolinera (B) y el Centro de datos (C). */
export const ACT3: readonly Quest[] = [
  { id: "informe", act: 3, chapter: "libre", zone: "centro", title: "De vuelta en la 19", brief: "Preséntate ante la capitana en la 19.", how: (k) => `La capitana Raulí está en la Estación 19. Habla con ${k.act}.`, event: "talk", want: ["Capitana Raulí"], goal: 1, strict: true, go: "host", opens: [],
    done: "La capitana casi sonrió. Hay testigos." },
  { id: "torre", act: 3, chapter: "libre", zone: "centro", title: "Otra vez el Edificio X", brief: "Da una vuelta por el Edificio X.", how: () => "Entra al Edificio X y apaga lo que puedas. Si no se puede con todo, también sirve.", event: "tower", goal: 1, strict: true, go: "tower", opens: [],
    done: "Volviste con todas las orejas. De eso se trata." },
  { id: "mundo", act: 3, chapter: "libre", title: "Dos paradas nuevas", brief: "Toma el Metro a la Gasolinera o al Centro de datos.", how: () => "", event: "arrive", want: ["gasolinera", "servidores"], goal: 1, go: null, ride: true, opens: ["zona:gasolinera", "zona:servidores", "tiendas"],
    done: "Son dos zonas y el orden lo eliges tú. Quien te dio su emblema ya te abre su tienda." },

  { ...gas, id: "gas-hola", title: "Huele a gasolina", brief: "Habla con Bidón en la Gasolinera.", how: (k) => `Bidón cuida los surtidores. Habla con ${k.act}.`, event: "talk", want: ["Bidón"], goal: 1, strict: true, go: "host", opens: [],
    done: "Regla uno: lo que arde no es el líquido, es el vapor." },
  { ...gas, id: "gas-turno", title: "Turno en los surtidores", brief: "Carga, lava y cambia ruedas en la Gasolinera.", how: () => "Consigue medalla en Carga justa con Bidón, y en Lavado de autos y Cambio de rueda con Chispita.", event: "play", want: ["fuel", "wash", "tires"], goal: 3, distinct: true, go: "game", opens: [],
    done: "Turno completo. Propina: un aromatizante con forma de pino." },
  { ...gas, id: "gas-derrame", title: "Ni una gota al arroyo", brief: "Contén, descarga y limpia en la Gasolinera.", how: () => "Contén el derrame con Bidón, Descarga segura con Chispita y Arroyo limpio con Totora, en el humedal.", event: "play", want: ["spill", "unload", "stream"], goal: 3, distinct: true, go: "game", opens: [],
    done: "El arroyo lleva agua, hojas y un pato con opiniones." },
  { ...gas, id: "gas-b", title: "La letra B", brief: "Sube el extintor B.", how: (k) => `B son los líquidos que arden. Habla con un bombero de aquí usando ${k.act} y sube el extintor B.`, event: "train", want: ["B"], goal: 1, go: "trainer", opens: [],
    done: "Espuma para tapar el vapor. Con agua, el fuego sale a pasear." },
  { ...gas, id: "gas-ola", title: "Fuego en los surtidores", brief: "Supera una oleada en la Gasolinera.", how: (k) => `Habla con el instructor usando ${k.act}, elige una oleada y lleva el extintor B.`, event: "wave", want: ["gasolinera"], goal: 1, go: "coach", opens: [],
    done: "Ni un surtidor perdido. El de los descuentos, lamentablemente, también se salvó." },
  { ...gas, id: "gas-campo", title: "Cactus con vista", brief: "Planta cuatro cactus en la Loma del Viento.", how: (k) => `En la Loma del Viento, al este, hay cuatro hoyos por cavar. Planta con ${k.act} y mira qué aparece.`, event: "spot", want: ["gas-campo"], goal: 4, strict: true, go: "spot", opens: [],
    done: "La loma tiene sombra chiquita. Por algo se empieza." },
  { ...gas, id: "gas-fotos", title: "Vecinos sin motor", brief: "Fotografía dos animales de la Gasolinera.", how: () => "Un gato colocolo, un coipo y un águila mora viven por aquí. Mochila, cámara y paso corto: dos bastan.", event: "wildshot", want: ["Gato colocolo", "Coipo", "Águila mora"], goal: 2, distinct: true, go: "beast", lit: "bag", opens: [],
    done: "Ninguno usa gasolina y todos llegan a tiempo." },

  { ...datos, id: "datos-hola", title: "La nube ocupa sitio", brief: "Habla con Tronco en el Centro de datos.", how: (k) => `Tronco trabaja en la sala de Nube Oscura. Habla con ${k.act}.`, event: "talk", want: ["Tronco"], goal: 1, strict: true, go: "host", opens: [],
    done: "Regla de la C: primero se corta la corriente." },
  { ...datos, id: "datos-sala", title: "Cables y aire", brief: "Ordena cables y enfría la sala.", how: () => "En la sala, consigue medalla en Cables en orden con Tronco y en Aire frío con Escarcha.", event: "play", want: ["wires", "air"], goal: 2, distinct: true, go: "game", opens: [],
    done: "Los cables, peinados. Las máquinas, frescas." },
  { ...datos, id: "datos-fila", title: "Turno de noche", brief: "Ayuda a Clavija y a Tronco con las filas.", how: () => "Corta la fila y Cámara térmica, con Clavija. Virus en la red, con Tronco. Una medalla en cada uno.", event: "play", want: ["breakers", "thermal", "maze"], goal: 3, distinct: true, go: "game", opens: [],
    done: "El virus pedía disculpas en catorce idiomas. Igual lo sacaron." },
  { ...datos, id: "datos-c", title: "La letra C", brief: "Sube el extintor BC.", how: (k) => `C es fuego con corriente. Habla con un bombero de aquí usando ${k.act} y sube el extintor BC.`, event: "train", want: ["BC"], goal: 1, go: "trainer", opens: [],
    done: "CO₂: apaga sin mojar. El agua y los enchufes siguen peleados." },
  { ...datos, id: "datos-ola", title: "Corto circuito", brief: "Supera una oleada en el Centro de datos.", how: (k) => `Habla con el instructor usando ${k.act} y elige una oleada. Corta la corriente antes de apagar.`, event: "wave", want: ["servidores"], goal: 1, go: "coach", opens: [],
    done: "Se salvó todo, incluidas nueve millones de fotos de almuerzos." },
  { ...datos, id: "datos-campo", title: "Verde con poca agua", brief: "Planta cuatro cactus junto al Observatorio.", how: (k) => `Cerca del Observatorio, al este, hay cuatro hoyos por cavar. Planta con ${k.act} y mira qué aparece.`, event: "spot", want: ["datos-campo"], goal: 4, strict: true, go: "spot", opens: [],
    done: "Un cactus gasta menos agua que una búsqueda. Y pincha menos." },
  { ...datos, id: "datos-fotos", title: "Sin señal, con garras", brief: "Fotografía dos animales del Centro de datos.", how: () => "Cóndor, gato andino, chinchilla y puma andan por el cerro. Mochila, cámara y paso corto: dos bastan.", event: "wildshot", want: ["Cóndor andino", "Gato andino", "Chinchilla chilena", "Puma"], goal: 2, distinct: true, go: "beast", lit: "bag", opens: [],
    done: "Por fin algo en pantalla que mira de vuelta." },
  { ...datos, id: "datos-pruebas", title: "Cinco pruebas", brief: "Reúne cinco pruebas contra Nube Oscura.", how: () => "Están en la sala de Nube Oscura: pantallas, manuales y el despacho del fondo. Tronco te da pistas.", event: "proof", goal: 5, distinct: true, go: "proof", opens: ["pruebas"],
    done: "Plano, correo, informe, contrato y maqueta. Tronco sabrá a quién mandarlos." },

  { id: "general3", act: 3, chapter: "libre", title: "Más oficio", brief: "Suma tres niveles generales.", how: () => "Con un bombero de la Gasolinera o del Centro de datos, suma 3 niveles entre Control y Resistencia.", event: "train", want: ["G3"], goal: 1, go: "trainer", opens: [],
    done: "El chorro llega más lejos y las cejas duran más." },
  { id: "techo", act: 3, chapter: "libre", zone: "gasolinera", title: "Un techo con llave", brief: "Pregunta a Bidón por la Bodega 7.", how: (k) => `Hay un lugar que podría ser tuyo. Habla con Bidón usando ${k.act} y elige «Bodega 7».`, event: "home", goal: 1, go: "host", who: ["Bidón"], opens: ["casas"],
    done: "Una casa se gana ayudando al barrio. El barrio ya empezó a contar." },
];

import { BASE_LOOK, type RabbitLook } from "../actors/rabbitCast";
import type { Outskirts } from "./outskirts";
import { withShops } from "./venueLooks";

/**
 * Alrededores de la Fundidora: el Barrio Yunque al sur, con su campanario; el
 * Río Cobrizo al este, que baja naranja; los montones de escoria al norte, que
 * pueden volver a ser cerro, y las lomas de viento y cobre al oeste.
 */
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
export const CHISPIN_LOOK = look({ species: "goat", fur: "#f0dcc0", light: "#fffaf0", mark: "#c98a5a", marking: "patch", eyes: "happy", girth: 0.92, height: 0.88, outfit: "overalls", cloth: "#c9573f", trim: "#f7cf5b", head: "bandana", headColor: "#3f7f9e", gear: ["scarf"], tempo: 1.4, bounce: 1.4 });

export const FOUNDRY_OUT: Outskirts = withShops<Outskirts>({
  w: 112, d: 104, centerZ: 4, seed: 0xfd1a,
  bare: [{ x: 0, z: -11, w: 21, d: 11 }, { x: 0, z: 4, w: 18, d: 18 }, { x: 0, z: 4, w: 21, d: 11 }, { x: 0, z: 17, w: 4.6, d: 5.4 }, { x: 17, z: -10, w: 7.4, d: 6 }, { x: -17.4, z: -11.4, w: 7.4, d: 3.4 }, { x: -12, z: 21.6, w: 88, d: 4.4 }, { x: -3, z: 41, w: 15, d: 9 }],
  map: {
    kind: "trail",
    streams: [
      { width: 1.7, points: [[33, -49], [36, -40], [32.6, -29], [36.4, -17], [34, -5], [36.6, 6], [35, 18], [38, 31]] },
      { width: 1.5, points: [[40, 46.6], [42.4, 52], [41, 57]] },
    ],
    lake: { x: 39, z: 39, r: 7.4 },
    ponds: [{ x: -42, z: -36, r: 3.5 }],
    paths: [
      // Al norte: de los moldes a los cerros de escoria, con puente al este.
      [[20, -18.8], [20, -24], [12, -29], [0, -30], [-13, -29], [-25, -31], [-37, -31]], [[12, -29], [22, -30], [32.6, -29], [42, -29], [47, -20], [46, -6], [42.6, 4], [36.2, 4], [24.7, 1.4]],
      [[42.6, 4], [46, 15], [49, 28], [50, 41]],
      // Por dentro: la plaza recoge todos los caminos, y uno rodea el edificio.
      [[20, -18.8], [13, -16.4], [12.6, -5], [10, 0.6]], [[24.7, 1.4], [18, 0], [10.4, 2]], [[-24.7, 0.6], [-16, -1.6], [-10.4, 2]], [[20, -18.8], [4, -18.4], [-12.4, -16.4], [-12.6, -4], [-10, 0.6]], [[-9.6, 9.6], [-17, 12.4], [-22, 19]], [[9.6, 9.6], [18, 11.6], [20, 19]],
      // Al oeste: las lomas de cobre.
      [[-25, -31], [-33, -21], [-32, -8], [-31, 0.6], [-24.7, 0.6]], [[-32, -8], [-41, -9], [-48, -2], [-46, 9], [-38, 15], [-34, 19]],
      // Al sur: el Barrio Yunque y la poza.
      [[0, 24.4], [0, 30], [-3, 35.6]], [[0, 30], [-14, 32], [-26, 32], [-33, 24.4]], [[-26, 32], [-38, 35], [-47, 40]], [[-26, 32], [-26, 45], [-14, 50], [2, 50.6], [16, 49], [25, 44], [24, 33], [20, 24.4]], [[0, 30], [12, 32], [24, 33]],
    ],
  },
  bridges: [{ stream: 0, z: -29 }, { stream: 0, z: 4 }],
  pieces: [
    // --- Barrio Yunque
    ["home", 9, 27.6, 4.6, 3.4, 3.4, { variant: 2 }], ["home", -9, 27.8, 4.6, 3.4, 3.4, { variant: 0 }], ["home", -20, 27.8, 4.6, 3.4, 3.4, { variant: 3 }],
    ["home", 17, 38.6, 4.6, 3.4, 3.4, { variant: 1 }], ["home", -18, 42, 4.6, 3.4, 3.4, { variant: 2 }], ["home", -36.4, 28, 4.6, 3.4, 3.4, { variant: 0 }],
    ["belltower", -3, 40.4, 1.7, 1.7, 5.6], ["well", 2, 43, 1.4, 1.4, 2], ["mural", 1.4, 38, 3.6, 0.3, 1.9], ["picnic", -8, 43.4, 2.1, 1.5, 0.74], ["seat", -8, 38.6, 1.6, 0.6, 0.8],
    ["minecart", -13.4, 36.4, 1.6, 0.9, 1.1, { variant: 0 }], ["minecart", 8.4, 35.6, 1.6, 0.9, 1.1, { variant: 1 }], ["anvil", -21.8, 35.5, 1.4, 0.9, 1], ["quench", -21.8, 38.1, 1.1, 1.1, 0.9],
    ["fruittree", -34, 44, 1, 1, 2.7, { variant: 2 }], ["fruittree", -41, 47, 1, 1, 2.7, { variant: 0 }], ["fruittree", -50, 46, 1, 1, 2.7, { variant: 1 }], ["carrots", -46, 31, 5, 1.4, 0.4], ["scarecrow", -50.4, 34.6, 0.7, 0.5, 1.8],
    ["dumpster", 19.6, 33.6, 2, 1.1, 1.15, { fire: "A", name: "contenedor del barrio" }], ["crate", 13, 34.8, 1, 0.9, 0.8, { fire: "A", name: "leña apilada" }], ["scrap", -14.6, 46.4, 1.8, 1.3, 0.9, { fire: "D", name: "viruta abandonada" }], ["panel", 5.2, 33.6, 1, 0.5, 1.6, { fire: "C", name: "farol estropeado" }],
    ["court", -37.4, 40.6, 4.6, 2.6, 0.9],
    // --- Río Cobrizo y la Poza
    ["netpost", 30.6, 12.4, 1.4, 0.5, 1.2], ["fishing", 30.1, 39, 0.5, 1.2, 1.1, { rot: Math.PI / 2 }], ["blanket", 21, 49.4, 2.2, 1.9, 0.1, { variant: 0 }], ["quilt", 51.6, 45.4, 2.2, 2, 0.1], ["birdhouse", 46.4, 32, 0.5, 0.5, 2.2],
    ...[[31.4, 32], [32, 45.6], [45.6, 33], [47.4, 38], [45.8, 44.8], [33, 25.4], [40, 23.4], [31, 35]].map(([x, z], i): Outskirts["pieces"][number] => ["reeds", x, z, 1.4, 1.4, 1.5, { variant: i }]),
    ["drums", 45.4, 0, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "bidones de Evilla" }], ["truck", 43, -13, 4.4, 1.9, 2.2, { fire: "B", name: "camión sin matrícula" }], ["fruittree", 51, -10, 1, 1, 2.7, { variant: 3 }], ["log", 50.6, 10, 2.2, 0.62, 0.5, { fire: "A", name: "pastizal seco" }],
    // --- Cerros de escoria
    ["slag", -6, -37, 5, 4, 2.6, { variant: 0 }], ["slag", 7, -39.6, 6, 4.4, 3, { variant: 1 }], ["slag", -18, -38.6, 5, 4, 2.4, { variant: 2 }], ["slag", 24, -38, 5, 4, 2.6, { variant: 1 }], ["minecart", 1, -33.4, 1.6, 0.9, 1.1, { variant: 2 }],
    ["scrap", 14, -34, 1.8, 1.3, 0.9, { variant: 1, fire: "D", name: "viruta de aluminio" }], ["ingot", -12, -33.6, 1.8, 1.2, 0.8, { fire: "D", name: "lingotes olvidados" }], ["log", 27, -34.6, 2.2, 0.62, 0.5, { variant: 1, fire: "A", name: "traviesas viejas" }], ["hive", -28, -38, 0.8, 0.7, 1.1],
    ["fishing", -42, -31.6, 0.5, 1.2, 1.1, { rot: Math.PI }], ["blanket", -49, -31, 2.2, 1.9, 0.1, { variant: 2 }],
    // --- Lomas de Cobre
    ["windmill", -43, -17, 1, 1, 6.6, { variant: 0 }], ["windmill", -51, -8, 1, 1, 7, { variant: 1 }], ["windmill", -40.4, 4, 1, 1, 6.2, { variant: 2 }], ["solar", -29.6, -14, 2.8, 1.3, 1], ["solar", -29.6, -18, 2.8, 1.3, 1], ["birdhouse", -37, -4, 0.5, 0.5, 2.2],
    ["panel", -28.6, -5, 1, 0.5, 1.6, { fire: "C", name: "inversor solar" }], ["haybale", -50.6, 13, 1.6, 1.4, 1.4, { fire: "A", name: "fardo de paja" }], ["haybale", -43, 20, 1.6, 1.4, 1.4, { fire: "A", name: "fardo de paja" }], ["quilt", -47.4, -14.6, 2.2, 2, 0.1],
  ],
  fires: [[-49.6, -44], [50, -44]],
  marks: [
    { name: "La nave", x: 0, z: -11 }, { name: "Plaza del Engranaje", x: 0, z: 5 }, { name: "Barrio Yunque", x: -14, z: 47 }, { name: "Poza del Cobrizo", x: 38, z: 39 }, { name: "Cerros de Escoria", x: 2, z: -43 },
    { name: "Lomas de Cobre", x: -44, z: -11 }, { name: "Pozo Viejo", x: -42, z: -40 }, { name: "Otra orilla", x: 46, z: -24 },
  ],
  grow: { tree: 150, rock: 52, undergrowth: 560, flower: 720 },
  folk: [
    { name: "Remanso", job: "Barquero del Cobrizo", x: 27.4, z: 41, roams: true, look: look({ species: "beaver", fur: "#8a6a50", light: "#eadac0", mark: "#5c4433", eyes: "sleepy", brows: 0, girth: 1.12, outfit: "stripes", cloth: "#3f8f86", trim: "#fff6e4", head: "straw", headColor: "#d9b56a", gear: ["scarf"], tempo: 0.75 }), lines: [
      "El río se llama Cobrizo por la puesta de sol. Era un piropo, no una receta.",
      "Hace dos años que no lleva a nadie: quien metía el remo sacaba un palo naranja.",
      "Los camiones venían de noche, con los faros apagados. El río no tiene faros, pero se dio cuenta.",
      "Factura me contó adónde llevaba los bidones. Lloró tanto que casi limpia el río él solo.",
      "Un pez volvió ayer. Dio una vuelta, puso cara de «ya veremos» y se quedó.",
      "En la otra orilla, contra el viento, se espera mejor el paso de un fuego. El agua no arde. Si está limpia.",
      "¿Una carrera en canoa? Ven a la caña de la poza. Yo remo despacio. Pero desde los seis años.",
    ] },
    { name: "Pizarra", job: "Geóloga de cerros", x: -2.6, z: -31.8, roams: true, look: look({ species: "mouse", fur: "#8f97a6", light: "#eef1f5", mark: "#626b7c", ears: "mouse", eyes: "round", brows: 1, girth: 0.96, height: 0.92, outfit: "vest", cloth: "#7a4f8a", trim: "#f2d25a", head: "explorer", headColor: "#6b5a44", gear: ["glasses", "satchel"], tempo: 1.2 }), lines: [
      "Esto no es un cerro: es basura con altura. Escoria. Pero tiene futuro, como yo.",
      "Las piedras no se aburren. Lo he comprobado. Llevo nueve años mirándolas.",
      "Con tierra buena y raíces, un montón de escoria vuelve a ser monte. Tarda. A las piedras les da igual.",
      "Evilla escribió en su folleto «paisaje lunar». ¡La luna no tiene vecinos aguas abajo!",
      "Ese polvo gris es aluminio. No lo soples, no lo barras y, sobre todo, no estornudes.",
      "Encontré un fósil de helecho debajo del horno. Aquí ya hubo un bosque. Puede haber otro.",
    ] },
    { name: "Campanela", job: "Campanera del barrio", x: -5.6, z: 37.6, roams: true, look: look({ species: "sheep", fur: "#fbf3e6", light: "#ffffff", mark: "#dcc9ac", eyes: "lashes", outfit: "dress", cloth: "#3f7f9e", trim: "#f7cf5b", head: "flower", headColor: "#e8742e", gear: ["scarf"], tempo: 1, bounce: 1.1 }), lines: [
      "Un toque, la hora. Dos toques, hay pan. Tres toques: todos a la plaza, sin correr y sin volver atrás.",
      "Badajo hizo esta campana. La probó con la oreja puesta. Por eso grita.",
      "Ensayamos la evacuación el primer lunes del mes. El récord es de dos minutos. Lo tiene la abuela Romana, con andador.",
      "Evilla se quejó del ruido. Les contesté tocando.",
      "Al salir se cierra la puerta, sin llave. Una puerta cerrada le roba al fuego media hora.",
      "Los caracoles suben a la torre cuando llueve. Nadie sabe por qué. Yo sí: por las vistas.",
    ] },
    { name: "Tenaza", job: "Herrera jubilada", x: -19.4, z: 33.6, look: look({ species: "gorilla", fur: "#5a5560", light: "#cfc4c0", mark: "#3f3b45", eyes: "stern", brows: 0, girth: 1.16, height: 1.05, outfit: "apron", cloth: "#7a4a30", trim: "#e0a23a", gear: ["glasses", "mug"], tempo: 0.65, bounce: 0.6 }), lines: [
      "A Fragua le enseñé yo. A tener paciencia, también. Eso aún no lo domina.",
      "El hierro perdona un golpe mal dado. El fuego, no. Por eso se empieza por el fuego.",
      "Cuarenta años de fragua y diez dedos. Cuéntalos. No es suerte: son los guantes.",
      "Me pidieron hacer cerraduras para las salidas de emergencia. Les hice un llavero con forma de «no».",
      "La chispa salta a diez metros. La maleza no se aparta. Haz tú la resta.",
      "Todos preguntan cómo se apaga un metal ardiendo. Nadie pregunta cómo se guarda para que no arda.",
    ] },
    { name: "Romero Viento", job: "Pastor de molinos", x: -39.6, z: -7, roams: true, look: look({ species: "dog", fur: "#c9b8a0", light: "#fbf4e8", mark: "#8f7a60", marking: "blaze", eyes: "happy", height: 1.04, outfit: "sweater", cloth: "#b5402f", trim: "#fff3dc", head: "beret", headColor: "#3b4a5a", gear: ["scarf"], tempo: 1.1, bounce: 1.1 }), lines: [
      "Pastoreo molinos. No se escapan, pero yo los cuento por si acaso. Uno, dos, tres. Bien.",
      "Con lo que dan estos tres, la fundidora podría apagar el horno de carbón. Se lo dije. Se rieron. En la oscuridad: se les fue la luz.",
      "Cuando el viento baja de la loma, trae olor a tomillo. Cuando sube, a metal. Voto por el tomillo.",
      "Más de treinta de calor, más de treinta de viento y menos de treinta de humedad: ese día no se enciende ni una cerilla.",
      "¡Tengo un volantín hecho con un plano de Evilla! Vuela fatal. Como sus ideas.",
      "Súbete conmigo al molino de arriba. ¡Hay viento para dos!",
    ] },
    { name: "Chispín", job: "Aprendiz de campanero", x: 6, z: 31.6, roams: true, look: CHISPIN_LOOK, lines: [
      "¡Me llamo Chispín y no quemo nada! Lo pone en mi camiseta. La hizo mi mamá.",
      "Hebilla me dejó probarme el casco. Vi todo oscuro. ¡Estaba al revés!",
      "Casco, careta, guantes, delantal y botas. ¡Y merienda! Son seis cosas.",
      "Un día toqué la campana tres veces por error. ¡Salió todo el barrio! Me aplaudieron. Y luego, castigo.",
      "Cuando sea mayor voy a apagar fuegos ANTES de que empiecen. Se puede. Me lo dijo Tenaza.",
      "¿Guerra de agua? ¡En el pozo! ¡Agua limpia, eh! ¡Conmigo ganas! O te mojo yo.",
    ] },
    { name: "Tomillo", job: "Apicultor de la loma", x: -26, z: -35, roams: true, look: look({ species: "bear", fur: "#a87a4a", light: "#f4dfb8", mark: "#7a5430", eyes: "sleepy", girth: 1.2, height: 1.06, outfit: "coat", cloth: "#fff3dc", trim: "#f2c43f", head: "straw", headColor: "#e8cf8a", gear: ["satchel"], tempo: 0.7, bounce: 0.8 }), lines: [
      "Un oso con colmenas. Sí, ya. El primer mes no hubo miel. El segundo, tampoco. Ahora me controlo.",
      "Uso humo para calmar a las abejas. Con cubo de agua al lado y sin pasto seco cerca. Siempre.",
      "Mis abejas volaban hasta el río a beber. Volvían naranjas. Creí que era moda.",
      "La flor crece hasta en la escoria. Es terca. Me cae bien.",
      "Un día sin viento, una colilla y un señor con corbata de Nube Oscura. Perdí seis colmenas. Él, un zapato.",
      "Ven a la colmena. Si vas conmigo, te dejan saltar. Si vas solo, te persiguen saltando.",
    ] },
  ],
  care: [
    { id: "fd-rio", title: "Devolverle el nombre al río", scene: "El río ha recuperado su color, y su nombre.", giver: "Remanso", label: "Poner una barrera absorbente", name: "Barrera", work: 1.6, before: "oil", after: "boom", clears: true, token: "lingote", pay: 5,
      ask: "Los bidones de Evilla dejaron seis manchas en la orilla. Cada marea que baja se lleva un poco al pueblo de al lado. Con seis barreras lo paramos aquí. ¿Te vienes?",
      done: "Azul. ¿Lo ves? Azul de verdad. Mañana saco la barca. Hoy no puedo, que se me ha metido río en los ojos.",
      spots: [[33.4, -22], [34, -11], [33, 0], [34, 10], [32.8, 21], [34.6, 28]],
      lessons: ["Un metal pesado en el río acaba en el pez, y del pez, en el plato.", "Los residuos de fundición se entregan a un gestor. Nunca al desagüe ni al río.", "Quien denuncia un vertido protege a todos los que viven aguas abajo."] },
    { id: "fd-escoria", title: "El cerro que vuelve", scene: "Sobre la escoria crecen raíces. El cerro vuelve.", giver: "Pizarra", label: "Plantar sobre la escoria", name: "Plantar", work: 1.7, before: "hole", after: "sprout", token: "lingote", pay: 5,
      ask: "He traído tierra buena y siete arbolitos que aguantan lo que les echen. Literalmente. ¿Los plantas al pie de los montones? Las raíces harán el resto.",
      done: "Siete raíces agarrando basura para que no baje al río. En cincuenta años será un cerro. Yo tomaré notas.",
      spots: [[-2, -38.6], [2.6, -36.4], [12, -36.6], [-12, -37], [-22.6, -35], [19.4, -34], [28.6, -31.6]],
      lessons: ["Las raíces sujetan la escoria y evitan que la lluvia la lleve al río.", "Hay plantas que limpian el suelo: absorben los metales poco a poco.", "Un cerro verde levanta menos polvo. Y menos polvo es menos riesgo."] },
    { id: "fd-pozo", title: "Agua para la campana", scene: "La campana ya tiene agua detrás, por si algún día llama.", giver: "Campanela", label: "Cerrar la fuga", name: "Cerrar", work: 1.3, before: "drip", clears: true, token: "lingote", pay: 5,
      ask: "La red contra incendios del barrio pierde por cinco sitios. Si un día toco tres veces y no sale agua… mejor no lo pienso. ¿Las cierras?",
      done: "¡Presión perfecta! He abierto la manguera para probar y he duchado a Badajo. Dice que gracias. O «¿qué?». Una de las dos.",
      spots: [[13.6, 30.4], [-12.6, 38], [-30.8, 30], [11.6, 41], [-23.4, 47]],
      lessons: ["Una boca de incendio sin presión es un adorno rojo.", "La red contra incendios se prueba cada año, antes del verano.", "Delante de una boca de incendio no se aparca. Ni un momentito."] },
    { id: "fd-chatarra", title: "Metal con otra vida", scene: "Lo que se tiraba se funde de nuevo. El metal no se cansa.", giver: "Chispín", label: "Recoger la chatarra", name: "Recoger", work: 0.8, before: "slagbit", token: "lingote", pay: 5, suit: "felipe-taller",
      ask: "¡Hay trozos de metal por todas partes! Mi amiga se cortó con uno. ¡Ocho! Los he contado con los dedos y con uno prestado. ¿Los recoges? ¡Yo vigilo!",
      done: "¡Fragua los ha fundido y ha hecho un columpio! Y Felipe se ha quitado la corbata para ayudar. ¡La corbata! Le han dado ropa de taller. Mírala con tus personajes.",
      spots: [[-29, 26.4], [-40, 37], [27.6, 27.6], [28, -9], [40.6, -21], [-27.6, 8], [-36, -26], [48, 21]],
      lessons: ["Reciclar aluminio gasta veinte veces menos energía que sacarlo de la mina.", "La viruta fina no se junta con la chatarra: va aparte, seca y tapada.", "El metal se puede fundir una y otra vez sin que pierda nada."] },
    { id: "fd-maleza", title: "Diez metros de paz", scene: "Diez metros de paz alrededor de cada casa.", giver: "Tenaza", label: "Retirar maleza seca", name: "Despejar", work: 1.1, before: "brush", token: "lingote", pay: 5,
      ask: "Las chispas de la fragua saltan diez metros. Hay siete matas secas a cinco. Yo sé forjar una espada, pero eso solo lo arregla quien se agacha.",
      done: "Limpio. Ahora la chispa cae, se aburre y se apaga. Así se gana. Sin espada.",
      spots: [[-5, 25.4], [13, 26.4], [-14.6, 30.4], [-24.6, 29.6], [21.4, 42], [-14, 39.6], [-29.6, 36]],
      lessons: ["Las chispas de cortar o soldar viajan más de diez metros.", "Después de un trabajo con chispas, alguien se queda vigilando media hora.", "Suelo limpio, cubo de arena y extintor a mano: y luego se enciende la fragua."] },
  ],
  secrets: [
    { id: "fd-canoa", who: "Remanso", x: 30.1, z: 39, game: "canoe", label: "Carrera con Remanso", found: "¡Juego secreto! Remanso ha vuelto a mojar el remo.", hint: "la caña de la poza" },
    { id: "fd-caracoles", who: "Campanela", x: -3, z: 42.2, game: "snails", label: "Los caracoles de la torre", found: "¡Juego secreto! Campanela conoce a todos los caracoles de la torre.", hint: "el campanario" },
    { id: "fd-volantin", who: "Romero Viento", x: -43, z: -15.4, game: "kite", label: "Volar el plano de Evilla", found: "¡Juego secreto! Por fin ese plano sirve para algo.", hint: "el molino de arriba" },
    { id: "fd-agua", who: "Chispín", x: 2, z: 44.6, game: "water", label: "Guerra de agua con Chispín", found: "¡Juego secreto! Agua limpia y reglas de cabrito.", hint: "el pozo de la plaza" },
    { id: "fd-abejas", who: "Tomillo", x: -28, z: -36.8, game: "bees", label: "Saltar con las abejas de Tomillo", found: "¡Juego secreto! Con Tomillo, las abejas juegan.", hint: "la colmena de los cerros" },
  ],
  finale: { who: "Tenaza", hero: "chispin", scene: "Esta noche la campana no toca a fuego. Toca a merienda.", text: "Trae esa silla. El río lleva su color. La escoria tiene raíces. La campana tiene agua detrás y la chispa no encuentra dónde caer. ¿Oyes el barrio? No se oye nada. Eso es lo que hemos forjado: nada. El mejor trabajo de mi vida. Evilla vendía fuego y Nube Oscura vendía humo; los dos contaban con que nadie mirase. Pero tú miraste. Se puede apagar un metal ardiendo, sí, con polvo y con suerte. Pero solo la prevención nos puede salvar. Anda, llévate a Chispín. Ha hecho una lista de seis cosas y la sexta es la merienda." },
}, "fundidora");

export const FOUNDRY_HABITS = {
  "Remanso": [["lookout", "Hoy baja azul. Azulito.", "Allí. Un pez. ¡Buenas!"], ["listen", "El río suena a río. Por fin."], ["yawn"], ["nod"]],
  "Pizarra": [["think", "Basalto. No. Un botón."], ["write", "Año nueve: la piedra sigue quieta."], ["dust", "Polvo de cuarzo. Me favorece."], ["count", "Capa uno, capa dos, capa Evilla…"]],
  "Campanela": [["sing", "♪ Dong, dong, hay pan… ♪"], ["count", "Dos minutos y tres segundos. ¡Se puede mejorar!"], ["wave"], ["dance"]],
  "Tenaza": [["warm", "Café de fragua: negro y con chispa."], ["count", "Diez dedos. Bien."], ["nod"], ["lookout", "Humo blanco: pan. Humo negro: a correr."]],
  "Romero Viento": [["count", "Uno, dos, tres. No falta ninguno."], ["sniff", "Tomillo. Hoy es buen día."], ["dance", "♪ Gira, gira, molinera… ♪"], ["lookout", "Ráfagas del oeste. Nada de cerillas."]],
  "Chispín": [["hop", "¡Dong! ¡Dong! ¡Do…! ¡Que no, que es de mentira!"], ["salute", "¡Seis de seis, jefa!"], ["count", "Casco, careta, guantes… ¡merienda!"], ["laugh"]],
  "Tomillo": [["sniff", "Miel. No. Contrólate."], ["nap", "Zzz… bzz… zzz…"], ["taste", "Una gota. Por control de calidad.", "Dos gotas. El control debe ser exhaustivo."], ["listen", "Están contentas: zumban en do."]],
} as const;
export const FOUNDRY_HAUNTS = {
  "Remanso": ["fishing", "reeds", "netpost"], "Pizarra": ["slag", "minecart"], "Campanela": ["belltower", "well", "mural"], "Romero Viento": ["windmill", "solar"], "Chispín": ["belltower", "minecart", "home"], "Tomillo": ["hive", "slag"],
};
export const FOUNDRY_FRIENDS: Array<[string, string, string, string]> = [
  ["Chispín", "Tenaza", "¡No he quemado nada hoy!", "Y son las diez de la mañana. Vas bien."], ["Campanela", "Chispín", "¿Quién ha tocado la campana?", "¡El viento! ¡Tres veces! ¡Con mis manos!"],
  ["Pizarra", "Tomillo", "Te he traído una piedra.", "Sabe a poco. Digo… gracias."], ["Tomillo", "Campanela", "¿Un toque es miel?", "Un toque es la una, Tomillo."],
];

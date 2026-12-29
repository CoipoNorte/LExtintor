import { BASE_LOOK, COATS, type RabbitLook } from "../actors/rabbitCast";
import type { Outskirts } from "./outskirts";
import { withShops } from "./venueLooks";

/**
 * Alrededores del Centro de datos: la Colonia Antena al sur, el embalse que da
 * de beber a las máquinas al este, el bosque de lengas al norte y, al oeste, la
 * loma del observatorio. Enfriar mil servidores cuesta un río: aquí se cuida.
 */
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
export const COMETA_LOOK = look({ species: "monito", ...COATS.monito, eyes: "wide", girth: 1.02, height: 0.94, outfit: "coat", cloth: "#3b4a7a", trim: "#f2d25a", head: "beanie", headColor: "#6a5fb0", gear: ["scarf"], tempo: 0.8, bounce: 0.8 });

export const SERVER_OUT: Outskirts = withShops<Outskirts>({
  w: 112, d: 104, centerZ: 4, seed: 0xdc1a,
  bare: [{ x: 0, z: -11, w: 21, d: 11 }, { x: 0, z: 4, w: 18, d: 18 }, { x: 0, z: 4, w: 21, d: 11 }, { x: 0, z: 17, w: 4.6, d: 5.4 }, { x: 17.6, z: -11.4, w: 8, d: 3.4 }, { x: 12, z: 21.6, w: 88, d: 4.4 }, { x: 2, z: 41, w: 15, d: 9 }],
  map: {
    kind: "trail",
    streams: [
      { width: 1.6, points: [[-32, -49], [-35, -40], [-31.6, -30], [-36, -18], [-34, -6], [-36.4, 6], [-34.6, 18], [-37, 31]] },
      { width: 1.5, points: [[-40, 46.4], [-42, 52], [-40.6, 57]] },
    ],
    lake: { x: -38, z: 38.8, r: 7.6 },
    ponds: [{ x: 41, z: -36, r: 3.6 }],
    paths: [
      // Al norte: el bosque de lengas y la laguna.
      [[-9, -18.8], [-9, -24], [-8, -29], [-20, -31], [-31.8, -30], [-41, -29], [-47, -20], [-46, -6], [-42, 3], [-35.6, 3], [-24.7, 3]],
      [[-8, -29], [6, -31], [18, -30], [30, -31], [37, -30.6]],
      // Por dentro: la plaza recoge todos los caminos, y uno rodea el edificio.
      [[-9, -18.8], [-12.4, -14], [-12.6, -4], [-10, 1.6]], [[-24.7, 3], [-16, 3.6], [-10.4, 3.4]], [[24.7, -1.2], [18, 0], [10.4, 2]], [[-9, -18.8], [3, -17.8], [13, -15], [12.4, -6], [10, 0]], [[-9.6, 9.6], [-17, 12.4], [-20, 19]], [[9.6, 9.6], [18, 11.6], [24, 19]],
      // Al este: la loma del observatorio.
      [[30, -31], [33, -20], [32, -8], [31, -1], [24.7, -1.2]], [[32, -8], [41, -9], [47, -3], [46, 8], [38, 14], [34, 19]],
      // Al sur: la Colonia Antena y la orilla.
      [[0, 24.4], [0, 30], [2, 35.6]], [[0, 30], [14, 32], [26, 32], [33, 24.4]], [[26, 32], [37, 35], [46, 40]], [[26, 32], [26, 45], [14, 50], [-2, 50.6], [-16, 49], [-25, 44], [-24, 33], [-20, 24.4]], [[0, 30], [-12, 32], [-24, 33]],
      [[-42, 3], [-45, 14], [-48, 27], [-49.6, 40]],
    ],
  },
  bridges: [{ stream: 0, z: -30 }, { stream: 0, z: 3 }],
  pieces: [
    // --- Colonia Antena
    ["home", -9, 27.6, 4.6, 3.4, 3.4, { variant: 3 }], ["home", 9, 27.8, 4.6, 3.4, 3.4, { variant: 1 }], ["home", 20, 27.8, 4.6, 3.4, 3.4, { variant: 2 }],
    ["home", -17, 38.6, 4.6, 3.4, 3.4, { variant: 0 }], ["home", 17.4, 42, 4.6, 3.4, 3.4, { variant: 3 }], ["home", 36.4, 28, 4.6, 3.4, 3.4, { variant: 1 }],
    ["well", 4.6, 42.8, 1.4, 1.4, 2], ["mural", -1.6, 38.4, 3.6, 0.3, 1.9], ["picnic", -1.6, 43.4, 2.1, 1.5, 0.74], ["seat", 7.6, 39, 1.6, 0.6, 0.8], ["plant", 8.4, 44, 0.8, 0.8, 1],
    ["dish", 11.8, 38.4, 1, 1, 3.2, { variant: 0 }], ["fruittree", 33.6, 44, 1, 1, 2.7, { variant: 1 }], ["fruittree", 40, 47, 1, 1, 2.7, { variant: 0 }], ["fruittree", 50, 46, 1, 1, 2.7, { variant: 3 }], ["carrots", 45, 31, 5, 1.4, 0.4], ["scarecrow", 49, 34.6, 0.7, 0.5, 1.8],
    ["dumpster", 14.6, 35.2, 2, 1.1, 1.15, { fire: "A", name: "contenedor de cartón" }], ["panel", -5.4, 34.6, 1, 0.5, 1.6, { fire: "C", name: "caja de conexiones" }], ["crate", 30.4, 38, 1, 0.9, 0.8, { fire: "A", name: "cajas de mudanza" }], ["motorbike", -19.6, 34.6, 1.8, 0.7, 1.1, { fire: "B", name: "moto mal aparcada" }],
    ["court", 37.4, 40.6, 4.6, 2.6, 0.9],
    // --- El embalse
    ["netpost", -30.4, 12, 1.4, 0.5, 1.2], ["fishing", -28.9, 38.8, 0.5, 1.2, 1.1, { rot: -Math.PI / 2 }], ["blanket", -22, 48.6, 2.2, 1.9, 0.1, { variant: 0 }], ["quilt", -50.6, 45, 2.2, 2, 0.1], ["birdhouse", -46, 31, 0.5, 0.5, 2.2],
    ...[[-30.4, 31.6], [-31, 45.4], [-44.6, 32.4], [-46.8, 37], [-45, 44.6], [-32.4, 25], [-39.4, 23], [-30, 34.4]].map(([x, z], i): Outskirts["pieces"][number] => ["reeds", x, z, 1.4, 1.4, 1.5, { variant: i }]),
    // --- Bosque de lengas
    ["hive", -14, -37, 0.8, 0.7, 1.1], ["birdhouse", 9, -25.6, 0.5, 0.5, 2.2], ["quilt", 4, -39, 2.2, 2, 0.1], ["fishing", 41, -31.4, 0.5, 1.2, 1.1, { rot: Math.PI }], ["blanket", 48, -31, 2.2, 1.9, 0.1, { variant: 2 }],
    ["log", -4, -36, 2.2, 0.62, 0.5, { fire: "A", name: "tronco seco" }], ["log", 14, -36.6, 2.2, 0.62, 0.5, { variant: 1, fire: "A", name: "tronco seco" }], ["crate", 24, -35.4, 1, 0.9, 0.8, { fire: "A", name: "estacas de obra" }], ["haybale", -44, -36, 1.6, 1.4, 1.4, { fire: "A", name: "fardo de paja" }],
    // --- Loma del Observatorio
    ["telescope", 43.6, -5.4, 1.2, 1.2, 1.7], ["dish", 38.6, -15, 1, 1, 3.6, { variant: 1 }], ["dish", 50, -12, 1, 1, 4, { variant: 2 }], ["windmill", 51, 4, 1, 1, 6.8, { variant: 0 }], ["windmill", 40.6, 3.6, 1, 1, 6.2, { variant: 2 }],
    ["solar", 29.4, -14, 2.8, 1.3, 1], ["solar", 29.4, -18, 2.8, 1.3, 1], ["solar", 41, 18.4, 2.8, 1.3, 1], ["solar", 46, 18.4, 2.8, 1.3, 1],
    ["panel", 28.6, -4.6, 1, 0.5, 1.6, { fire: "C", name: "inversor solar" }], ["genset", 40, 9.6, 3.4, 1.5, 1.7, { fire: "B", name: "generador abandonado" }], ["log", 50.4, 12.6, 2.2, 0.62, 0.5, { fire: "A", name: "pastizal seco" }], ["quilt", 47.4, -15.6, 2.2, 2, 0.1],
    // --- La otra orilla
    ["fruittree", -51, -13, 1, 1, 2.7, { variant: 2 }], ["fruittree", -51.6, 4, 1, 1, 2.7, { variant: 1 }], ["ups", -42, -13.4, 2.6, 0.9, 1.6, { fire: "C", name: "baterías tiradas" }], ["crate", -50, 18, 1, 0.9, 0.8, { variant: 1, fire: "A", name: "cajas de cartón" }],
  ],
  fires: [[49, -44], [-50, -44]],
  marks: [
    { name: "Nube Oscura", x: 0, z: -11 }, { name: "Plaza de Fibra", x: 0, z: 5 }, { name: "Colonia Antena", x: 14, z: 47 }, { name: "Embalse", x: -38, z: 38.8 }, { name: "Bosque de lengas", x: -4, z: -40 },
    { name: "Observatorio", x: 43, z: -10 }, { name: "Laguna Espejo", x: 41, z: -41 }, { name: "Vega", x: -46, z: -10 },
  ],
  grow: { tree: 165, rock: 42, undergrowth: 580, flower: 800 },
  folk: [
    { name: "Compuerta", job: "Guarda del embalse", x: -26.4, z: 40.6, roams: true, look: look({ species: "beaver", fur: "#7a5a40", light: "#e8d2b2", mark: "#50382a", eyes: "stern", brows: 1, girth: 1.12, outfit: "vest", cloth: "#e0a23a", trim: "#2f5f8a", head: "cap", headColor: "#2f5f8a", gear: ["badge"], tempo: 0.85 }), lines: [
      "Este embalse bajó dos metros en un año. No llovió menos: enfriaron más.",
      "Cada vez que alguien guarda ocho fotos iguales del almuerzo, una máquina suda. Y luego bebe. De aquí.",
      "Tronco es primo mío. Él construye redes y yo presas. En Navidad discutimos por los cables.",
      "Nube Oscura midió el río con una regla de plástico. La regla salió flotando. La medida, también.",
      "El agua caliente que devuelven atonta a los peces. Tres grados de más y se quedan mirando la pared.",
      "Los helicópteros cargan aquí cuando hay incendio. Si está seco, cargan disculpas.",
      "Hay una piedra plana en la orilla que llevo años guardando. Ven a la caña y la tiramos.",
    ] },
    { name: "Cometa", job: "Astrónoma sin sueldo", x: 42.4, z: -7.4, roams: true, look: COMETA_LOOK, lines: [
      "Duermo veinte horas. Las otras cuatro miro estrellas. Tengo la vida muy organizada.",
      "Desde aquí se veían tres mil estrellas. Encendieron el cartel de Nube Oscura y quedaron cuarenta.",
      "La luz que sobra de noche confunde a las aves. Y a mí. Saludé a una farola creyendo que era Venus.",
      "Esa constelación se llama El Extintor. La he nombrado yo. Es la más útil de todas.",
      "Vi un punto naranja en el monte, y no era Marte. Avisé enseguida. A veces mirar el cielo salva el suelo.",
      "Risco Alto quiso comprar una estrella. Le vendí una. No le dije que se apagó hace mil años.",
      "¿Te quedas conmigo en el telescopio? Se unen los puntos y sale el cielo.",
    ] },
    { name: "Reciclón", job: "Doctor de aparatos", x: 12, z: 34, roams: true, look: look({ species: "mouse", fur: "#c4b7a4", light: "#f6efe4", mark: "#8d7f6c", ears: "mouse", eyes: "round", girth: 0.94, height: 0.9, outfit: "coat", cloth: "#eef3f5", trim: "#3fae8c", head: "none", gear: ["glasses", "satchel"], tempo: 1.3 }), lines: [
      "¡Paciente estable! Era una tostadora. Ahora es una tostadora con autoestima.",
      "Un teléfono lleva oro, cobre y litio. Tirarlo al río es tirar una joyería que además muerde.",
      "La batería hinchada no se opera. Se aísla, se avisa y se le habla con cariño desde lejos.",
      "Nube Oscura cambia los servidores cada año y tira los viejos en la vega. ¡Les late todavía el ventilador!",
      "Mi impresora solo imprime cuando quiere. La respeto. Es la única con sindicato.",
      "¿Truco del doctor? Apagar, esperar diez segundos y encender. Sirve también para personas.",
    ] },
    { name: "Lenga", job: "Guardabosques", x: -6.4, z: -31.2, roams: true, look: look({ species: "goat", fur: "#b8694a", light: "#f6e0cc", mark: "#7f3f2c", marking: "blaze", eyes: "lashes", brows: 1, height: 1.04, outfit: "coat", cloth: "#7a2f2a", trim: "#f0c98a", head: "explorer", headColor: "#6b4a30", gear: ["satchel"], tempo: 1 }), lines: [
      "Las lengas se ponen rojas en otoño. No arden: presumen.",
      "Marcaron cuarenta árboles con pintura para talarlos. Yo pinté los otros mil. Que adivinen.",
      "«Fase uno: despejar». Un bosque no estorba. Lo que estorba es el maletín.",
      "Una línea eléctrica entre ramas secas es una chispa esperando viento.",
      "La hojarasca guarda la humedad, si la dejas en paz. Amontonada y seca, es yesca.",
      "Los pájaros dejaron de anidar por el zumbido. Con casitas, vuelven. Son orgullosos, pero no tanto.",
      "Ven a la casita del claro. Conmigo bajan. Les he enseñado a no tenerme miedo. A mí, con estos cuernos.",
    ] },
    { name: "Buzón", job: "Cartero de la Colonia", x: 2.6, z: 33.6, roams: true, look: look({ species: "dog", fur: "#f0e0c4", light: "#fffaf0", mark: "#6f5540", marking: "spots", eyes: "happy", outfit: "shirt", cloth: "#3f7fb0", trim: "#f2c43f", head: "cap", headColor: "#3f7fb0", gear: ["satchel"], tempo: 1.45, bounce: 1.3 }), lines: [
      "¡Carta para ti! No, para el de al lado. ¡Carta para el de al lado!",
      "Un correo electrónico viaja en un segundo. Mis cartas, en dos días. ¡Pero las mías huelen a sobre!",
      "Soy un perro cartero. Sí, me persigo a mí mismo. Ya me lo han dicho.",
      "Llevé una caja de Evilla con la etiqueta «No agitar». La agité. Sonaba a excusas.",
      "Sé por dónde se sale de cada casa de la Colonia. Si hay humo, voy puerta por puerta. ¡Ladrando!",
      "¿Un partido? En la cancha, conmigo. ¡La pelota SIEMPRE la devuelvo! Es mi único defecto en el tenis.",
    ] },
    { name: "Abuela Dial", job: "Radioaficionada", x: -14, z: 42.4, look: look({ species: "cat", fur: "#e9e2d8", light: "#ffffff", mark: "#b9a99a", marking: "socks", eyes: "sleepy", girth: 1.12, height: 0.94, outfit: "sweater", cloth: "#b5503f", trim: "#f7e3c0", head: "headphones", headColor: "#4f4a58", gear: ["glasses", "mug"], tempo: 0.6 }), lines: [
      "Aquí Abuela Dial, en la onda corta y la manta larga. Cambio.",
      "El día que cayó la red, la única que funcionó fue mi radio. Avisé de un fuego con ella. Cambio.",
      "Ten siempre una linterna, una radio y pilas. Y galletas. Las galletas no salvan, pero ayudan. Cambio.",
      "He oído a los camiones de Nube Oscura hablar de noche. Dicen «el encargo» y dicen «la fogata». Lo tengo grabado. Cambio.",
      "Una regleta sobrecargada huele a pescado raro. Si lo hueles, desenchufa. Y luego revisa el pescado. Cambio.",
      "Los jóvenes guardan todo en la nube. Yo, en una lata. A la lata nunca le ha dado por arder. Cambio.",
    ] },
    { name: "Píxel", job: "Fotógrafo de bichos", x: -23.6, z: 30.4, roams: true, look: look({ species: "monkey", fur: "#a5744a", light: "#f6dcbc", mark: "#6b4628", eyes: "wide", girth: 0.92, height: 0.92, outfit: "tropic", cloth: "#5f9ad0", trim: "#fff3dc", head: "bandana", headColor: "#e8742e", gear: ["camera"], tempo: 1.25, bounce: 1.3 }), lines: [
      "¡No te muevas! …Era una mosca. Una mosca guapísima.",
      "Tengo doce mil fotos de escarabajos. Borro las repetidas: cada foto guardada gasta agua. ¡Me quedan once mil!",
      "Las polillas giran en las luces de Nube Oscura toda la noche. Por la mañana ya no giran.",
      "Una colilla en el pasto seco es la peor foto que he hecho. Y la única que sirvió de prueba.",
      "Las abejas del bosque ya me conocen. Posan de perfil. Son unas creídas.",
    ] },
  ],
  care: [
    { id: "dc-basura", title: "Cementerio de cables", scene: "Los aparatos viejos, a reciclar. El río ya no lleva cables.", giver: "Reciclón", label: "Recoger aparatos viejos", name: "Recoger", work: 0.9, before: "ewaste", clears: true, token: "chip", pay: 5, suit: "tronco-campo",
      ask: "¡Emergencia médica! Ocho aparatos abandonados entre la vega y el embalse. Sus tripas se escurren al agua. ¡Tráemelos! Yo opero.",
      done: "¡Los ocho, salvados! De tres hice una radio. De los otros, un traje de campo para Tronco, con bolsillos hasta en los bolsillos. Está con tus personajes.",
      spots: [[-44, -22], [-40, -9], [-47.4, 9], [-31.6, 20], [-28.6, 27.6], [-20.6, 45.6], [-47.6, 23], [-30, -13]],
      lessons: ["Un aparato roto va al punto limpio: lleva metales que envenenan el agua.", "Reparar gasta cien veces menos que fabricar de nuevo.", "Las pilas y baterías, siempre aparte: aplastadas, prenden."] },
    { id: "dc-fugas", title: "El agua que nadie mira", scene: "El embalse sube despacito. Nadie lo oye, y qué bien.", giver: "Compuerta", label: "Cerrar la fuga", name: "Cerrar", work: 1.3, before: "drip", clears: true, token: "chip", pay: 5,
      ask: "La tubería que enfría las máquinas pierde por seis sitios. En la empresa dicen que «es evaporación». Con charco y con ranas. Ciérralas, por favor.",
      done: "El nivel ha subido un dedo. Un dedo mío, de coipo. ¡Un dedo es muchísimo!",
      spots: [[-27.4, -8], [-28, 7], [-26.8, 16.6], [28, 5.6], [-12.6, 24.8], [22.6, 24.8]],
      lessons: ["Un centro de datos grande bebe tanta agua como una ciudad pequeña.", "El agua de enfriar se puede usar muchas veces si nadie la deja escapar.", "Menos fotos repetidas, menos calor, menos agua."] },
    { id: "dc-nidos", title: "Que vuelvan los pájaros", scene: "Los pájaros han vuelto. Cantan sin contraseña.", giver: "Lenga", label: "Levantar la casita", name: "Montar", work: 1.7, before: "nestbox", after: "nest", token: "chip", pay: 5,
      ask: "El zumbido espantó a los carpinteros. He cortado las tablas para seis casitas, pero mis pezuñas y los clavos no se entienden. ¿Me ayudas?",
      done: "¡Escucha! Toc, toc, toc. O es un carpintero, o alguien llama a la puerta de un árbol. Las dos me valen.",
      spots: [[-14.6, -31.6], [3, -35], [12, -28.4], [21, -33.4], [-24, -36], [34, -35.6]],
      lessons: ["Una pareja de pájaros se come miles de insectos en primavera.", "Los nidos lejos de los cables: se protege al ave y se evita la chispa.", "Un bosque con vida avisa antes: las aves callan cuando hay humo."] },
    { id: "dc-lengas", title: "Mil lengas más", scene: "Una lenga, y otra, y otra. El bosque se guarda a sí mismo.", giver: "Píxel", label: "Plantar una lenga", name: "Plantar", work: 1.7, before: "hole", after: "sprout", token: "chip", pay: 5,
      ask: "Donde hay lengas, hay bichos; donde hay bichos, hay fotos. ¡Es ciencia! Faltan seis árboles en la loma. ¿Los plantas? Yo te saco el lado bueno.",
      done: "¡Foto! Sales con tierra en la nariz. Es la mejor que he hecho. Y ya hay un escarabajo mirando el árbol con cara de alquiler.",
      spots: [[35, -4], [37.4, -21], [45.6, -20], [36.6, 6.4], [48.6, 1.4], [44, 13.4]],
      lessons: ["Los árboles refrescan el aire: a su sombra hay hasta ocho grados menos.", "Un cinturón verde ahorra energía al edificio que rodea.", "Se riega el primer verano. Después, el árbol ya sabe."] },
    { id: "dc-maleza", title: "Bajo los cables, limpio", scene: "Bajo los cables, limpio. Una chispa aquí no tiene con quién hablar.", giver: "Abuela Dial", label: "Retirar maleza seca", name: "Despejar", work: 1.1, before: "brush", token: "chip", pay: 5,
      ask: "Atención, atención. Hay maleza seca bajo las líneas de la luz y junto a las casas. Siete matas. Una chispa y salimos en las noticias. ¿Puedes quitarlas? Cambio.",
      done: "Recibido. Zona limpia. Hoy no hay noticias, y esa es la noticia. Toma una galleta. Cambio.",
      spots: [[-5.6, 25.6], [13.4, 25.4], [31.4, 27], [-20.8, 36.4], [20.6, 45], [29, 2.4], [27.4, -10.6]],
      lessons: ["Bajo una línea eléctrica no se deja maleza ni se apila leña.", "Una rama que roza el cable se avisa a la compañía: no se corta por cuenta propia.", "Alrededor de los paneles solares, el pasto siempre corto."] },
  ],
  secrets: [
    { id: "dc-piedras", who: "Compuerta", x: -28.9, z: 38.8, game: "skip", label: "Lanzar la piedra de Compuerta", found: "¡Juego secreto! Compuerta por fin soltó su piedra.", hint: "la caña del embalse" },
    { id: "dc-estrellas", who: "Cometa", x: 43.6, z: -4, game: "stars", label: "Dibujar el cielo con Cometa", found: "¡Juego secreto! Cometa te presta el telescopio.", hint: "el telescopio de la loma" },
    { id: "dc-pajaros", who: "Lenga", x: 9, z: -24.6, game: "birds", label: "Volar con los pájaros de Lenga", found: "¡Juego secreto! Los pájaros bajan cuando viene Lenga.", hint: "la casita del claro" },
    { id: "dc-tenis", who: "Buzón", x: 37.4, z: 42.6, game: "tennis", label: "Tenis con Buzón", found: "¡Juego secreto! Buzón siempre devuelve la pelota.", hint: "la cancha de la Colonia" },
    { id: "dc-abejas", who: "Píxel", x: -14, z: -35.8, game: "bees", label: "Saltar con las abejas de Píxel", found: "¡Juego secreto! Las abejas posan para Píxel.", hint: "la colmena del bosque" },
  ],
  finale: { who: "Abuela Dial", hero: "cometa", scene: "Mil lucecitas encendidas, y ninguna es una llama.", text: "Aquí Abuela Dial, para todo el valle. El embalse sube. Los pájaros han vuelto. Los aparatos viejos ya no lloran en el río y bajo los cables no hay nada que arda. Nube Oscura guarda mil secretos en sus máquinas, pero este se lo digo gratis: cortar la corriente a tiempo está bien; que no haga falta cortarla, está mejor. Repito, para los del fondo: solo la prevención nos puede salvar. Cometa está despierta. ¡Despierta, de día! Dice que quiere patrullar contigo. Aprovecha. Cambio y corto." },
}, "servidores");

export const SERVER_HABITS = {
  "Compuerta": [["count", "Nivel: un dedo menos que ayer.", "Tubo uno, tubo dos… ¡tubo que gotea!"], ["lookout", "Sin helicópteros. Buen día."], ["write", "Carta número cuarenta. Asunto: agua."], ["listen", "Eso no es evaporación."]],
  "Cometa": [["yawn", "Son las once. De madrugada, para mí."], ["nap", "Zzz… Osa Mayor… Osa Dormida…"], ["lookout", "Allí está Venus. No. Farola."], ["sing", "♪ Titila, titila… ♪"]],
  "Reciclón": [["listen", "Pip… pip… Tiene pulso.", "Respira, ventilador. Respira."], ["write", "Paciente: batidora. Ánimo: revuelto."], ["think", "¿Y si le pongo ruedas?"], ["dust"]],
  "Lenga": [["sniff", "Resina. Lluvia. Un maletín, lejos."], ["listen", "Toc, toc. Adelante, carpintero."], ["lookout", "Árbol cuarenta: sigue en pie."], ["stretch"]],
  "Buzón": [["hop", "¡Carta! ¡Carta! ¡CARTA!"], ["sniff", "Este sobre huele a cumpleaños."], ["wave"], ["count", "Casa uno, casa dos… ¡mi cola!"]],
  "Abuela Dial": [["listen", "Shhh. Alguien en la onda media. Cambio."], ["warm", "Té caliente, orejas calientes. Cambio."], ["nod"], ["laugh", "Je. Les oí el chiste. Cambio."]],
  "Píxel": [["photo", "¡Quieto, escarabajo! ¡Divino!", "De perfil. ¡Eso es!"], ["count", "Foto once mil doce…"], ["hop"], ["shy"]],
} as const;
export const SERVER_HAUNTS = {
  "Compuerta": ["fishing", "netpost", "reeds"], "Cometa": ["telescope", "dish", "quilt"], "Reciclón": ["dumpster", "home", "dish"], "Lenga": ["birdhouse", "hive", "log"], "Buzón": ["home", "mural", "well"], "Píxel": ["reeds", "birdhouse", "fishing"],
};
export const SERVER_FRIENDS: Array<[string, string, string, string]> = [
  ["Buzón", "Abuela Dial", "¡Carta urgente!", "Me la leíste ayer por radio. Cambio."], ["Reciclón", "Cometa", "¡Te arreglé el despertador!", "¿Por qué me haces esto?"],
  ["Píxel", "Lenga", "¡Sonríe!", "Las cabras no sonreímos. Bueno. Una."], ["Compuerta", "Reciclón", "¿Sirve para medir agua?", "¡Era un reloj! ¡Pero sí!"],
];

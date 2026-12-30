import { BASE_LOOK, COATS, type RabbitLook } from "../actors/rabbitCast";
import type { Outskirts } from "./outskirts";
import { withShops } from "./venueLooks";

/**
 * Alrededores de LomitosAlpaso: el mercado y el barrio de Vega del Perejil al
 * sur, las huertas al oeste, el Monte de las Castañas al norte y, al este, el
 * río que baja hasta la Caleta. Lo que sale de la cocina llega a todos ellos.
 */
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
export const PEPINO_LOOK = look({ species: "fox", ...COATS.darwin, ears: "fox", eyes: "wide", girth: 0.92, height: 0.88, outfit: "apron", cloth: "#6fa04a", trim: "#fff6e4", head: "beret", headColor: "#fffaf0", gear: ["ladle"], tempo: 1.4, bounce: 1.3 });

export const KITCHEN_OUT: Outskirts = withShops<Outskirts>({
  w: 108, d: 100, centerZ: 4, seed: 0xc0c1,
  bare: [{ x: 0, z: -9.4, w: 18, d: 10 }, { x: 0, z: 4.6, w: 17, d: 18 }, { x: 0, z: 4.6, w: 20, d: 10 }, { x: 0, z: 16, w: 4.4, d: 5 }, { x: 14.6, z: -7, w: 7, d: 9 }, { x: -20, z: 19.6, w: 100, d: 5.8 }, { x: 13.4, z: 19.6, w: 7, d: 7.4 }, { x: -6, z: 38.6, w: 16, d: 9 }],
  map: {
    kind: "trail",
    streams: [
      { width: 1.6, points: [[31, -47], [34, -38], [31.4, -28], [35, -16], [33.4, -4], [35.4, 8], [34, 20], [36, 30.6]] },
      { width: 1.5, points: [[39, 46], [41, 51], [40, 57]] },
    ],
    lake: { x: 37, z: 38.4, r: 7.6 },
    ponds: [{ x: -42, z: -34.6, r: 3.4 }],
    paths: [
      // Al norte: del callejón al monte, y vuelta por las huertas.
      [[16.3, -16.8], [16.3, -22], [10, -27], [-2, -30], [-14, -28], [-26, -31], [-36, -29], [-44, -23], [-46, -10], [-44.6, 4], [-44, 15.8]],
      [[10, -27], [20, -29], [31.4, -28], [40, -28], [45, -18], [44, -6], [42, 2]],
      [[-22.6, 0], [-30, 1], [-38, 2], [-44.6, 4]],
      // Por dentro: la terraza recoge todos los caminos, y uno rodea la casona.
      [[-22.6, 0], [-14, -1], [-9.6, 2.4]], [[22.6, 0], [16, 1.6], [9.8, 2.6]], [[16.3, -16.8], [11.4, -12.4], [11, -5], [9.6, 0]], [[-12.4, -1], [-11.4, -10], [-10.4, -16.4], [0, -17.6], [16.3, -16.8]], [[-8.8, 11.2], [-18, 12.6], [-22, 15.8]], [[8.8, 11.2], [18, 12.6], [22, 17]],
      // Al este: el puente y la otra orilla, hasta la Caleta.
      [[22.6, 0], [30, 2], [34.4, 2], [42, 2], [46, 10], [47, 22], [48.6, 34], [47.6, 45.6]],
      // Al sur: el mercado, el barrio y la playa.
      [[0, 23.2], [0, 28], [-6, 33]], [[0, 28], [12, 30], [21, 29.6], [25.6, 22.4]], [[21, 29.6], [23.4, 38], [23, 47], [10, 48.8], [-6, 48.4], [-20, 47], [-29, 42], [-28, 31], [-34, 23.2]], [[-6, 33], [-18, 32], [-28, 31]],
    ],
  },
  bridges: [{ stream: 0, z: -28 }, { stream: 0, z: 2 }],
  pieces: [
    // --- Mercado
    ["market", -11, 36.4, 2.6, 1.3, 2.3, { variant: 0, fire: "A", name: "toldo del mercado" }], ["market", -6, 36.4, 2.6, 1.3, 2.3, { variant: 1 }], ["market", -1, 36.4, 2.6, 1.3, 2.3, { variant: 2, fire: "A", name: "puesto de especias" }],
    ["well", -6, 40.8, 1.4, 1.4, 2], ["picnic", -11, 41, 2.1, 1.5, 0.74], ["seat", -1.6, 41.8, 1.6, 0.6, 0.8], ["mural", 5.2, 37.4, 3.6, 0.3, 1.9], ["plant", 1.6, 42, 0.8, 0.8, 1],
    // --- Barrio
    ["home", -12, 27, 4.6, 3.4, 3.4, { variant: 1 }], ["home", 7.4, 26, 4.6, 3.4, 3.4, { variant: 0 }], ["home", 16.4, 25.6, 4.6, 3.4, 3.4, { variant: 3 }],
    ["home", -36, 35, 4.6, 3.4, 3.4, { variant: 2 }], ["home", -20.6, 40.4, 4.6, 3.4, 3.4, { variant: 0 }], ["home", 13.4, 43, 4.6, 3.4, 3.4, { variant: 2 }],
    ["crate", 11.4, 33.4, 1, 0.9, 0.8, { fire: "A", name: "cajas de fruta" }], ["dumpster", -23.4, 28, 2, 1.1, 1.15, { fire: "A", name: "contenedor del barrio" }], ["panel", -39, 41.6, 1, 0.5, 1.6, { fire: "C", name: "farol estropeado" }],
    ["motorbike", 20.4, 35, 1.8, 0.7, 1.1, { fire: "B", name: "moto mal aparcada" }], ["fruittree", -44, 44, 1, 1, 2.7, { variant: 1 }], ["fruittree", -49, 38, 1, 1, 2.7, { variant: 0 }], ["blanket", -44, 30, 2.2, 1.9, 0.1, { variant: 1 }],
    // --- Mueblería de feria y plaza de ejercicio
    ["market", 6, 32.4, 2.6, 1.3, 2.3, { variant: 1, fire: "A", name: "puesto de muebles" }],
    ["stretchbar", -40.6, 25.4, 2.4, 1.2, 1.6], ["treadmill", -44.2, 25.6, 0.8, 1.7, 1.2], ["weights", -47.6, 25.4, 1.6, 0.55, 0.9], ["seat", -50.4, 25.2, 1.6, 0.6, 0.8],
    // --- Huertas
    ["greenhouse", -33, -8, 4.4, 2.8, 2.5], ["greenhouse", -39, -15.4, 4.4, 2.8, 2.5, { variant: 1 }], ["compost", -26.6, -6.4, 2.1, 1.1, 1.1],
    ["carrots", -30, 7, 5, 1.4, 0.4], ["carrots", -30, 11, 5, 1.4, 0.4], ["carrots", -38, 9, 5, 1.4, 0.4], ["scarecrow", -34.2, 13.6, 0.7, 0.5, 1.8],
    ["fruittree", -50.6, -4, 1, 1, 2.7, { variant: 0 }], ["fruittree", -50.6, 2, 1, 1, 2.7, { variant: 1 }], ["fruittree", -50.6, 8, 1, 1, 2.7, { variant: 2 }], ["fruittree", -50.6, 14, 1, 1, 2.7, { variant: 3 }],
    ["haybale", -40.6, -3.6, 1.6, 1.4, 1.4, { fire: "A", name: "fardo de paja" }], ["haybale", -49, -16, 1.6, 1.4, 1.4, { fire: "A", name: "fardo de paja" }],
    // --- Monte de las Castañas
    ["hive", -9, -36, 0.8, 0.7, 1.1], ["birdhouse", 3.4, -34.4, 0.5, 0.5, 2.2], ["quilt", -21, -37, 2.2, 2, 0.1], ["fishing", -42, -30.2, 0.5, 1.2, 1.1, { rot: Math.PI }], ["blanket", -48.6, -29, 2.2, 1.9, 0.1, { variant: 2 }],
    ["log", 0, -39, 2.2, 0.62, 0.5, { fire: "A", name: "tronco seco" }], ["log", -29, -26, 2.2, 0.62, 0.5, { variant: 1, fire: "A", name: "tronco seco" }], ["crate", 13, -34, 1, 0.9, 0.8, { fire: "A", name: "sacos de castañas" }], ["crate", 24, -33, 1, 0.9, 0.8, { variant: 1, fire: "A", name: "leña para el horno" }],
    // --- La otra orilla
    ["court", 49.6, -12, 4.6, 2.6, 0.9], ["windmill", 40, -14, 1, 1, 6.4, { variant: 1 }], ["birdhouse", 40.6, 13, 0.5, 0.5, 2.2], ["log", 41, 22, 2.2, 0.62, 0.5, { fire: "A", name: "maderas de deriva" }], ["drums", 48.4, 3.6, 1.3, 0.9, 1, { variant: 1, fire: "K", name: "bidones de aceite usado" }],
    // --- La Caleta
    ["netpost", 30.4, 14.4, 1.4, 0.5, 1.2], ["fishing", 27.9, 38.4, 0.5, 1.2, 1.1, { rot: Math.PI / 2 }], ["blanket", 17.6, 51.4, 2.2, 1.9, 0.1, { variant: 0 }], ["quilt", 51.4, 40, 2.2, 2, 0.1],
    ...[[30.4, 30.4], [30.4, 45.6], [43.8, 32], [46, 38.6], [44, 45.4], [28.4, 33.6], [31.4, 24], [38.4, 26]].map(([x, z], i): Outskirts["pieces"][number] => ["reeds", x, z, 1.4, 1.4, 1.5, { variant: i }]),
  ],
  fires: [[-49, -41], [48, 50.2]],
  marks: [
    { name: "LomitosAlpaso", x: 0, z: -9 }, { name: "Terraza", x: 0, z: 5 }, { name: "Mercado", x: -6, z: 32.4 }, { name: "Vega del Perejil", x: -23, z: 45 }, { name: "Huertas", x: -36, z: -4 },
    { name: "Monte de las Castañas", x: -8, z: -39 }, { name: "La Caleta", x: 37, z: 38 }, { name: "Alberca", x: -42, z: -38 }, { name: "Otra orilla", x: 45, z: -20 },
  ],
  grow: { tree: 160, rock: 34, undergrowth: 580, flower: 840 },
  folk: [
    { name: "Ensamble", job: "Muebles de feria", x: 6, z: 34.4, look: look({ species: "beaver", fur: "#9a6b46", light: "#f0d8b6", mark: "#5f3f28", eyes: "happy", brows: 0, girth: 1.1, outfit: "apron", cloth: "#4f7f8e", trim: "#fff6e4", head: "cap", headColor: "#e0a63a" }), lines: [
      "¡Muebles sin clavos a la vista y sin cuentos! El cuento lo pongo yo, gratis.",
      "Esta mesa fue puerta. Antes fue barco. Está cansada de viajar: llévatela a casa.",
      "Los de Nube Oscura venden repisas que se caen de miedo. Las mías se quedan.",
      "Madera vieja y barniz al agua: menos humo si algún día algo sale mal.",
      "¿Un mueble delante de la salida? No te lo vendo. Bueno, te lo vendo y voy a moverlo.",
      "Mido dos veces y corto una. La silla de tres patas fue un martes.",
    ] },
    { name: "Zancada", job: "Entrena en la plaza", x: -42.4, z: 27.4, look: look({ species: "dog", fur: "#d8b48a", light: "#fff3e0", mark: "#8a5f3c", marking: "blaze", eyes: "round", outfit: "shirt", cloth: "#2f8f8a", trim: "#f0c419", head: "bandana", headColor: "#f0c419", tempo: 1.4, bounce: 1.3 }), lines: [
      "Dos vueltas a la plaza y un lomito. Sin lomito no hay tercera vuelta.",
      "Estira antes, bebe agua siempre. Agua. Lo del envase brillante, para la vitrina.",
      "Los bomberos levantan camillas con las piernas. Hoy practicamos con una calabaza.",
      "Con humo en el aire no se corre: se entra, se cierra y se estira en el living.",
      "¡Esa postura! ¡Esa espalda! ¡Esa…! Ah, era una estatua. Muy buena postura.",
      "La plaza es gratis y no cierra. Risco Alto preguntó dónde estaba la caja.",
    ] },
    { name: "Salmuera", job: "Pescadora de la Caleta", x: 25.6, z: 40.6, roams: true, look: look({ species: "bear", fur: "#5f6f80", light: "#dfe6ea", mark: "#44505c", eyes: "stern", brows: 0, girth: 1.16, height: 1.05, outfit: "stripes", cloth: "#2f5f8a", trim: "#fffaf0", head: "beanie", headColor: "#d9573f", gear: ["scarf"], tempo: 0.8, bounce: 0.7 }), lines: [
      "Pesco y suelto. A los peces ya los conozco a todos. A uno le debo dinero.",
      "Una sola freidora vaciada en el desagüe y el río brilla una semana. No es un brillo bonito.",
      "El aceite flota y no deja respirar al agua. Imagina una manta mojada en la cara. Pues eso.",
      "Nube Oscura quiso poner aquí un embarcadero con casino. Las garzas votaron que no.",
      "La mar no perdona. Esto es una laguna, pero yo me lo tomo igual de en serio.",
      "Si el fuego llega por la ladera, el agua es el mejor sitio donde esperar. Y se llega andando, no corriendo.",
      "Ven conmigo a la caña de la playa. Las canoas están atadas, pero el nudo lo hice yo.",
    ] },
    { name: "Cáscara", job: "Compostero mayor", x: -26, z: -3.4, roams: true, look: look({ species: "monkey", fur: "#8a5a38", light: "#f0d2ac", mark: "#5a3822", eyes: "happy", outfit: "overalls", cloth: "#8a6f3a", trim: "#f2d25a", head: "straw", headColor: "#e2b75e", tempo: 1.3, bounce: 1.3 }), lines: [
      "¿Hueles eso? ¡Es futuro! Bueno, ahora mismo es repollo. ¡Pero será futuro!",
      "El compost se calienta solo. ¡Sesenta grados! Por eso lo remuevo: tan caliente y tan seco, humea.",
      "Bruno me manda las cáscaras y yo le mando tomates. Es el trueque más lento del mundo.",
      "En el restaurante tiraban media comida. Ahora tiran media de la media. ¡Vamos ganando!",
      "Una vez encontré en la basura un informe de Evilla. No sirve para compost: demasiado tóxico.",
      "Mis lombrices tienen nombre. Todas se llaman Espagueti.",
    ] },
    { name: "Albahaca", job: "Hortelana del invernadero", x: -30.4, z: -4.6, roams: true, look: look({ fur: "#f1e2c8", light: "#fffaf0", mark: "#a8c07a", marking: "socks", ears: "lop", eyes: "lashes", outfit: "dress", cloth: "#5f9a5c", trim: "#fff6e4", head: "leaf", headColor: "#4f8f52", gear: ["brush"], tempo: 0.95 }), lines: [
      "Les hablo a las plantas. A los tomates, bajito. A los puerros hay que gritarles.",
      "Riego de noche, gota a gota. De día, el sol se bebe la mitad antes que ellas.",
      "Don Juan me compraba toda la cosecha. Ahora le deben tantas cenas que me paga con lomitos. No me quejo.",
      "La albahaca y yo compartimos nombre. Ella huele mejor. Lo he asumido.",
      "Un huerto regado es un cortafuegos que además se come.",
      "Si vienes conmigo al bancal, hacemos carrera de zanahorias. Perder es imposible: hay sopa para todos.",
    ] },
    { name: "Castaña", job: "Guarda del monte", x: -4, z: -32.4, roams: true, look: look({ species: "dog", fur: "#8f5a34", light: "#f2d9b6", mark: "#5e371f", marking: "blaze", eyes: "round", brows: 1, girth: 1.06, outfit: "coat", cloth: "#5a6f3f", trim: "#e6c07a", head: "explorer", headColor: "#8a6f3a", gear: ["satchel"], tempo: 1.1 }), lines: [
      "Vigilo el monte con la nariz. Humo de leña, bien. Humo de pasto, ¡a correr!",
      "El pizzero necesita leña. Yo solo doy la caída y bien seca: la verde echa chispas y humo.",
      "Un castaño vive mil años si nadie tiene prisa. Aquí siempre hay alguien con prisa. Y con maletín.",
      "El otoño pasado encontré una lata de combustible con el sello de Evilla. La enterré. No, la denuncié. Enterrar es la costumbre.",
      "Las brasas de un asado se mojan, se remueven y se vuelven a mojar. Si quema la pata, aún no está.",
      "¿Caracoles? Conmigo salen todos. Es que soy muy callado. ¡GUAU! Perdón. Casi siempre.",
    ] },
    { name: "Merienda", job: "Pregonera del mercado", x: -8.6, z: 38.8, roams: true, look: look({ species: "mouse", fur: "#e6c9a8", light: "#fff6ea", mark: "#b98a5e", ears: "mouse", eyes: "happy", girth: 1.05, height: 0.92, outfit: "apron", cloth: "#c1452f", trim: "#fff6e4", head: "bandana", headColor: "#f2c43f", gear: ["mug"], tempo: 1.35, bounce: 1.2 }), lines: [
      "¡Uvas, uvas! ¡Dulces como un viernes! Perdona, es que no sé hablar bajito.",
      "Aquí se compra lo que se va a comer. Lo que sobra acaba en el cubo, y el cubo acaba en Cáscara.",
      "Dejo tres metros libres entre puesto y puesto. Si arde un toldo, que arda solo.",
      "Un señor de traje quiso comprar el mercado entero. Le vendí un repollo. Al triple.",
      "Las abejas trabajan gratis para todo el valle. Lo mínimo es ponerles un hotel. ¡Con vistas!",
      "Cuando cierro el puesto, llueven uvas. ¡De verdad! Quédate conmigo junto al pozo y lo ves.",
    ] },
    { name: "Cucharón", job: "Cocinero jubilado", x: -16.6, z: 31.2, look: look({ species: "beaver", fur: "#8f6a4a", light: "#ecd8ba", mark: "#5f4430", eyes: "sleepy", brows: 0, girth: 1.18, height: 0.98, outfit: "sweater", cloth: "#a5402f", trim: "#f4e3b5", head: "beret", headColor: "#fffaf0", gear: ["glasses", "ladle"], tempo: 0.65 }), lines: [
      "Cincuenta años de fogones y todas las cejas en su sitio. Pregúntame cómo.",
      "La primera receta que enseñé a Bruno fue esta: «No te vayas de la cocina». Tres horas de clase.",
      "Aceite que humea, fuego que se apaga y tapa que se pone. Se lo canto a mis nietos para dormir.",
      "El fuego más caro que vi empezó con un trapo de dos pesos.",
      "A Risco Alto le serví sopa una vez. La devolvió por «demasiado honesta».",
      "La maleza seca junto a la casa es como el trapo junto al fogón. Igualita. Pero más grande.",
    ] },
    { name: "Pepino", job: "Aprendiz de todo", x: 2.8, z: 31.4, roams: true, look: PEPINO_LOOK, lines: [
      "¡Voy a ser cocinero! Y bombero. Y si queda tiempo, astronauta de sopas.",
      "Ya sé hacer tres platos: ensalada, ensalada con pan y pan.",
      "Los mangos de la sartén, hacia dentro. Los codos, también. ¡Y la cola! La cola sobre todo.",
      "En casa tenemos un punto de encuentro: el buzón. El buzón no lo sabe.",
      "Si suena la alarma, no me escondo. Los bomberos no juegan al escondite. Bueno, en su hora libre.",
      "¿Vienes a la cancha del otro lado del río? ¡Te gano! O pierdo. ¡Pero corriendo!",
    ] },
  ],
  care: [
    { id: "coc-aceite", title: "El río no es un desagüe", scene: "El aceite va a su bidón y el río, al mar. Cada cosa por su camino.", giver: "Salmuera", label: "Poner una barrera absorbente", name: "Barrera", work: 1.6, before: "oil", after: "boom", clears: true, token: "gorro", pay: 5,
      ask: "Cinco manchas de fritanga río abajo. No busco culpables: busco patas que ayuden. Una barrera en cada mancha y el agua vuelve a respirar.",
      done: "Limpio. Hoy un pez me ha mirado con respeto. Creo que era el del dinero.",
      spots: [[31.2, -20], [31.4, -9], [32.8, 8.6], [31.8, 19], [31.6, 27.4]],
      lessons: ["Un litro de aceite usado ensucia miles de litros de agua.", "El aceite frío se guarda en una botella y se lleva al punto limpio.", "Con aceite usado se hace jabón. Y con jabón se lava la sartén. ¡Redondo!"] },
    { id: "coc-sobras", title: "Nada es basura", scene: "Lo que ayer era basura hoy es abono. La huerta repite.", giver: "Cáscara", label: "Recoger las sobras", name: "Recoger", work: 0.8, before: "peel", token: "gorro", pay: 5, suit: "canela-huerto",
      ask: "¡Hay comida tirada por todo el valle! Siete montones. ¡SIETE! Eso es medio huerto en potencia. ¿Me los traes? Yo pongo las lombrices.",
      done: "¡Mira cómo humea! ¡Es vida! De la buena, no de la que se apaga. Canela ha pasado a ayudar y ha estrenado ropa de huerto. Ya es tuya: búscala con tus personajes.",
      spots: [[-25.4, 4.6], [-17, 24.2], [3.6, 24.6], [15, 33], [-25.6, 35.4], [27.4, -6], [20.4, -22]],
      lessons: ["Un tercio de la comida del mundo se tira sin probarla.", "Planear la compra también ahorra agua: un tomate bebe trece litros.", "El compost seco puede calentarse y humear. Se remueve y se mantiene húmedo."] },
    { id: "coc-castanos", title: "Mil años de sombra", scene: "Castaños para dentro de cien años. Alguien asará con calma.", giver: "Castaña", label: "Plantar un brote nativo", name: "Plantar", work: 1.7, before: "hole", after: "sprout", token: "gorro", pay: 5,
      ask: "Talaron el claro para vender leña verde. Tengo siete brotes y una sola espalda. Tú pones uno, yo ladro para darle ánimo. Funciona.",
      done: "Siete. Dentro de mil años esto será un bosque como manda el bosque. Yo ya he marcado cada árbol. Con una cinta. ¡Con una cinta!",
      spots: [[-6, -42], [4.6, -40], [-15, -34.4], [9, -33], [18.6, -36], [-27, -38], [23.6, -23]],
      lessons: ["Un bosque sano guarda la lluvia y la suelta poco a poco.", "La leña verde ahúma, chisporrotea y ensucia la chimenea.", "Las hojas del castaño dan sombra y humedad: el suelo tarda más en arder."] },
    { id: "coc-riego", title: "Gota a gota", scene: "Gota a gota, la tierra bebe y nada queda seco.", giver: "Albahaca", label: "Cerrar la fuga", name: "Cerrar", work: 1.3, before: "drip", clears: true, token: "gorro", pay: 5,
      ask: "La manguera del huerto tiene más agujeros que un colador. Cinco fugas. Los tomates no se quejan, pero yo los conozco: están molestos.",
      done: "Ni una gota perdida. Los puerros te mandan saludos. A gritos, claro.",
      spots: [[-28.4, -11.4], [-38, 14.6], [-26, 14], [-36.6, -11], [-48, -10]],
      lessons: ["Regar gota a gota gasta la mitad que con manguera.", "Se riega al anochecer: con sol, el agua se va por el aire.", "El depósito del huerto puede llenar el primer camión de bomberos."] },
    { id: "coc-abejas", title: "Hotel de abejas", scene: "Hotel completo. Se paga en miel.", giver: "Merienda", label: "Montar el hotel de abejas", name: "Montar", work: 1.8, before: "nestbox", after: "beehotel", token: "gorro", pay: 5,
      ask: "¡Sin abejas no hay uvas, ni tomates, ni mercado, ni gritos! Tengo cinco hoteles por montar. Son cañas y tablas. ¡Cinco estrellas! Bueno, cinco agujeros.",
      done: "¡COMPLETO! ¡No quedan habitaciones! Una abeja ha pedido el desayuno en la flor.",
      spots: [[-16, 35.8], [-30.4, -17], [-47.4, 10.6], [4.6, 41.6], [18.6, 39.4]],
      lessons: ["Una de cada tres cosas que comes existe gracias a quien poliniza.", "Las abejas solitarias no pican casi nunca: están ocupadas.", "Flores distintas todo el año, y ningún veneno: ese es su menú."] },
    { id: "coc-maleza", title: "Alrededor de casa", scene: "Alrededor de casa ya no hay nada que arda.", giver: "Cucharón", label: "Retirar maleza seca", name: "Despejar", work: 1.1, before: "brush", token: "gorro", pay: 5,
      ask: "¿Dejarías un trapo junto al fogón? No, ¿verdad? Pues mira esas matas secas pegadas a las casas. Son seis. Yo te las cuento, que agacharme ya es otra cosa.",
      done: "Cocina limpia, casa limpia, monte limpio. Es la misma receta. Solo cambia el tamaño de la olla.",
      spots: [[-8, 24.6], [11.8, 24.6], [20.6, 26], [-32, 38], [-16.6, 44], [9.4, 44.6]],
      lessons: ["Diez metros limpios alrededor de casa frenan casi cualquier fuego de pasto.", "Las canaletas llenas de hojas secas son mechas en el tejado.", "La leña se guarda lejos de la pared, y tapada."] },
  ],
  secrets: [
    { id: "coc-canoa", who: "Salmuera", x: 27.9, z: 38.4, game: "canoe", label: "Remar con Salmuera", found: "¡Juego secreto! Ese nudo solo lo deshace Salmuera.", hint: "la caña de la Caleta" },
    { id: "coc-zanahorias", who: "Albahaca", x: -30, z: 9, game: "carrots", label: "Carrera de zanahorias", found: "¡Juego secreto! Albahaca abre su bancal.", hint: "los bancales de las Huertas" },
    { id: "coc-caracoles", who: "Castaña", x: -9, z: -34.8, game: "snails", label: "Los caracoles de Castaña", found: "¡Juego secreto! Han salido todos. Callados, como Castaña.", hint: "la colmena del monte" },
    { id: "coc-uvas", who: "Merienda", x: -6, z: 39.4, game: "grapes", label: "Lluvia de uvas con Merienda", found: "¡Juego secreto! Merienda cierra el puesto y llueven uvas.", hint: "el pozo del mercado" },
    { id: "coc-tenis", who: "Pepino", x: 49.6, z: -10, game: "tennis", label: "Tenis con Pepino", found: "¡Juego secreto! Pepino traía dos raquetas.", hint: "la cancha de la otra orilla" },
  ],
  finale: { who: "Cucharón", hero: "pepino", scene: "La mejor receta contra el fuego: que nadie tenga que apagarlo.", text: "Siéntate, que esto se cuenta sin prisa. El río corre limpio. La tierra come lo que antes tirábamos. Hay brotes, hay abejas y ninguna casa tiene la mecha puesta. ¿Sabes qué lleva la mejor receta contra el fuego? Nada que se encienda. Nube Oscura puede dejar mil cenas sin pagar y mil trapos junto al fogón: aquí siempre habrá alguien mirando la sartén. Se apaga con espuma, sí. Pero solo la prevención nos puede salvar. Y ahora llévate a Pepino, que ya tiene el delantal puesto y no hay quien lo pare." },
}, "cocina");

export const KITCHEN_HABITS = {
  "Salmuera": [["lookout", "Marea baja. En una laguna. Mal asunto.", "La garza ha llegado puntual. Sospechoso."], ["count", "Peces: doce. Deudas: una."], ["sniff", "Huele a lluvia. O a merluza."], ["nod"]],
  "Cáscara": [["sniff", "¡Mmm! ¡Repollo de tres días!", "Eso ya casi es tierra. ¡Casi!"], ["count", "Espagueti uno, Espagueti dos…"], ["dance", "♪ Pudre, pudre, pudre… ♪"], ["laugh"]],
  "Albahaca": [["sing", "♪ Buenos días, tomate… ♪"], ["listen", "¿Qué dices, lechuga?"], ["write", "Riego: esta noche. Gritar a los puerros: ya."], ["dust"]],
  "Castaña": [["sniff", "Leña seca. Pan. Un zorro con prisa."], ["lookout", "Sin humo. Buen día."], ["listen", "Un caracol. A toda velocidad."], ["stretch"]],
  "Merienda": [["sing", "¡UVAS! ¡A LA RICA UVA!", "¡Repollos con garantía!"], ["count", "Tres metros. Bien. Aquí no pasa el fuego."], ["wave"], ["taste", "Solo una. Control de calidad."]],
  "Cucharón": [["nap", "Zzz… tapa puesta… zzz…", "Zzz…"], ["warm"], ["think", "Le faltaba sal. En 1987."], ["nod"]],
  "Ensamble": [["count", "Cuatro patas. Bien. La cuarta es la importante."], ["dust"], ["think", "¿Y si fuera repisa?"], ["sing", "♪ Lija, lija, lijita… ♪"]],
  "Zancada": [["stretch", "¡Y uno! ¡Y dos! ¡Y descanso!"], ["hop"], ["dance"], ["count", "Vuelta nueve. O dos."]],
  "Pepino": [["hop", "¡Bombero chef! ¡Chef bombero!"], ["taste", "Mmm. Pan con pan."], ["salute", "¡Sartén vigilada, jefe!"], ["dance"]],
} as const;
export const KITCHEN_HAUNTS = {
  "Salmuera": ["fishing", "reeds", "netpost"], "Cáscara": ["compost", "greenhouse"], "Albahaca": ["greenhouse", "carrots", "scarecrow"], "Castaña": ["log", "hive", "birdhouse"], "Merienda": ["market", "well"], "Pepino": ["market", "home", "mural"],
};
export const KITCHEN_FRIENDS: Array<[string, string, string, string]> = [
  ["Pepino", "Cucharón", "¡Abuelo, he hecho pan con pan!", "Ya dominas la repostería, criatura."], ["Cáscara", "Albahaca", "¡Tierra nueva! ¡Recién podrida!", "Qué detalle más bonito. Déjala ahí. Más lejos."],
  ["Merienda", "Salmuera", "¡¿QUÉ TAL LA PESCA?!", "Bien. Hasta ahora."], ["Castaña", "Pepino", "¿Eso que huele es humo?", "¡Es mi tostada! ¡Está vigilada!"],
];

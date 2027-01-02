/** Lo que cuentan los vecinos de las afueras: viñedo, cocina, huerta y frutales. */
export const LAND_LINES: Record<string, string[]> = {
  Charco: [
    "¡Alto! Contraseña. Es broma, no hay contraseña. Hay agua.",
    "Mi pistola carga en la pila. La de Remojo, en el charco. Se nota en el olor.",
    "La regla es fácil: si gotea, perdió. Si gotea y se ríe, empate.",
  ],
  Remojo: [
    "Los coipos no nos mojamos: nos entrenamos.",
    "He construido una trinchera con mesas. Anya dice que son para comer. Discutimos.",
    "Charco siempre avisa antes de disparar. Yo no se lo digo, pero gracias.",
  ],
  Parra: [
    "Estas vides las plantó mi abuela con tres palos y mucha terquedad. Yo heredé las vides. Y lo otro.",
    "La uva no se empuja. Se la mira, se la deja al sol y se le habla poco, que se distrae.",
    "Las hileras claras son de uva blanca. Las otras, de la que mancha camisas.",
    "El arroyo pasa por aquí antes de llegar al campamento. Os bebéis mi paisaje, que lo sepáis.",
    "Una botella no se abre sola. Se abre con pan, con queso y con alguien. O contigo, que también cuentas.",
  ],
  Corcho: [
    "Shhh. Las barricas están durmiendo. La del fondo ronca.",
    "¿Notas el fresco? Aquí siempre es octubre. En agosto me visita muchísima gente.",
    "Cada tarde les doy una palmadita. Dicen que no sirve de nada. Las barricas no dicen eso.",
    "Los peques tienen mosto: sabe a uva y a nada más. Lo otro es para mayores y para brindar despacio.",
  ],
  Cazuela: [
    "Hoy hay sándwiches. Ayer hubo sándwiches. Mañana, sorpresa: sándwiches, pero triangulares.",
    "Si un peque te dice que no ha comido, mírale los bigotes. Los bigotes no mienten.",
    "El secreto es untar hasta el borde. Un sándwich con las esquinas secas es una promesa rota.",
    "Dentro están Romero, Laurel y Pimienta. Yo pongo el orden. Bueno, pongo la voz.",
    "Las zanahorias me las trae Terrón, la fruta Membrillo y el hambre la traen ellos.",
  ],
  Romero: ["Tres vueltas a la derecha, una a la izquierda y una mirada seria. Así no se pega.", "Esta olla la usó un regimiento. Luego la usamos nosotros y se nos quedó pequeña.", "¿La hoja de laurel? No, ese es mi primo."],
  Laurel: ["Pico cebolla desde las ocho. No estoy triste. Estoy profesional.", "La sopa sabe mejor al día siguiente. El problema es que nunca llega.", "Si oyes un golpe, es Pimienta emplatando con entusiasmo."],
  Pimienta: ["Le he puesto un poquito de picante. Un poquito de los míos.", "¡Ochenta raciones! ¡Y sin repetir cuchara! Bueno, una.", "Un día abriré un sitio con mantel. Solo con mantel. Y si acaso, comida."],
  "Tía Pehuenia": [
    "Ponte derecho. No vale ponerse en puntas. Todos lo intentan, hasta Nickolai.",
    "La roja es de Rayo: tres dedos este año. La amarilla es de Lila. La azul… la azul está bien ahí.",
    "Se fue de la zona cuando se acabó el agua en su pueblo. Dijo que volvía a medirse. Ya debe estar más alto que el poste.",
    "Le saco punta al lápiz los domingos. Un lápiz sin punta no espera a nadie.",
  ],
  Terrón: [
    "La zanahoria se arranca de un gesto. Si dudas, dudas tú: ella no.",
    "¿Ves los topos con sombrero? Yo tampoco los veía el primer año. Ahora les guardo sitio.",
    "Tierra suelta, agua poca y conversación. A la zanahoria le gusta que le cuenten el tiempo.",
    "El espantapájaros se llama Eustaquio. Los pájaros lo saludan. Algo hemos hecho mal, o muy bien.",
  ],
  Membrillo: [
    "Un árbol con sed no se queja: se queda sin fruta y ya está. Son muy suyos.",
    "Riega en el alcorque, al pie, sin mojar las hojas. Verás qué rápido lo agradece.",
    "Con cinco frutas se llena una canasta. Con seis se te cae una. Lo tengo estudiado.",
    "Las ciruelas son de Lila. No es que sean suyas, es que llega antes.",
    "El agua sale del pozo y el pozo sale del arroyo. Aquí todo se conoce.",
  ],
  Pecas: ["Hoy le he dado. A la hierba. Pero a la hierba de al lado de la diana.", "Primero respiras, luego apuntas y luego dices que era a propósito.", "Botón cierra los ojos al tirar. Y le va mejor que a mí. Es indignante."],
  Botón: ["Yo tiro de oído. Si hace «toc», bien. Si hace «fssh», hay que ir a buscarla.", "Mi flecha favorita está en ese árbol desde el martes.", "Con los ojos cerrados la diana es mucho más grande."],
  Garbanzo: ["Llevo cuatro. Son pequeños. Bueno, eran.", "Si te comes las esquinas primero, el resto es todo centro.", "¿Eso es para mí? Pregunto por preguntar."],
  Lila: ["Las migas son para las hormigas. Las grandes, para mí.", "He puesto nombre a todos los sándwiches. Es más difícil, pero más bonito.", "¿Has visto las ciruelas? Yo tampoco. Ya no."],
  Trébol: ["¡Te gano hasta la mesa! ¡Ya he empezado!", "Rayo dice que corre más. Corre más porque sale antes.", "No estoy cansado. Estoy… sentado de pie."],
  Rayo: ["¡Tú la llevas! Es broma. ¿O no? ¡La llevas!", "He dado cuarenta vueltas. Treinta y nueve eran para el otro lado.", "Trébol corre bien. Para ser una planta."],
};

export const WINE = {
  price: 6, /** Racimos que hay que atajar por una botella. */ bunches: 15,
  hello: ["Bienvenido al viñedo. Pasa, que las uvas no muerden. Las avispas se lo piensan.", "¡Otra vez por aquí! Las vides ya preguntaban por ti.", "Has venido andando hasta arriba. Eso merece sombra y conversación."],
  sold: ["Aquí la tienes. Guárdala a la sombra y ábrela en buena compañía.", "Buena elección. Bueno, solo hay esta. Pero buena."],
  poor: "Con esas monedas te vendo el corcho. Pero si me ayudas con la vendimia, la botella es tuya.",
  ask: "Trato hecho. Yo corto y lanzo; tú, con la canasta grande, lo atajas todo. Con quince racimos, botella. Aviso: apunto fatal.",
  done: "¡La canasta llena y yo sin mirar ni una vez! La botella es tuya. Y la camisa, si se manchó, también.",
  wait: "Me faltan racimos para la botella. Quince en una ronda. ¿Lanzo otra vez?",
} as const;

export const FULL_HANDS = ["El bolsillo ya no cierra. Primero, a un mantel.", "Si meto algo más, camino de lado.", "Dejo algo en un mantel y vuelvo."];
/** Al regar un árbol: cuando suelta la fruta y cuando todavía descansa. */
export const DROPS = {
  fall: ["¡Tres de golpe! Gracias, árbol.", "Se ha sacudido como un perro mojado. Con premio.", "Bebió hasta la raíz y pagó en fruta."],
  rest: ["Está lleno hasta las ramas.", "Este ya bebió. Que haga la digestión.", "Ni una gota más, dice. Con educación."],
} as const;
export const HAUL_NAMES = { fruit: "la canasta de frutas", carrot: "la canasta de zanahorias", sandwich: "los sándwiches", wine: "la botella de vino" } as const;
/** Texto del botón: corto, para que quepa entero en el móvil. */
export const HAUL_DROP = { fruit: "Dejar frutas", carrot: "Dejar zanahorias", sandwich: "Dejar sándwiches", wine: "Dejar el vino" } as const;
export const HAUL_LAID = {
  fruit: ["Un mantel con fruta ya parece una fiesta.", "Cinco colores y ningún plan. Perfecto."],
  carrot: ["Recién arrancadas. Aún hablan de la huerta.", "Crujen tanto que no hará falta música."],
  sandwich: ["Sándwiches de Cazuela. Esquinas incluidas.", "Aquí quedan. Contados, que conozco a los peques."],
  wine: ["La botella, a la sombra del mantel. Como dijo Parra.", "Con esto y buena charla, no hace falta reloj."],
} as const;
export const FEAST_BITES = {
  fruit: { id: "fruta", name: "Fruta del árbol", line: "La regué yo. Sabe a fruta y un poco a orgullo." },
  carrot: { id: "zanahoria", name: "Zanahoria", line: "¡Crac! Se ha enterado toda la huerta." },
  sandwich: { id: "sandwich", name: "Sándwich", line: "Untado hasta el borde. Cazuela cumple sus promesas." },
  wine: { id: "vino", name: "Vino del viñedo", line: "Un sorbo pequeño y largo. Sabe a la sombra de las vides." },
} as const;
export const TABLE_SHARE = ["¡Los peques lo han visto! Ya no hay vuelta atrás.", "Para la mesa de todos. Se oye un «¡gracias!» con la boca llena.", "Dejado y repartido. Ha durado cuatro segundos."];
export const SIGNS = [
  "«Izquierda: cocina y comedor. Derecha: tiro de los peques y huerta de zanahorias. Recto: el sendero de Flora».",
  "«Izquierda: viñedo de Parra. Derecha: por el arroyo, a los frutales».",
  "«Arriba: frutales y pozo. Abajo: huerta de zanahorias. Se riega al pie del árbol».",
  "«Abajo: el prado, paletas y manteles. Arriba: el rincón de las fogatas y el viñedo».",
];
export const LAND_GUESTS = ["Membrillo", "Parra", "Terrón", "Cazuela"];

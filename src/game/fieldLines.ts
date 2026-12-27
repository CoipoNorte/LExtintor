/** Aves de Chile de punta a punta, bichitos nativos y lo que se dice al ayudarlos. */
export type Zone = "norte" | "centro" | "sur";
/** Dónde posa cada una: rama, tronco, suelo u orilla. */
export type BirdHome = "branch" | "trunk" | "ground" | "water";
/** El modelo de cada especie está en `arcade/chileBirds.ts`, por su nombre. */
export interface BirdKind { name: string; latin: string; zone: Zone; home: BirdHome; /** Largo real, del pico a la cola, en centímetros. */ cm: number; size: number; fact: string }
export const BIRD_KINDS: BirdKind[] = [
  { name: "Loica", latin: "Leistes loyca", zone: "centro", home: "ground", cm: 25, size: 1, fact: "Lleva el pecho rojo como si acabara de contar un secreto. Le gustan los potreros abiertos." },
  { name: "Rayadito", latin: "Aphrastura spinicauda", zone: "sur", home: "branch", cm: 14, size: 0.78, fact: "Trepa por los troncos del bosque del sur y no deja una grieta sin revisar." },
  { name: "Tenca", latin: "Mimus thenca", zone: "centro", home: "branch", cm: 28, size: 1.05, fact: "Imita a las demás aves. A veces, también a las alarmas." },
  { name: "Chincol", latin: "Zonotrichia capensis", zone: "centro", home: "branch", cm: 15, size: 0.76, fact: "Dicen que pregunta si has visto a su tío Agustín. Nadie lo ha visto todavía." },
  { name: "Queltehue", latin: "Vanellus chilensis", zone: "centro", home: "ground", cm: 36, size: 1.1, fact: "Avisa a gritos de todo el que se acerca. Es el timbre del campo." },
  { name: "Cachaña", latin: "Enicognathus ferrugineus", zone: "sur", home: "branch", cm: 35, size: 1, fact: "Es un loro del frío. En otoño va en bandada a buscar piñones de araucaria." },
  { name: "Picaflor gigante", latin: "Patagona gigas", zone: "centro", home: "branch", cm: 23, size: 0.85, fact: "Es el picaflor más grande del mundo. Aun así, pesa menos que una carta con sello." },
  { name: "Cóndor", latin: "Vultur gryphus", zone: "centro", home: "ground", cm: 115, size: 1.5, fact: "Con las alas abiertas pasa de los tres metros. Casi no aletea: se deja llevar por el aire caliente." },
  { name: "Flamenco chileno", latin: "Phoenicopterus chilensis", zone: "norte", home: "water", cm: 105, size: 1.15, fact: "El color rosado le viene de lo que come. Vive en salares y lagunas, con las rodillas color salmón." },
  { name: "Suri", latin: "Rhea pennata tarapacensis", zone: "norte", home: "ground", cm: 95, size: 1.4, fact: "Es el ñandú del altiplano. No vuela: corre. Y el papá es quien empolla los huevos." },
  { name: "Bandurria", latin: "Theristicus melanopis", zone: "sur", home: "ground", cm: 75, size: 1.25, fact: "Con ese pico curvo busca larvas en el pasto. Canta como una bocina oxidada, con mucho cariño." },
  { name: "Cisne de cuello negro", latin: "Cygnus melancoryphus", zone: "sur", home: "water", cm: 120, size: 1.35, fact: "Lleva a los polluelos en la espalda, entre las alas. Es el mejor barco del humedal." },
  { name: "Chucao", latin: "Scelorchilus rubecula", zone: "sur", home: "ground", cm: 19, size: 0.9, fact: "Si canta a tu derecha, dicen que trae suerte. Si canta a la izquierda, date la vuelta y listo." },
  { name: "Carpintero negro", latin: "Campephilus magellanicus", zone: "sur", home: "trunk", cm: 45, size: 1.25, fact: "Golpea el tronco para comer y para hablar. La cabeza roja la lleva él; ella solo un poco de rojo en la cara." },
  { name: "Gaviota garuma", latin: "Leucophaeus modestus", zone: "norte", home: "ground", cm: 45, size: 1.15, fact: "Come en el mar, pero hace su nido en pleno desierto. Vuelve de noche, a oscuras." },
];
/** Fotos que cierran cada etapa del álbum. */
export const PHOTO_TIERS = [5, 10, 15] as const;
export const photoTier = (count: number) => PHOTO_TIERS.filter((n) => count >= n).length;

export const PHOTO_LINES = {
  Lola: {
    ask: "Estoy haciendo un álbum de aves de todo Chile, del desierto al sur: quince especies. Yo tengo el oído y tú, las piernas. ¿Me ayudas con las fotos?",
    go: "¡Bien! Han visto una cerca: sigue la señal, que no se quedan mucho. Y al llegar, despacito.",
    tiers: ["¡Cinco! Ya tenemos la primera página. He dormido con el álbum bajo la almohada.", "¡Diez! Hay gente que vive aquí y no ha visto ni la mitad.", "Quince. Las quince. Perdona, es que se me ha metido una pluma en el ojo. Toma: esto lo he cosido para ti."],
  },
  Anya: {
    ask: "El censo de aves del campamento lleva dos años a medias: quince especies. Necesito a alguien que sepa correr y, sobre todo, que sepa parar. ¿Te apuntas?",
    go: "Avistamiento confirmado. Ve rápido, y a siete pasos del ave, frena. Lo demás es paciencia.",
    tiers: ["Cinco fichas completas. Buen pulso.", "Diez. A este ritmo voy a tener que ascenderte.", "Censo cerrado: quince de quince. Hay un premio. No es muy serio, pero es calentito."],
  },
} as const;
export const PHOTO_AGAIN = ["El álbum está completo, pero ellas no dejan de posar. ¿Otra ronda?", "¿Salimos a ver quién anda hoy por ahí?"];
export const PHOTO_FLED = ["¡Se ha asustado! A la próxima, más despacio.", "Demasiado ruido. Hasta yo me habría ido.", "Voló. Con siete pasos de silencio habría bastado."];
export const PHOTO_MOVED = "Se ha cansado de esperar. La han visto en otro sitio.";
export const PHOTO_SCENE = ["Quietecita… quietecita…", "No respires. Bueno, un poco.", "Mira qué porte. Nació para esto."];

export interface BugKind { name: string; zone: Zone; shape: "butterfly" | "beetle" | "dragonfly" | "bee"; body: string; wing: string; spot: string; horns?: number; fact: string; thanks: string }
export const BUG_KINDS: BugKind[] = [
  { name: "Mariposa del chagual", zone: "centro", shape: "butterfly", body: "#3b2f2a", wing: "#4a3b33", spot: "#f07a2c", fact: "Es de las mariposas más grandes de Chile. Sin chaguales donde criar, no hay mariposa.", thanks: "Te ha dado dos vueltas a la cabeza. Eso es un abrazo." },
  { name: "Mariposa de los ojos", zone: "centro", shape: "butterfly", body: "#8a5a3a", wing: "#d9a05c", spot: "#2f3a6b", fact: "Vuela de noche. Si la molestan, abre las alas y enseña dos ojos enormes que no son ojos.", thanks: "Ha abierto las alas. Me ha mirado cuatro veces a la vez." },
  { name: "Vaquita del desierto", zone: "norte", shape: "beetle", body: "#26211f", wing: "#2f2927", spot: "#fbf3df", fact: "Aparece en Atacama cuando llueve y el desierto florece. Los demás años, espera.", thanks: "Ha movido las antenas. La izquierda era para ti." },
  { name: "Ciervo volante", zone: "sur", shape: "beetle", body: "#4a5a2c", wing: "#7d4f3a", spot: "#4f8a5a", horns: 2.1, fact: "El macho tiene unas mandíbulas más largas que el cuerpo. Darwin lo vio y también se impresionó.", thanks: "Impone, ¿verdad? Pues no ha soltado mi dedo en todo el rato." },
  { name: "Matapiojos gigante", zone: "sur", shape: "dragonfly", body: "#5d5136", wing: "#e9eee0", spot: "#2a2620", fact: "Es una de las libélulas más grandes que existen. Vive junto a los humedales del bosque del sur.", thanks: "Directo al arroyo. Buena señal para todos." },
  { name: "Madre de la culebra", zone: "centro", shape: "beetle", body: "#3a241c", wing: "#5b3527", spot: "#2a1813", horns: 1.3, fact: "Es el escarabajo más pesado de Chile. Con ese nombre asusta, pero solo busca troncos viejos.", thanks: "Se despide con las antenas. Tarda un poco, son muy largas." },
  { name: "Pololo verde", zone: "centro", shape: "beetle", body: "#3f8a4a", wing: "#5fb05c", spot: "#3a7a44", fact: "Llega con los primeros calores y se choca contra todas las lámparas. Sin rencor.", thanks: "Se ha chocado conmigo dos veces. Eso es un gracias." },
  { name: "Abejorro chileno", zone: "sur", shape: "bee", body: "#e8842a", wing: "#eef6f6", spot: "#c9601c", fact: "Es de los abejorros más grandes del mundo y queda muy poco. Las flores del sur lo echan de menos.", thanks: "Zum. Eso ha sido un gracias. O un «quita». Un gracias." },
];
export const CALENDULA = {
  name: "Caléndula",
  hello: ["Soy Caléndula. Como la flor, la que cura los arañazos. Mi abuela decía que no era casualidad.", "Pasa, pasa. Aquí se cura a todo el que cabe. Y al que no cabe, también.", "Si te duele algo, dímelo. Si no te duele nada, dímelo también, que me alegro."],
  ask: "Los bichitos pequeños también se hacen daño. A veces los pisan sin querer. Son especies protegidas y quedan poquitas. ¿Me ayudas a traer uno?",
  why: ["Porque nadie más lleva una camilla de su tamaño. Bueno, la mía tampoco es de su tamaño.", "Un bosque sin bichos se calla. Y un bosque callado da miedo, ¿no te parece?", "Sin ellos no hay flores, sin flores no hay fruta y sin fruta no hay tarta. Lo hago por la tarta. Un poco."],
  go: (name: string) => `Aviso nuevo: ${name.toLowerCase()}, con una patita tocada. Yo llevo la camilla; tú, encuentra al bichito. ¡Corre!`,
  found: ["Ahí está. Qué poquita cosa. Con cuidado… ya. Tú delante, yo detrás.", "La tengo. Ahora, despacio: la camilla es grande y el bichito, no."],
  sway: ["¡Uy, uy, uy! Quieto un momento.", "¡Que se ladea! Respira. Ya está.", "Despacio, que no llevamos sillas."],
  late: "No pasa nada, aguanta bien. Más vale despacio que mal.",
  stop: "Vale. Yo sigo a mi ritmo, que me las apaño. Gracias por venir.",
} as const;
export const RESCUE_TALK = (bug: number) => CALENDULA.go(BUG_KINDS[bug].name);

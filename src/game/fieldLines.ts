/** Aves de Chile de punta a punta, bichitos nativos y lo que se dice al ayudarlos. */
export type Zone = "norte" | "centro" | "sur";
/** Silueta: patas, cuello, pico (largo, grueso y curva hacia abajo), cola y adornos. */
export interface BirdForm { legs?: number; neck?: number; beak?: [length: number, girth: number, bend: number]; beakColor?: string; tail?: number; head?: string; crest?: string; legColor?: string; wings?: number }
export interface BirdKind { name: string; zone: Zone; coat: string; belly: string; wing: string; size: number; form?: BirdForm; fact: string }
export const BIRD_KINDS: BirdKind[] = [
  { name: "Loica", zone: "centro", coat: "#6b5340", belly: "#e0382f", wing: "#4a3a2d", size: 1, form: { beak: [0.24, 0.045, 0.05], beakColor: "#8d8f94" }, fact: "Lleva el pecho rojo como si acabara de contar un secreto. Le gustan los potreros abiertos." },
  { name: "Rayadito", zone: "sur", coat: "#5a4534", belly: "#fbf3df", wing: "#d9a24a", size: 0.78, form: { tail: 1.5, head: "#2f2723", beak: [0.14, 0.03, 0] }, fact: "Trepa por los troncos del bosque del sur y no deja una grieta sin revisar." },
  { name: "Tenca", zone: "centro", coat: "#8b7c69", belly: "#f1e9d8", wing: "#5b5044", size: 1.05, form: { tail: 1.9, beak: [0.2, 0.035, 0.12], beakColor: "#3a3430" }, fact: "Imita a las demás aves. A veces, también a las alarmas." },
  { name: "Chincol", zone: "centro", coat: "#a5835c", belly: "#e6ddcf", wing: "#6f5238", size: 0.76, form: { crest: "#6e6a66", beak: [0.12, 0.05, 0] }, fact: "Dicen que pregunta si has visto a su tío Agustín. Nadie lo ha visto todavía." },
  { name: "Queltehue", zone: "centro", coat: "#9aa3a5", belly: "#fffdf6", wing: "#3d4a4c", size: 1.1, form: { legs: 0.34, legColor: "#c9525a", crest: "#23282b", beak: [0.18, 0.04, 0], beakColor: "#d9606a" }, fact: "Avisa a gritos de todo el que se acerca. Es el timbre del campo." },
  { name: "Cachaña", zone: "sur", coat: "#4f8a4b", belly: "#8fb05a", wing: "#3b6d43", size: 1, form: { tail: 1.7, beak: [0.13, 0.085, 0.5], beakColor: "#4a4542" }, fact: "Es un loro del frío. En otoño va en bandada a buscar piñones de araucaria." },
  { name: "Picaflor gigante", zone: "centro", coat: "#7f7350", belly: "#c9a06a", wing: "#4d4a3a", size: 0.85, form: { beak: [0.42, 0.022, 0.03], beakColor: "#2b2624", wings: 1.35 }, fact: "Es el picaflor más grande del mundo. Aun así, pesa menos que una carta con sello." },
  { name: "Cóndor", zone: "centro", coat: "#2d2b30", belly: "#3c3940", wing: "#e9e6df", size: 1.5, form: { head: "#c98a7c", crest: "#8d5a52", neck: 0.12, beak: [0.2, 0.07, 0.55], beakColor: "#f1e4c4", wings: 1.5, legs: 0.12 }, fact: "Con las alas abiertas pasa de los tres metros. Casi no aletea: se deja llevar por el aire caliente." },
  { name: "Flamenco chileno", zone: "norte", coat: "#f3a7a8", belly: "#fbd9d4", wing: "#e4596b", size: 1.15, form: { legs: 0.95, neck: 0.66, legColor: "#9aa7a8", beak: [0.2, 0.06, 0.6], beakColor: "#3a2f33" }, fact: "El color rosado le viene de lo que come. Vive en salares y lagunas, con las rodillas color salmón." },
  { name: "Suri", zone: "norte", coat: "#9a8468", belly: "#d8c8ae", wing: "#7a664e", size: 1.4, form: { legs: 0.8, neck: 0.6, legColor: "#c2ac8a", beak: [0.2, 0.05, 0.1], wings: 1.2, tail: 0.6 }, fact: "Es el ñandú del altiplano. No vuela: corre. Y el papá es quien empolla los huevos." },
  { name: "Bandurria", zone: "sur", coat: "#8d8f92", belly: "#5a5450", wing: "#c4c6c4", size: 1.25, form: { legs: 0.4, neck: 0.22, head: "#dcae5c", legColor: "#c95a5e", beak: [0.46, 0.035, 0.5], beakColor: "#37312f" }, fact: "Con ese pico curvo busca larvas en el pasto. Canta como una bocina oxidada, con mucho cariño." },
  { name: "Cisne de cuello negro", zone: "sur", coat: "#fffdf8", belly: "#f3eee4", wing: "#ece6da", size: 1.35, form: { neck: 0.62, head: "#242228", beak: [0.2, 0.05, 0.05], beakColor: "#d8434a" }, fact: "Lleva a los polluelos en la espalda, entre las alas. Es el mejor barco del humedal." },
  { name: "Chucao", zone: "sur", coat: "#6a4a35", belly: "#d9713c", wing: "#54392a", size: 0.9, form: { tail: 0.7, legs: 0.16, beak: [0.14, 0.04, 0] }, fact: "Si canta a tu derecha, dicen que trae suerte. Si canta a la izquierda, date la vuelta y listo." },
  { name: "Carpintero negro", zone: "sur", coat: "#26242a", belly: "#35323a", wing: "#1c1b20", size: 1.25, form: { head: "#d8332c", crest: "#d8332c", tail: 1.4, beak: [0.32, 0.045, 0], beakColor: "#c9c3b4" }, fact: "Golpea el tronco para comer y para hablar. La cabeza roja la lleva él; ella solo un poco de rojo en la cara." },
  { name: "Gaviota garuma", zone: "norte", coat: "#a9adb0", belly: "#c9ccce", wing: "#4e5256", size: 1.15, form: { legs: 0.2, head: "#eceae4", legColor: "#4a4446", beak: [0.2, 0.04, 0.08], beakColor: "#2c2a2c", wings: 1.25 }, fact: "Come en el mar, pero hace su nido en pleno desierto. Vuelve de noche, a oscuras." },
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

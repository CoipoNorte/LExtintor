/** Lo que se dice en las escenas de los actos 1 y 2. */
export interface SceneLine { text: string; options: ReadonlyArray<{ id: string; label: string }> }
const close = (label: string) => [{ id: "close", label }] as const;

export const SMOKE_TALK: SceneLine & { who: string } = {
  who: "Papelero que humea",
  text: [
    "El papelero humea. Dentro hay servilletas, una caja de pizza y una colilla que nadie reconoce como suya.",
    "Todo eso es letra A: cosas que al arder dejan brasa. Papel, madera, tela, hojas secas.",
    "La letra manda. Para la A sirven el agua y el ABC. Apunta abajo, a la base, y barre de lado a lado.",
    "Y antes de empezar, mira por dónde te irías si sale mal. Los buenos siempre miran.",
  ].join("\n"),
  options: [{ id: "story:smoke", label: "Yo me encargo" }, { id: "close", label: "Busco un extintor" }],
};
export const SMOKE_LIT = "¡Prendió! Letra A. Apunta a la base.";

export const PRIZE_SHELF = [
  "«Ciudad más verde». La cinta está mordida. Por el tamaño, fue alguien del jurado.",
  "«Récord de reciclaje». Un año entero sin una botella en el río. Un año entero.",
  "«Río limpio». Abajo, en letra chica: «sigan así». Qué presión.",
  "«Mejor compost». El más difícil de ganar y el que nadie quería abrazar.",
];

export const SPROUT_TALK: SceneLine & { who: string } = {
  who: "Flor azul",
  text: "No está en ningún libro de Flora. Hace un ruidito, como de alguien pensando.\nTomas un solo brote y dejas la planta. Ella se inclina. Será el viento. Aquí no hay viento.",
  options: close("Gracias, flor"),
};

export const ANYA_HELLO: SceneLine = {
  text: [
    "¡Así que eres de la 19! Pasa, pasa. Las botas ahí, el casco allá y el hambre, aquí, que hay pan.",
    "Soy Anya, la Líder Campista. Líder es quien se levanta primero a poner la tetera.",
    "Este bosque lo cuidamos entre todos. Nube Oscura quiere el terreno para agrandar su centro de datos. El terreno no quiere.",
    "Del fuego sabe más Nickolai. Es un zorro, es bombero y cree que es gracioso. Dos de tres.",
  ].join("\n"),
  options: close("¡Voy a buscarlo!"),
};
export const FOX_HELLO: SceneLine = {
  text: [
    "¿Te manda Anya? Entonces te dijo que no soy gracioso. Lo dice siempre. Se ríe siempre.",
    "Aquí se aprende la letra A: hojas, ramas, madera. Parece la más fácil, y es la que más veces vuelve a prender.",
    "Por eso se apaga, se espera y se mira otra vez. La brasa se hace la dormida.",
    "El instructor te prepara una oleada corta. Yo miro desde aquí y opino. Es mi fuerte.",
  ].join("\n"),
  options: close("¡A practicar!"),
};

export const METAL_STATUE = [
  "Espera. Esta no es de madera. Pesa, está fría y… ¿la oyes? Zumba.",
  "Las tallas de los pudús son de árbol. El metal lo trabajaba alguien más antiguo. Hay quien dice que hormigas. Hormigas altas.",
  "¡Mira el sendero! El aro de piedra acaba de encenderse. Llevo media vida regando a su lado y conmigo, ni un parpadeo.",
  "Yo tengo la regadera puesta. Ve tú. Y si hay plantas, me cuentas cuáles.",
].join("\n");

export const GIFTS: Record<"Lola" | "Flora", SceneLine> = {
  Lola: {
    text: [
      "¿Me trajiste una foto? A ver, a ver… Ay. Ay, mírale la cara.",
      "Este bicho ya no anda por aquí. Mi abuela los dibujaba de memoria, y yo creía que exageraba con las orejas.",
      "La voy a pegar junto a mi cama. No para extrañarlo: para reconocerlo el día que vuelva.",
    ].join("\n"),
    options: close("Ojalá vuelva"),
  },
  Flora: {
    text: [
      "¿Una planta del otro lado? No, no me digas el nombre. Déjame olerla primero.",
      "Esto crecía en todo el valle, antes de que al valle lo llamaran «lote».",
      "Voy a sembrarla en el rincón con sombra. Si prende, le pongo tu nombre. Si no prende, el de Nickolai.",
    ].join("\n"),
    options: close("Trato hecho"),
  },
};

export const RAID_ASK: SceneLine = {
  text: [
    "Baja la voz. ¿Hueles eso? No es la cocina de Cazuela, aunque se parece.",
    "Hay camionetas con una nube en la puerta al otro lado del arroyo. Y bidones. Nadie trae bidones a un pícnic.",
    "Van a prender el bosque. Un terreno quemado se compra barato, y ellos ya trajeron el lápiz.",
    "Los campistas están lejos. Por ahora somos tú y yo. ¿Aguantamos hasta que lleguen?",
  ].join("\n"),
  options: [{ id: "story:raid", label: "¡Aguantamos!" }, { id: "close", label: "Dame un minuto" }],
};
export const RAID = {
  start: "¡EL BOSQUE ARDE! AGUANTA HASTA QUE LLEGUEN LOS CAMPISTAS", half: "Son demasiados. ¡Sigue, que ya vienen!", saved: "¡LLEGARON LOS CAMPISTAS!",
} as const;
export const RAID_OVER: SceneLine = {
  text: [
    "Respira. Ya está. Mira: Anya con la olla, los niños con baldes y Corcho con… ¿eso es vino? Que alguien se lo quite.",
    "Y no pongas esa cara. Este fuego no se podía ganar a solas. Lo prendieron para eso.",
    "No perdiste nada: ni monedas, ni marcas, ni orejas. Era parte de la historia, y la historia necesitaba que llegaran todos.",
    "Recuérdalo: no gana quien apaga más. Gana quien aguanta hasta que llegan los demás.",
  ].join("\n"),
  options: close("Gracias, Nickolai"),
};
export const FOX_BYE: SceneLine = {
  text: [
    "Llegaste con un casco prestado. Te vas con la letra A, un emblema y olor a humo que no sale con nada. Probé.",
    "Ya le avisé a tu capitana: capacitación cumplida. Me contestó «recibido». De ella, eso es un abrazo.",
    "La ciudad tiene fuegos que aquí no hay: con gasolina, con cables, con aceite. Cada letra, su extintor.",
    "El Metro te espera. Y vuelve, ¿eh? El bosque hace como que no, pero cuenta a los suyos.",
  ].join("\n"),
  options: [{ id: "story:home", label: "Volver al Centro" }, { id: "close", label: "Me quedo un rato" }],
};

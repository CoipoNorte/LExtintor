import type { Crop } from "./trailFurniture";

/** Lo que se dice en el sendero: Flora, Encino, su clase y los ratos de recreo. */
export const FLORA_HELLO = [
  "¡Pasa, pasa! Cuidado con la guirnalda, que hoy está de humor. Soy Flora. Decoro con lo que el sendero deja caer: nunca corto una flor viva.",
  "¡Has vuelto! Las margaritas decían que sí. Yo aposté que mañana. Me toca regar.",
  "Huele a tierra mojada y a galletas. Las galletas son mías; la tierra, de todos.",
];
export const FLORA_COSPLAY = ["¡Hola! Soy Flora. Bueno, hoy soy Momo con sus cosas. Ella me ha dejado al cargo y un papelito con todo lo que tengo que decir."];
export const FLORA_LIFE = [
  "Empecé poniendo una flor en la puerta para no perderme. Al año siguiente ya nadie veía la puerta.",
  "Seco los pétalos entre hojas de libros viejos. Si encuentras una receta con una amapola dentro, es mía.",
  "¿Ves la lona? Cada flor me la trajo alguien: el viento, un pájaro, un peque con las manos llenas de barro.",
  "Cuando estoy triste cambio un jarrón de sitio. A veces dos. El día que perdí mis tijeras, moví la carpa entera.",
  "Las flores no se esfuerzan en ser bonitas. Se esfuerzan en que venga la abeja. Lo bonito les sale solo.",
  "Encino dice que exagero con la decoración. Lleva un clavel en el sombrero desde marzo. No se lo menciones.",
];
export const HALO_LORE = [
  "¿Has visto el aro de piedra al final del sendero? Hace muchísimo, esto era un lugar sagrado. Quienes vivían aquí adoraban al Halo.",
  "No le pedían riquezas. Le pedían lluvia justa, sombra y que nadie se perdiera de vuelta a casa.",
  "Cuando un rayo partía un árbol milenario, no lo quemaban ni lo vendían. Decían que el cielo había elegido esa madera, y tallaban con ella.",
  "Hicieron diecinueve esculturas. De todas sale algo raro: acercas la pata y notas un cosquilleo, como antes de una tormenta.",
  "Un día se marcharon y enterraron las tallas por todo el sendero. ¿Para esconderlas? Yo creo que las sembraron.",
];
export const DIG_INTRO = [
  "Te presto mi pala. Busca la tierra removida, cava y no te desanimes si solo sale una patata: el sendero no tiene prisa. Primero quedan tres tallas por encontrar cerca de los caminos.",
  "Quedan diez tallas más, y estas están mejor escondidas. Fíjate en lo que te diga la nariz: tibio, templado, caliente…",
  "Las últimas seis. Casi no se ve dónde están, y habrá que cavar hondo. Si alguien puede, eres tú.",
];
export const DIG_NONE = ["Una cuchara de excursionista. Muy antigua: de la semana pasada.", "Una patata. Digna, redonda y sin ningún misterio.", "Raíces. Las dejo tapadas, que siguen trabajando.", "Una piedra con forma de queso. Por un segundo, qué ilusión.", "Una lombriz me mira. Perdón. Vuelvo a taparte.", "Una canica azul. Alguien la estará echando de menos.", "Nada. Pero qué bien huele la tierra.", "Un botón. Dora, la costurera, sabría de qué abrigo."];
export const DIG_FOUND = ["¡Madera! Y brilla por dentro…", "Hay algo. Está… ¿tibio?", "Se me ha erizado el pelo. ¡Es una talla!"];
export const TIER_DONE = [
  "¡Las tres primeras! Ven, mira: por fin la mesa vacía deja de estar vacía. Llevaba años guardándoles el sitio. Aún quedan diez por ahí, y no serán tan fáciles.",
  "¡Trece! ¿Notas el aire? Es como si se saludaran entre ellas. Faltan seis, las más hondas. Descansa antes, que la pala pesa.",
  "Diecinueve. Todas juntas otra vez. Anoche la mesa brillaba sola y, por la mañana, había esto a sus pies: un trajecito de madera. Es de tu talla. Creo que te lo dan ellas.",
];
export const FLORA_DIG_OK = ["¡Una más! La limpio con un pincel y a la mesa.", "¡Qué maravilla! Trae, trae. Con cuidado, que tiene más años que el puente.", "¿Notas el cosquilleo? Eso es que le caes bien."];
export const FLORA_DIG_NO = ["¿Nada? No pasa nada. Has aireado la tierra, y eso las lombrices lo agradecen.", "Hoy el sendero se ha guardado sus secretos. Mañana estará más hablador.", "Mi primera búsqueda dio dos cucharas y un calcetín. Persevera."];

export type GardenVerb = "plant" | "water" | "take" | "place" | "pick";
export interface GardenStep { verb: GardenVerb; plot: number; crop?: Crop; say: string }
export interface GardenLevel { name: string; intro: string; done: string; start: Array<Crop | null>; steps: GardenStep[] }
const plant = (plot: number, crop: Crop, say: string): GardenStep => ({ verb: "plant", plot, crop, say });
const water = (plot: number, say: string): GardenStep => ({ verb: "water", plot, say });
const pick = (plot: number, say: string): GardenStep => ({ verb: "pick", plot, say });
/** De A a B: se saca con la pala y se coloca en otro bancal. */
const move = (from: number, to: number, say: string, then: string): GardenStep[] => [{ verb: "take", plot: from, say }, { verb: "place", plot: to, say: then }];
/** Bancales: 0 sol, 1 luna, 2 estrella, 3 hoja, 4 gota, 5 corazón. */
export const GARDEN: GardenLevel[] = [
  {
    name: "Primeros brotes", intro: "Empezamos suave: dos semillas y un poco de agua. Yo te digo qué y dónde; tú, con calma, que las plantas huelen la prisa.",
    done: "¿Ves? Ya tienes barro en la nariz: eres oficialmente jardinero. Cuando quieras, seguimos.",
    start: [null, null, null, null, null, null],
    steps: [plant(0, "rosa", "Siembra rosas en el bancal del sol."), water(0, "Dales agua: bancal del sol."), plant(1, "margarita", "Ahora margaritas, en el bancal de la luna."), water(1, "Y riega las margaritas de la luna.")],
  },
  {
    name: "Cambio de aires", intro: "Hoy, mudanza. Una planta también se cansa del sitio: se saca con pala, con toda su tierra, y se la lleva como a un bebé.",
    done: "Las has movido sin que se enteraran. Las raíces te lo van a agradecer toda la primavera.",
    start: ["girasol", null, null, "rosa", null, null],
    steps: [...move(3, 5, "Las rosas de la hoja tienen demasiada sombra. Sácalas con la pala.", "Llévalas al bancal del corazón."), water(5, "Agua para las recién mudadas, en el corazón."), plant(4, "girasol", "Siembra girasoles donde está la gota."), water(4, "Riégalos bien: el bancal de la gota."), ...move(0, 2, "Los girasoles del sol se han quedado pequeños de sitio. Sácalos.", "Colócalos en la estrella."), water(2, "Un último riego en la estrella.")],
  },
  {
    name: "Día de cosecha", intro: "El día grande: hay fruta madura, sitios que cambiar y acertijos, que yo hoy hablo como mi abuela. Piensa en los dibujos de los banderines.",
    done: "Hoy el huerto ha aplaudido. Yo lo he oído. Mi sombrero y mi vestido bueno son tuyos: a partir de ahora, si quieres, puedes ser Flora por un día.",
    start: ["fresa", null, "tomate", null, "margarita", "fresa"],
    steps: [pick(0, "Rojas y dulces, donde nunca se pone la noche. Cosecha."), pick(2, "Tomates maduros, donde se piden los deseos. A la cesta."), plant(1, "rosa", "Rosas para quien sale cuando el sol se acuesta."), water(1, "Y que esa dormilona no pase sed."), ...move(4, 3, "Las margaritas tienen las patas mojadas: viven donde cae la lluvia. Sácalas.", "Colócalas donde el árbol guarda su nombre."), water(3, "Agüita para que se agarren al sitio nuevo."), pick(5, "Quedan fresas donde late todo. Cosecha."), plant(5, "girasol", "En ese mismo latido, siembra girasoles."), water(5, "Riega el latido, y descansamos.")],
  },
];
export const GARDEN_OOPS: Record<GardenVerb, string[]> = {
  plant: ["Casi. Mira el dibujo del banderín y qué semillas llevas.", "Esas semillas soñaban con otro bancal."],
  water: ["Ese bancal ya bebió. ¿Miramos el banderín otra vez?", "Guarda el agua para quien la pidió."],
  take: ["Esa planta está a gusto ahí. Es otra la que se muda.", "Déjala dormir. Mira el banderín."],
  place: ["Aquí no es. Llévala con calma, que no se marea.", "Ese no es su nuevo hogar. Sigue buscando."],
  pick: ["Todavía está verde. Busca la madura.", "Esa fruta necesita más sol. Mira el banderín."],
};
export const GARDEN_AGAIN = ["¿Otra vez? Me encanta. La tierra no se cansa y yo tampoco.", "Repasamos, que las manos aprenden despacio y no olvidan nunca."];

export const RANGER_HELLO = [
  "Buenas. Encino, guardabosques. Estos tres son mi clase de cuidado ambiental, y yo soy su alumno en paciencia.",
  "Aquí enseñamos lo básico: mirar mucho, tocar poco y no dejar más que huellas.",
  "Si te sientas en silencio cinco minutos, el sendero se olvida de ti. Es la mejor sensación del mundo.",
];
export const RANGER_LIFE = [
  "Los peques me preguntaron cuánto tarda en irse una lata. Más de cien años. Se quedaron callados. Luego recogieron once.",
  "Un ramillete de flores silvestres cortado dura un día. Sin cortar, dura todo el verano y da de comer a cien abejas.",
  "Bellota quiere ser guardabosques. Violeta, bióloga. Guisante quiere ser un caracol. Las tres me parecen buenas carreras.",
  "Quinientos metros de sendero limpio son mérito de quien pasó antes que tú. Y ahora te toca ser «quien pasó antes».",
  "El clavel del sombrero me lo puse por el polen. Por las abejas. Es… una medida técnica. ¿Flora ha dicho algo?",
];
export const RANGER_ASK = "He visto una hebra de humo entre los árboles. Un solo foco, pequeño. ¿Vas tú? Yo no puedo dejar solos a los peques. Y… fíjate bien en lo que pase.";
export const RANGER_AGAIN = "Otra hebra de humo, en otro sitio. Ya sabes cómo acaban estas cosas aquí, pero alguien tiene que ir a mirar. ¿Te acercas?";
export const RANGER_AFTER = [
  "¿Que empezó a llover sola y lo apagó? Ya. Eso aquí es muy común. Llevo treinta años de guardabosques y nunca he gastado un extintor en este sendero.",
  "Lluvia solo encima del foco, ¿verdad? Sí, muy común. La primera vez lo apunté en el parte. Me contestaron que descansara.",
  "Otra vez, ¿eh? El sendero se cuida. Nosotros solo le echamos una pata: recogemos, avisamos y le damos las gracias.",
  "Los antiguos hicieron una talla de eso: tres gotas bajo un aro. Yo no creo en esas cosas. Pero la saludo al pasar.",
];
export const RAIN_LINES = ["Pero si yo no he tocado nada…", "¿Llueve… solo aquí?", "Gracias. A quien sea.", "Ya no me sorprende. Pero me sigue gustando."];

export const COMPANION_GAMES = {
  Lola: "¿Jugar? ¡Pensé que nunca lo dirías! Tengo tres favoritos, y en los tres mandan los bichos.",
  Anya: "Cinco minutos de recreo. Cronometrados. Bueno… sin cronometrar. Elige.",
} as Record<string, string>;
export const NEED_GUIDE = "Esto pide a alguien que entienda de bichos. Lola o Anya sabrían cómo se juega sin molestar a nadie.";

/** Nubes: a qué se parece cada una y qué ve cada cual. */
export const CLOUDS: Array<{ id: string; name: string; me: string; pal: string }> = [
  { id: "conejo", name: "Conejo", me: "Un conejo durmiendo la siesta. Con una oreja más larga.", pal: "Se parece al Instructor un lunes por la mañana." },
  { id: "queso", name: "Queso", me: "Queso. Es queso. No voy a admitir otra respuesta.", pal: "¿Tú siempre ves comida, o solo cuando hay cielo?" },
  { id: "pez", name: "Pez", me: "Un pez que va a contracorriente. El viento le hace cosquillas.", pal: "Va hacia el lago. Seguro que tiene familia allí." },
  { id: "corazon", name: "Corazón", me: "Un corazón. Un poco torcido, como los de verdad.", pal: "Ese me lo guardo. No digas nada, que se deshace." },
  { id: "caracol", name: "Caracol", me: "Un caracol. Es la única nube que no tiene prisa.", pal: "Y lleva la casa a cuestas. Nube con vistas." },
  { id: "tetera", name: "Tetera", me: "Una tetera. Y la nubecita de al lado, su vapor.", pal: "Una nube que echa nubes. Eso es tener vocación." },
  { id: "extintor", name: "Extintor", me: "Un extintor. Hasta en el cielo están preparados.", pal: "Revisión del cielo: aguja en verde." },
];
export const CLOUD_ALONE = ["Se está bien aquí. No hace falta que pase nada.", "El viento en la hierba suena como el mar, pero sin tener que ir.", "Hacía mucho que no miraba para arriba."];
export const CLOUD_PAL: Record<string, string[]> = {
  Lola: ["Mi abuela decía que si miras una nube hasta que desaparece, se lleva una preocupación.", "¿Oyes? Ese es el pinzón de antes. Repite el final porque sabe que le sale bien."],
  Anya: ["No le digas a nadie que me has visto tumbada.", "De pequeños, Nickolai veía dragones en todas. En todas."],
  Nickolai: ["Si te duermes, te despierto yo. O no. Se está muy bien.", "Anya y yo hacíamos esto. Ella siempre ganaba, y ni siquiera se puede ganar."],
  Momo: ["Yo veo queso. Allí también. Y allí.", "Esa parece un bombero. Pequeñito y valiente, como alguien que conozco."],
};

/** Pícnic: bocados y conversación. `me` responde a quien acompaña. */
export const PICNIC_BITES = [
  { id: "tarta", name: "Tarta de arándanos", line: "Todavía está tibia. Quien inventó la tarta merece una estatua." },
  { id: "uvas", name: "Uvas", line: "Frías, dulces y de una en una. Así se come una uva." },
  { id: "sandia", name: "Sandía", line: "Las pepitas, a la servilleta. Mañana sería un bosque de sandías." },
  { id: "te", name: "Té de menta", line: "Té de menta recién cortada. Sabe a que no hay nada urgente." },
];
export const PICNIC_ALONE = ["Un ratito a solas también es buena compañía.", "Las hormigas han olido la tarta. Les dejo una miga, lejos del mantel.", "Al terminar, todo de vuelta a la cesta. El prado, como estaba."];
export const PICNIC_PAL: Record<string, string[]> = {
  Lola: ["¿Ves esa hormiga? Carga diez veces su peso. Y no se queja. Bueno, no la entendemos.", "Me gusta venir contigo. No hablas cuando canta un pájaro.", "La basura, a la mochila. El hueso de la fruta también, que aquí no hay ciruelos por algo."],
  Anya: ["He traído servilletas de tela. No me mires así: son mejores para todos.", "Hacía meses que no comía sin un cronómetro en la mano.", "¿Queda té? Nickolai se lo bebía todo y luego decía que era evaporación."],
  Nickolai: ["Si te cae miel en la manta, yo no he visto nada. Si me cae a mí, tampoco.", "Anya cree que no sé hacer té. Tiene razón, pero que no se entere.", "Un bombero sentado al sol. Si suena una alarma, me hago el dormido… es broma. Casi."],
  Momo: ["Yo pongo el queso. Y me lo como. Es un sistema.", "¿Se nota mucho que las orejas son de cartulina? Come, come.", "Esto debería ser obligatorio los martes."],
};
export const PADDLE_LINES = { good: ["¡Qué peloteo! Esto ya parece un baile.", "¡Otra, otra! No la dejes caer.", "¡Diez seguidas y sin despeinarme!"], drop: ["Se cayó sola. Yo lo vi.", "La hierba también quería jugar.", "¡Mía! Digo… tuya."] };
export const DERBY_LINES = { win: ["Me has ganado. Exijo revancha y media tarta.", "¡Bien pescado! ¿Qué le has puesto al anzuelo, magia?"], lose: ["El río me quiere más a mí hoy. Mañana te toca.", "Paciencia y corcho. Repetimos cuando quieras."], tie: ["¡Empate! El arroyo no quería problemas."] };

/** Vecinos que se apuntan cuando se va sin compañía. */
export const GUEST_NAMES = ["Alba", "Luz", "Fermín", "Nilo"];
export const PICNIC_GUEST = ["¡Qué detalle! Yo traía dos nueces y una pera. Aportación oficial.", "Con el arroyo de fondo, hasta el pan sabe a domingo.", "Oye, gracias por hacerme un hueco en el mantel."];
export const PLOT_SMELL: Record<Crop, string> = {
  rosa: "Huelen a tarde larga. Una abeja me ha mirado mal: estaba antes que yo.",
  margarita: "Se cierran de noche y se abren por la mañana. Qué buen horario.",
  girasol: "Miran todos hacia el mismo sitio. Yo también miro, por si acaso.",
  fresa: "Huelen dulce. Solo huelo. Solo… huelo.",
  tomate: "La mata huele más a tomate que el tomate. Misterios del huerto.",
};
export const PLOT_EMPTY = "Tierra mullida, recién peinada. Aquí cabe una primavera.";

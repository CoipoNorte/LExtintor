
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
export const RELIC_INTRO = [
  "El sendero esconde estatuillas del Halo, y también mucha chatarra con mucha historia. Primero quedan tres por encontrar, cerca de los caminos.",
  "Quedan diez estatuillas más. Tú trae lo que salga, que bajo el barro todo parece importante.",
  "Las últimas seis. Son tímidas: habrá que cavar unas cuantas veces.",
  "Ya están todas en la mesa, pero la tierra sigue devolviendo cosas. Las repetidas las quieren en otros museos.",
];
export const RELIC_MEET = "Te espero en el huerto, bajando desde la fogata. Allí tienes la pala y la caja.";
export const RELIC_TOOLS = "En los tocones están la pala y la caja de arqueología: reforzada, acolchada y con pincel. Déjame el extintor. Una lucecita rara me ronda desde ayer; cuando te llame, síguela.";
export const RELIC_STOP = "Tu extintor, sano y salvo. La caja la dejo aireando para la próxima.";
export const RELIC_BACK = "¡Has vuelto con la caja llena! A ver, a ver. Pincel, paciencia… y soplar flojito.";
export const RELIC_DONE = { statue: ["¡Milenaria! Mírala bien, que lleva mil años esperando a alguien. A la mesa con las demás.", "¡Lo sabía! Bueno, no. Pero qué ilusión. Ya está en la colección."], scrap: ["Todo chatarra. ¡Estupendo! Molida, es el mejor abono del bosque.", "Ni una estatuilla, pero mis tomates van a llorar de emoción con este abono."] };
export const RELIC_DIG = ["¡Algo duro! Con mucho barro. A la caja.", "Pesa. O es un tesoro, o es una piedra con ambiciones.", "¡Lo tengo! Ni idea de qué es, pero lo tengo."];
export const FAIRY = "Luciérnaga Extraña";
export const FAIRY_GO = ["¡Hey, look! ¡Hey! ¡Escucha! ¡Por aquí!", "¡Hey, look! ¡Que hay más! ¡Sígueme!"];
export const FAIRY_TURN = ["¡Hey, look!", "¡Hey! ¡Por allí!", "¡Escucha! ¡Hacia acá!", "¡Hey, hey, hey! ¡Ya casi!"];
export const FAIRY_SCOLD = ["¡HEY! ¡LOOK! ¿Qué parte no se entiende?", "¡Hey! Llevo mil años practicando esa frase, ¡y tú te paras!", "¡Escucha! ¡Hey! ¡Que te me pierdes!"];
export const FAIRY_FOUND = ["¡Hey, look! ¡Aquí debajo! ¡Y aquí! ¡Y aquí!", "¡Look, look, look! ¡Cava, cava!"];
export const TIER_DONE = [
  "¡Las tres primeras! Ven, mira: por fin la mesa vacía deja de estar vacía. Llevaba años guardándoles el sitio. Aún quedan diez por ahí, y no serán tan fáciles.",
  "¡Trece! ¿Notas el aire? Es como si se saludaran entre ellas. Faltan seis, las más hondas. Descansa antes, que la pala pesa.",
  "Diecinueve. Todas juntas otra vez. Anoche la mesa brillaba sola y, por la mañana, había esto a sus pies: un trajecito de madera. Es de tu talla. Creo que te lo dan ellas.",
];

/** Las tres clases del huerto, y una cuarta que se repite cuanto se quiera. */
export const GARDEN: Array<{ name: string; intro: string; done: string }> = [
  { name: "Primeros brotes", intro: "Mi huerto está pelado y yo solo sé decorar lo que ya existe. Ayúdame a llenarlo de flores de verdad, de las que paran a la gente. Empezamos por una.", done: "¡Mírala! Ya parece que lleva aquí toda la vida. Tienes barro en la nariz: eres oficialmente jardinero." },
  { name: "Cambio de aires", intro: "Hoy, dos flores. Se sacan con toda su tierra y se llevan a la espalda, como a un bebé que pesa poco y huele bien.", done: "Ni se han enterado de la mudanza. Las raíces te lo van a agradecer toda la primavera." },
  { name: "Primavera entera", intro: "El día grande: tres flores y el huerto estará completo. Zumba lleva desde el alba calentando las alas.", done: "Hoy el huerto ha aplaudido. Yo lo he oído. Mi sombrero y mi vestido bueno son tuyos: a partir de ahora, si quieres, puedes ser Flora por un día." },
  { name: "Otra primavera", intro: "He regalado tres flores a los vecinos, así que quedan tres huecos. ¿Los llenamos?", done: "Otra vez lleno. Toma, para tus cosas, y vuelve cuando quieras: siempre acabo regalando alguna." },
];
export const GARDEN_AGAIN = ["¿Otra vez? Me encanta. La tierra no se cansa y yo tampoco.", "Repasamos, que las manos aprenden despacio y no olvidan nunca."];
export const GARDEN_MEET = "Te espero en el huerto, bajando desde la fogata. Allí tienes la pala y la maceta.";
export const GARDEN_TOOLS = "En los tocones están la pala y la maceta. Déjame el extintor, que yo te lo guardo. Mi amiga Zumba, la abeja, sabe dónde crecen las flores: síguela y no la pierdas de vista.";
export const GARDEN_STOP = "Aquí tienes tu extintor, brillante y sin una mota de tierra. Las flores que has plantado se quedan. ¡Gracias!";
export const GARDEN_LEFT = "Flora te devuelve el extintor. La pala se queda en el huerto.";
export const BEE_GO = ["¡Bzz! Soy Zumba. ¡Sígueme, que las huelo desde aquí!", "¡Bzz, bzz! ¡Hay más! ¡Por aquí!", "¿Listo? ¡Esta vez voy en serio, bzz!"];
export const BEE_TURN = ["¡Ahora por aquí!", "Mmm… no. ¡Hacia allá!", "¡Bzz! ¡El viento ha cambiado!", "¡Ya casi! Bueno, casi casi."];
export const BEE_SCOLD = ["¡Bzz! ¿Dónde te habías metido? Tengo seis patas y ninguna toca el suelo, ¡y aun así espero yo!", "¡Qué lentitud! He visto caracoles con más prisa. ¡Venga, otra vez!", "¿Te has parado a oler algo? ¡Eso es cosa mía! ¡Vamos, vamos!"];
export const BEE_FOUND = ["¡Aquí! ¿A que son una maravilla? Elige una y usa la pala.", "¡Bzzz! ¡Mira qué colores! Llévate la que más te guste."];
export const FLOWER_UP = ["¡A la maceta! Con toda su tierra.", "Arriba. Ni una raíz rota.", "Pesa poco y huele muy bien. Al huerto."];
export const FLOWER_IN = ["¡Preciosa! Queda como si la hubiera soñado. Zumba ya ha visto otra.", "¡Qué bien le sienta ese hueco! Vamos a por la siguiente."];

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
export const PLOT_EMPTY = "Tierra mullida, recién peinada. Aquí cabe una primavera.";

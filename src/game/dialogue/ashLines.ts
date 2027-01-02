import type { SceneLine } from "./actLines";

/** Lo que se dice en el acto 5: las zonas de sacrificio. */
const close = (label: string) => [{ id: "close", label }] as const;

export const CAPTAIN_GREY: SceneLine = {
  text: [
    "Mira este mapa. ¿Ves las dos manchas grises? No es café. Esta vez no es café.",
    "Son la Fundidora y el Laboratorio. En los papeles les dicen «zonas de sacrificio»: lugares donde alguien decidió que se podía ensuciar.",
    "El papel no dice quién se sacrifica. Nunca es quien lo firma.",
    "El Metro ya para en la Fundidora. Aprende la letra D, mira bien y cuéntame qué queda vivo.",
  ].join("\n"),
  options: close("Algo queda. Seguro"),
};
export const FELIPE_HELLO: SceneLine = {
  text: [
    "Alto. Casco, bien. Cola, adentro. Puedes pasar.",
    "Aquí se funde metal. Si arde, no se moja: el agua se convierte en vapor de golpe y el metal sale volando. Polvo D, capa suave, sin estornudar.",
    "De noche salen bidones hacia el río. Hice un informe. Me felicitaron por la letra.",
    "Antes había pingüinos en esa orilla que me saludaban. Ahora hay orilla.",
  ].join("\n"),
  options: close("Te voy a ayudar"),
};
export const FORGE_HELLO: SceneLine = {
  text: [
    "¿Vienes a mirar o a transpirar? Mirar también se transpira.",
    "Me paso el día con fuego y te digo una cosa: el fuego no es malo. Es tonto. Va donde lo dejan.",
    "Vístete con Hebilla antes de tocar nada. Después, la forja, la colada, la grúa y el manto. En ese orden o en otro, pero vestido el orden da menos miedo.",
  ].join("\n"),
  options: close("Primero, los guantes"),
};
export const DOOR_HELLO: SceneLine = {
  text: [
    "Nombre, motivo y cuántas orejas entran. Las mismas deben salir.",
    "Aquí ya no se prueban cosas con conejos. Ahora las pruebas las rinden voluntarios. Firman sin leer, pero firman.",
    "¿Animales de afuera? Había. Huelen las batas desde el cerro y se esconden. Yo también me escondería, pero tengo turno.",
    "La directora te espera en el atrio. Si te ofrece una nube, di que no.",
  ].join("\n"),
  options: close("Dos orejas, de ida y vuelta"),
};
export const NEBULA_HELLO: SceneLine = {
  text: [
    "Viniste por el ABC. Todos vienen por el ABC. Nadie pregunta por la otra letra.",
    "Aquí se inventó el extintor X. Apagaba todo: papel, aceite, metal, una discusión. Lo probamos mil veces y mil veces funcionó.",
    "Lo mostramos arriba. Hicieron una cuenta: si todo se apaga a la primera, nadie compra el segundo. Lo guardaron en un cajón y nos dieron una planta. De plástico.",
    "Haz la prueba del ABC, que esa sí es para ti. Y si ves marcas raras en el suelo del fondo… yo no las hice. Me lo preguntan y digo eso.",
  ].join("\n"),
  options: close("Miraré el suelo"),
};
export const PUDOO_HELLO: SceneLine = {
  text: [
    "¡Cierra, cierra, que se enfría! El té, no la sala. Juan Pudoo, para servirte. Sí, soy bajito. El techo está lejísimos, es un lujo.",
    "Llevo años aquí guardando lo que otros querían fundir. Todos dicen «cosas antiguas» y las meten en la misma caja. ¡Error!",
    "Hubo dos pueblos. Los pudús tallábamos madera, hueso y greda, y nos gustaban las curvas. Las hormigas trabajaban el metal: todo recto, todo repetido y todo para seis patas.",
    "Tengo seis piezas sobre las mesas. Míralas y dime de quién es cada una. Si fallas, no pasa nada: yo fallé once años.",
  ].join("\n"),
  options: close("A ver esas piezas"),
};
export const FORGE_MEND: SceneLine = {
  text: [
    "Déjame ver… Esto no lo hizo nadie que yo conozca. Y conozco a todos los que pegan fuerte.",
    "Mira el filo. Ni una marca de martillo. Lo doblaron en frío, entre muchas, de a poquito. Como quien convence a alguien.",
    "Está herido, pero el cobre perdona. El hierro guarda rencor; el cobre, no.",
    "Tú eliges cómo se arregla cada una y yo sostengo la pinza. No hay que dejarlas nuevas. Hay que dejarlas vivas.",
  ].join("\n"),
  options: close("Con cuidado, entonces"),
};
/** Lola y Flora, cada una con lo que sabe. */
export const ADVICE: Record<"Lola" | "Flora", SceneLine> = {
  Lola: {
    text: [
      "¿Todos huyen? ¿Hasta el elefante marino? Pero si corre como un sofá.",
      "No te tienen miedo a ti. Le tienen miedo a lo que viene caminando, porque lo último que vino caminando traía un bidón.",
      "Te enseño mi truco. Te acercas, y cuando levanten la cabeza, te quedas quieto. Quieto de verdad. Cuentas hasta dos y dejas que decidan ellos.",
      "Cuando veas un corazón, ya puedes acercarte. Yo estuve cuarenta minutos así con un zorro. Resultó que era un arbusto. Pero un arbusto tranquilísimo.",
    ].join("\n"),
    options: close("Quieto. Entendido"),
  },
  Flora: {
    text: [
      "Me lo imaginé. Trajiste tierra en las botas, y esa tierra no huele a nada. Es lo peor que le puede pasar a una tierra.",
      "No le pidas flores. Está enferma. A alguien enfermo no le pides que baile.",
      "Llévale hongos. Crecen en la sombra, comen lo que sobra y van deshaciendo el veneno con una paciencia que yo no tengo.",
      "Toma, esporas. No las soples. Hace tres años estornudé con una bolsa abierta y todavía me salen setas en el sombrero.",
    ].join("\n"),
    options: close("Sin soplar"),
  },
};
export const STONE_SAD: SceneLine = {
  text: [
    "Ah. Hola. Estaba mirando el suelo. Es mi trabajo, aunque hoy no estaba trabajando.",
    "Planté doscientos brotes en esta escoria. Les puse número. Después dejé de ponerles, porque daba pena escribir «ciento noventa y nueve» y que no llegara.",
    "…¿Qué es eso de ahí abajo, al sur? ¿Setas? ¿Aquí? ¿En mi escoria?",
    "No me digas nada. Voy a bajar con una regadera chica y una silla. Alguien tiene que hacerles compañía, y yo tengo la tarde libre. Y mañana. Y el jueves.",
  ].join("\n"),
  options: close("Ponles nombre"),
};
export const ECO_SAD: SceneLine = {
  text: [
    "Cuatro mil árboles. Hice un gráfico precioso. Ayer fui a mirar y el gráfico estaba más verde que el cerro.",
    "Guardé la pala. Me dije: «Eco, ya lo intentaste». Es una frase muy cómoda. Cabe perfecto en una silla.",
    "¿Hongos? ¿Abajo, en la sombra? Pero claro… Los árboles no prenden solos. Debajo de un bosque hay otro, hecho de hilos, y nadie lo había plantado.",
    "Empecé por el techo de la casa. ¡Por el techo! Pásame la pala. No, esa no. La que guardé.",
  ].join("\n"),
  options: close("Aquí está tu pala"),
};
export const GOAT_CLINIC: SceneLine = {
  text: [
    "A ver esas fotos. Mmm. Este está flaco. A este le falta un pedazo de aleta. Este… este salió tu dedo.",
    "Llevo veinte años apagando fuegos y nunca pregunté adónde iban los animales cuando llegaba el carro. Hoy no dormí por eso.",
    "Así que la 33 va a hacer algo que no está en el manual: una oficina veterinaria en cada zona. Dos carpas, dos botiquines y gente que sepa.",
    "Ya las están levantando. Tú consigue que se dejen tocar. Nosotros ponemos las vendas, que de eso tenemos de sobra.",
  ].join("\n"),
  options: close("¡Vamos a curarlos!"),
};
export const CAPTAIN_ROUND: SceneLine = {
  text: [
    "Arrayán me contó lo de las carpas. Me lo contó tres veces. La tercera, con lágrimas. De él, no mías.",
    "Ahora me quedé pensando en los demás: el Forestal, el Restaurante, la Gasolinera, el Centro de datos y nuestra plaza. ¿Necesitan carpa también?",
    "Haz una ronda con Lola. Ella ya salió, y va en Metro, así que seguro está perdida. Búscala en cada zona y mírenlo juntos.",
  ].join("\n"),
  options: close("A buscar a Lola"),
};
/** La ronda: qué encuentra Lola en cada zona. */
export const ROUNDS: Record<"forest" | "cocina" | "gasolinera" | "servidores" | "centro", SceneLine> = {
  forest: { text: "¡Empezamos por casa! Conté tres pudús, dos zorros y un búho que me contó a mí.\nNadie cojea, nadie tose y hay hoja de sobra. Aquí no falta carpa. Falta que no se nos olvide mirar.", options: close("Anotado: mirar") },
  cocina: { text: "El zorro culpeo está gordito. Muy gordito. Alguien le deja el pan del lomito en la ventana, y ese alguien silba cuando le pregunto.\nEstán sanos. Solo hay que pedirle a la gente que no les dé comida. Yo ya le pedí a Juan. Me ofreció un lomito.", options: close("Sin sobras, entonces") },
  gasolinera: { text: "El coipo volvió al arroyo limpio, ¡y trajo familia! Me senté a mirarlos hasta que se me durmió la cola.\nEl águila da vueltas altas, que es como dicen que todo va bien. O que tiene hambre. Pero alta.", options: close("Que siga alta") },
  servidores: { text: "El gato andino me miró desde una roca y pestañeó lento. Eso en gato es un abrazo. Casi lloro. Bueno, lloré.\nComen, duermen y cazan. El embalse subió un poquito. Si alguien lo vigila, ellos hacen el resto.", options: close("Yo pestañeo también") },
  centro: { text: "¿Sabías que en la plaza viven queltehues? Gritan a las cuatro de la mañana. Ahora ya sé quién era.\nEstán de maravilla. La ciudad también es su casa; solo hay que caminar mirando un poco hacia abajo. Y un poco hacia arriba.", options: close("Cuidado con las patas") },
};

export interface PieceChoice { label: string; why: string; good?: true }
export interface Piece { id: string; name: string; text: string; tone: string; /** Con qué forma se dibuja. */ shape: "bowl" | "comb" | "gear" | "ladder" | "flute" | "bell" | "helmet" | "bridge"; choices: readonly PieceChoice[] }
const pudu = (why: string, good = false): PieceChoice => ({ label: "De los pudús", why, ...(good && { good }) });
const ants = (why: string, good = false): PieceChoice => ({ label: "De las hormigas", why, ...(good && { good }) });
/** Seis piezas de la sala secreta: de quién es cada una. */
export const OLD_PIECES: readonly Piece[] = [
  { id: "cuenco", name: "Cuenco de greda", tone: "#b5663a", shape: "bowl", text: "Es redondo y pesa poco. Adentro quedó marcada una pezuña chiquita, de dos dedos.", choices: [pudu("¡Eso! La pezuña es la firma. Alguien pisó la greda fresca y seguro lo retaron.", true), ants("¿Una hormiga con pezuñas? Sería noticia.")] },
  { id: "peine", name: "Peine de metal", tone: "#8fb0b8", shape: "comb", text: "Es del largo de una uña. Todos los dientes son iguales: se pueden medir y no falla ninguno.", choices: [ants("Exacto. Lo repetían hasta que no hubiera diferencia. Era para las antenas.", true), pudu("Mmm. A nosotros nunca nos salían dos dientes iguales. Ni en la boca.")] },
  { id: "flauta", name: "Flauta de hueso", tone: "#efe2c6", shape: "flute", text: "Tiene tres agujeros, y uno está corrido porque la veta mandaba. Suena un poco triste y un poco a risa.", choices: [pudu("¡Sí! El pudú sigue la veta. Si la veta se va de paseo, la melodía también.", true), ants("Ellas habrían puesto seis agujeros, en fila, con permiso.")] },
  { id: "engranaje", name: "Rueda de seis dientes", tone: "#c98a4a", shape: "gear", text: "Es cobre, sin un solo golpe de martillo. Cabe en una ranura que no aparece por ninguna parte.", choices: [pudu("¿Seis dientes? Nosotros contamos hasta cuatro, que son las patas."), ants("¡Seis! Siempre seis. La ranura debe de estar debajo de la ciudad.", true)] },
  { id: "escalera", name: "Escalerita plegable", tone: "#a9b6bd", shape: "ladder", text: "Los peldaños van de a pares y están demasiado juntos. Plegada, cabe detrás de una oreja.", choices: [ants("Peldaños para seis patas, sí. Y plegable, porque eran ordenadísimas.", true), pudu("Un pudú no sube escaleras. Un pudú mira la escalera y se va.")] },
  { id: "campanita", name: "Campana de dos pueblos", tone: "#e0b04a", shape: "bell", text: "La campana es de metal fino y liso. Pero el badajo es de madera tallada, con dos orejitas.", choices: [pudu("El badajo, sí, es nuestro. ¿Y el metal? Mira otra vez."), ants("La campana, sí. Pero esas orejitas no las hizo una hormiga."), { label: "De los dos", why: "¡De los dos! Por esta pieza sigo aquí. Una sola cosa, dos manos muy distintas y suena bien.", good: true }] },
];
/** Cuatro piezas de cobre: cómo se repara cada una. */
export const MEND_PIECES: readonly Piece[] = [
  { id: "casco", name: "Casco abollado", tone: "#b5663a", shape: "helmet", text: "Está entero, pero hundido por un lado. El cobre frío se siente duro y quebradizo.", choices: [{ label: "Martillar en frío", why: "¡No, no! Frío se agrieta. Hay que ablandarlo antes." }, { label: "Calentar y empujar desde dentro", why: "Eso. Tibio se deja convencer. Mira: volvió a tener frente.", good: true }, { label: "Echarle agua", why: "El agua al final, y nunca con metal fundido cerca. Primero, calor." }] },
  { id: "campana", name: "Campana verde", tone: "#5f9a8e", shape: "bell", text: "La cubre una capa verde, pareja y lisa. Debajo no hay agujeros.", choices: [{ label: "Lijar hasta que brille", why: "¡Quieto! Ese verde es su abrigo. Si se lo quitas, se resfría." }, { label: "Limpiar con un paño y dejar el verde", why: "Muy bien. Esa pátina la protegió todos estos años. Se queda.", good: true }] },
  { id: "rueda", name: "Engranaje partido", tone: "#c98a4a", shape: "gear", text: "Son dos mitades que calzan perfecto. Falta un pelito de metal en la unión.", choices: [{ label: "Soldar con un hilo de estaño", why: "Fino, casi no se ve. Gira. ¡Gira! Perdón, es que gira.", good: true }, { label: "Fundirlo todo y hacer otro", why: "Otro sería otro. Este es el que ellas tocaron." }, { label: "Cinta adhesiva", why: "He visto edificios enteros sostenidos así. Pero no, aquí no." }] },
  { id: "puente", name: "Puente plegado", tone: "#a9b6bd", shape: "bridge", text: "La bisagra está trabada con tierra seca. Por lo demás, está sano.", choices: [{ label: "Abrirlo a la fuerza", why: "Se rompe la bisagra, y una bisagra es lo difícil." }, { label: "Cepillo suave y una gota de aceite", why: "Despacito… ¡Se abrió solo! Une dos orillas. Como este valle.", good: true }] },
];
export const BENCH_TALK = { sort: "¿De quién es?", mend: "¿Cómo se repara?", again: "Otra mirada", role: { sort: "Sala secreta", mend: "Banco de Fragua" } } as const;
export const WALL_TALK = { ajar: "Las marcas del suelo son frescas. ¡La pared se mueve!", enter: "Empujar la pared", again: "Pasar tras la pared" } as const;

/** Lo que se ve al acercarse a un animal con miedo. */
export const SHY = { fled: ["Se fue antes de verte la cara.", "Ni pasos lentos sirven. Aquí huyen de todo lo que camina."], quiet: "¡Quieto!", still: "Te vio. Detente y espera a que confíe.", trust: "Ya confía en ti. Acércate sin prisa." } as const;
export const HEALED: Readonly<Record<string, string>> = {
  "Lobo marino": "Dos vendas y medio kilo de pescado. Ruge bajito: dice gracias.", "Elefante marino": "Estaba desnutrido. Comió, suspiró y ocupó toda la carpa.",
  "Pingüino de Humboldt": "Le limpiaste las plumas. Hizo una reverencia. O se tropezó.", Chungungo: "Le sacaste un alambre de la pata. Te prestó su piedra favorita.",
  Choroy: "Ala vendada. Repitió «gracias» hasta que se cansaron todos.", "Picaflor chico": "Agua con azúcar, gota a gota. Su corazón ya late a lo normal: rapidísimo.", "Lagartija esbelta": "Un rasguño en el costado. La cola la puso ella; tiene repuesto.",
};
export const VETS: Readonly<Record<string, { job: string; lines: string[] }>> = {
  "Doctora Boldo": { job: "Veterinaria de la 33", lines: ["Aquí no se cobra. Se pesa, se cura y se escucha.", "El hambre no se ve de lejos. Por eso hay que acercarse.", "Si encuentras un animal herido: no corras, no lo persigas y avísanos.", "El elefante marino me pidió cita. Ocupa tres sillas y las tres le quedan chicas."] },
  "Practicante Maqui": { job: "Veterinaria de la 33", lines: ["Me saqué la bata. Con la bata no venía nadie.", "El miedo también se trata. Se trata sentándose cerca.", "Una caja con aire, sombra y silencio cura más que mis discursos.", "Hoy atendí a un picaflor. Entró, salió y volvió a entrar. Todo en un segundo."] },
};

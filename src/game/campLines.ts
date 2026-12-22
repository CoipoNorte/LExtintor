import type { FoxSkill } from "./foxAlly";

/** Consejos de Nickolai: uso real de extintores, contado a su manera. */
export const FOX_TIPS = [
  "Cuatro palabras y te salvas la cola: tira del seguro, apunta a la base, presiona la palanca y barre de lado a lado.",
  "Nunca apuntes a las llamas, que es lo que se ve bonito. Apunta abajo, a lo que arde. Lo demás es regar humo.",
  "Antes de entrar en faena, mira por dónde vas a salir. La salida siempre a tu espalda, nunca detrás del fuego.",
  "Un extintor portátil dura entre ocho y veinte segundos. Pocos, ¿eh? Por eso se dispara cerca, y no por si acaso.",
  "Empieza a unos dos o tres metros y acércate según baja la llama. Si empiezas pegado, esparces las brasas.",
  "¿Fuera de casa? Viento a la espalda. Si te da en el hocico, te comes el humo, el polvo y la vergüenza.",
  "La aguja del manómetro tiene que estar en verde. En rojo no es un extintor: es un pisapapeles muy caro.",
  "Una vez al mes, revisión: aguja en verde, seguro con su precinto, manguera sin grietas y nada delante que lo tape.",
  "Agua sobre aceite ardiendo, jamás. Explota en vapor y reparte fuego por toda la cocina. Tapa la sartén y corta el gas.",
  "Con electricidad, primero corta la corriente si puedes. Y nada de agua: dióxido de carbono o polvo.",
  "El de CO2 sale helado, a menos setenta y pico. No agarres la bocina por el cono, que te quedas sin huellas.",
  "El polvo ABC sirve para casi todo, pero ensucia que da gusto y estropea los aparatos. Todo no se puede.",
  "Los metales ardiendo son otro cantar. Solo polvo especial, clase D. Con agua, reaccionan y se ponen peor.",
  "Si el fuego es más alto que tú, o el humo ya te rodea, eso no es tuyo. Sales, cierras la puerta y llamas a los bomberos.",
  "Primero se avisa, luego se apaga. Un valiente al que nadie sabe dónde buscar es un problema más.",
  "Cuando creas que está apagado, no le des la espalda. Retrocede mirándolo: las brasas son más astutas que yo, y mira que es difícil.",
  "Extintor usado, extintor que se recarga. Aunque hayas gastado un poquito. A la próxima lo quieres entero.",
  "Se cuelga a la vista, cerca de la salida y a mano. Escondido detrás del perchero no ha salvado a nadie.",
  "En sitios cerrados el CO2 desplaza el oxígeno. Úsalo, sal y ventila. No te quedes a admirar tu obra.",
  "Con humo, agáchate: el aire limpio va pegado al suelo. Y toca las puertas con el dorso de la pata antes de abrir.",
];

export const FOX_CHAT = [
  "¿Ves esa casona? Dentro manda mi hermana Anya. Le gané una vez al ajedrez y todavía dice que fue el viento.",
  "Mis compañeros dicen que soy joven. Mis botas dicen que llevo cuarenta incendios. Yo digo que ambos tienen razón.",
  "No soy tramposo. Soy eficiente con las normas.",
  "Me gusta este bosque. En la ciudad el humo es normal; aquí, cuando huele raro, todo el mundo levanta las orejas.",
  "Te he visto trabajar. Pequeño, terco y sin miedo. Me caes bien, no se lo cuentes a nadie.",
];

/** Momo haciendo de Nickolai: se sabe los consejos, pero la voz no le sale. */
export const COSPLAY_HELLO = [
  "Ejem… Hola. Soy Nickolai. Zorro. Muy astuto. ¿Se nota mucho la cinta adhesiva?",
  "Ssshh. Hoy soy Nickolai. Él me prestó la bufanda; la cola me la hizo Dora.",
  "Llevo toda la mañana ensayando la mirada astuta. Mira. ¿A que doy miedo?",
];
export const COSPLAY_CHAT = [
  "Si tú vas de Nickolai, alguien tenía que hacer de Nickolai. Tiene toda la lógica. Creo.",
  "La cola pesa. No sé cómo se sienta él. ¿Tú cómo te sientas?",
  "He dicho «cachorro» tres veces hoy. Me sale fatal.",
  "Debajo de las orejas hay otras orejas. Es un disfraz con capas.",
];

export const ANYA_CHAT = [
  "Llevo ocho veranos dirigiendo este campamento. Cero tiendas quemadas. Bueno, una. Fue Nickolai, y fue haciendo tostadas.",
  "Los campistas aprenden jugando. Yo les digo que es un juego; en realidad es un simulacro muy bien disfrazado.",
  "La chimenea lleva pantalla, el cubo de arena está lleno y el extintor, junto a la puerta. En mi casa se predica con el ejemplo.",
  "Mi hermano es buenísimo, pero no se lo digas. Con lo que ocupa ya su cola, imagínate si también le crece el ego.",
  "Las tres copas de la repisa son del campeonato de rescate. La cuarta es de tartas. Es de la que más orgullosa estoy.",
];

export interface DuelLevel { id: string; name: string; fires: number; rabbits: number; reward: number; skill: FoxSkill }
/** Desafío de Anya: gana quien complete antes sus focos y sus conejos. */
export const DUEL_LEVELS: DuelLevel[] = [
  { id: "facil", name: "Fácil", fires: 10, rabbits: 3, reward: 120, skill: { speed: 3.0, power: 26, reaction: 1.1 } },
  { id: "medio", name: "Medio", fires: 15, rabbits: 5, reward: 220, skill: { speed: 3.4, power: 33, reaction: 0.7 } },
  { id: "dificil", name: "Difícil", fires: 30, rabbits: 7, reward: 420, skill: { speed: 3.8, power: 41, reaction: 0.4 } },
];

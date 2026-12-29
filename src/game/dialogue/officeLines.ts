import { NUBE_MAILS, NUBE_WORK } from "./nubeLore";
import type { TentTheme } from "../world/tentLevel";

/** Textos de la oficina en calma: libros, tareas, pequeños gestos y el fantasma. */

/** Clásicos de todo el mundo: título, autoría y lugar. */
export const BOOKS: Array<[title: string, author: string, place: string]> = [
  ["Sueño en el pabellón rojo", "Cao Xueqin", "China"], ["Viaje al Oeste", "Wu Cheng'en", "China"], ["Diario de un loco", "Lu Xun", "China"],
  ["La historia de Genji", "Murasaki Shikibu", "Japón"], ["Kokoro", "Natsume Sōseki", "Japón"], ["Gitanjali", "Rabindranath Tagore", "India"],
  ["El Ramayana", "Valmiki", "India"], ["Las mil y una noches", "Anónimo", "Oriente Medio"], ["El libro de los reyes", "Ferdousí", "Persia"],
  ["Poema de Gilgamesh", "Anónimo", "Mesopotamia"], ["El callejón de los milagros", "Naguib Mahfuz", "Egipto"], ["Todo se desmorona", "Chinua Achebe", "Nigeria"],
  ["Mi carta más larga", "Mariama Bâ", "Senegal"], ["Epopeya de Sundiata", "Tradición oral", "Mali"], ["La Odisea", "Homero", "Grecia"],
  ["La divina comedia", "Dante Alighieri", "Italia"], ["Don Quijote de la Mancha", "Miguel de Cervantes", "España"], ["Hamlet", "William Shakespeare", "Inglaterra"],
  ["Frankenstein", "Mary Shelley", "Inglaterra"], ["Los miserables", "Victor Hugo", "Francia"], ["El principito", "Antoine de Saint-Exupéry", "Francia"],
  ["Fausto", "J. W. von Goethe", "Alemania"], ["La metamorfosis", "Franz Kafka", "Chequia"], ["Crimen y castigo", "Fiódor Dostoyevski", "Rusia"],
  ["Los hermanos Karamázov", "Fiódor Dostoyevski", "Rusia"], ["El túnel", "Ernesto Sabato", "Argentina"], ["Cuento de Navidad", "Charles Dickens", "Inglaterra"],
  ["Una mujer a la antigua", "Louisa May Alcott", "Estados Unidos"],
  ["Anna Karénina", "León Tolstói", "Rusia"], ["Libro del desasosiego", "Fernando Pessoa", "Portugal"], ["Pippi Calzaslargas", "Astrid Lindgren", "Suecia"],
  ["Moby Dick", "Herman Melville", "Estados Unidos"], ["Mujercitas", "Louisa May Alcott", "Estados Unidos"], ["Beloved", "Toni Morrison", "Estados Unidos"],
  ["Ana de las Tejas Verdes", "L. M. Montgomery", "Canadá"], ["Popol Vuh", "Pueblo k'iche'", "Guatemala"], ["Pedro Páramo", "Juan Rulfo", "México"],
  ["Cien años de soledad", "Gabriel García Márquez", "Colombia"], ["Rayuela", "Julio Cortázar", "Argentina"], ["Ficciones", "Jorge Luis Borges", "Argentina"],
  ["Martín Fierro", "José Hernández", "Argentina"], ["Desolación", "Gabriela Mistral", "Chile"], ["Canto general", "Pablo Neruda", "Chile"],
  ["Los ríos profundos", "José María Arguedas", "Perú"], ["Trilce", "César Vallejo", "Perú"], ["Raza de bronce", "Alcides Arguedas", "Bolivia"],
  ["Huasipungo", "Jorge Icaza", "Ecuador"], ["Doña Bárbara", "Rómulo Gallegos", "Venezuela"], ["Memorias póstumas de Blas Cubas", "Machado de Assis", "Brasil"],
  ["Cuentos de la selva", "Horacio Quiroga", "Uruguay"], ["Yo el Supremo", "Augusto Roa Bastos", "Paraguay"], ["El reino de este mundo", "Alejo Carpentier", "Cuba"],
];

/** Lo que se piensa ante cada cuadro; el orden es el de `artMotif`. */
export const ART_THOUGHTS: string[][] = [
  ["Montañas al atardecer. Casi se siente el aire frío de la cumbre.", "El sol se va despacio, como quien no quiere molestar."],
  ["El conejo fundador. Puso la primera piedra y el primer extintor.", "Qué mirada tan serena. Seguro que siempre sabía dónde estaba la salida."],
  ["Bodegón con zanahoria. Sencillo, honesto y un poco apetitoso.", "La luz cae sobre la zanahoria como si fuera la única del mundo."],
  ["Círculos y un cuadrado. No sé qué dice, pero me deja tranquilo.", "Mirándolo un rato, los colores parecen conversar."],
];
/** Los carteles enseñan una clase de fuego. */
export const POSTER_LESSONS: Record<"A" | "B" | "C" | "D" | "K", string> = {
  A: "Clase A: madera, papel y tela. Agua o polvo ABC, apuntando a la base.",
  B: "Clase B: líquidos inflamables. Espuma, CO₂ o polvo. El agua los esparce.",
  C: "Clase C: equipos eléctricos. CO₂ o polvo, y corta la corriente. Nunca agua: conduce.",
  D: "Clase D: metales. Solo polvo especial. El agua los hace estallar.",
  K: "Clase K: aceite de cocina. Agente húmedo K. Con agua, el aceite salta en llamas.",
};

export const MAILS = [
  "Asunto: Simulacro del jueves. Traed zapatos cómodos.", "Asunto: ¿Quién se comió mi zanahoria? Tercer aviso.",
  "Asunto: Gracias. Solo eso. Gracias.", "Asunto: Revisión de extintores al día. Firmado, Olga.",
  "Asunto: Hoy se sale a la hora. Es una orden bonita.", "Tienes 312 correos sin leer. Pueden esperar.", ...NUBE_MAILS];
export const CALM_THOUGHTS = [
  "Un peón también cruza el tablero, paso a paso.", "Respirar. Mirar. Mover. En ese orden.",
  "No hace falta ver toda la partida. Basta con la próxima jugada.", "Hay silencio. Hoy, eso ya es ganar.",
];
export const SIT_THOUGHTS = [
  "Un minuto sentado también es parte del trabajo.", "Qué silla tan buena. Con razón nadie quería irse.", "Todo apagado. Todos bien. Puedo aflojar los hombros.",
];
export const FRIDGE_NOTES = [
  "Una nota: «El yogur es de Vera. El valor, de quien lo toque».", "Luz, frío y media tarta. Nada que apagar aquí.", "Tres zanahorias con nombre y apellido.",
];

/** Lo que dicen al volver al puesto: el trabajo pendiente no espera a nadie. */
export const WORK_LINES = [
  "Mucho incendio, mucho incendio, pero este informe no se escribe solo.", "Voy con dos horas de retraso. Tengo excusa, eso sí. Y de las buenas.",
  "¿Ves esa pila de papeles? Esta mañana era el doble. Lo digo con pena y con alivio.", "Reviso esto, archivo aquello y saludo a la planta. En ese orden.",
  "Aún queda trabajo pendiente. Por suerte, también quedamos nosotros.", "Mi lista decía «apagar el ordenador». Casi se nos va la mano.",
  "Hoy trabajo con la puerta despejada y la salida a la vista. Se piensa mejor.", "Vuelvo a mi puesto. El café está frío, y mira, me alegro.",
  "Si me concentro mucho, no me tiemblan las patas. Funciona.", "He desenchufado lo que no uso. Me siento la persona más responsable del piso.",
  "¡Sube tranquilo! Nosotros nos ocupamos de que esto vuelva a parecer una oficina.", "Un paso, una carpeta, otro paso. Así se vuelve a la normalidad.", ...NUBE_WORK.classic];

/** El tipo de la sábana: una charla de tres partes por aparición. Primero asusta; después, conversa. */
export const BUU_TALKS: ReadonlyArray<{ lines: readonly [string, string, string]; asks: readonly [string, string]; bye: string }> = [
  { lines: ["Buu…", "Buuuu. Buu. ¿Buu?", "¡BUU! …Vale, ya me voy."], asks: ["¿Hola?", "Te veo los pies"], bye: "…Adiós, Sabanita" },
  { lines: ["Buu… ¡Ah, eres tú! Digo… ¡BUU!", "¿No tiemblas? Ensayé toda la tarde delante del extintor. Él tampoco tembló.", "Nadie se queda a hablar conmigo. Casi siempre corren. Bueno. Buu. Hasta otra."], asks: ["¿Hola?", "Te veo los pies"], bye: "…Adiós, Sabanita" },
  { lines: ["Buu. Con educación: buu.", "Es la tercera vez que me haces caso. Los fantasmas contamos hasta tres y luego hacemos amistades.", "¿Sabes qué? Mañana te acompaño. Tráete el casco. Yo llevo la sábana."], asks: ["¿Hola?", "Te veo los pies"], bye: "…Adiós, Sabanita" },
  { lines: ["Buu. Que en este caso significa «qué bien verte».", "La sábana era de la lavandería. La encontré sola en un pasillo, sin nadie que la doblara. Nos entendimos.", "Debajo no hay nada. Nada de nada. No mires. Buu."], asks: ["¿De dónde salió la sábana?", "¿Y qué hay debajo?"], bye: "Guardo el secreto" },
  { lines: ["¡Bu…! Perdón, hoy me sale con hipo.", "De noche hago la ronda por los pisos vacíos. Si veo una luz encendida, la apago. Dicen que está embrujado. Está bien administrado.", "Una vez soplé una vela y me felicitaron. Aún pienso en ello."], asks: ["¿Qué haces por las noches?", "¿Alguna vez ayudaste a alguien?"], bye: "Buena ronda, Buu" },
  { lines: ["Buu. Hoy te cuento lo de debajo.", "Soy una lechuza. Ya está, lo dije. Llegué por una ventana, buscando el bosque que había aquí antes. Encontré un edificio.", "Me puse la sábana porque a un fantasma nadie le pregunta qué hace en la oficina. Contigo no me hace falta. Mira… sin sábana."], asks: ["Te escucho", "¿Y por qué te tapas?"], bye: "Qué plumas más lindas" },
  { lines: ["Uh-uh. Perdón, sin querer hablé en lechuza.", "Una lechuza se come mil ratones al año. No pongas esa cara. Yo como zanahorias. Es una larga historia y una promesa corta.", "Si pones veneno para ratones, también enfermo yo. Mejor cerrar bien la comida. Díselo a la cocina, de parte de nadie."], asks: ["¿Qué dijiste?", "¿Y tú qué comes?"], bye: "Se lo diré" },
  { lines: ["¿Oyes? No. Exacto. Así vuelo yo.", "Mis plumas tienen flecos que se comen el ruido. Copiaron la idea para los ventiladores de arriba. A mí no me pagaron ni una zanahoria.", "Si algún día hay humo y no ves, sigue la pared con la pata y ve bajito. Eso lo aprendí volando demasiado alto."], asks: ["No oigo nada", "¿Cómo lo haces?"], bye: "Iré bajito" },
  { lines: ["Buu, amistad mía.", "Mi mamá hacía coronas con flores caídas. Nunca cortadas: caídas. Decía que el suelo ya las había soltado.", "Estoy juntando para una. En la azotea crece una enredadera que nadie plantó. Falta poquito."], asks: ["Cuéntame de tu familia", "¿Me enseñas?"], bye: "Esperaré la corona" },
  { lines: ["¡No mires! …Ya puedes. ¿Qué tal?", "Diez flores, una por cada vez que te quedaste a hablar. La última la trajo Lupe. Me ha visto. No gritó. Me regó.", "Ya no quiero dar miedo. Quiero dar los buenos días. Buu… enos días. ¿Ves? Casi me sale."], asks: ["¡Una corona!", "¿Diez flores?"], bye: "Buenos días, Buu" },
  { lines: ["Buenos… buu. Días. Uno de los dos.", "Nimbo, la máquina que habla, me guarda el secreto. Borra mi paso por la cámara y escribe: «corriente de aire». Me gusta ser corriente de aire.", "Oye, si la ves triste, quédate un ratito. Funciona. Lo sé por experiencia."], asks: ["¿Conoces a la IA?", "¿Son amistades?"], bye: "Le haré una visita" },
  { lines: ["Shhh. Hoy el edificio está durmiendo.", "Cada piso ronca distinto. El siete hace «brrr». El veintiuno, «clin, clin», por el oro. El doce suspira.", "El que me gusta es este, cuando te vas y queda apagado sin que falte nadie. Ese silencio es el bueno."], asks: ["¿Se oye algo?", "¿Cuál prefieres?"], bye: "Que descanses, Buu" },
  { lines: ["Buu. Pregunta de fantasma: ¿a ti qué te da miedo?", "A mí, los papeles que dicen «despejar el bosque». Los he visto. Tienen un sello y ningún árbol en la foto.", "Cuando me asusto, cuento salidas. Una, dos. Siempre dos. Con dos salidas se piensa mejor."], asks: ["Uf. ¿Y a ti?", "¿Y qué haces entonces?"], bye: "Contaré las mías" },
  { lines: ["¡Uh! Te vi antes de que me vieras. Eso cuenta como susto.", "Giro la cabeza casi entera. Sirve para mirar atrás y también para decir que no con mucho énfasis.", "No. ¿Ves? Énfasis. Era por si te ofrecían un ascensor en un incendio."], asks: ["Cuenta como medio", "¿Me enseñas?"], bye: "Siempre la escalera" },
];
/** Con Buu de protagonista, el fantasma es Momo, y se le nota. */
export const BUU_MIRROR: typeof BUU_TALKS = [
  { lines: ["Buu… ¿Se dice así?", "Es que si tú vas de ti, alguien tiene que hacer de fantasma. Me tocó. Huele a suavizante.", "¡BUU! …Perdón, creo que he pisado la sábana."], asks: ["Te veo las orejas", "Eres Momo"], bye: "Buen intento" },
  { lines: ["¡Buu! Hoy sin tropezar.", "¿Cómo ves algo aquí dentro? Llevo tres puertas saludadas y una era un armario.", "Admiro tu trabajo. Es muy blanco y muy solitario. Si quieres, hacemos turnos."], asks: ["Mucho mejor", "Con práctica"], bye: "Hacemos turnos" },
  { lines: ["Buu, dijo la vizcacha.", "He encontrado una zanahoria en tu sábana. No pregunto. La he dejado donde estaba. Media.", "Lo de atravesar el muro… ¿es técnica o es fe? Voy a probar. No mires."], asks: ["Ese es mi bolsillo", "¿Media?"], bye: "Ánimo con el muro" },
];
export const buuTalk = (count: number, mirror: boolean) => {
  if (mirror) return BUU_MIRROR[count % BUU_MIRROR.length];
  // Contada su historia, repite solo las charlas de confianza.
  const calm = BUU_TALKS.length - 4;
  return BUU_TALKS[count < BUU_TALKS.length ? count : calm + (count - calm) % 4];
};

/** Pequeños ratos bajo techo en el Forestal. */
export const INDOOR_LINES = {
  coffee: ["Calentito y sin prisa. El bosque puede esperar.", "Huele a canela. Anya dice que es secreto; el bote lo pone en la etiqueta.", "Un sorbo, un suspiro. Ya me siento persona. O vizcacha."],
  warm: ["Las patas primero, luego la nariz. Así se entra en calor.", "Un fuego en su sitio, con pantalla y alguien cerca. Así, sí.", "Crepita bajito. Parece que cuenta algo y se le olvida el final."],
  terrarium: ["Un bosque del tamaño de una caja. El caracol va por su segunda vuelta de la semana.", "El vaho sube, se hace gota y vuelve al musgo. Llueve solo aquí dentro.", "Si acercas la cara, los helechos parecen árboles enormes."],
  trophies: ["Tres copas de rescate y una de tartas. La de tartas brilla más.", "En la base pone: «Campeonato de nudos, 1.º: Anya. 2.º: Olmo»."],
  map: ["El río rodea el campamento entero. Ahora entiendo por qué se oye siempre.", "Hay una banderita junto al arroyo del sur, y nadie ha escrito qué es."],
  dream: ["Los sueños buenos bajan por las plumas. Los malos se quedan enredados hasta que sale el sol.", "Gira aunque no haya viento. Mejor no preguntar.", "Cada cuenta es de un verano distinto. Hay muchas."],
};
export const GEAR_LINES: Record<TentTheme, string[]> = {
  viajero: ["Una mochila, un mapa con tres rutas y una guitarra a la que le falta una cuerda. Buen equipaje.", "En el mapa hay una nota: «Aquí vi un ciervo. Él me vio primero»."],
  arco: ["Arcos descordados y flechas con la punta tapada. Así se guardan.", "Una diana con un solo agujero en el centro. Al lado pone: «No fue suerte». Debajo: «Sí lo fue»."],
  pesca: ["Un pez disecado… no, es de madera. Tiene cara de saber un secreto.", "Los anzuelos, en su caja y con tapón. Quien pesca aquí tiene cabeza."],
  auxilios: ["Vendas, suero, manta térmica y un cartel: «Primero, respira. Tú también».", "Botiquín revisado esta semana. Nada caducado, salvo un caramelo."],
  bomberos: ["Cascos, chaquetas y manguera enrollada. Todo listo para salir en un minuto.", "La aguja del extintor está en verde y el seguro, puesto. Da gusto verlo."],
  natura: ["Láminas de hojas, frascos con semillas y una lupa enorme. Aquí se mira despacio.", "En el cuaderno pone: «Escarabajo rinoceronte, 9:15. Me ha ignorado con mucha educación»."],
  musica: ["Un tambor, una guitarra y un acordeón. El volumen lo ponen los vecinos.", "Partitura abierta: «Vals del marshmallow en llamas». Tempo: con cuidado."],
  estrellas: ["El telescopio apunta a una estrella con nombre de galleta.", "En la libreta: «Tres fugaces. Pedí lo mismo las tres veces, por si acaso»."],
  flora: ["Pétalos secándose entre las páginas de un libro. Huele a mayo entero."],
};

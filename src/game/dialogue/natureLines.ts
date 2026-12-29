import { RANGER_LIFE } from "./trailLines";
import type { PAL_LINES } from "./campLines";
import type { Gesture } from "../actors/habits";

/**
 * Lo que Lola sabe del bosque. Anya también lo cuenta cuando acompaña a
 * Nickolai: por algo es la mandamás. Los datos de animales y plantas son
 * reales; el centro de datos y su empresa, inventados.
 */
export type NatureTopic = "bichos" | "aves" | "peces" | "arboles" | "flores" | "cuidado" | "datos" | "misterio";

export const NATURE_LINES: Record<NatureTopic, string[]> = {
  bichos: [
    "Mira, un caracol. Hace su propio camino de baba para no lastimarse, aunque pase por algo afilado.",
    "Cuando hace mucho calor, el caracol se encierra en su concha y sella la puerta. Hace siesta hasta que llueve.",
    "Casi uno de cada cuatro animales conocidos es un escarabajo. ¡Uno de cada cuatro! El mundo es suyo y nos lo prestan.",
    "Los escarabajos de los troncos convierten madera muerta en tierra nueva. Si te llevas el tronco, les quitas la casa.",
    "Una mariquita se come decenas de pulgones al día. Es jardinera, pero sin sueldo.",
    "Las mariposas prueban la comida con las patas. Imagínate saborear la merienda pisándola.",
    "Debajo de cada piedra vive alguien. Si levantas una, vuelve a dejarla igual, despacito.",
    "Las libélulas pasan casi toda su vida bajo el agua, de pequeñas. Volar es solo el final del cuento.",
    "Una lombriz no tiene pulmones: respira por la piel. Por eso le gusta la tierra húmeda.",
  ],
  aves: [
    "Escucha. Si el bosque se calla de golpe, algún pájaro ha visto peligro y ha avisado a los demás.",
    "El carpintero negro golpea el tronco para comer, para hacer casa y para decir «aquí estoy yo».",
    "El chucao casi no vuela: corretea entre las quilas. Lo oyes diez veces por cada vez que lo ves.",
    "Si encuentras un nido, míralo de lejos. Sus padres están cerca, esperando a que nos vayamos.",
    "Muchos pájaros plantan árboles sin saberlo: se comen el fruto y dejan la semilla en otra parte.",
    "Los picaflores pueden quedarse quietos en el aire. Y hasta volar hacia atrás, que es todavía mejor.",
  ],
  peces: [
    "¿Ves esa sombra? Es un pez. Se pone de cara a la corriente y deja que el río le traiga la comida.",
    "Las ranas beben por la piel. Si el agua está sucia, ellas son las primeras en notarlo.",
    "La ranita de Darwin macho cría a sus renacuajos dentro de la garganta. Eso sí que es ser buen padre.",
    "Los peces necesitan agua fresca. La sombra de los árboles les enfría el río: sin árboles no hay peces.",
    "Los peces tienen anillos en las escamas, como los árboles en el tronco. También cuentan los años.",
    "Nunca tires nada al río. Lo que cae aquí, mañana está en la casa de otro.",
  ],
  arboles: [
    "Las raíces de los árboles se juntan con hongos finísimos. A cambio de azúcar, los hongos les traen agua y sales.",
    "Un árbol por dentro casi todo es madera quieta. Lo vivo es una capa delgada bajo la corteza. Por eso no se graban nombres.",
    "Las araucarias viven más de mil años. Esa de ahí ya era vieja cuando nadie había inventado el tenedor.",
    "Los piñones de la araucaria tardan casi dos años en madurar. El bosque no tiene prisa. Yo intento aprender.",
    "Un roble caído tarda décadas en volverse tierra. Mientras tanto es hotel, despensa y puente.",
    "La corteza gruesa protege a los árboles del fuego, pero solo un rato. Lo demás nos toca a nosotros.",
    "Pon la pata aquí. ¿Notas lo fresco? Un árbol grande suelta al aire muchísima agua en un día de verano.",
  ],
  flores: [
    "Las abejas ven colores que nosotros no vemos. Para ellas, esta flor tiene pistas de aterrizaje dibujadas.",
    "No la arranques, mírala. Arrancada dura un día; aquí, le da de comer a medio bosque.",
    "Los helechos no tienen flores ni semillas. Ya estaban aquí antes que los dinosaurios.",
    "El musgo guarda agua como una esponja y la suelta poco a poco. Písalo lo menos que puedas.",
  ],
  cuidado: [
    "Regla número uno: el bosque se queda como estaba, o un poquito mejor.",
    "Camina por el sendero. Cada atajo aplasta plantitas que tardaron años en salir.",
    "Lo que traes, te lo llevas. Hasta la cáscara de naranja: aquí tarda muchísimo en irse.",
    "No les des comida a los animales. Se acostumbran, enferman y dejan de buscar la suya.",
    "Casi todos los incendios de bosque los empieza una persona. Eso es malo y es bueno: podemos no empezarlos.",
    "Con viento o mucho calor no se enciende nada. Ni una fogata chiquita. Ni «solo un ratito».",
    "Cuidar no es no tocar nunca nada. Es saber qué tocas y a quién molestas.",
  ],
  datos: [
    "¿Has oído hablar de Nube Oscura? Es la dueña del edificio de la ciudad. Quieren poner aquí un centro de datos gigantesco.",
    "Ya tienen uno en la ciudad, y se incendia cada dos por tres. No cumplen ni una norma. ¿Y van a cuidar de un bosque?",
    "El dinero se lo da Evilla Corporativa. Tienen gasolineras, camiones y una fundidora. Y muy mala conciencia, espero.",
    "¿Ves ese brillo raro en el agua? La Fundidora tira ahí sus restos, río arriba. Primero pasa por una granja. Luego, por aquí.",
    "Necesitan sitio y agua para enfriar sus máquinas. El sitio es este bosque. El agua, la de este río.",
    "Chispa los oyó: si el bosque se quema «por accidente», nadie les va a decir que no. Eso es de gente malvada.",
    "Sin río se van los peces. Sin peces, las aves. Y luego nosotros. A eso ellos lo llaman «progreso».",
    "No me molestan las computadoras. Me molesta que alguien decida que un bosque vale menos que una.",
    "Por eso apunto cada caracol y cada nido. Si demostramos todo lo que vive aquí, será más difícil borrarlo.",
    "Anya guarda las firmas en la casona. Ya son más de dos mil. Dos firmas son huellas de pato, pero cuentan.",
    "Cuando apagas un foco no salvas solo un arbusto. Les estropeas el plan.",
  ],
  misterio: [
    "Mi reloj dice que llevamos aquí cinco minutos. O una hora. Cada vez que lo miro cambia de opinión.",
    "Los científicos trajeron tres relojes iguales. Salieron con tres horas distintas y una pregunta.",
    "Dicen que el aro no lo hizo nadie. Que un día el bosque dejó una puerta abierta.",
    "Hay anillos en estos troncos que no cuadran: años que duraron dos veranos.",
    "A veces me parece que el bosque también nos mira a nosotros. Y no me da miedo. Me da ganas de portarme bien.",
    "Cuando todo se vuelve blanco no te asustes. Es solo el bosque, que pasa la página.",
    "Aquí se me olvida hablar. Y a mí no se me olvida hablar en ninguna parte.",
  ],
};

/** Gesto con el que se aprecia cada cosa, y si se mira hacia arriba (1) o hacia el suelo (-1). */
export const NATURE_POSE: Record<NatureTopic, { gesture: Gesture; gaze: -1 | 0 | 1 }> = {
  bichos: { gesture: "sniff", gaze: -1 }, aves: { gesture: "listen", gaze: 1 }, peces: { gesture: "count", gaze: -1 }, arboles: { gesture: "lookout", gaze: 1 },
  flores: { gesture: "sniff", gaze: -1 }, cuidado: { gesture: "chat", gaze: 0 }, datos: { gesture: "think", gaze: 0 }, misterio: { gesture: "lookout", gaze: 1 },
};
/** Cómo pide que te pares un momento. */
export const LOOK_HERE = ["Espera, no te muevas. Mira esto.", "Shhh… ven, despacito.", "Para un segundo. Uno solo.", "¡Ay, mira, mira, mira!", "Respira hondo y mira aquí."];

export const LOLA_HELLO = [
  "¡Hola! Cuidado, que casi pisas a un caracol. ¿Damos una vuelta? Te enseño quién vive aquí.",
  "¡Llegas justo a tiempo! Hay un escarabajo haciendo una cosa rarísima. ¿Vienes?",
  "Estaba contando mariquitas. Voy por treinta y una. ¿Me ayudas?",
];
export const LOLA_WITH = ["Aquí voy, con los ojos bien abiertos. ¿Qué quieres saber?", "¿Seguimos? Todavía no hemos mirado debajo de esa hoja.", "Contigo da gusto: no haces ruido. Bueno, casi."];
export const LOLA_JOIN = ["¡Sí! Yo aviso si hay algo bonito. O sea, todo el rato.", "¡Vamos! Cruza el arroyo por abajo, que allí hay un sendero precioso."];
export const LOLA_LEAVE = ["Vale. Yo sigo con mis caracoles. ¡Vuelve cuando quieras!", "Me quedo por aquí. Si ves una rana, salúdala de mi parte."];

export const ANYA_NO = [
  "¿Acompañarte? Tengo cuarenta campistas, dos torres y una tetera al fuego. Hoy no. Pídeselo a Lola o a mi hermano.",
  "Te lo agradezco, pero alguien tiene que quedarse al mando. Y hoy, y mañana, soy yo.",
  "Solo dejo la casona por una persona: mi hermano. Y nunca me lo pide, el muy orgulloso.",
];
export const ANYA_YES = [
  "¿Tú, pidiéndome algo? Espera, que lo apunto. Venga, hermanito: yo apago, calmo y te explico cada hoja. Intenta seguirme.",
  "Está bien, vamos. Como cuando éramos cachorros, pero con extintor.",
];
export const ANYA_WITH = ["Aquí estoy, hermanito. Espalda recta y ojos abiertos.", "Dime. Y no pises el musgo.", "¿Cansado? Yo he subido la torre tres veces hoy."];
export const ANYA_LEAVE = ["Vuelvo a la casona, que Olmo se pone nervioso si no ve la luz encendida. No sé por qué.", "Ha estado bien. No se lo digas a nadie, pero ha estado muy bien."];

type PalLines = Record<keyof typeof PAL_LINES, string[]>;
/** Lo que comenta cada quien en los ratos libres. Nickolai usa las suyas. */
export const PAL_VOICES: Record<string, PalLines> = {
  Lola: {
    fire: ["Antes de encender, miro que no haya bichos en la leña. Listo, desalojados.", "Fuego pequeño, piedras alrededor y agua cerca. Así el bosque ni se entera."],
    roast: ["Las migas nos las llevamos, ¿eh? A las hormigas les sientan mal.", "¡Qué rico huele! Hasta el zorzal se ha asomado."],
    douse: ["Agua, remover y tocar. Fría. Ahora sí que duermen tranquilos los de abajo.", "No queda ni una chispa. El musgo te da las gracias."],
    fishStart: ["Despacito, que nos están mirando.", "Si es pequeño, vuelve al río. ¿Trato?"],
    roastGood: ["¡Perfecto! Ni crudo ni carbón.", "¡Qué arte! Apunto la receta junto a los caracoles."],
    roastRaw: ["Está frío todavía. Paciencia de oruga.", "Le falta. Mira el humo: él avisa."],
    roastBurnt: ["Bueno… ya es abono.", "Los escarabajos lo llamarían «casa nueva»."],
    fishGood: ["¡Ooooh! Eso no sale en mi cuaderno.", "¡Qué bonito! Déjame dibujarlo."],
    fishMiss: ["Se ha ido a contárselo a sus amigos.", "Hoy ganó el pez. Me alegro un poquito."],
    bowStart: ["Compruebo que no haya nidos detrás. Todo limpio.", "A la diana. Solo a la diana."],
    bowGood: ["¡Hala, en el centro!", "Tienes ojos de halcón, de verdad."],
    bowBad: ["Luego vamos a buscarla. Nada se queda tirado en el bosque.", "Casi. La hierba está bien, no te preocupes."],
    sit: ["Si te quedas quieto cinco minutos, el bosque se olvida de que estás. Y entonces empieza lo bueno.", "¿Oyes ese «tuc, tuc»? Alguien está haciéndose una casa.", "Me gusta sentarme aquí. Las hormigas ya me conocen.", "Cierra los ojos y cuenta cinco sonidos distintos. Yo llevo siete."],
    sail: ["Desde el agua se ve el bosque como lo ven los patos.", "No metas la pata, que asustas a los pececitos.", "Mira la orilla: esas ramas dan sombra al río. Son su sombrilla."],
    arrive: ["¡Ya estamos! Pisa donde no haya brotes.", "Otra orilla, otros bichos. ¡Qué ilusión!"],
    night: ["De noche salen los que de día no se atreven. Escucha.", "Las luciérnagas hablan con luz. Cada una tiene su frase."],
    morning: ["¡Buenos días! Hay rocío en todas las telarañas. Corre, que se seca.", "Los pájaros llevan una hora de reunión."],
  },
  Anya: {
    fire: ["Piedras, agua, nada seco cerca. Aprobado.", "Fuego encendido, alguien vigila. Hoy, los dos."],
    roast: ["Mangas recogidas. Sí, tú también, bombero.", "Palo largo y paciencia. Lo segundo te cuesta más."],
    douse: ["Agua, remover, agua otra vez. La segunda es la que olvida todo el mundo.", "Fría. Ahora sí nos vamos."],
    fishStart: ["Mira detrás. No, de verdad: mira.", "Pies firmes. La última vez te pesqué yo a ti."],
    roastGood: ["Mejor que mis panqueques. No lo repitas.", "En su punto. Estoy orgullosa, un poco."],
    roastRaw: ["Eso todavía se mueve.", "Le falta. Como a tus informes."],
    roastBurnt: ["Lo has heredado de mí, me temo.", "Clase A. Y sin merienda."],
    fishGood: ["¡Vaya! Eso merece una foto para la casona.", "Bien tirado, hermanito."],
    fishMiss: ["Calma. El río también tiene un mal día contigo.", "Otra vez. Aquí nadie se rinde por un pez."],
    bowStart: ["Campo despejado. Respira y suelta.", "Codo arriba. Más. Ahí."],
    bowGood: ["Eso te lo enseñé yo.", "Centro. Olmo me debe un té."],
    bowBad: ["Al menos has asustado a la hierba.", "La recogemos luego. Los dos."],
    sit: ["Hacía meses que no me sentaba sin una lista en la pata.", "De cachorros nos sentábamos así. Tú contabas chistes malos. No has cambiado.", "Cinco minutos sin mandar a nadie. Qué cosa más rara y más buena."],
    sail: ["Chaleco abrochado. Enséñame. Bien.", "Desde aquí el campamento parece tranquilo. Qué bien miente.", "Sentados y al centro. Capitana soy yo."],
    arrive: ["Tierra firme. Todos los que salimos, llegamos.", "Buen viaje. Amarra bien, que luego me toca a mí."],
    night: ["Fogatas frías, tiendas cerradas. Ahora sí, buenas noches.", "De noche, la nariz avisa antes que los ojos."],
    morning: ["Arriba. El sol ya ha fichado.", "He dormido cinco horas seguidas. Es un récord."],
  },
};

/** Gente que pasea al otro lado del arroyo. */
export const TRAIL_FOLK: Record<string, { job: string; lines: string[] }> = {
  Alba: { job: "Fotógrafa de aves", lines: ["Shhh. Llevo cuarenta minutos esperando a que ese pájaro gire la cabeza. Está a punto.", "Una buena foto no molesta a nadie. Si el animal te mira a ti, ya te has acercado demasiado.", "Nunca uso flash con los nidos. A mí tampoco me gustaría despertarme así.", "Fotografié este sendero hace diez años. Hay menos ranas. Por eso sigo viniendo: para que se note.", "Pía, la del edificio, es prima mía. Ella hace retratos de gente. Yo, de gente con plumas."] },
  Fermín: { job: "Fotógrafo de hongos", lines: ["Mira qué sombrero. No se arranca ni se patea: debajo hay kilómetros de hilitos trabajando.", "Los hongos reciclan el bosque. Sin ellos, las hojas nos llegarían a las orejas.", "Me tumbo en el suelo para las fotos. Mi madre dice que por eso toda mi ropa es marrón.", "¿Sabes cuál es mi mejor foto? Una seta con una gota encima. Dentro de la gota se veía el bosque entero.", "No te comas nunca una seta que no conozcas. Ni aunque te lo pida con carita."] },
  Luz: { job: "Fotógrafa de paisajes", lines: ["Espero la luz. Siempre llega. La gente es la que se va antes.", "El árbol más viejo de por aquí está pasado el aro. No hay foto que lo cuente. Tienes que ir.", "Si limpiáramos cada uno lo que ve tirado, no quedaría nada por limpiar.", "Hoy no he hecho ninguna foto. He mirado. Ha sido un día muy bueno.", "El agua de este arroyo nace en el bosque antiguo. Lo que le pase a uno le pasa al otro."] },
  Nilo: { job: "Peque con cámara prestada", lines: ["¡He hecho doscientas fotos! Ciento noventa son de mi oreja.", "Vi un ciempiés y lo conté. Tiene treinta. ¡Nos han mentido!", "Alba dice que si espero quieto vienen los animales. Vino una hormiga. ¡Vino!", "De mayor quiero ser guardabosques. O rana. Depende de las vacaciones.", "El aro de abajo hace «mmmmm» si pegas la oreja. Te lo juro."] },
  // La clase de Encino, frente a la carpa de Flora.
  Encino: { job: "Guardabosques del sendero", lines: RANGER_LIFE },
  Guisante: { job: "Aprendiz de caracol", lines: ["De mayor quiero ser caracol. Llevas la casa, no hay deberes y nadie te mete prisa.", "Encino dice que el plástico no se come. Yo ya lo sabía. Se lo estaba explicando a una hormiga.", "He plantado una pepita. Ahora solo hay que esperar… ¿ya?", "¿Sabes que los caracoles tienen miles de dientes? Yo tengo doce. Voy perdiendo."] },
  Violeta: { job: "Futura bióloga", lines: ["Tengo un cuaderno con cuarenta y dos hojas distintas. Todas del suelo, ninguna arrancada.", "Las abejas bailan para decir dónde hay flores. Yo bailo para decir que hay merienda.", "Si levantas una piedra, la dejas como estaba. Es el tejado de alguien.", "Le pregunté a Flora por qué huelen las flores. Me dijo: «para que te pares». Funciona."] },
  Bellota: { job: "Guardabosques en prácticas", lines: ["Llevo silbato, libreta y una tirita. Estoy listísima para lo que sea.", "Hoy recogí tres envoltorios. Encino me ascendió a guardabosques de primera.", "Si ves humo, no vas sin avisar. Eso es la lección uno. La dos es merendar.", "Una fogata se apaga con agua, se remueve y se toca con el dorso. Lo digo hasta dormida."] },
};

/** Quienes han llegado al bosque antiguo, cada especie con su afición. */
export const ANCIENT_FOLK: Record<string, { job: string; lines: string[] }> = {
  Risco: { job: "Cabra excursionista", lines: ["Salí a dar un paseo corto. De eso hace tres semanas, o dos horas. Mi bocadillo sigue fresco.", "He subido todas las cumbres que se ven y dos que no. Ningún sitio me ha hecho callar como este.", "En la montaña se aprende rápido: el que corre no ve nada y encima se cansa.", "Pisa donde ya se ha pisado. El musgo de aquí tiene más años que mis abuelos juntos."] },
  Brinca: { job: "Cabra excursionista", lines: ["¿Has tocado esa corteza? Es como darle la pata a alguien muy, muy mayor.", "Traje mapa, brújula y silbato. La brújula gira. El silbato, por suerte, funciona.", "Risco dice que nos perdimos. Yo digo que llegamos a otro sitio.", "Cada vez que viene la luz blanca me sacudo las pezuñas, por si acaso."] },
  Presa: { job: "Coipa investigadora de flora", lines: ["Estudio madera desde pequeña. Con los dientes, sobre todo. Aquí no muerdo nada. Aquí pido permiso.", "Esa araucaria tiene mil cien anillos. O mil doscientos. Los conté dos veces y creció entre medias.", "Hay semillas aquí que no salen en ningún libro. Las dibujo y las dejo donde están.", "Un bosque así no se planta. Se espera. Mil años, si nadie enciende una cerilla."] },
  Dique: { job: "Coipo investigador de fauna", lines: ["Dejé un reloj junto al lago y otro en mi bolsillo. No se ponen de acuerdo. He escrito «qué raro» once veces.", "La hipótesis uno era un imán. La dos, el agua. La tres es que al bosque no le gustan los horarios.", "Tres ríos salen del lago y ninguno entra. Mis colegas se ríen. Que vengan ellos.", "He contado cuarenta especies en una mañana. O en un invierno. Mi diario tiene las dos fechas."] },
  Canelo: { job: "Capuchino fotógrafo", lines: ["¡Clic! Perdón. Es que parpadeas y ya es otra hora del día.", "Tengo una foto del atardecer y otra de la niebla. Son del mismo minuto. Mira el reloj de la cámara.", "Subo a lo más alto para la foto y luego se me olvida hacerla. Me quedo mirando.", "Con las patas de atrás también enfoco. No es por presumir. Bueno, un poco."] },
  Moka: { job: "Capuchina fotógrafa", lines: ["Los rayos de luz no salen nunca igual. Por eso no borro ninguno.", "Me da vergüenza decirlo: la primera vez que vine, lloré. Bonito, pero lloré.", "Los capuchinos usamos piedras para abrir nueces. También inventamos la selfi. Eso no lo pongas en ningún sitio.", "Le enseño las fotos a quien quiere construir encima. Algunos se quedan callados. Es un comienzo."] },
};

export interface ClimateInfo { id: "neblina" | "llovizna" | "viento" | "atardecer" | "luciernagas" | "primavera"; name: string; arrive: string; awe: string[] }
/** Seis momentos que se reparten la hora, diez minutos cada uno. */
export const CLIMATES: ClimateInfo[] = [
  { id: "neblina", name: "Neblina", arrive: "La neblina baja entre los troncos.", awe: ["¿Dónde está el lago? Hace un segundo estaba ahí.", "Huele a mañana."] },
  { id: "llovizna", name: "Llovizna", arrive: "Empieza a lloviznar, muy fino.", awe: ["¡Llueve! Pero… si no hay nubes.", "Qué gotas tan pequeñitas."] },
  { id: "viento", name: "Viento", arrive: "Se levanta viento y todo se mueve.", awe: ["¡Las copas están hablando!", "¡Mi gorro!"] },
  { id: "atardecer", name: "Atardecer", arrive: "De pronto, atardece.", awe: ["Pero si era mediodía…", "Todo es naranja. Hasta tú."] },
  { id: "luciernagas", name: "Noche de luciérnagas", arrive: "Cae la noche y se encienden las luciérnagas.", awe: ["No digáis nada. Mirad.", "¿Son estrellas? ¿Tan abajo?"] },
  { id: "primavera", name: "Calma de primavera", arrive: "Vuelve la calma. Huele a primavera.", awe: ["Otra vez flores. ¿Cuánto llevamos aquí?", "Qué paz."] },
];
/** Qué momento toca, según el minuto del reloj. */
export const climateAt = (minutes: number) => Math.floor((((minutes % 60) + 60) % 60) / 10);

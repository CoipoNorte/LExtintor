import type { Quest } from "../../rules/quests";

/** La planta que solo crece en el bosque antiguo. */
export const SPROUT = { x: 4, z: -9.5 };

/** Acto 2 · El bosque enseña: el Forestal y, al final, la ciudad entera. */
export const ACT2: readonly Quest[] = [
  { id: "metro", act: 2, chapter: "forestal", title: "Al Forestal en Metro", brief: "Toma el Metro al Forestal.", how: () => "", event: "arrive", want: ["forest"], goal: 1, go: null, ride: true, opens: ["metro", "zona:forest"],
    done: "¡Llegaste! El Metro une la ciudad con el bosque." },
  { id: "bienvenida", act: 2, chapter: "libre", zone: "forest", title: "Té y presentaciones", brief: "Saluda a Anya y a Nickolai.", how: (k) => `Anya está en la casona; Nickolai, junto al campamento. Habla con ${k.act}.`, event: "talk", want: ["Anya", "Nickolai", "Momo"], goal: 2, distinct: true, strict: true, go: "hosts", opens: [],
    done: "Ya tienes maestros. Uno da té; el otro, consejos." },
  { id: "practica", act: 2, chapter: "libre", zone: "forest", title: "La letra A", brief: "Supera una oleada en el Forestal.", how: (k) => `A es lo que deja brasa: hojas, madera, papel. Habla con el instructor usando ${k.act} y elige la oleada más corta.`, event: "wave", goal: 1, go: "coach", opens: ["oleadas"],
    done: "El bosque ya sabe quién lo cuida." },
  { id: "mejora", act: 2, chapter: "libre", zone: "forest", title: "Mejora tu equipo", brief: "Sube el extintor A y un nivel general.", how: (k) => `Habla con un bombero usando ${k.act}, elige «Mejorar» y sube dos cosas: Extintor A y Control de focos.`, event: "train", want: ["A", "general"], goal: 2, distinct: true, go: "trainer", opens: ["mejoras"],
    done: "Cada nivel se nota en el próximo foco." },
  { id: "brigada", act: 2, chapter: "libre", zone: "forest", title: "Un encargo de la brigada", brief: "Cumple una misión de la brigada en el Forestal.", how: (k) => `Cada zona tiene su brigada. Habla con ${k.act}, acepta la misión y entrégala al terminar.`, event: "mission", goal: 1, go: "brigade", opens: ["brigada"],
    done: "Misión entregada. Hay tres en cada zona." },
  { id: "huerta", act: 2, chapter: "libre", zone: "forest", title: "Manos a la huerta", brief: "Ayuda en el viñedo, la huerta y la cocina.", how: () => "Consigue una medalla con Corcho en las uvas, en las zanahorias y cortando verduras en la cocina.", event: "play", want: ["grapes", "carrots", "chop"], goal: 3, distinct: true, go: "land", opens: ["juegos"],
    done: "Quien ayuda a cosechar, come primero. Es ley del bosque." },
  { id: "emblema", act: 2, chapter: "libre", zone: "forest", title: "Gana un emblema", brief: "Logra que un vecino del Forestal confíe en ti.", how: () => "Juega o ayuda a un mismo vecino: con 3 de confianza te da su emblema.", event: "rank", goal: 1, go: "trust", opens: ["salidas", "emblemas", "coleccion"],
    done: "Un emblema es confianza que se puede ver." },
  { id: "lola", act: 2, chapter: "libre", zone: "forest", title: "Sal con Lola", brief: "Pídele a Lola que te acompañe.", how: (k) => `Busca a Lola, habla con ${k.act} y elige «Acompáñame».`, event: "mate", goal: 1, go: "lola", opens: ["compania"],
    done: "Quien acompaña ayuda, comenta y a veces canta." },
  { id: "paseo", act: 2, chapter: "libre", zone: "forest", title: "Pájaros, caracoles y abejas", brief: "Juega con Lola en la Pradera.", how: () => "Lleva a Lola a la Pradera, al sur. Háblale, elige «¿Jugamos?» y gana una medalla en cada juego.", event: "play", want: ["birds", "snails", "bees"], goal: 3, distinct: true, go: "meadow", opens: [],
    done: "Con el emblema de Lola, ahora también puedes jugarlos a solas." },
  { id: "flora", act: 2, chapter: "libre", zone: "forest", title: "Clase de Flora", brief: "Completa una clase de jardinería con Flora.", how: (k) => `Flora vive en la tienda del altar. Habla con ${k.act} y elige «Ayudar en el huerto».`, event: "garden", goal: 1, go: "flora", opens: [],
    done: "Regar es conversar despacio." },
  { id: "animales", act: 2, chapter: "libre", zone: "forest", title: "Sin asustar a nadie", brief: "Fotografía tres animales del bosque.", how: () => "Mochila, cámara y paso corto: si corres, se van. Tres animales distintos.", event: "wildshot", goal: 3, distinct: true, go: "beast", lit: "bag", opens: [],
    done: "Tres retratos y nadie salió movido. Ni ofendido." },
  { id: "pudu", act: 2, chapter: "libre", zone: "forest", title: "Las tallas de los pudús", brief: "Haz una ronda de estatuillas con Flora.", how: (k) => `Pídele a Flora «Buscar estatuillas». Cava con ${k.act} y llévale la caja para limpiarlas.`, event: "relic", goal: 1, strict: true, go: "flora", opens: [],
    done: "Una de las piezas era de metal. Y zumbó." },
  { id: "halo", act: 2, chapter: "libre", zone: "forest", title: "Detrás del Halo", brief: "Cruza el aro y trae una foto y una planta.", how: () => "Cruza el aro de piedra, al sur de la Pradera. Allá, fotografía un animal y recoge un brote de flor azul.", event: "ancient", want: ["foto", "planta"], goal: 2, distinct: true, go: "halo", opens: ["halo"],
    done: "Nadie te lo va a creer. Por suerte, traes pruebas." },
  { id: "regalos", act: 2, chapter: "libre", zone: "forest", title: "Traído del otro lado", brief: "Lleva la foto a Lola y la planta a Flora.", how: (k) => `Cruza de vuelta. La foto es para Lola y la planta, para Flora. Habla con ${k.act}.`, event: "talk", want: ["Lola", "Flora", "Momo"], goal: 2, distinct: true, strict: true, go: "gifts", opens: [],
    done: "Dos regalos de un bosque que ya no sale en los mapas." },
  { id: "ataque", act: 2, chapter: "libre", zone: "forest", title: "Huele raro", brief: "Nickolai notó algo. Habla con él.", how: (k) => `Busca a Nickolai y habla con ${k.act}. Lleva un extintor que sirva para la letra A.`, event: "raid", goal: 1, strict: true, go: "nickolai", opens: [],
    done: "El bosque sigue en pie. Lo salvaron entre todos." },
  { id: "alta", act: 2, chapter: "libre", zone: "forest", title: "Alta en el bosque", brief: "Despídete de Nickolai.", how: (k) => `Nickolai tiene algo que decirte. Habla con ${k.act}.`, event: "talk", want: ["Nickolai", "Momo"], goal: 1, strict: true, go: "nickolai", opens: [],
    done: "Capacitación terminada. El bosque firma." },
  { id: "mundo", act: 2, chapter: "libre", title: "La ciudad te espera", brief: "Conoce otra zona de la ciudad.", how: () => "", event: "arrive", want: ["fundidora", "cocina", "servidores", "gasolinera"], goal: 1, go: null, ride: true,
    opens: ["tiendas", "casas", "picnic", "hallazgos", "desafios", "pruebas", "bus", "zona:fundidora", "zona:cocina", "zona:servidores", "zona:gasolinera", "zona:laboratorio", "zona:playa", "zona:represa", "zona:basural", "zona:reserva"],
    done: "Desde aquí, el camino lo eliges tú." },
];

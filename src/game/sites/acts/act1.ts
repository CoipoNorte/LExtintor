import type { Quest } from "../../rules/quests";
import type { CareSet } from "../care";

/** Los seis sectores del Centro. Un retrato cuenta por el sector de quien sale. */
export const SECTORS: ReadonlyArray<{ name: string; x: number; z: number }> = [
  { name: "Plaza de la Fuente", x: 0, z: -4 }, { name: "Parque del Canal", x: -2, z: 26 }, { name: "Plaza de los Juegos", x: -45, z: -6 },
  { name: "Plaza de la Lectura", x: 45, z: -6 }, { name: "Plazuela de la Feria", x: -66.4, z: -6 }, { name: "Plazuela de los Artistas", x: 66.4, z: -6 },
];
export const sectorOf = ({ x, z }: { x: number; z: number }) => SECTORS.reduce((best, s) => Math.hypot(s.x - x, s.z - z) < Math.hypot(best.x - x, best.z - z) ? s : best).name;
/** El papelero que humea. */
export const SMOKE = { x: -21.5, z: 7.5 };
/** Los premios que aparecen bajo el pavimento, en el orden de sus excavaciones. */
export const PRIZES = ["Ciudad más verde", "Récord de reciclaje", "Río limpio", "Mejor compost"] as const;
const spots = { giver: "", scene: "", ask: "", token: "casco", pay: 0 } as const;
/** Lo que las misiones ponen en la calle. Cada conjunto lleva el nombre de su misión. */
export const ACT_SPOTS: readonly CareSet[] = [
  { ...spots, id: "acto-flores", quest: "flores", title: "Verde que aguanta", label: "Rescatar la flor", name: "Rescatar", work: 1.2, before: "wildflower", spots: [[-23.2, -3], [23.2, 3], [-44.8, 3], [17.4, 26]],
    lessons: ["Creció en una grieta. Nadie la invitó y llegó igual.", "Con raíz y un poco de tierra, el viaje se aguanta.", "La pisaban todos los días. Ella, ni caso."], done: "¡Cuatro valientes a salvo!" },
  { ...spots, id: "acto-macetas", quest: "macetas", title: "Las macetas de la 19", label: "Plantar en la maceta", name: "Plantar", work: 1.4, before: "planter", after: "bloompot", spots: [[10.3, 27.6], [13.7, 27.6], [14.9, 27.6], [16.1, 27.6]],
    lessons: ["Raíz abajo, flor arriba. Parece obvio hasta la primera vez.", "Agua a la tierra, no a los pétalos.", "Esta ya se puso derecha. Presumida."], done: "¡La 19 tiene jardín!" },
  { ...spots, id: "acto-premios", quest: "premios", title: "Premios bajo el cemento", label: "Excavar", name: "Excavar", work: 1.8, before: "slab", spots: [[-66.4, 3], [-30, -4], [30, -4.4], [55.6, 3]], finds: PRIZES,
    lessons: ["Un premio de la ciudad, con su cinta. Lo taparon al pavimentar.", "Otro más. Alguien prefirió que no se recordara.", "¿Cuántos ganamos? ¿Y cuándo dejamos de contarlos?"], done: "Cuatro premios. Cuatro veces que lo hicimos bien." },
];

/** Acto 1 · Recluta de la 19: el Centro y el Edificio X. */
export const ACT1: readonly Quest[] = [
  { id: "turno", act: 1, chapter: "nuevo", title: "Tu primer turno", brief: "Haz tu turno en el Edificio X.", how: () => "", event: "chapter", want: ["vuelta"], goal: 1, go: null, ride: true, opens: [],
    done: "Primer turno cumplido." },
  { id: "vecinos", act: 1, chapter: "barrio", zone: "centro", title: "Saluda al barrio", brief: "Conoce a tres vecinos del Centro.", how: (k) => `Sigue la flecha hasta un vecino. A su lado, usa ${k.act}.`, event: "talk", goal: 3, distinct: true, go: "neighbour", opens: [],
    done: "Ya te saludan por tu nombre. Casi siempre, el correcto." },
  { id: "puertas", act: 1, chapter: "barrio", zone: "centro", title: "Entra en un local", brief: "Entra en un local del Centro.", how: (k) => `Párate frente a una puerta y usa ${k.act}. Se sale por la misma.`, event: "venue", goal: 1, go: "door", opens: [],
    done: "Cada local tiene su gente y sus cosas." },
  { id: "mapa", act: 1, chapter: "barrio", zone: "centro", title: "Abre el mapa", brief: "Mira el mapa del Centro.", how: () => "Toca el icono que brilla, arriba a la derecha.", event: "map", goal: 1, go: null, lit: "map", opens: [],
    done: "En el mapa, «Llévame» te pone una flecha." },
  { id: "limpia", act: 1, chapter: "barrio", zone: "centro", title: "Una vuelta limpia", brief: "Echa una mano a un vecino del Centro.", how: (k) => `Quien lleva un «!» en el mapa necesita ayuda. Habla con ${k.act} y acepta su encargo.`, event: "care", goal: 3, go: "giver", opens: ["encargos", "mochila"],
    done: "La plaza respira. Lo que llevas para un encargo va en la mochila." },
  { id: "humo", act: 1, chapter: "barrio", zone: "centro", title: "Humo en la esquina", brief: "Mira qué humea en la esquina.", how: (k) => `Sigue la flecha hasta el papelero. Mira la letra del fuego, apunta a la base y usa ${k.spray}.`, event: "spark", goal: 1, strict: true, go: "smoke", opens: [],
    done: "Foco chico, apagado a tiempo. Los grandes también empezaron así." },
  { id: "juego", act: 1, chapter: "barrio", zone: "centro", title: "Un rato de recreo", brief: "Gana una medalla en un juego del barrio.", how: () => "En la Cafetería, la Lavandería, la Biblioteca o el Colegio alguien tiene un juego. Consigue una medalla.", event: "play", want: ["cafe", "pairs", "words", "sums"], goal: 1, go: "game", opens: ["juegos-barrio"],
    done: "Jugar también es entrenar. Lo dice la ciencia o una prima suya." },
  { id: "pizarra", act: 1, chapter: "barrio", zone: "centro", title: "La pizarra del día", brief: "Revisa la agenda.", how: () => "Toca Pausa y luego Agenda. Hay tareas nuevas cada día.", event: "agenda", goal: 1, go: null, lit: "pause", opens: ["agenda"],
    done: "Las tareas del día dan monedas." },
  { id: "mantencion", act: 1, chapter: "barrio", zone: "centro", title: "Mantención", brief: "Revisa cuatro líneas de agua del Edificio X.", how: () => "Entra al Edificio X como visita de mantenimiento. Hay dos líneas en cada piso.", event: "riser", goal: 4, go: "tower", opens: [],
    done: "Agua lista antes del fuego: el orden que nadie aplaude y todos agradecen." },
  { id: "retrato", act: 1, chapter: "barrio", zone: "centro", title: "Caras del barrio", brief: "Retrata a vecinos de cinco sectores del Centro.", how: () => "Mochila, cámara, encuadra a alguien y dispara. Una cara en cada plaza o parque.", event: "portrait", goal: 5, distinct: true, go: "sector", lit: "bag", opens: ["camara"],
    done: "Cinco caras, cinco barrios. Ya te sabes la ciudad de memoria." },
  { id: "flores", act: 1, chapter: "barrio", zone: "centro", title: "Verde que aguanta", brief: "Rescata cuatro flores del pavimento.", how: (k) => `Crecieron en las grietas y las pisan. Acércate a cada una y usa ${k.act}.`, event: "spot", want: ["flores"], goal: 4, strict: true, go: "spot", opens: [],
    done: "Ahora necesitan una casa con menos zapatos." },
  { id: "macetas", act: 1, chapter: "barrio", zone: "centro", title: "Las macetas de la 19", brief: "Planta las flores en la Estación 19.", how: (k) => `Junto a la puerta de la Estación 19 hay cuatro macetas. Planta con ${k.act}.`, event: "spot", want: ["macetas"], goal: 4, strict: true, go: "spot", opens: [],
    done: "La estación huele a flor y a manguera. Mejora mucho." },
  { id: "premios", act: 1, chapter: "barrio", zone: "centro", title: "Premios bajo el cemento", brief: "Excava en cuatro puntos del Centro.", how: (k) => `La ciudad ganaba premios por reciclar. Están bajo las baldosas sueltas: cava con ${k.act}.`, event: "spot", want: ["premios"], goal: 4, strict: true, go: "spot", opens: [],
    done: "Ya están en la vitrina de la 19. Brillan, aunque les falte un baño." },
  { id: "orden", act: 1, chapter: "barrio", zone: "centro", title: "La Capitana te espera", brief: "Habla con la capitana en la Estación 19.", how: (k) => `Está en la Estación 19. Habla con ${k.act} y dile que estás a la orden.`, event: "orders", goal: 1, go: "captain", opens: [],
    done: "Ya eres de la 19." },
];

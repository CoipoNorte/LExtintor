import type { Quest } from "../../rules/quests";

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
  { id: "juego", act: 1, chapter: "barrio", zone: "centro", title: "Un rato de recreo", brief: "Gana una medalla en un juego del barrio.", how: () => "En la Cafetería, la Lavandería, la Biblioteca o el Colegio alguien tiene un juego. Consigue una medalla.", event: "play", want: ["cafe", "pairs", "words", "sums"], goal: 1, go: "game", opens: ["juegos-barrio"],
    done: "Jugar también es entrenar. Lo dice la ciencia o una prima suya." },
  { id: "pizarra", act: 1, chapter: "barrio", zone: "centro", title: "La pizarra del día", brief: "Revisa la agenda.", how: () => "Toca Pausa y luego Agenda. Hay tareas nuevas cada día.", event: "agenda", goal: 1, go: null, lit: "pause", opens: ["agenda"],
    done: "Las tareas del día dan monedas." },
  { id: "retrato", act: 1, chapter: "barrio", zone: "centro", title: "Caras del barrio", brief: "Saca una foto en el Centro.", how: () => "Abre la mochila y elige la cámara. Encuadra a alguien y dispara.", event: "photo", goal: 1, go: null, lit: "bag", opens: ["camara"],
    done: "¡Qué foto! Queda guardada en tu álbum." },
  { id: "orden", act: 1, chapter: "barrio", zone: "centro", title: "La Capitana te espera", brief: "Habla con la capitana en la Estación 19.", how: (k) => `Está en la Estación 19. Habla con ${k.act} y dile que estás a la orden.`, event: "orders", goal: 1, go: "captain", opens: [],
    done: "Ya eres de la 19." },
];

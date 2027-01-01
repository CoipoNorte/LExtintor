import type { Quest } from "../../rules/quests";

/** Acto 2 · El bosque enseña: el Forestal y, al final, la ciudad entera. */
export const ACT2: readonly Quest[] = [
  { id: "metro", act: 2, chapter: "forestal", title: "Al Forestal en Metro", brief: "Toma el Metro al Forestal.", how: () => "", event: "arrive", want: ["forest"], goal: 1, go: null, ride: true, opens: ["metro", "zona:forest"],
    done: "¡Llegaste! El Metro une la ciudad con el bosque." },
  { id: "practica", act: 2, chapter: "libre", zone: "forest", title: "Práctica de focos", brief: "Supera una oleada en el Forestal.", how: (k) => `Habla con el instructor usando ${k.act} y elige la oleada más corta.`, event: "wave", goal: 1, go: "coach", opens: ["oleadas"],
    done: "El bosque ya sabe quién lo cuida." },
  { id: "mejora", act: 2, chapter: "libre", zone: "forest", title: "Mejora tu equipo", brief: "Sube un nivel con un bombero del Forestal.", how: (k) => `Habla con un bombero usando ${k.act} y elige «Mejorar». Control de focos cuesta 10 monedas.`, event: "train", goal: 1, go: "trainer", opens: ["mejoras"],
    done: "Cada nivel se nota en el próximo foco." },
  { id: "brigada", act: 2, chapter: "libre", zone: "forest", title: "Un encargo de la brigada", brief: "Cumple una misión de la brigada en el Forestal.", how: (k) => `Cada zona tiene su brigada. Habla con ${k.act}, acepta la misión y entrégala al terminar.`, event: "mission", goal: 1, go: "brigade", opens: ["brigada"],
    done: "Misión entregada. Hay tres en cada zona." },
  { id: "emblema", act: 2, chapter: "libre", zone: "forest", title: "Gana un emblema", brief: "Logra que un vecino del Forestal confíe en ti.", how: () => "Juega o ayuda a un mismo vecino: con 3 de confianza te da su emblema.", event: "rank", goal: 1, go: "trust", opens: ["juegos", "salidas", "emblemas", "coleccion"],
    done: "Un emblema es confianza que se puede ver." },
  { id: "lola", act: 2, chapter: "libre", zone: "forest", title: "Sal con Lola", brief: "Pídele a Lola que te acompañe.", how: (k) => `Busca a Lola, habla con ${k.act} y elige «Acompáñame».`, event: "mate", goal: 1, go: "lola", opens: ["compania"],
    done: "Quien acompaña ayuda, comenta y a veces canta." },
  { id: "mundo", act: 2, chapter: "libre", title: "La ciudad te espera", brief: "Conoce otra zona de la ciudad.", how: () => "", event: "arrive", want: ["fundidora", "cocina", "servidores", "gasolinera"], goal: 1, go: null, ride: true,
    opens: ["tiendas", "casas", "picnic", "hallazgos", "desafios", "pruebas", "bus", "zona:fundidora", "zona:cocina", "zona:servidores", "zona:gasolinera", "zona:laboratorio", "zona:playa", "zona:represa", "zona:basural", "zona:reserva"],
    done: "Desde aquí, el camino lo eliges tú." },
];

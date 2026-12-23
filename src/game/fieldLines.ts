/** Aves del Forestal, bichitos protegidos y lo que se dice al ayudarlos. */
export interface BirdKind { name: string; coat: string; belly: string; wing: string; size: number; fact: string }
export const BIRD_KINDS: BirdKind[] = [
  { name: "Petirrojo", coat: "#8a7355", belly: "#e8743b", wing: "#6f5b42", size: 0.9, fact: "Canta hasta de noche, si hay una farola que lo anime." },
  { name: "Herrerillo", coat: "#5f9fd0", belly: "#f5d95a", wing: "#3f7fb8", size: 0.85, fact: "Come colgado boca abajo. Le parece lo normal." },
  { name: "Mirlo", coat: "#38343a", belly: "#4b464e", wing: "#242126", size: 1.1, fact: "El pico naranja lo lleva él. Ella va de marrón, más discreta." },
  { name: "Verdecillo", coat: "#a9b94a", belly: "#f1e277", wing: "#7a8a35", size: 0.8, fact: "Su canto parece un manojo de llaves diminutas." },
  { name: "Abubilla", coat: "#e0a26a", belly: "#f3cfa2", wing: "#3a3230", size: 1.15, fact: "Abre la cresta como un abanico cuando algo la sorprende." },
  { name: "Carbonero", coat: "#6d8a55", belly: "#f4d84f", wing: "#4f6f8a", size: 0.9, fact: "La raya negra del pecho es su corbata. Nunca se la quita." },
  { name: "Jilguero", coat: "#c89b66", belly: "#f7ecd9", wing: "#f0c53a", size: 0.85, fact: "Le encantan los cardos. Tiene el pico justo para no pincharse." },
  { name: "Arrendajo", coat: "#c49a86", belly: "#e7cbbb", wing: "#4f8fc9", size: 1.2, fact: "Entierra bellotas y olvida muchas. Así planta bosques enteros." },
  { name: "Martín pescador", coat: "#2f8fc4", belly: "#f08a3c", wing: "#1f6f9f", size: 0.95, fact: "Entra en el agua tan limpio que casi no salpica." },
  { name: "Pinzón", coat: "#7f95a8", belly: "#e0a18c", wing: "#4a4038", size: 0.85, fact: "Los pinzones de cada valle cantan con su propio acento." },
  { name: "Lavandera", coat: "#a9b3ba", belly: "#fffdf6", wing: "#3b3d42", size: 0.9, fact: "Mueve la cola sin parar, como si llevara música dentro." },
  { name: "Oropéndola", coat: "#f6cf3a", belly: "#fbe486", wing: "#2f2b28", size: 1.1, fact: "Es amarilla como el sol y, aun así, casi nadie la ve." },
  { name: "Chochín", coat: "#94683f", belly: "#dcb98d", wing: "#6d4a2c", size: 0.65, fact: "Pesa como dos terrones de azúcar y canta como si fuera un oso." },
  { name: "Pito real", coat: "#7fa24a", belly: "#e6ebc2", wing: "#55762f", size: 1.25, fact: "Le gustan las hormigas. Su lengua es más larga que su cabeza." },
  { name: "Colirrojo", coat: "#5a5f66", belly: "#c9603a", wing: "#3d4147", size: 0.85, fact: "La cola le tiembla como una brasa. De ahí el nombre." },
];
/** Fotos que cierran cada etapa del álbum. */
export const PHOTO_TIERS = [5, 10, 15] as const;
export const photoTier = (count: number) => PHOTO_TIERS.filter((n) => count >= n).length;

export const PHOTO_LINES = {
  Lola: {
    ask: "Estoy haciendo un álbum de las aves del Forestal: quince especies. Yo tengo el oído y tú, las piernas. ¿Me ayudas con las fotos?",
    go: "¡Bien! Han visto una cerca: sigue la señal, que no se quedan mucho. Y al llegar, despacito.",
    tiers: ["¡Cinco! Ya tenemos la primera página. He dormido con el álbum bajo la almohada.", "¡Diez! Hay gente que vive aquí y no ha visto ni la mitad.", "Quince. Las quince. Perdona, es que se me ha metido una pluma en el ojo. Toma: esto lo he cosido para ti."],
  },
  Anya: {
    ask: "El censo de aves del campamento lleva dos años a medias: quince especies. Necesito a alguien que sepa correr y, sobre todo, que sepa parar. ¿Te apuntas?",
    go: "Avistamiento confirmado. Ve rápido, y a siete pasos del ave, frena. Lo demás es paciencia.",
    tiers: ["Cinco fichas completas. Buen pulso.", "Diez. A este ritmo voy a tener que ascenderte.", "Censo cerrado: quince de quince. Hay un premio. No es muy serio, pero es calentito."],
  },
} as const;
export const PHOTO_AGAIN = ["El álbum está completo, pero ellas no dejan de posar. ¿Otra ronda?", "¿Salimos a ver quién anda hoy por ahí?"];
export const PHOTO_FLED = ["¡Se ha asustado! A la próxima, más despacio.", "Demasiado ruido. Hasta yo me habría ido.", "Voló. Con siete pasos de silencio habría bastado."];
export const PHOTO_MOVED = "Se ha cansado de esperar. La han visto en otro sitio.";
export const PHOTO_SCENE = ["Quietecita… quietecita…", "No respires. Bueno, un poco.", "Mira qué porte. Nació para esto."];

export interface BugKind { name: string; shape: "butterfly" | "beetle" | "dragonfly"; body: string; wing: string; spot: string; fact: string; thanks: string }
export const BUG_KINDS: BugKind[] = [
  { name: "Mariposa apolo", shape: "butterfly", body: "#6b5a4a", wing: "#fbf7ea", spot: "#d9483b", fact: "Vive en la montaña. Cuando el clima se calienta, se queda sin monte al que subir.", thanks: "Te ha dado dos vueltas a la cabeza. Eso es un abrazo." },
  { name: "Mariposa isabelina", shape: "butterfly", body: "#c98a4a", wing: "#a9d8b0", spot: "#8a4a3a", fact: "De adulta ni siquiera come. Solo vuela de noche entre los pinos.", thanks: "Se ha ido hacia los pinos. Como tiene que ser." },
  { name: "Rosalía alpina", shape: "beetle", body: "#7fb0cf", wing: "#8fc0dc", spot: "#2b2b33", fact: "Azul con lunares negros. Cría en madera muerta de haya: por eso no hay que limpiar tanto el bosque.", thanks: "Ha movido las antenas. La izquierda era para ti." },
  { name: "Ciervo volante", shape: "beetle", body: "#4a2a20", wing: "#6b3a2a", spot: "#2e1a14", fact: "Pasa años siendo larva bajo un roble y solo un verano con esos cuernos.", thanks: "Impone, ¿verdad? Pues no ha soltado mi dedo en todo el rato." },
  { name: "Caballito de Mercurio", shape: "dragonfly", body: "#3f8fd0", wing: "#dcf0f7", spot: "#23303a", fact: "Solo vive en arroyos limpios. Si lo ves, el agua está bien.", thanks: "Directo al arroyo. Buena señal para todos." },
  { name: "Gran capricornio", shape: "beetle", body: "#35241d", wing: "#5a3a2a", spot: "#1f1512", fact: "Sus antenas miden más que él. Vive en los robles viejos.", thanks: "Se despide con las antenas. Tarda un poco, son muy largas." },
  { name: "Hormiguera de lunares", shape: "butterfly", body: "#5a6a80", wing: "#7fa4d8", spot: "#2f3a55", fact: "De oruga convence a las hormigas de que es una de ellas. Y la cuidan.", thanks: "Va a dormir con las hormigas. Tienen sitio." },
  { name: "Libélula espléndida", shape: "dragonfly", body: "#e0b93a", wing: "#eef6e2", spot: "#2e2a24", fact: "Le gustan los remansos hondos de los ríos. Quedan pocos sitios así.", thanks: "Zum. Eso ha sido un gracias. O un «quita». Un gracias." },
];
export const CALENDULA = {
  name: "Caléndula",
  hello: ["Soy Caléndula. Como la flor, la que cura los arañazos. Mi abuela decía que no era casualidad.", "Pasa, pasa. Aquí se cura a todo el que cabe. Y al que no cabe, también.", "Si te duele algo, dímelo. Si no te duele nada, dímelo también, que me alegro."],
  ask: "Los bichitos pequeños también se hacen daño. A veces los pisan sin querer. Son especies protegidas y quedan poquitas. ¿Me ayudas a traer uno?",
  why: ["Porque nadie más lleva una camilla de su tamaño. Bueno, la mía tampoco es de su tamaño.", "Un bosque sin bichos se calla. Y un bosque callado da miedo, ¿no te parece?", "Sin ellos no hay flores, sin flores no hay fruta y sin fruta no hay tarta. Lo hago por la tarta. Un poco."],
  go: (name: string) => `Aviso nuevo: ${name.toLowerCase()}, con un ala tocada. Yo llevo la camilla; tú, encuentra al bichito. ¡Corre!`,
  found: ["Ahí está. Qué poquita cosa. Con cuidado… ya. Tú delante, yo detrás.", "La tengo. Ahora, despacio: la camilla es grande y el bichito, no."],
  sway: ["¡Uy, uy, uy! Quieto un momento.", "¡Que se ladea! Respira. Ya está.", "Despacio, que no llevamos sillas."],
  late: "No pasa nada, aguanta bien. Más vale despacio que mal.",
  stop: "Vale. Yo sigo a mi ritmo, que me las apaño. Gracias por venir.",
} as const;
export const RESCUE_TALK = (bug: number) => CALENDULA.go(BUG_KINDS[bug].name);

import type { Quest } from "../../rules/quests";
import type { CareSet } from "../care";

const spots = { giver: "", scene: "", ask: "", token: "casco", pay: 0 } as const;
/** Los montones de basura que prenden con el calor, en la vereda que da a la 33. */
export const HEAPS: ReadonlyArray<[x: number, z: number]> = [[24, 18], [30, 18], [36, 18], [42, 18], [36, -6], [12, -6]];
/** Dónde esperan quienes vienen de visita a la plaza. */
export const GUEST_SPOTS = [{ name: "Lola", x: -2.5, z: 0 }, { name: "Bidón", x: 2, z: 1 }, { name: "Tronco", x: 6, z: 2 }, { name: "Juan Chonguito", x: -1, z: 4 }] as const;
export const ACT4_SPOTS: readonly CareSet[] = [
  { ...spots, id: "acto-bolsas", quest: "bolsas", title: "Cada bolsa a su sitio", label: "Recoger la basura", name: "Recoger", work: 1.1, before: "trash", spots: HEAPS.map(([x, z]) => [x, z]),
    lessons: ["Latas con latas. Parece difícil hasta que se hace.", "Una botella al sol junta la luz como una lupa. Por eso no se deja tirada.", "Esto era una silla. Esto, un regalo. Esto no quiero saberlo."], done: "¡Vereda libre! Hasta el sol parece más amable." },
  { ...spots, id: "acto-coc-campo", quest: "coc-campo", title: "Hierbas para la carta", label: "Plantar hierbas", name: "Plantar", work: 1.6, before: "hole", after: "sprout", spots: [[-38, -1], [-21, -8], [-19, -15], [-23, -3]],
    finds: ["Una olla de greda sin una grieta", "Un cucharón tallado con orejas de pudú", "Un plato con dibujo de porotos", "Una receta grabada: «agua limpia, y el resto da igual»"],
    lessons: ["Orégano, cilantro y paciencia. La última no viene en sobre.", "Aquí ya se cocinaba mucho antes de que hubiera carta.", "Los pudús lavaban la verdura en el río. Cuando se podía."], done: "¡Cuatro matas! La carta vuelve a tener sabor." },
];

/** Acto 4 · Fuerza y voluntad: el Centro con calor, el Restaurante (K) y la 33. */
export const ACT4: readonly Quest[] = [
  { id: "calor", act: 4, chapter: "libre", zone: "centro", title: "Ola de basura", brief: "Habla con la capitana en la 19.", how: (k) => `Hay novedades en la Estación 19. Habla con la capitana Raulí usando ${k.act}.`, event: "talk", want: ["Capitana Raulí"], goal: 1, strict: true, go: "host", opens: [],
    done: "Treinta y siete grados y nadie sacó la basura." },
  { id: "refuerzos", act: 4, chapter: "libre", zone: "centro", title: "La compañía de al lado", brief: "Pide ayuda en la Compañía 33.", how: (k) => `La Compañía 33 está al sur, cerca del canal. Habla con el capitán Arrayán usando ${k.act}.`, event: "talk", want: ["Capitán Arrayán"], goal: 1, strict: true, go: "host", opens: [],
    done: "Pedir ayuda a tiempo también es apagar incendios." },
  { id: "ola33", act: 4, chapter: "libre", zone: "centro", title: "Vereda caliente", brief: "Apaga los focos de basura con la 33.", how: (k) => `Sigue la flecha hasta los montones de basura, en la vereda. Es letra A: usa ${k.spray}.`, event: "blaze", goal: 1, strict: true, go: "heap", opens: [],
    done: "La 19 y la 33, por fin en la misma vereda." },
  { id: "bolsas", act: 4, chapter: "libre", zone: "centro", title: "Cada bolsa a su sitio", brief: "Recoge la basura que quedó en la vereda.", how: (k) => `Si se queda, mañana vuelve a prender. Acércate a cada montón y usa ${k.act}.`, event: "spot", want: ["bolsas"], goal: HEAPS.length, strict: true, go: "spot", opens: [],
    done: "Lo que no está en el suelo no puede arder en el suelo." },
  { id: "restaurante", act: 4, chapter: "libre", title: "Mesa para uno", brief: "Toma el Metro al Restaurante.", how: () => "", event: "arrive", want: ["cocina"], goal: 1, go: null, ride: true, opens: ["zona:cocina", "picnic"],
    done: "Huele rico. Y un poco a campana sin limpiar." },
  { id: "coc-hola", act: 4, chapter: "libre", zone: "cocina", title: "La carta arruinada", brief: "Habla con Juan Chonguito y Bruno Osorio.", how: (k) => `Juan Chonguito recibe en la terraza; el chef Bruno Osorio, en la cocina. Habla con ${k.act}.`, event: "talk", want: ["Juan Chonguito", "Bruno Osorio"], goal: 2, distinct: true, strict: true, go: "host", opens: [],
    done: "Ya sabes qué se cocina aquí. Y qué se quema." },
  { id: "coc-turno", act: 4, chapter: "libre", zone: "cocina", title: "Ayudante por un día", brief: "Pizza, bandeja y reciclaje en el Restaurante.", how: () => "Pizza al vuelo con Bruno, Bandeja con Juan Chonguito y Cada cosa a su cubo con Cáscara, en la huerta.", event: "play", want: ["pizza", "tray", "sort"], goal: 3, distinct: true, go: "game", opens: [],
    done: "Ni un plato roto. Bueno, uno. Ya era viejo." },
  { id: "coc-equipo", act: 4, chapter: "libre", zone: "cocina", title: "Hora punta", brief: "Sostén la cocina con todo el equipo.", how: () => "¡Comedor lleno! y Hora punta, con Bruno. Tapa la sartén y Campana, con Tizón. Una medalla en cada uno.", event: "play", want: ["frenzy", "rush", "pans", "hood"], goal: 4, distinct: true, go: "game", opens: [],
    done: "La campana brilla. Apareció una ventana que nadie recordaba." },
  { id: "coc-k", act: 4, chapter: "libre", zone: "cocina", title: "La letra K", brief: "Sube el extintor K.", how: (k) => `K es aceite de cocina ardiendo. Habla con un bombero de aquí usando ${k.act} y sube el extintor K.`, event: "train", want: ["K"], goal: 1, go: "trainer", opens: [],
    done: "El K sella el aceite y lo enfría. El agua lo hace volar. Nunca agua." },
  { id: "coc-ola", act: 4, chapter: "libre", zone: "cocina", title: "No es un espectáculo", brief: "Supera una oleada en el Restaurante.", how: (k) => `Habla con el instructor usando ${k.act}, elige una oleada y lleva el extintor K.`, event: "wave", want: ["cocina"], goal: 1, go: "coach", opens: [],
    done: "Esta vez aplaudieron cuando se apagó. Van aprendiendo." },
  { id: "coc-campo", act: 4, chapter: "libre", zone: "cocina", title: "Hierbas para la carta", brief: "Planta hierbas junto al invernadero.", how: (k) => `Cerca del invernadero de Albahaca hay cuatro hoyos por cavar. Planta con ${k.act} y mira qué aparece.`, event: "spot", want: ["coc-campo"], goal: 4, strict: true, go: "spot", opens: [],
    done: "La cocina más antigua del valle estaba debajo de la huerta." },
  { id: "coc-fotos", act: 4, chapter: "libre", zone: "cocina", title: "Clientes de la noche", brief: "Fotografía dos animales del Restaurante.", how: () => "Zorro culpeo, chingue y lechuza blanca rondan las sobras. Mochila, cámara y paso corto: dos bastan.", event: "wildshot", want: ["Zorro culpeo", "Chingue", "Lechuza blanca"], goal: 2, distinct: true, go: "beast", lit: "bag", opens: [],
    done: "Si uno era el chingue, gracias por no acercarte." },
  { id: "voluntad", act: 4, chapter: "libre", zone: "centro", title: "El cuerpo no basta", brief: "Vuelve a la 33 con el capitán Arrayán.", how: (k) => `El capitán Arrayán quiere verte en la Compañía 33. Habla con ${k.act}.`, event: "talk", want: ["Capitán Arrayán"], goal: 1, strict: true, go: "host", opens: [],
    done: "Arrayán no grita. Por eso todos lo escuchan." },
  { id: "cuerpo", act: 4, chapter: "libre", zone: "centro", title: "Entrenar el cuerpo", brief: "Gimnasio, piscina y bandera.", how: () => "Gimnasio y piscina, con Trueno. Captura la bandera, en la 33. Una medalla en cada uno.", event: "play", want: ["gym", "swim", "flag"], goal: 3, distinct: true, go: "game", opens: ["desafios"],
    done: "Mañana te va a doler hasta la cola. Buena señal." },
  { id: "recorrido", act: 4, chapter: "libre", title: "Entrenar la cabeza", brief: "Gana medallas en seis juegos distintos.", how: () => "Arrayán dice que jugar enseña a no rendirse. Seis juegos distintos, donde quieras, con medalla.", event: "play", goal: 6, distinct: true, strict: true, go: "game", opens: [],
    done: "Seis juegos. En ninguno te fuiste a la mitad: eso era lo que se entrenaba." },
  { id: "porquien", act: 4, chapter: "libre", zone: "centro", title: "¿Por quién lo haces?", brief: "Saluda a quienes vinieron a verte a la plaza.", how: (k) => `Hay cuatro visitas esperándote en la Plaza de la Fuente. Habla con ${k.act}.`, event: "talk", want: GUEST_SPOTS.map((g) => g.name), goal: GUEST_SPOTS.length, distinct: true, strict: true, go: "host", opens: ["calma"],
    done: "Ya sabes por quién. Quien te dio su emblema ahora puede enseñarte a calmar." },
  { id: "general6", act: 4, chapter: "libre", title: "Más fuerte por dentro", brief: "Suma seis niveles generales.", how: () => "Con un bombero de cualquier barrio, suma 6 niveles entre Control de focos y Resistencia al calor.", event: "train", want: ["G6"], goal: 1, go: "trainer", opens: [],
    done: "Aguantas más focos a la vez. Y más reuniones." },
  { id: "fuerza", act: 4, chapter: "libre", zone: "centro", title: "Prueba de fuerza", brief: "Supera tres pisos del Edificio X.", how: () => "Vuelve al Edificio X y supera tres pisos. No hace falta que sean seguidos.", event: "tower", want: ["floor"], goal: 3, strict: true, go: "tower", opens: [],
    done: "El mismo edificio de siempre. Quien cambió fuiste tú." },
  { id: "horizonte", act: 4, chapter: "libre", title: "Más allá del barrio", brief: "Conoce otra zona de la ciudad.", how: () => "", event: "arrive", want: ["fundidora", "playa", "represa", "basural"], goal: 1, go: null, ride: true,
    opens: ["hallazgos", "bus", "zona:fundidora", "zona:laboratorio", "zona:playa", "zona:represa", "zona:basural", "zona:reserva"],
    done: "Desde aquí, el camino lo eliges tú." },
];

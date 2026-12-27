import { LAB_FOLK } from "./labCast";
import type { Outskirts } from "./outskirts";
import { withShops } from "./venueLooks";

/**
 * Alrededores del Laboratorio Nube Oscura: al sur, la Gran Madriguera donde
 * viven los conejos; al norte, el cerro que ardió en una prueba y se replanta;
 * al este, el estero que bajaba morado los martes.
 */
const lamp = (x: number, z: number, i: number): Outskirts["pieces"][number] => ["streetlamp", x, z, 0.4, 0.4, 3, { variant: i % 3 }];
export const LAB_OUT: Outskirts = withShops<Outskirts>({
  w: 108, d: 96, centerZ: 4, seed: 0x1ab0,
  bare: [{ x: 0, z: -11, w: 23, d: 11 }, { x: 0, z: 4, w: 18, d: 18 }, { x: 0, z: 4, w: 21, d: 11 }, { x: 0, z: 17, w: 4.6, d: 5.4 }, { x: -14, z: 21.6, w: 80, d: 4.4 }, { x: -3, z: 41, w: 15, d: 9 }],
  map: {
    kind: "trail",
    streams: [
      { width: 1.6, points: [[30, -46], [33, -36], [30.6, -26], [34, -14], [32.6, -4], [34.4, 4], [36, 12], [33.6, 20], [36, 29]] },
      { width: 1.5, points: [[38, 42], [40, 48], [39, 54]] },
    ],
    lake: { x: 37, z: 35.6, r: 6.8 },
    ponds: [{ x: -40, z: -34, r: 3.4 }],
    paths: [
      // Al norte: el Cerro Nuevo y su laguna.
      [[-9, -25], [-16, -30], [-30, -31], [-37, -28], [-45, -22], [-44, -10], [-38, 0], [-28, 2.6], [-17, 3], [-10.4, 3.4]],
      [[-9, -25], [6, -29], [18, -27], [30.6, -26], [41, -25], [46, -14], [45, -2], [41, 4], [34.4, 4], [22, 3.4], [10.4, 3]],
      [[-9, -25], [-12.8, -18], [-13.2, -5], [-10, 1.6]], [[6, -29], [12.8, -18], [13.2, -5], [10, 0]],
      // Al sur: la Gran Madriguera.
      [[0, 24.4], [0, 30], [-2, 36]], [[0, 30], [13, 31.6], [23, 32.6], [28.6, 37], [26, 46], [14, 48.6], [-3, 48.6], [-20, 47.4], [-27, 41], [-25.4, 32.4], [-20, 24.4]], [[0, 30], [-12, 32], [-25.4, 32.4]],
      // La otra orilla.
      [[45, -2], [48, 10], [46.4, 24], [47.6, 38]], [[-27, 41], [-38, 38], [-46, 30], [-46, 14], [-38, 0]],
    ],
  },
  bridges: [{ stream: 0, z: -26 }, { stream: 0, z: 4 }],
  pieces: [
    // --- La Gran Madriguera
    ["burrow", -9.4, 27.6, 4.4, 3, 2.4, { variant: 0 }], ["burrow", 9.4, 27.6, 4.4, 3, 2.4, { variant: 1 }], ["burrow", 18.6, 28, 4.8, 3, 2.7, { variant: 2 }], ["burrow", -17, 28, 4.4, 3, 2.4, { variant: 3 }],
    ["burrow", -17.4, 40, 5, 3.2, 2.9, { variant: 1 }], ["burrow", 14.4, 41, 5.4, 3.4, 3.1, { variant: 0 }],
    ["well", 3.4, 42.6, 1.4, 1.4, 2], ["mural", -3, 37.6, 3.6, 0.3, 1.9], ["picnic", -5.6, 42.4, 2.1, 1.5, 0.74], ["seat", 2.8, 38.4, 1.6, 0.6, 0.8], ["bunting", -1.4, 45.4, 7, 0.3, 2.8, { variant: 1 }],
    ["carrots", 21.6, 38.4, 5, 1.4, 0.4], ["carrots", 21.6, 41.4, 5, 1.4, 0.4], ["compost", 9, 36, 2.1, 1.1, 1.1], ["hive", -33, 46, 0.8, 0.7, 1.1], ["scarecrow", 25.2, 43.6, 0.7, 0.5, 1.8], ["quilt", -10.6, 45, 2.2, 2, 0.1],
    ["crate", -13, 35.6, 1, 0.9, 0.8, { fire: "A", name: "cajas de lechuga" }], ["panel", 5.2, 34.6, 1, 0.5, 1.6, { fire: "C", name: "tablero de la madriguera" }], ["haybale", -31.4, 36, 1.6, 1.4, 1.4, { fire: "A", name: "fardo de heno" }], ["dumpster", 27, 28.4, 2, 1.1, 1.15, { fire: "A", name: "contenedor de cartón" }],
    // --- El estero y su orilla
    ["fishing", 28.8, 41.6, 0.5, 1.2, 1.1, { rot: -Math.PI / 2 }], ["netpost", 41.6, 8.4, 1.4, 0.5, 1.2], ["blanket", 50, 18, 2.2, 1.9, 0.1, { variant: 1 }], ["birdhouse", 44, 14.6, 0.5, 0.5, 2.2], ["drums", 40, -8, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "bidones sin etiqueta" }], ["log", 49.6, 31, 2.2, 0.62, 0.5, { fire: "A", name: "tronco seco" }],
    ...[[30.4, 28.6], [44.8, 33], [44, 39.6], [42.6, 29.6], [30, 45.4]].map(([x, z], i): Outskirts["pieces"][number] => ["reeds", x, z, 1.4, 1.4, 1.5, { variant: i }]),
    // --- El Cerro Nuevo: se replanta por turnos
    ["greenhouse", -19, -36, 4.4, 2.8, 2.5, { variant: 1 }], ["greenhouse", -3, -35.6, 4.4, 2.8, 2.5, { variant: 0 }], ["birdhouse", 12, -34, 0.5, 0.5, 2.2], ["lookout", -48.6, -27, 1.8, 0.7, 0.9, { rot: Math.PI / 2 }], ["fishing", -40, -29.8, 0.5, 1.2, 1.1],
    ["log", 2.6, -39.6, 2.2, 0.62, 0.5, { fire: "A", name: "tronco quemado" }], ["log", -29, -38.6, 2.2, 0.62, 0.5, { variant: 1, fire: "A", name: "ramas secas" }], ["crate", -12, -38.4, 1, 0.9, 0.8, { fire: "A", name: "bandejas de vivero" }],
    ["windmill", 46, -34, 1, 1, 6.8, { variant: 0 }], ["windmill", 39.6, -37, 1, 1, 6.2, { variant: 2 }], ["solar", 50.4, -8, 2.8, 1.3, 1], ["solar", 50.4, -4.4, 2.8, 1.3, 1], ["panel", 49.6, 0, 1, 0.5, 1.6, { fire: "C", name: "inversor solar" }],
    // --- Poniente: frutales de la gente del laboratorio
    ...[[-50, 6], [-50.6, 14], [-41, 12], [-41.6, 21], [-36, 28.6]].map(([x, z], i): Outskirts["pieces"][number] => ["fruittree", x, z, 1, 1, 2.7, { variant: i % 4 }]), ["genset", -45, -4.4, 3.4, 1.5, 1.7, { fire: "B", name: "generador del pozo" }],
    lamp(-40, 24.4, 0), lamp(-27, 18.8, 1), lamp(-13, 24.4, 2), lamp(13, 24.4, 3), lamp(20, 18.8, 4),
  ],
  fires: [[-46, 45], [13, -41]],
  marks: [
    { name: "Laboratorio Nube Oscura", x: 0, z: -11 }, { name: "Plaza del Matraz", x: 0, z: 5 }, { name: "Gran Madriguera", x: -3, z: 41 }, { name: "Cerro Nuevo", x: -10, z: -36 },
    { name: "Estero Morado", x: 36, z: 8 }, { name: "Laguna Clara", x: 37, z: 35.6 }, { name: "Huerta de Pompón", x: 21.6, z: 40 }, { name: "Frutales", x: -46, z: 12 },
  ],
  grow: { tree: 150, rock: 34, undergrowth: 560, flower: 860 },
  folk: LAB_FOLK,
  care: [
    { id: "lb-estero", title: "Un estero transparente", scene: "El agua ya no cambia de color los martes.", giver: "Zarza", label: "Sacar envases del agua", name: "Sacar", work: 0.9, before: "trash", clears: true, token: "probeta", pay: 5,
      ask: "Quedan ocho envases de las «limpiezas» antiguas, atascados en la orilla. Con guantes y sin olerlos. ¿Me das una pata?",
      done: "Mira. Se ve el fondo. ¡Hay un camarón! Hola, camarón.",
      spots: [[30.4, -36], [36.6, -30], [28.8, -20], [37.4, -18.4], [29.4, -8.6], [38.4, 0], [31.6, 12.8], [38.6, 21.6]],
      lessons: ["Los envases de químicos nunca se reutilizan: ni para agua, ni para semillas.", "Pinturas, solventes y aceites van a un punto de acopio. El desagüe termina en el río.", "Si no sabes qué contiene, no lo toques: aléjate y avisa."] },
    { id: "lb-cerro", title: "El cerro que vuelve", scene: "Donde hubo una prueba, ahora hay sombra.", giver: "Doctora Eco", label: "Plantar un quillay", name: "Plantar", work: 1.7, before: "hole", after: "sprout", token: "probeta", pay: 5,
      ask: "Tengo siete quillayes listos y un cerro pelado. Tú pones las patas, yo las estadísticas. ¿Empezamos?",
      done: "Siete más. Cuatro mil siete. Dentro de veinte años, siéntate debajo de uno y acuérdate de hoy.",
      spots: [[-25, -35.4], [-10.4, -30.8], [-35, -22], [-22, -25], [10, -37], [22.6, -33], [-38.6, -14]],
      lessons: ["Después de un incendio, lo primero es sujetar el suelo: ramas atravesadas y paja.", "Las especies nativas guardan más agua y arden peor que un pinar seco.", "Una malla alrededor del árbol nuevo evita que se lo coma… bueno, alguien con orejas."] },
    { id: "lb-franja", title: "Diez pasos de tierra limpia", scene: "Alrededor de cada madriguera, una franja donde el fuego se aburre.", giver: "Nana Trébola", label: "Despejar pasto seco", name: "Despejar", work: 1.1, before: "brush", token: "probeta", pay: 5,
      ask: "El pasto se secó junto a las casas. Siete matas, criatura. Yo ya no me agacho: me agacho y me quedo. ¿Las quitas tú?",
      done: "Diez pasos justos. Los medí con pasos de abuela, que son más cortos y más sabios.",
      spots: [[-5.4, 26.2], [5.4, 26.2], [-13.2, 28.6], [23.8, 29.4], [-13, 42.4], [9.8, 44], [-22.6, 37.4]],
      lessons: ["Franja limpia alrededor de la casa: sin pasto seco, sin leña y sin hojas en el techo.", "El pasto se corta temprano y con humedad, nunca a mediodía: una chispa de la máquina basta.", "Canaletas limpias. Las pavesas vuelan y las hojas secas las están esperando."] },
    { id: "lb-aparatos", title: "Pruebas terminadas", scene: "Los aparatos viejos, desarmados. El experimento salió bien.", giver: "Brinco", label: "Recoger un prototipo", name: "Recoger", work: 0.9, before: "ewaste", token: "probeta", pay: 5,
      ask: "¡Encargo! Seis prototipos tirados por el campo. Uno tostaba pan a distancia. Al pan equivocado. ¿Los juntamos?",
      done: "¡Seis de seis! Mi récord y el tuyo. El de tostar se queda desenchufado. Para siempre.",
      spots: [[-33.4, 8], [-46.6, 8.6], [-31, 18.4], [44, -31], [50, -20], [-35, 33.4]],
      lessons: ["Un aparato sin sello de seguridad no se enchufa, por barato que sea.", "Pilas y baterías aparte: aplastadas, prenden solas.", "Si huele a quemado, se corta la corriente antes de mirar."] },
  ],
  secrets: [
    { id: "lb-piedras", who: "Zarza", x: 28.8, z: 41.6, game: "skip", label: "Lanzar piedras con Zarza", found: "¡Juego secreto! Zarza guarda las piedras más planas del estero.", hint: "la caña de la laguna" },
    { id: "lb-pajaros", who: "Doctora Eco", x: 12, z: -33, game: "birds", label: "Volar con los pájaros del cerro", found: "¡Juego secreto! Los pájaros volvieron antes que los árboles.", hint: "la casita del cerro" },
    { id: "lb-volantin", who: "Brinco", x: -10.6, z: 42.8, game: "kite", label: "Encumbrar volantines con Brinco", found: "¡Juego secreto! Brinco corre y el volantín hace el resto.", hint: "la colcha de la madriguera" },
  ],
  finale: { who: "Nana Trébola", hero: "nebula", scene: "Cuarenta conejos, tres salidas y ningún incendio.", text: "Siéntate en la alfombra, que esto se cuenta bajito. El estero corre claro. El cerro echa hojas. Las casas tienen su franja y los trastos raros ya no chispean. La doctora Nébula renunció a los sprays esta mañana. Dice que quiere apagar fuegos en vez de inventarlos. ¿Miramos juntos lo que hicimos?" },
}, "laboratorio");

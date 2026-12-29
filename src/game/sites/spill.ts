import * as THREE from "three";
import type { Builder } from "../render/builder";
import { createFauna, poseFauna, type FaunaId, type FaunaRig } from "../actors/chileFauna";
import type { CareBook, CareSet } from "./care";

/**
 * El derrame: cada tanto llueve fuerte en la cordillera y rebalsa un relave
 * mal cuidado. El río baja cobrizo; la Playa se cierra y en la Represa hacen
 * falta patas. Limpio arriba, el mar se aclara abajo. Pasa aunque se esté en
 * otro mapa, y si nadie va, tarda más pero también se limpia.
 */
export const SPILL_KEY = "raton-bombero:derrame:v1", SPILL_CARE_KEY = "raton-bombero:derrame-faena:v1";
/** Segundos de juego hasta el primero y entre uno y otro; y segundos de reloj que duran la mancha y la cura. */
export const SPILL = { first: 720, every: 1800, span: 900, heal: 120 } as const;
export type SpillPhase = "clear" | "spill" | "healing";
export interface SpillState { at: number; healed: number; played: number; count: number }
const FRESH: SpillState = { at: 0, healed: 0, played: 0, count: 0 };
export function phaseOf(s: SpillState, now: number): SpillPhase {
  if (!s.at || now < s.at) return "clear";
  const end = s.healed || s.at + SPILL.span * 1000;
  return now < end ? "spill" : now < end + SPILL.heal * 1000 ? "healing" : "clear";
}
export class SpillClock {
  state: SpillState = { ...FRESH };
  private unsaved = 0;
  constructor() {
    try {
      const raw = JSON.parse(localStorage.getItem(SPILL_KEY) ?? "{}") as Partial<Record<keyof SpillState, unknown>>;
      for (const key of ["at", "healed", "played", "count"] as const) if (typeof raw[key] === "number" && Number.isFinite(raw[key])) this.state[key] = raw[key];
    } catch { /* Sin guardado: el primero, a su hora. */ }
  }
  phase(now = Date.now()): SpillPhase { return phaseOf(this.state, now); }
  /** De 1 a 0 mientras el agua se aclara sola. */
  healing(now = Date.now()) { const end = this.state.healed || this.state.at + SPILL.span * 1000; return Math.max(0, 1 - (now - end) / (SPILL.heal * 1000)); }
  /** Suma tiempo de juego. Devuelve true cuando empieza uno nuevo. */
  tick(dt: number, calm: boolean, now = Date.now()): boolean {
    if (this.phase(now) !== "clear") return false;
    this.state.played += dt; this.unsaved += dt;
    if (calm && this.state.played >= (this.state.count ? SPILL.every : SPILL.first)) { this.start(now); return true; }
    if (this.unsaved > 15) this.store();
    return false;
  }
  start(now = Date.now()) { this.state = { at: now, healed: 0, played: 0, count: this.state.count + 1 }; this.store(); }
  heal(now = Date.now()) { if (this.phase(now) === "spill") { this.state.healed = now; this.store(); } }
  private store() { this.unsaved = 0; try { localStorage.setItem(SPILL_KEY, JSON.stringify(this.state)); } catch { /* Se queda en memoria. */ } }
}

export const SPILL_NEWS = "Llovió fuerte en la cordillera y rebalsó un relave de Nube Oscura. El río baja cobrizo: la Playa cierra y en la Represa piden patas.";
export const SPILL_ARRIVAL = {
  playa: "Playa cerrada por el derrame. No se toca el agua: solo se mira y se ayuda a los animales, con Petrela y Marejada.",
  represa: "El derrame llegó al lago. Nevada, Don Canelo y Tagüita organizan la limpieza. Guantes puestos.",
} as const;
export const SPILL_OVER = "¡Agua clara arriba! El río arrastra lo último y la Playa vuelve a abrir. Mañana se escribe otra carta a Nube Oscura.";
/** Quiénes se quedan en la playa cerrada. */
export const BEACH_CREW: readonly string[] = ["Timonel", "Marejada", "Petrela", "Espátula"];
/** Lo primero que cuentan cuando el río viene cobrizo. */
export const SPILL_LINES: Readonly<Record<string, readonly string[]>> = {
  "Timonel": ["Bus hay. Baño de mar, no. Hoy el agua viene con apellido de empresa.", "Traje veinte turistas y me los llevé de vuelta. Uno quería una foto con la mancha. Le di una con Petrela."],
  "Marejada": ["Bandera roja, y no por las olas. Nadie toca el agua hasta que Nevada diga.", "Un lobo marino en la arena no quiere un abrazo. Quiere treinta metros y silencio. Lo entiendo tanto."],
  "Petrela": ["Primero abrigo, después agua tibia, después paciencia. Un ave mojada y con frío no aguanta un baño.", "Se avisa a Sernapesca y se espera a quien sabe. Mientras tanto, manta, sombra y nada de selfis."],
  "Espátula": ["Guantes dobles. El primero es para la mancha; el segundo, para mis nervios.", "Hoy no llegó nadie a la playa. Bueno, llegó todo lo que botaron arriba."],
  "Cuesta": ["El camino está bien. El río, no. Trae botas.", "Los de la Nube pidieron un bus con vidrios oscuros. Les mandé uno con vidrios limpios, para que vieran."],
  "Don Canelo": ["Cerré la bocatoma. Prefiero regar mañana que regar esto.", "Mi abuelo regaba con esta agua y se la tomaba. A mí me toca filtrarla y explicarla."],
  "Aspa": ["La central paró: con barro no gira nada. Mis molinos ni se enteraron. El viento no se derrama.", "¿Ves? Por eso conviene tener más de una fuente de energía. Y ninguna con vertedero."],
  "Retoño": ["Las raíces atajan un poquito de barro. Los Ernestos están trabajando.", "¿El agua se va a poner bien? Nevada dice que sí. Nevada no dice mentiras, dice números."],
  "Nevada": ["Medí tres veces. Cobre, sulfato y muy poca vergüenza.", "Un relave es el barro que sobra de la mina. Se guarda en un tranque firme, lejos del río y con canales para la lluvia. Aquí fallaron los tres."],
  "Tagüita": ["Las taguas se subieron a los nidos flotantes. Menos mal que alguien los puso.", "Se limpia de afuera hacia adentro, para no pisar la mancha y repartirla."],
  "Señor Cuota": ["No es un derrame. Es agua con personalidad.", "La empresa lamenta que el río estuviera justo debajo.", "Mandamos una carta muy sentida. Le pusimos una flor. De plástico."],
};
/** Vuelve el agua: alivio, una frase por cabeza. */
export const HEALED_LINES: readonly string[] = ["¡Se ve el fondo! Hola, fondo.", "Huele a sal otra vez. Qué alivio.", "Volví. Con toalla, y con una carta para firmar."];

/** La faena de esos días. Los puntos son sitios de siempre, con otra cosa que hacer. */
export const SPILL_CARE: Readonly<Partial<Record<string, readonly CareSet[]>>> = {
  represa: [
    { id: "dr-llaves", title: "Cortar arriba", scene: "", giver: "Nevada", label: "Cerrar la llave del canal", name: "Cerrar", work: 1.6, before: "drip", token: "gota", pay: 4, clears: true,
      ask: "Primero se corta y después se limpia: si no, es barrer con la ventana abierta. Hay tres llaves en la orilla de arriba. Ciérralas y el barro se queda en su tranque.",
      done: "Tres llaves cerradas. Ya no baja más. Ahora lo que bajó.",
      spots: [[-12, -45], [-10.6, -57], [28.4, -49]],
      lessons: ["Primero se detiene la fuga; después se recoge. Al revés no se termina nunca.", "Canales de lluvia alrededor del tranque, revisados antes del invierno: con eso no habría pasado.", "Aunque el agua se vea clara, no se bebe hasta que la midan."] },
    { id: "dr-barreras", title: "Barreras en el río", scene: "", giver: "Don Canelo", label: "Poner una barrera flotante", name: "Poner", work: 1.4, before: "sludge", after: "boom", token: "gota", pay: 5, clears: true,
      ask: "Cinco barreras en la orilla del río, una detrás de otra, y el barro se va quedando. Guantes puestos y pies secos, que esto no es barro de jugar.",
      done: "Mira la última: pasa limpia. El río es porfiado, pero agradece.",
      spots: [[14.6, 0], [2.4, 7], [14, 22], [-2, 40], [3.6, 50]],
      lessons: ["Una barrera no limpia: detiene. Después alguien tiene que recoger, con guantes y en tambores cerrados.", "Varias barreras chicas atajan más que una grande.", "El cobre en el agua no se ve siempre, pero los peces sí lo notan."] },
    { id: "dr-orilla", title: "La orilla, de afuera hacia adentro", scene: "", giver: "Tagüita", label: "Recoger el lodo", name: "Recoger", work: 1.5, before: "sludge", token: "gota", pay: 5, clears: true,
      ask: "Quedaron cuatro charcos de lodo. Se recogen de afuera hacia adentro y en silencio: hay nidos ocupados y las mamás están nerviosas.",
      done: "Cuatro. Una tagua bajó a mirar y no gritó. Eso, en tagua, es un discurso.",
      spots: [[-9, -35.4], [27, -34.4], [-23, 11.4], [15, 50.4]],
      lessons: ["El lodo va en tambores con etiqueta, nunca a la basura común.", "Sin pisar la mancha: cada bota la lleva a un sitio nuevo.", "Al terminar, patas y botas lavadas lejos del río."] },
  ],
  playa: [
    { id: "dp-aves", title: "Manta, calor y paciencia", scene: "", giver: "Petrela", label: "Abrigar y llevar a la tina", name: "Rescatar", work: 2, before: "blanket", after: "tub", token: "perla", pay: 5,
      ask: "Hay cuatro animales manchados y con frío. Los envuelves con la manta, sin apretar, y a la tina de agua tibia. Yo sigo desde ahí. No les hables fuerte: hoy ya tuvieron bastante.",
      done: "Los cuatro, limpios y con sueño. Cuando el mar esté sano, vuelven a su casa. Tú también, anda a dormir.",
      spots: [[-26, -11.6], [-17.6, -11.6], [11.6, -11], [31, -8.4]],
      lessons: ["La mancha le quita el abrigo a las plumas: el ave muere de frío antes que de hambre.", "Nada de devolverlo al agua: volvería a la mancha.", "Con guantes y manta. Es por ti y es por el animal.", "Un animal varado se avisa a Sernapesca. En la costa, el 137 también ayuda."] },
    { id: "dp-lobos", title: "Treinta metros de cariño", scene: "", giver: "Marejada", label: "Marcar distancia y avisar", name: "Marcar", work: 1.6, before: "stakes", after: "cordon", token: "perla", pay: 4,
      ask: "Salieron tres animales a descansar en la arena. No están perdidos: están cansados. Rodéalos con la cinta y avisa. Acercarse los asusta, y asustados se tiran al agua sucia.",
      done: "Tres cordones bien puestos. A veces ayudar es quedarse lejos. Me costó años aprenderlo.",
      spots: [[-46, -9], [-2, -13.4], [24, -10.6]],
      lessons: ["Un lobo marino pesa como una moto y muerde como un perro grande. Se mira de lejos.", "Perros con correa: por ellos y por los lobos.", "No se le echa agua ni comida. Se avisa y se espera."] },
  ],
};
/** Cuánto queda por limpiar arriba, de 1 a 0. Es lo que tiñe el río y el mar. */
export function stainOf(book: Pick<CareBook, "count">): number {
  const sets = SPILL_CARE.represa!, all = sets.reduce((n, s) => n + s.spots.length, 0);
  return 1 - sets.reduce((n, s) => n + book.count(s), 0) / all;
}

/** Los animales varados: tiritan con su mancha y, ya en la tina, chapotean. */
const PATIENTS: ReadonlyArray<readonly [set: string, i: number, FaunaId]> = [
  ["dp-aves", 0, "pinguino"], ["dp-aves", 1, "chungungo"], ["dp-aves", 2, "pinguino"], ["dp-aves", 3, "cisne"], ["dp-lobos", 0, "lobo"], ["dp-lobos", 1, "lobo"], ["dp-lobos", 2, "lobo"],
];
export interface PatientHost { group: THREE.Group; builder: Builder; mobile: boolean; player: { x: number; z: number }; book: CareBook; bubble: (x: number, y: number, z: number) => void }
export class Patients {
  private list: Array<{ rig: FaunaRig; set: CareSet; i: number; x: number; z: number; stains: THREE.Mesh[]; clean: boolean; turn: number }> = [];
  private stain = new THREE.MeshLambertMaterial({ color: "#8a4f2c" });
  private blob = new THREE.SphereGeometry(0.5, 14, 10);
  constructor(private host: PatientHost) {
    for (const [id, i, kind] of PATIENTS) {
      const set = SPILL_CARE.playa!.find((s) => s.id === id)!, [x, z] = set.spots[i], rig = createFauna(kind, host.mobile);
      const box = new THREE.Box3().setFromObject(rig.root), size = box.getSize(new THREE.Vector3());
      const stains = Array.from({ length: 4 }, (_, k) => {
        const m = new THREE.Mesh(this.blob, this.stain);
        m.position.set((k % 2 ? 0.2 : -0.18) * size.x, size.y * (0.34 + k * 0.1), (k - 1.5) * size.z * 0.16);
        const r = Math.min(size.x, size.y, size.z);
        m.scale.set(Math.min(size.x * 0.6, r * 0.8), r * 0.3, Math.min(size.z * 0.22, r * 0.55));
        rig.root.add(m);
        return m;
      });
      rig.root.userData.dynamic = true;
      host.group.add(rig.root);
      this.list.push({ rig, set, i, x, z, stains, clean: false, turn: i * 1.7 + (id === "dp-lobos" ? 0.6 : 2.6) });
    }
  }
  update(t: number) {
    const { player, book } = this.host;
    for (const p of this.list) {
      p.clean = book.has(p.set, p.i);
      const tub = p.set.id === "dp-aves" && p.clean, far = Math.hypot(player.x - p.x, player.z - p.z);
      for (const m of p.stains) m.visible = !tub;
      const shiver = p.clean ? 0 : Math.sin(t * 34 + p.turn) * 0.012;
      p.rig.root.position.set(p.x + shiver, tub ? 0.2 + Math.abs(Math.sin(t * 2.2 + p.turn)) * 0.05 : 0, p.z);
      p.rig.root.rotation.y = p.turn + (tub ? Math.sin(t * 0.7 + p.turn) * 0.5 : 0);
      poseFauna(p.rig, t * (p.clean ? 1 : 0.4) + p.turn, 0, p.clean ? 0 : 0.7, far < 5 ? Math.sin(t * 0.8) * 0.35 : 0);
      if (tub && Math.random() < 0.05) this.host.bubble(p.x, 0.5, p.z);
    }
  }
  dispose() { for (const { rig } of this.list) { rig.root.removeFromParent(); rig.dispose(); } this.list = []; this.stain.dispose(); this.blob.dispose(); }
}

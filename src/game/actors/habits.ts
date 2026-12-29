import { easeOutBack } from "../render/juice";
import type { RabbitRig } from "./npc";
import { KITCHEN_FRIENDS, KITCHEN_HABITS, KITCHEN_HAUNTS } from "../sites/kitchenOutskirts";
import { RESERVE_FRIENDS, RESERVE_HABITS, RESERVE_HAUNTS } from "../sites/reserveCast";
import { DAM_FRIENDS, DAM_HABITS, DAM_HAUNTS } from "../sites/damCast";
import { BEACH_FRIENDS, BEACH_HABITS, BEACH_HAUNTS } from "../sites/beachCast";
import { LAB_FRIENDS, LAB_HABITS, LAB_HAUNTS } from "../sites/labCast";
import { DOWNTOWN_FRIENDS, DOWNTOWN_HABITS, DOWNTOWN_HAUNTS } from "../sites/downtownCast";
import { SERVER_FRIENDS, SERVER_HABITS, SERVER_HAUNTS } from "../sites/serverOutskirts";
import { FOUNDRY_FRIENDS, FOUNDRY_HABITS, FOUNDRY_HAUNTS } from "../sites/foundryOutskirts";
import { PASSER_HABITS } from "../sites/lessons";
import { CORNER_FRIENDS, CORNER_HABITS } from "../sites/corners";
import { VILLAGE_FRIENDS, VILLAGE_HABITS, VILLAGE_HAUNTS } from "../sites/gasOutskirts";

/**
 * Lo que cada quien hace cuando nadie le habla: gestos propios, manías,
 * recados y amistades. Aquí se decide y se posa; el motor mueve y pinta.
 */
export type Gesture =
  | "wave" | "stretch" | "yawn" | "scratch" | "sniff" | "lookout" | "laugh" | "nod" | "read" | "sketch" | "taste" | "drum"
  | "nap" | "hop" | "shy" | "write" | "salute" | "dust" | "count" | "warm" | "photo" | "sing" | "think" | "dance" | "listen" | "chat";

const SPAN: Record<Gesture, number> = {
  wave: 1.8, stretch: 2.6, yawn: 2.4, scratch: 1.8, sniff: 2.6, lookout: 3.4, laugh: 1.9, nod: 1.4, read: 5.5, sketch: 5, taste: 2.6, drum: 3.8,
  nap: 7, hop: 1.2, shy: 2.4, write: 4, salute: 1.6, dust: 2.2, count: 3.2, warm: 3, photo: 2.6, sing: 4, think: 3.4, dance: 4, listen: 3.4, chat: 3.2,
};
/** Gestos que piden quedarse en el sitio. Los demás también se hacen andando. */
const MOBILE: ReadonlySet<Gesture> = new Set(["nod", "scratch", "salute"]);

/** Cada costumbre: el gesto y lo que se le escapa en voz baja al hacerlo. */
type Custom = [Gesture, ...string[]];
export const HABITS: Record<string, Custom[]> = {
  ...(PASSER_HABITS as unknown as Record<string, Custom[]>),
  ...(CORNER_HABITS as unknown as Record<string, Custom[]>),
  ...(BEACH_HABITS as unknown as Record<string, Custom[]>), ...(DAM_HABITS as unknown as Record<string, Custom[]>), ...(RESERVE_HABITS as unknown as Record<string, Custom[]>),
  ...(LAB_HABITS as unknown as Record<string, Custom[]>),
  ...(DOWNTOWN_HABITS as unknown as Record<string, Custom[]>),
  ...(SERVER_HABITS as unknown as Record<string, Custom[]>),
  ...(FOUNDRY_HABITS as unknown as Record<string, Custom[]>),
  ...(KITCHEN_HABITS as unknown as Record<string, Custom[]>),
  ...(VILLAGE_HABITS as unknown as Record<string, Custom[]>),
  // Campamento
  "Miga": [["taste", "Le falta sal. Siempre le falta sal.", "Mmm… un poquito más de tomillo."], ["dust", "Harina hasta en las orejas."], ["sing", "♪ Remueve, remueve… ♪"]],
  "Tomás": [["read", "Una página más. Solo una.", "¡Lo sabía! Fue el hermano."], ["think", "¿Y si el narrador miente?"], ["scratch"]],
  "Nube": [["sketch", "Hoy el pino está de otro humor.", "Un azul más… no, ese no."], ["lookout", "Quieto, nube. No te muevas."], ["think"]],
  "Pipo": [["laugh", "Ja, ja… Ay, qué bueno. Luego lo cuento.", "Tienen que oír este."], ["hop", "¡Hop!"], ["wave", "¡Eh! ¡Mira, sin manos!"]],
  "Maní": [["yawn", "Aaah… ¿ya es la siesta?"], ["nap", "Zzz…", "Zzz… cinco minutos, mamá…"], ["stretch", "Crac. Mejor."]],
  "Lola": [["sniff", "¡Un caracol! Hola, precioso.", "Huellas frescas. Pequeñitas."], ["listen", "Shhh… un carpintero.", "Eso es un chucao. O Pipo."], ["write", "Escarabajo verde, 10:20. Muy digno."]],
  "Bruno": [["shy", "Ay. Me ha mirado."], ["listen", "Qué bien suena el río."], ["sing", "♪ … ♪"], ["warm"]],
  "Ceniza": [["drum", "Toc, toc-toc. Ahí está.", "Escucha: eso es un tres por cuatro."], ["dance"], ["nod"]],
  "Pepa": [["taste", "¡Quién ha tocado mi sal!", "Ahora sí. Que venga Miga y aprenda."], ["dust"], ["count", "Zanahorias… doce. Faltan dos. Pipo…"]],
  "Tino": [["read", "Mur-mu-llo. Murmullo.", "Me lo sé: «crepúsculo»."], ["think", "¿Cómo se dice cuando algo es bonito y da pena?"], ["salute"]],
  "Rita": [["sketch", "Con los dedos sale mejor.", "Más naranja. Siempre más naranja."], ["dance", "♪ Un, dos, tres… ♪"], ["laugh"]],
  "Boni": [["laugh", "Ja, ja, espera, que empiezo otra vez…"], ["hop", "¡Once pasos! ¿Lo has visto?"], ["dance"]],
  "Trufa": [["yawn", "He dormido diez horas. Pocas."], ["nap", "Zzz…"], ["stretch"], ["warm"]],
  "Chispa": [["lookout", "Desde aquí se ve la cresta. Un día.", "Viento del oeste. Buena tarde para andar."], ["stretch", "Gemelos, listos."], ["hop"]],
  "Bruma": [["shy", "Hola… no, nada."], ["listen", "La niebla suena a algodón."], ["sniff", "Huele a lluvia de mañana."]],
  "Coco": [["drum", "Pum, pum… así bailaba mi abuela."], ["sing", "♪ La, la… uy, casi. ♪"], ["dance"]],
  // Centro
  "Conejo Bombero": [["dust", "Una brasa en la manga. Costumbre."], ["lookout", "Ni una columna de humo. Así me gusta."], ["count", "Aguja, seguro, manguera. Bien."], ["stretch"]],
  "Caléndula": [["count", "Vendas, suero… ¿y mi zanahoria?"], ["sing", "♪ Mmm-mmm… ♪"], ["wave"], ["warm"]],
  "Conejo Instructor": [["write", "Simulacro sesenta y tres… silbato nuevo."], ["think", "¿Y si lo explico con zanahorias?"], ["salute"], ["dance", "Uno, dos, tango. Nadie mira."]],
  "Conejito Campista": [["hop", "¡Mira cuánto salto!", "¡El suelo es lava!"], ["laugh"], ["sniff", "¡Una hormiga con mochila!"], ["dance"]],
  "Conejita Campista": [["hop", "¡Te gano hasta el tronco!"], ["dance", "Soy la reina del bosque. He dicho."], ["wave"], ["count", "Uno, dos, cinco… ¡diez!"]],
  "Nickolai": [["lookout", "Mmm. Demasiado tranquilo.", "Ese humo es del asador. Creo."], ["scratch"], ["yawn", "No estoy cansado. Estoy ahorrando."], ["stretch"], ["sniff", "Huele a queso. ¿Quién tiene queso?"]],
  "Anya": [["write", "Leña, té, y hablar con Olmo del relevo."], ["think", "Algo se me olvida. ¿Qué era?"], ["warm", "Qué bien se está junto al fuego."], ["lookout", "Otra vez margaritas en la ventana…"]],
  "Olmo": [["lookout", "Todo en calma. La casona, también.", "Ha encendido la lámpara. Digo… viento flojo."], ["write", "Parte de las cinco: sigue siendo guapísima. Tachado."], ["shy"]],
  "Sabina": [["lookout", "Torre sur, ¿otra vez mirando a la casona?"], ["write", "Nube pequeña… el río sigue abajo…"], ["laugh"]],
  // Afueras
  "Parra": [["sniff", "Le falta una semana. O dos soles buenos."], ["count", "Hilera uno, hilera dos…"], ["dust"], ["sing", "♪ Uva va, uva viene… ♪"]],
  "Corcho": [["listen", "Esta ya casi está."], ["dust", "Polvo bueno. Este se queda."], ["nod"]],
  "Cazuela": [["taste", "Le falta amor. Y mostaza."], ["count", "Cuarenta y ocho, cuarenta y nueve… Garbanzo, deja eso."], ["lookout", "¡Los codos fuera de la mesa!"], ["dust"]],
  "Terrón": [["stretch", "Ay, los riñones de la huerta."], ["sniff", "Tierra húmeda. Buena señal."], ["lookout", "Buenas, Eustaquio."], ["scratch"]],
  "Membrillo": [["lookout", "Ese quiere agua. Se le nota en las hojas."], ["sniff"], ["listen", "Está creciendo. Si callas, se oye."], ["count", "Uno, dos… ¿quién se ha llevado las ciruelas?"]],
  "Pecas": [["think", "Un poquito más arriba…"]], "Botón": [["listen", "¿Ha hecho «toc»?"]],
  "Garbanzo": [["laugh"], ["think", "¿Y si junto dos en uno?"], ["stretch", "Hago hueco."]],
  "Lila": [["count", "Una miga, dos migas…"], ["hop"], ["laugh"]],
  "Trébol": [["hop", "¡No me pillas!"], ["laugh"]], "Rayo": [["hop", "¡Te pillé!"], ["wave", "¡Aquí! ¡Más rápido!"], ["dance"]],
  // Edificio
  "Abril": [["nod", "Sí, sí, le paso."], ["sing", "♪ No cuelgue, por favor… ♪"], ["wave"]],
  "Nico": [["think", "¿Y por qué funciona? Eso es lo raro."], ["stretch"], ["scratch", "Era una coma. Siempre es una coma."]],
  "Olga": [["count", "Seis, siete, ocho. Correcto."], ["write", "Ingresos: un susto. Gastos: un susto."], ["nod"]],
  "Teo": [["sketch", "Esa sombra… quieta, sombra."], ["think", "¿Y si fuera turquesa?"], ["photo"]],
  "Vera": [["write", "Felicitar a todos. Dos veces a Santi."], ["lookout"], ["nod"]],
  "Santi": [["scratch", "¿Dónde he dejado la corbata? Ah."], ["sing", "♪ Y el estribillo dice… ♪"], ["yawn"]],
  "Carmela": [["taste", "Este café resucita a un pisapapeles."], ["dust"], ["laugh"]],
  "Lupe": [["sniff", "Hueles a sed, Don Cítrico."], ["listen", "Sí, cariño, ya te riego."], ["dust"]],
  "Ramón": [["listen", "¿Oyes? Ese zumbido. Ahí está."], ["dust"], ["stretch", "Ay, la rodilla. Va a llover."]],
  "Iris": [["count", "Cuarenta y una, cuarenta y dos baldosas…"], ["write", "Hoy, algo bueno: seguimos todos."], ["think"]],
  "Félix": [["sing", "♪ ¡Sooool, la, siiii! ♪"], ["listen", "Qué eco. Qué maravilla de eco."], ["dance"]],
  "Mora": [["read", "Shhh. Está a punto de pasar."], ["dust", "Polvo, no. Memoria."], ["think"]],
  "Gael": [["hop"], ["stretch", "Calentando, que hay reparto."], ["lookout", "¿Por dónde se atajará?"]],
  "Dora": [["think", "Eso pide un dobladillo."], ["dust", "Un hilito. Ya está."], ["count", "Dos botones, tres, y uno de sorpresa."]],
  "Hugo": [["yawn", "Buenos… ¿días?"], ["nap", "Zzz… no, no, si estoy de guardia…"], ["stretch"]],
  "Pía": [["photo", "Clic. Esa luz no vuelve.", "No te muevas. Perfecto."], ["lookout"], ["laugh"]],
  "Alba": [["photo", "Clic… casi.", "Shhh. Se está peinando las plumas."], ["listen", "Ese es un rayadito."], ["lookout"], ["write", "Zorzal, 10:42. Con prisa."]],
  "Fermín": [["photo", "Sonríe, seta. Perfecta."], ["sniff", "Huele a bosque mojado. O sea, a gloria."], ["dust", "Barro en las rodillas. Buen día."], ["think"]],
  "Luz": [["lookout", "Diez minutos más y la luz será esa."], ["photo", "Ahora. Ahora no. Ahora."], ["think", "¿Y si hoy solo miro?"], ["stretch"]],
  "Nilo": [["photo", "¡Clic! Ay, el dedo.", "¡Clic, clic, clic!"], ["hop", "¡Se ha movido la hoja!"], ["count", "Hormiga una, hormiga dos…"], ["laugh"]],
  "Risco": [["stretch", "Otra cumbre. Mañana. U hoy."], ["lookout", "Desde aquí no se ve el final."], ["listen"], ["nod"]],
  "Brinca": [["hop", "¡Qué suelo tan blandito!"], ["sniff", "Huele a muy antiguo."], ["lookout"], ["laugh"]],
  "Presa": [["write", "Hoja en espiral. No sale en ningún libro."], ["sniff"], ["count", "Mil ciento uno, mil ciento dos…"], ["think", "¿Y si esta semilla es de mañana?"]],
  "Dique": [["count", "Este reloj dice las tres. Y este, abril."], ["write", "«Qué raro.» Subrayado."], ["think"], ["scratch"]],
  "Canelo": [["photo", "¡Clic! ¿Has visto qué rayo?"], ["hop"], ["lookout", "Arriba, arriba del todo."], ["dance"]],
  "Moka": [["photo", "Esta es para quien no puede venir."], ["shy"], ["lookout"], ["listen", "Escucha qué callado está todo."]],
};
const ANYONE: Custom[] = [["stretch"], ["scratch"], ["lookout"], ["yawn"], ["think"]];

/** Adónde les gusta ir a cada rato, por si hay alguno cerca. */
export const HAUNTS: Record<string, string[]> = {
  ...VILLAGE_HAUNTS, ...KITCHEN_HAUNTS, ...SERVER_HAUNTS, ...FOUNDRY_HAUNTS, ...LAB_HAUNTS, ...BEACH_HAUNTS, ...DAM_HAUNTS, ...RESERVE_HAUNTS, ...DOWNTOWN_HAUNTS,
  "Miga": ["grill", "picnic"], "Pepa": ["grill", "campfire"], "Tomás": ["log", "picnic"], "Tino": ["log", "tree"], "Nube": ["bridge", "flower"], "Rita": ["canoe", "flower"],
  "Pipo": ["target", "ball"], "Boni": ["ball", "picnic"], "Maní": ["log", "tent"], "Trufa": ["tent", "log"], "Lola": ["flower", "rock"], "Chispa": ["bridge", "tower"],
  "Bruno": ["fishing", "canoe"], "Bruma": ["fishing", "rock"], "Ceniza": ["log", "campfire"], "Coco": ["log", "stump"],
};
/** Amistades, y lo que se dicen al encontrarse: primero quien llega. */
export const FRIENDS: Array<[string, string, string, string]> = [
  ...VILLAGE_FRIENDS, ...CORNER_FRIENDS, ...KITCHEN_FRIENDS, ...SERVER_FRIENDS, ...FOUNDRY_FRIENDS, ...LAB_FRIENDS, ...BEACH_FRIENDS, ...DAM_FRIENDS, ...RESERVE_FRIENDS, ...DOWNTOWN_FRIENDS,
  ["Miga", "Pepa", "¿Has tocado mi sal?", "¿Tu sal? ¡Mi sal!"], ["Pepa", "Miga", "Prueba esto y calla.", "Mmm… no pienso decir nada."],
  ["Pipo", "Boni", "¿Te sabes el del extintor?", "¡Ja, ja! ¡Que no me lo cuentes!"], ["Boni", "Pipo", "Toc, toc.", "¿Quién es? No, espera, que me río."],
  ["Maní", "Trufa", "¿Siesta?", "Siesta."], ["Trufa", "Maní", "He soñado que dormía.", "Qué envidia."],
  ["Tomás", "Tino", "¿Por qué página vas?", "Por la que tiene un dibujo."], ["Tino", "Tomás", "¿Qué significa «efímero»?", "Lo que dura mi merienda."],
  ["Nube", "Rita", "¿Eso es verde?", "Es verde contento."], ["Rita", "Nube", "Te cambio un amarillo por un azul.", "Trato. Pero el azul pequeño."],
  ["Lola", "Chispa", "He visto un zorzal.", "¿Por qué sendero?"], ["Chispa", "Lola", "¿Vamos a la cresta?", "Si paramos en cada bicho, sí."],
  ["Bruno", "Bruma", "Hola.", "Hola. Qué bien, ¿no?"], ["Bruma", "Bruno", "¿Nos quedamos callados un rato?", "Por favor."],
  ["Ceniza", "Coco", "Dame un ritmo.", "¡Pum, pum, pa!"], ["Coco", "Ceniza", "¿Hacemos una banda?", "Tres baterías otra vez, no."],
];
export const SMALL_TALK: Array<[string, string]> = [
  ["¿Has merendado?", "Dos veces. ¿Por?"], ["Qué tarde tan buena.", "Se oye hasta el río."], ["¿Viste a la vizcacha del casco?", "¡Sí! Tiene las orejas más largas de lo que pensaba."],
  ["Anoche oí a los grillos.", "Yo oí a Maní."], ["Tienes una hoja en la oreja.", "Es a propósito."], ["¿Revisaste tu fogata?", "Fría como una piedra."],
];
const HELLO = ["¡Hola!", "¡Ey, buenas!", "¡Mira quién viene!", "¡Hola, hola!"];
const AGAIN = ["¡Otra vez por aquí!", "¿Me echabas de menos?", "Ya te guardaba sitio.", "¡Qué bien, has vuelto!", "¡Cuánto tiempo! Tres minutos."];
const QUIET_HELLO = ["Ah… hola.", "Hola. Bajito.", "Eres tú. Menos mal."];
const SHY = new Set(["Bruno", "Bruma", "Olmo"]);

const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
export const plainName = (name: string) => (HABITS[name] ? name : name.replace(/^Conej[oa] /, ""));

/** Costumbres de un personaje: qué hace ahora y cuánto falta para lo siguiente. */
export class Habit {
  gesture: Gesture | null = null;
  time = 0;
  /** Veces que ha visto llegar al jugador. */
  meets = 0;
  private wait: number;
  private away = 99;
  private last = -1;
  private readonly customs: Custom[];
  private readonly shy: boolean;

  constructor(readonly name: string) {
    this.customs = HABITS[name] ?? ANYONE;
    this.shy = SHY.has(name);
    this.wait = 1 + Math.random() * 7;
  }

  /** Quieto porque el gesto lo pide. */
  get still() { return this.working || this.gesture !== null && !MOBILE.has(this.gesture); }
  /** Está con su faena: saluda si llegas, pero no empieza otra cosa. */
  working = false;

  play(gesture: Gesture) {
    this.gesture = gesture;
    this.time = 0;
  }

  stop() {
    this.gesture = null;
    this.wait = Math.max(this.wait, 1.5);
  }

  /** Avanza y devuelve lo que se le escapa en voz alta, si toca. */
  update(dt: number, distance: number, free: boolean): string | null {
    if (this.gesture) {
      this.time += dt;
      if (this.time >= SPAN[this.gesture]) { this.gesture = null; this.wait = 3.5 + Math.random() * 7; }
    }
    // Se acuerda de quien pasa: saluda al verlo llegar, no a cada paso.
    if (distance > 7) this.away += dt;
    if (!free) return null;
    if (distance < 3.6 && this.away > 10) {
      this.away = 0;
      this.meets++;
      this.play(this.shy ? "shy" : "wave");
      return pick(this.shy ? QUIET_HELLO : this.meets === 1 ? HELLO : AGAIN);
    }
    if (this.working || this.gesture || (this.wait -= dt) > 0) return null;
    let i = Math.floor(Math.random() * this.customs.length);
    if (i === this.last) i = (i + 1) % this.customs.length;
    this.last = i;
    const [gesture, ...lines] = this.customs[i];
    this.play(gesture);
    return lines.length ? pick(lines) : null;
  }

  /** Posa el gesto encima de la animación normal, entrando y saliendo con suavidad. */
  pose(rig: RabbitRig, t: number) {
    const { gesture } = this;
    if (!gesture) return;
    const span = SPAN[gesture];
    // Llega pasándose un poco y se va sin prisa.
    const out = Math.min(1, Math.max(0, span - this.time) / 0.42);
    const k = Math.min(easeOutBack(this.time / 0.4, 1.2), out * out * (3 - 2 * out)) * (1 - Math.min(1, rig.gait * (MOBILE.has(gesture) ? 0 : 1.6)));
    if (k <= 0) return;
    const p = this.time / span;
    const s = Math.sin;
    // [x, z] de cada brazo; cabeza [x, y, z]; cuerpo [x, y, z] y altura.
    let L: [number, number] | null = null;
    let R: [number, number] | null = null;
    let head: [number, number, number] = [0, 0, 0];
    let body: [number, number, number] = [0, 0, 0];
    let up = 0;
    let lids = 1;
    switch (gesture) {
      case "wave": R = [-2.7, 0.35 + s(t * 11) * 0.38]; head = [-0.05, 0, 0.12]; body = [0, 0, s(t * 5.5) * 0.04]; break;
      case "stretch": { const e = s(Math.min(1, p * 1.3) * Math.PI); L = [-2.95 * e, -0.25]; R = [-2.95 * e, 0.25]; head = [-0.35 * e, 0, 0]; body = [-0.12 * e, 0, s(t * 2) * 0.05]; up = 0.03 * e; lids = 1 - e * 0.85; break; }
      case "yawn": R = [-2.05, -0.5]; head = [-0.28 * s(p * Math.PI), 0, 0.08]; lids = 0.15; break;
      case "scratch": R = [-2.5 + s(t * 22) * 0.1, 0.55]; head = [0.05, 0, 0.2]; break;
      case "sniff": head = [0.42 + s(t * 14) * 0.03, 0, 0]; body = [0.38, 0, 0]; L = [-0.5, -0.2]; R = [-0.5, 0.2]; up = -0.03; break;
      case "lookout": R = [-2.35, -0.35]; head = [-0.06, s(t * 1.3) * 0.65, 0]; body = [0.05, s(t * 1.3) * 0.2, 0]; up = 0.015; break;
      case "laugh": L = [-0.95, 0.55]; R = [-0.95, -0.55]; head = [-0.2 + s(t * 17) * 0.05, 0, s(t * 8) * 0.06]; body = [-0.1 + s(t * 17) * 0.035, 0, 0]; up = Math.abs(s(t * 17)) * 0.018; lids = 0.3; break;
      case "nod": head = [Math.max(0, s(t * 8)) * 0.24, 0, 0]; break;
      case "read": L = [-1.25, 0.38]; R = [-1.25 - (p % 0.34 < 0.05 ? 0.4 : 0), -0.38]; head = [0.32, s(t * 0.9) * 0.14, 0]; break;
      case "sketch": L = [-1.15, 0.2]; R = [-1.35 + s(t * 7) * 0.14, -0.1 + s(t * 4.3) * 0.18]; head = [s(t * 1.1) > 0.3 ? -0.1 : 0.25, 0, 0.1]; break;
      case "taste": R = [p < 0.45 ? -1.1 + s(t * 8) * 0.12 : -1.95, -0.35]; head = [p < 0.45 ? 0.25 : -0.12, 0, p > 0.6 ? s(t * 6) * 0.1 : 0]; lids = p > 0.6 ? 0.25 : 1; break;
      case "drum": L = [-1.1 + Math.max(0, s(t * 11)) * 0.45, 0.1]; R = [-1.1 + Math.max(0, -s(t * 11)) * 0.45, -0.1]; head = [Math.abs(s(t * 5.5)) * 0.16, 0, 0]; up = Math.abs(s(t * 5.5)) * 0.015; break;
      case "nap": head = [0.42 + s(t * 1.5) * 0.05, 0, 0.16]; body = [0.1, 0, s(t * 0.9) * 0.05]; L = [-0.35, 0.15]; R = [-0.35, -0.15]; lids = 0.07; up = -0.025; break;
      case "hop": up = Math.abs(s(p * Math.PI * 3)) * 0.2; L = [-2, -0.5]; R = [-2, 0.5]; break;
      case "shy": L = [-1.75, 0.45]; R = [-1.75, -0.45]; head = [0.24, 0.4, 0]; body = [0.05, 0.25, s(t * 3) * 0.04]; lids = 0.6; break;
      case "write": L = [-1.2, 0.35]; R = [-1.3 + s(t * 13) * 0.05, -0.2 + s(t * 2.4) * 0.12]; head = [0.28, -0.08, 0]; break;
      case "salute": R = [-2.35, -0.15]; head = [-0.08, 0, 0]; up = 0.012; break;
      case "dust": L = [-0.7 + s(t * 15) * 0.22, 0.3]; R = [-0.7 - s(t * 15) * 0.22, -0.3]; head = [0.3, 0, 0]; break;
      case "count": R = [-1.55 + s(t * 6) * 0.13, 0.05]; head = [0.05, s(t * 1.7) * 0.4, 0]; break;
      case "warm": L = [-1.25 + s(t * 12) * 0.07, 0.42]; R = [-1.25 - s(t * 12) * 0.07, -0.42]; head = [0.1, 0, 0]; body = [0, 0, s(t * 9) * 0.015]; break;
      case "photo": L = [-1.85, 0.4]; R = [-1.85, -0.4]; head = [0.06, 0, s(t) * 0.1]; body = [0.12, s(t * 0.9) * 0.15, 0]; break;
      case "sing": L = [-0.9 + s(t * 2.4) * 0.25, -0.5]; R = [-0.9 - s(t * 2.4) * 0.25, 0.5]; head = [-0.22, s(t * 1.2) * 0.2, 0]; lids = 0.3; break;
      case "think": R = [-1.95, -0.32]; L = [-0.8, 0.5]; head = [-0.14, 0.22, 0.12]; break;
      case "dance": L = [-1.7 + s(t * 6) * 0.6, -0.5]; R = [-1.7 - s(t * 6) * 0.6, 0.5]; body = [0, s(t * 3) * 0.45, s(t * 6) * 0.09]; up = Math.abs(s(t * 6)) * 0.055; break;
      case "listen": R = [-2.4, 0.3]; head = [0, 0.35, 0.24]; body = [0.05, 0.1, 0.06]; lids = 0.55; break;
      case "chat": R = [-1.15 + s(t * 3.6) * 0.32, 0.25]; head = [s(t * 5) * 0.08, 0, s(t * 2.2) * 0.07]; break;
    }
    const mix = (from: number, to: number) => from + (to - from) * k;
    if (L) rig.armL.rotation.set(mix(rig.armL.rotation.x, L[0]), 0, mix(rig.armL.rotation.z, L[1]));
    // Quien lleva algo en la pata no lo suelta: solo mueve la libre.
    if (R && rig.holding !== "both") rig.armR.rotation.set(mix(rig.armR.rotation.x, R[0]), 0, mix(rig.armR.rotation.z, R[1]));
    rig.head.rotation.x += head[0] * k;
    rig.head.rotation.y = mix(rig.head.rotation.y, head[1]);
    rig.head.rotation.z += head[2] * k;
    rig.body.rotation.x += body[0] * k;
    rig.body.rotation.y += body[1] * k;
    rig.body.rotation.z += body[2] * k;
    rig.body.position.y += up * k;
    if (up > 0.05) for (const foot of [rig.footL, rig.footR]) foot.position.y += up * k * 0.85;
    if (lids < 1) rig.eyes.scale.y = Math.min(rig.eyes.scale.y, mix(1, lids));
  }
}

/** Un recado: ir a un sitio o a ver a alguien, quedarse un rato y volver. */
export interface Errand {
  path: Array<{ x: number; z: number }>;
  cursor: number;
  look: { x: number; z: number };
  stage: "go" | "stay" | "back";
  left: number;
  friend: string | null;
}

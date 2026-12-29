import { FIRE_COVERS, type ExtinguisherType, type FireType } from "./extinguishers";

/**
 * El ayudante: mira cómo va la partida y, si alguien se atasca o está a punto de
 * equivocarse, dice la pista justa. Cada una sale pocas veces en la vida: quien
 * ya lo sabe no la necesita. No decide nada del juego.
 */
export type TipId = "move" | "mismatch" | "close" | "far" | "tap" | "lost" | "calm" | "rooms" | "wave" | "ride";
export const COACH_KEY = "raton-bombero:ayudante:v1";
/** Segundos que debe durar el atasco, y veces que se explica en total. */
export const TIPS: Record<TipId, { after: number; most: number }> = {
  move: { after: 9, most: 2 }, mismatch: { after: 1.2, most: 5 }, close: { after: 0.9, most: 4 }, far: { after: 1.6, most: 3 }, tap: { after: 0, most: 2 },
  lost: { after: 28, most: 4 }, calm: { after: 2.5, most: 2 }, rooms: { after: 0.5, most: 3 }, wave: { after: 1.5, most: 1 }, ride: { after: 1.5, most: 1 },
};
/** Descanso entre pistas, para no agobiar, y veces de la misma en una partida. */
export const REST = 8, PER_RUN = 2;
const FIRE_WORDS: Record<FireType, string> = { A: "sólidos", B: "líquidos inflamables", C: "aparatos eléctricos", D: "metales", K: "aceite de cocina" };
const either = (list: readonly string[]) => list.length > 1 ? `${list.slice(0, -1).join(", ")} o ${list[list.length - 1]}` : list[0];
/** «ABC o BC»: lo que apaga esa clase, sin contar el especial. */
export const serves = (fire: FireType) => either(FIRE_COVERS[fire].filter((t) => t !== "X"));

/** Cómo se llama cada botón según con qué se juegue. */
export interface Keys { move: string; spray: string; act: string; swap: string; map: string }
export interface Moment {
  /** Puede atender: ni charla, ni pausa, ni minijuego. */
  free: boolean;
  moving: boolean;
  /** Aprieta el botón de apagar. */
  wants: boolean;
  /** Foco a la vista más cercano, sin muros por medio. */
  fire: { type: FireType; distance: number } | null;
  held: ExtinguisherType;
  /** Con agua se riega o se apaga una fogata: eso no es fallar. */
  busy: boolean;
  /** Focos encendidos, y salas que arden de las que hay (0 fuera del edificio). */
  fires: number; burning: number; rooms: number; /** Focos a la vez con los que se pierde. */ limit: number;
  /** Alguien asustado a un paso. */
  scared: boolean;
  wave: boolean; tutorial: boolean; ride: boolean;
}
export const CLOSE = 1.7, REACH = 3.4;

export class Coach {
  on = true;
  private seen: Partial<Record<TipId, number>> = {};
  private run: Partial<Record<TipId, number>> = {};
  /** Tropiezos de este turno, se avisaran o no: de ahí sale el consejo final. */
  private trips: Partial<Record<TipId, number>> = {};
  private held: Partial<Record<TipId, number>> = {};
  private rest = 0;
  private walked = false;
  private was = false;
  private press = 0;
  private taps: number[] = [];
  private clock = 0;

  constructor(private readonly say: (text: string, id: TipId) => void, private readonly keys: () => Keys) {
    try {
      const raw = JSON.parse(localStorage.getItem(COACH_KEY) ?? "{}") as Record<string, unknown>;
      for (const id of Object.keys(TIPS) as TipId[]) { const n = raw[id]; if (typeof n === "number" && Number.isFinite(n) && n > 0) this.seen[id] = Math.floor(n); }
    } catch { /* sin almacenamiento o dañado: de cero */ }
  }
  /** Turno nuevo. */
  start() { this.run = {}; this.trips = {}; this.held = {}; this.taps = []; this.rest = 2; this.walked = false; }

  update(dt: number, m: Moment) {
    this.clock += dt; this.rest = Math.max(0, this.rest - dt);
    if (m.moving) this.walked = true;
    if (!m.free) { this.held = {}; this.was = m.wants; this.press = 0; return; }
    const { fire } = m, near = fire?.distance ?? Infinity, reach = near >= CLOSE && near <= REACH, fits = !!fire && FIRE_COVERS[fire.type].includes(m.held);
    // Toquecitos: soltar enseguida, varias veces seguidas y con el foco a tiro.
    if (m.wants) this.press += dt;
    else if (this.was) { if (this.press < 0.3 && reach && fits) this.taps.push(this.clock); this.press = 0; }
    this.was = m.wants;
    this.taps = this.taps.filter((t) => this.clock - t < 4);
    const now: Record<TipId, boolean> = {
      close: m.wants && near < CLOSE,
      mismatch: !!fire && !fits && !m.tutorial && near < REACH + 1,
      far: m.wants && !m.busy && near > REACH && near < 9,
      tap: this.taps.length >= 4,
      rooms: m.rooms > 2 && (m.burning < m.rooms && m.burning >= m.rooms * 0.6 || m.fires >= Math.ceil(m.limit * 0.7)),
      calm: m.scared && near > REACH,
      wave: m.wave,
      ride: m.ride,
      lost: m.fires > 0 && !m.tutorial && near > 9 && !m.wants,
      move: !this.walked && !m.wants,
    };
    for (const id of Object.keys(now) as TipId[]) {
      const before = this.held[id] ?? 0;
      if (!now[id]) { this.held[id] = 0; continue; }
      const t = this.held[id] = before + dt, { after, most } = TIPS[id];
      if (t < after) continue;
      if (before < after || before === 0) this.trips[id] = (this.trips[id] ?? 0) + 1;
      if (!this.on || this.rest > 0 || (this.seen[id] ?? 0) >= most || (this.run[id] ?? 0) >= PER_RUN) continue;
      this.seen[id] = (this.seen[id] ?? 0) + 1; this.run[id] = (this.run[id] ?? 0) + 1;
      this.rest = REST; this.held[id] = 0; this.taps = [];
      try { localStorage.setItem(COACH_KEY, JSON.stringify(this.seen)); } catch { /* sin almacenamiento */ }
      this.say(this.text(id, m), id);
      return;
    }
  }
  private text(id: TipId, m: Moment): string {
    const k = this.keys();
    switch (id) {
      case "move": return `Muévete con ${k.move}.`;
      case "close": return "Tan cerca, el calor no te deja apagar. Da un paso atrás.";
      case "far": return "El chorro no llega. Acércate a un par de pasos del foco.";
      case "tap": return `No lo sueltes: mantén ${k.spray} hasta que el foco se apague.`;
      case "mismatch": return `Ojo: ese fuego es de ${FIRE_WORDS[m.fire!.type]}. El ${m.held} no sirve; busca ${serves(m.fire!.type)}.`;
      case "lost": return `¿No ves el fuego? Las llamas del mapa marcan cada foco. Se abre con ${k.map}.`;
      case "calm": return `Alguien se asustó. Acércate y pulsa ${k.act} para calmarlo.`;
      case "rooms": return m.fires >= Math.ceil(m.limit * 0.7) ? `Ya hay ${m.fires} focos, y con ${m.limit} se acaba el turno. Apaga primero los más cercanos.` : `Arden ${m.burning} de ${m.rooms} salas. Si arden todas, se acaba el turno: apaga una entera.`;
      case "wave": return "La oleada va con reloj. Apaga todo antes de cero; calmar a alguien te da 5 segundos más.";
      case "ride": return "¡A disfrutar! Para bajarte, muévete o elige «Bajarse».";
    }
  }
  /** Qué probar la próxima vez, según en qué se tropezó más. */
  advice(): string {
    const trips = (["mismatch", "close", "far", "lost"] as const).map((id) => ({ id, n: this.trips[id] ?? 0 })).sort((a, b) => b.n - a.n)[0];
    if (trips.n >= 2) switch (trips.id) {
      case "mismatch": return "Varias veces llegaste con un extintor que no servía. Mira la letra del foco antes de acercarte y cambia de camino.";
      case "close": return "Te acercaste demasiado a las llamas. A un par de pasos el chorro llega y el calor no te frena.";
      case "far": return "Muchos chorros se quedaron cortos. Acércate a un par de pasos antes de apagar.";
      case "lost": return "Pasaste mucho rato lejos del fuego. Abre el mapa al empezar el piso y ve de foco en foco.";
    }
    return "El turno se acaba si arden todas las salas o hay 12 focos a la vez. Deja una sala limpia del todo antes de pasar a la siguiente.";
  }
}

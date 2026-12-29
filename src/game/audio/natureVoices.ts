/**
 * Voces del bosque, hechas a mano con el sintetizador: nada grabado ni ajeno.
 * Cada una suena desde un lado y a una distancia; de cerca, más clara. Donde no
 * hay música, esto es la música.
 */
export type Voice = "chucao" | "huet" | "rayadito" | "carpintero" | "concon" | "choroy" | "condor" | "aguila" | "gaviota" | "paloma" | "tiuque" | "leaves" | "creak" | "drip";
/** Un silbido: frecuencia de salida y llegada, cuándo, cuánto y qué fuerza. */
export interface Note { from: number; to: number; at: number; long: number; loud: number; wave?: "sine" | "triangle" | "sawtooth"; /** Ronquido: soplo con filtro, en vez de tono. */ air?: number }
const n = (from: number, to: number, at: number, long: number, loud = 1, wave: Note["wave"] = "sine"): Note => ({ from, to, at, long, loud, wave });
const air = (hz: number, at: number, long: number, loud = 1): Note => ({ from: hz, to: hz, at, long, loud, air: 1 });
export const CALLS: Record<Voice, (dice: () => number) => Note[]> = {
  // El que se burla de uno desde la quila: tres notas y una risa grave.
  chucao: () => [n(980, 940, 0, 0.09, 0.8), n(980, 930, 0.14, 0.09, 0.9), ...Array.from({ length: 5 }, (_, i) => n(760 - i * 34, 560 - i * 26, 0.3 + i * 0.105, 0.085, 1 - i * 0.12, "triangle"))],
  huet: () => Array.from({ length: 6 }, (_, i) => n(430 - i * 7, 400 - i * 7, i * 0.15, 0.1, 1 - i * 0.1)),
  rayadito: (d) => Array.from({ length: 7 + Math.floor(d() * 4) }, (_, i) => n(4700 + (i % 2) * 500, 3900, i * 0.055, 0.035, 0.45)),
  carpintero: () => [0, 0.11].flatMap((at) => [air(420, at, 0.045, 1.5), n(210, 150, at, 0.05, 0.8, "triangle")]),
  concon: () => [n(300, 290, 0, 0.16, 0.8), n(300, 285, 0.32, 0.16, 0.9), n(330, 250, 0.66, 0.5, 1), n(250, 230, 1.3, 0.3, 0.5)],
  choroy: (d) => Array.from({ length: 9 }, (_, i) => n(1900 + d() * 700, 1500 + d() * 400, i * 0.09 + d() * 0.05, 0.07, 0.35, "triangle")),
  // Al cóndor no se le oye cantar: se oye el aire en sus plumas.
  condor: () => [air(520, 0, 1.6, 0.5), air(760, 0.5, 1.2, 0.35)],
  aguila: () => [n(2500, 1900, 0, 0.34, 0.6), n(2350, 1700, 0.45, 0.5, 0.45)],
  gaviota: () => [n(1050, 1480, 0, 0.12, 0.5, "triangle"), n(1480, 900, 0.12, 0.34, 0.6, "triangle"), n(1380, 880, 0.58, 0.28, 0.45, "triangle"), n(1300, 860, 0.95, 0.24, 0.35, "triangle")],
  paloma: () => [n(320, 400, 0, 0.18, 0.7), n(410, 350, 0.2, 0.34, 0.8), n(330, 300, 0.66, 0.22, 0.5)],
  tiuque: () => Array.from({ length: 5 }, (_, i) => n(1350 - i * 60, 900 - i * 30, i * 0.13, 0.09, 0.4, "triangle")),
  leaves: (d) => [air(1400 + d() * 900, 0, 1.8 + d() * 1.4, 0.5), air(2600, 0.5, 1.1, 0.25)],
  creak: () => [n(140, 96, 0, 0.7, 0.35, "triangle"), n(150, 118, 0.5, 0.5, 0.25, "triangle")],
  drip: (d) => [n(1500 + d() * 500, 900, 0, 0.05, 0.5), n(1100, 760, 0.12, 0.04, 0.25)],
};
/** Quién canta a cada hora en el bosque viejo, y cuántas veces por turno. */
export const DAY: readonly Voice[] = ["chucao", "rayadito", "huet", "carpintero", "chucao", "choroy", "leaves", "rayadito", "creak", "drip"];
export const NIGHT: readonly Voice[] = ["concon", "leaves", "creak", "drip", "concon"];

/** Reparte los cantos: uno llama, otro contesta desde otro lado, y entre medio, nada. */
export class Forest {
  private wait = 1.5;
  private reply: { voice: Voice; pan: number; far: number; in: number } | null = null;
  private last: Voice | null = null;
  constructor(private sing: (voice: Voice, pan: number, far: number) => void, private dice: () => number = Math.random) {}
  /** `hush`: con fuego o con alguien hablando, los pájaros callan. */
  step(dt: number, night: boolean, rain: number, hush: boolean) {
    if (hush) { this.wait = Math.max(this.wait, 5); this.reply = null; return; }
    if (this.reply && (this.reply.in -= dt) < 0) { const { voice, pan, far } = this.reply; this.reply = null; this.sing(voice, pan, far); }
    if ((this.wait -= dt) > 0) return;
    const { dice } = this, pool = rain > 0.3 ? (["leaves", "drip", "drip", "creak"] as const) : night ? NIGHT : DAY;
    let voice: Voice = pool[Math.floor(dice() * pool.length)];
    if (voice === this.last) voice = pool[Math.floor(dice() * pool.length)];
    this.last = voice;
    const pan = dice() * 1.8 - 0.9, far = 0.25 + dice() * 0.7;
    this.sing(voice, pan, far);
    if ((voice === "chucao" || voice === "concon" || voice === "carpintero" || voice === "huet") && dice() < 0.6) this.reply = { voice, pan: -pan, far: Math.min(1, far + 0.25), in: 1.4 + dice() * 2 };
    this.wait = (night ? 4 : 2.2) + dice() * (night ? 7 : 4.5);
  }
}

/** Toca una voz. `far`: 0 encima, 1 al fondo del valle. */
export function call(ctx: AudioContext, out: AudioNode, hall: AudioNode, noise: AudioBuffer, voice: Voice, pan: number, far: number) {
  const near = ctx.createGain(), side = ctx.createStereoPanner(), dull = ctx.createBiquadFilter(), echo = ctx.createGain(), begin = ctx.currentTime + 0.02;
  near.gain.value = 0.085 * (1 - far * 0.72); side.pan.value = pan; dull.type = "lowpass"; dull.frequency.value = 7000 - far * 4600; echo.gain.value = 0.35 + far * 0.6;
  dull.connect(near).connect(side).connect(out); side.connect(echo).connect(hall);
  let end = begin;
  for (const note of CALLS[voice](Math.random)) {
    const at = begin + note.at, gain = ctx.createGain(), stop = at + note.long;
    gain.gain.setValueAtTime(0.0001, at); gain.gain.linearRampToValueAtTime(note.loud, at + Math.min(note.air ? 0.4 : 0.012, note.long * 0.35)); gain.gain.exponentialRampToValueAtTime(0.0008, stop);
    let source: AudioScheduledSourceNode;
    if (note.air) { const s = ctx.createBufferSource(), band = ctx.createBiquadFilter(); s.buffer = noise; s.loop = true; band.type = "bandpass"; band.frequency.value = note.from; band.Q.value = 0.8; s.connect(band).connect(gain); source = s; }
    else { const o = ctx.createOscillator(); o.type = note.wave ?? "sine"; o.frequency.setValueAtTime(note.from, at); o.frequency.exponentialRampToValueAtTime(note.to, stop); o.connect(gain); source = o; }
    gain.connect(dull); source.start(at); source.stop(stop + 0.02);
    end = Math.max(end, stop);
  }
  window.setTimeout(() => [dull, near, side, echo].forEach((node) => node.disconnect()), (end - ctx.currentTime + 1) * 1000);
}

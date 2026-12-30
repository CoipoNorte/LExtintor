/// <reference types="vite/client" />
/**
 * Instrumentos grabados de verdad (carpeta `public/audio`). Cada uno trae una
 * nota cada pocos semitonos; las vecinas la estiran un poco. Se bajan cuando
 * una canción los pide, y se sueltan los que llevan más tiempo sin sonar.
 */
export const RECORDED = {
  piano: [33, 39, 45, 48, 51, 54, 57, 60, 63, 66, 69, 72, 75, 78, 81, 87, 93],
  nylon: [40, 45, 50, 55, 60, 65, 70, 75, 80], steel: [40, 45, 50, 55, 60, 65, 70, 75, 80],
  bass: [28, 32, 36, 40, 44, 48], ebass: [28, 32, 36, 40, 44, 48],
  choir: [55, 59, 63, 67, 71, 75, 79], oohs: [55, 60, 65, 70, 75],
  strings: [48, 53, 58, 63, 68, 73, 78, 83], cello: [45, 50, 55, 60, 65, 70],
  flute: [62, 67, 72, 77, 82, 87], pan: [60, 65, 70, 75, 80, 85], accordion: [57, 62, 67, 72, 77, 82], trumpet: [57, 62, 67, 72, 77, 82],
  epiano: [48, 53, 58, 63, 68, 73, 78, 83], vibes: [60, 65, 70, 75, 80, 85], marimba: [55, 60, 65, 70, 75, 80, 85],
} as const satisfies Record<string, readonly number[]>;
export type Recorded = keyof typeof RECORDED;
/** Grabación más cercana a una nota. */
export const nearest = (name: Recorded, midi: number): number => RECORDED[name].reduce((a, b) => (Math.abs(b - midi) < Math.abs(a - midi) ? b : a), RECORDED[name][0] as number);

export interface Take { buffer: AudioBuffer; /** Lo que la deja al mismo volumen que las demás. */ gain: number }
/** Instrumentos que caben en memoria a la vez, además del piano. */
const ROOM = 9;
/** Milisegundos entre una grabación y la siguiente. */
const GAP = 40;
/** Quita el silencio del principio, corta lo que sobra y mide el volumen. Puro: se puede probar sin altavoces. `room` da dónde escribir: así no se copia dos veces. */
export function trim(channels: readonly Float32Array[], rate: number, seconds: number, room = (size: number) => channels.map(() => new Float32Array(size))): { data: Float32Array<ArrayBuffer>[]; gain: number } {
  const [first] = channels;
  let peak = 0;
  for (let i = 0; i < first.length; i++) { const v = first[i]; if (v > peak) peak = v; else if (-v > peak) peak = -v; }
  let from = 0;
  const hush = peak * 0.02;
  while (from < first.length && Math.abs(first[from]) < hush) from++;
  from = Math.max(0, from - Math.floor(rate * 0.003));
  const size = Math.min(first.length - from, Math.floor(rate * seconds)), fade = Math.floor(Math.min(size / 4, rate * 0.4)), lead = Math.floor(rate * 0.002);
  const data = room(size);
  data.forEach((out, k) => { out.set(channels[k].subarray(from, from + size)); for (let i = 0; i < fade; i++) out[size - 1 - i] *= i / fade; for (let i = 0; i < lead; i++) out[i] *= i / lead; });
  // El tramo más fuerte manda: así una nota que se apaga no parece débil.
  const win = Math.max(1, Math.floor(rate * 0.15));
  const [body] = data;
  let loud = 0;
  for (let at = 0; at + win <= Math.min(size, rate * 1.5); at += win) { let sum = 0; for (let i = at; i < at + win; i++) sum += body[i] * body[i]; loud = Math.max(loud, Math.sqrt(sum / win)); }
  return { data, gain: loud > 1e-4 ? Math.min(12, 0.16 / loud) : 1 };
}

export class SampleBank {
  private takes = new Map<string, Take>();
  private waiting = new Map<string, Promise<void>>();
  /** Instrumentos por orden de uso, el último al final. */
  private used: Recorded[] = [];
  private lost = new Set<string>();
  private queue: Array<() => Promise<void>> = [];
  private busy = 0;
  private asleep = false;
  constructor(private ctx: BaseAudioContext, private base = typeof document === "undefined" ? "audio/" : import.meta.env.DEV ? "/audio/" : new URL("audio/", document.baseURI).href) {}

  /** Va pidiendo grabaciones, pocas a la vez para no frenar la carga del mapa. */
  load(name: Recorded, midis?: Iterable<number>): Promise<unknown> {
    if (name !== "piano") {
      this.used = [...this.used.filter((n) => n !== name), name];
      while (this.used.length > ROOM) this.drop(this.used.shift()!);
    }
    return Promise.all([...new Set(midis ? [...midis].map((m) => nearest(name, m)) : RECORDED[name])].map((midi) => this.fetch(name, midi)));
  }
  private free = 0;
  /** Se preparan de una en una y con aire entre medio: varias en el mismo fotograma daban un tirón al llegar a una zona. */
  private turn(): Promise<void> {
    const now = performance.now(), at = Math.max(now, this.free);
    this.free = at + GAP;
    return at > now ? new Promise((done) => setTimeout(done, at - now)) : Promise.resolve();
  }
  private drop(name: Recorded) { for (const key of this.takes.keys()) if (key.startsWith(`${name}/`)) this.takes.delete(key); }
  private fetch(name: Recorded, midi: number): Promise<void> {
    const key = `${name}/${midi}`;
    if (this.takes.has(key)) return Promise.resolve();
    let job = this.waiting.get(key);
    if (!job) {
      job = new Promise<void>((done) => {
        this.queue.push(async () => {
          try {
            const answer = await fetch(`${this.base}${key}.mp3`);
            if (!answer.ok) throw new Error(String(answer.status));
            const raw = await this.ctx.decodeAudioData(await answer.arrayBuffer()), stereo = name === "piano" && raw.numberOfChannels > 1;
            await this.turn();
            const sides = stereo ? [raw.getChannelData(0), raw.getChannelData(1)] : [raw.getChannelData(0)];
            let buffer!: AudioBuffer;
            const { gain } = trim(sides, raw.sampleRate, name === "piano" ? 7 : 3.4, (size) => { buffer = this.ctx.createBuffer(sides.length, size, raw.sampleRate); return sides.map((_, k) => buffer.getChannelData(k)); });
            // Si mientras bajaba se soltó el instrumento, no se guarda.
            if (name === "piano" || this.used.includes(name)) this.takes.set(key, { buffer, gain });
            this.lost.delete(key);
          } catch { this.lost.add(key); }
          this.waiting.delete(key);
          done();
        });
      });
      this.waiting.set(key, job);
      this.pump();
    }
    return job;
  }
  private pump() {
    // Hasta el primer toque el navegador no deja sonar nada: no se baja música mientras carga la portada.
    if ("close" in this.ctx && this.ctx.state === "suspended") { if (!this.asleep) { this.asleep = true; this.ctx.addEventListener("statechange", () => { this.asleep = false; this.pump(); }, { once: true }); } return; }
    while (this.busy < 4 && this.queue.length) { this.busy++; void this.queue.shift()!().finally(() => { this.busy--; this.pump(); }); }
  }
  /** Nota lista para sonar y cuánto hay que estirarla, o nada si aún no ha llegado. */
  take(name: Recorded, midi: number): (Take & { rate: number }) | null {
    const root = nearest(name, midi), take = this.takes.get(`${name}/${root}`);
    return take ? { ...take, rate: 2 ** ((midi - root) / 12) } : null;
  }
  ready(names: Iterable<Recorded>): boolean { for (const name of names) for (const midi of RECORDED[name]) if (!this.takes.has(`${name}/${midi}`)) return false; return true; }
  /** Sin conexión y sin copia guardada: mejor tocar lo de siempre. */
  failed(names: Iterable<Recorded>): boolean { for (const name of names) for (const midi of RECORDED[name]) if (this.lost.has(`${name}/${midi}`)) return true; return false; }
}

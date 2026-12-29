import type { SampleBank } from "./samples";

/**
 * El piano es un Yamaha C5 grabado (ver `samples.ts`). Mientras bajan sus notas,
 * o sin conexión, suple este otro, calculado por modelado aditivo. Cada nota se calcula una vez: parciales algo
 * desafinados hacia arriba (la rigidez de la cuerda), tres cuerdas que laten
 * entre sí, un apagado en dos tiempos y el golpe del martillo en la madera.
 * Se guarda una muestra cada tres semitonos; las vecinas la estiran un poco.
 */
const STEP = 3, LOWEST = 24, HIGHEST = 96;
export const sampleOf = (midi: number) => Math.max(LOWEST, Math.min(HIGHEST, Math.round(midi / STEP) * STEP));

/** Un canal de la nota, a volumen uno. Puro: se puede medir sin altavoces. */
export function strike(midi: number, rate: number, side = 0): Float32Array<ArrayBuffer> {
  const hz = 440 * 2 ** ((midi - 69) / 12), long = Math.min(6, 1.6 + 4.6 * 2 ** ((48 - midi) / 24)), size = Math.floor(rate * long);
  const out = new Float32Array(size), stiff = 0.00011 * 2 ** ((midi - 48) / 11);
  const many = Math.min(22, Math.floor(Math.min(7500, rate * 0.42) / hz));
  // Azar con semilla: la misma nota suena siempre igual.
  let seed = midi * 7919 + side * 104729 + 1;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let n = 1; n <= many; n++) {
    const real = hz * n * Math.sqrt(1 + stiff * n * n);
    if (real > rate * 0.45) break;
    // El martillo pega a un octavo de la cuerda: esos parciales casi no suenan.
    const level = Math.abs(Math.sin(Math.PI * n / 8.2)) * Math.exp(-n * (0.2 + Math.max(0, midi - 48) * 0.007)) / n ** 0.35;
    for (const [cents, part] of n < 9 ? [[-0.7, 0.5], [0.55, 0.42]] : [[0, 0.8]]) {
      const turn = 2 * Math.PI * real * 2 ** (cents / 1200) / rate, twice = 2 * Math.cos(turn), phase = random() * 6.283;
      let a = Math.sin(phase - turn), b = Math.sin(phase - 2 * turn);
      const speed = (0.55 + n * 0.17) * 2 ** ((midi - 60) / 20);
      // Dos apagados: uno rápido que da el ataque y otro largo que canta.
      let quick = level * part * 0.7, slow = level * part * 0.3;
      const [q, s] = [Math.exp(-speed * 3.4 / rate), Math.exp(-speed * 0.72 / rate)];
      for (let i = 0; i < size; i++) { const v = twice * a - b; b = a; a = v; out[i] += v * (quick + slow); quick *= q; slow *= s; if (quick + slow < 2e-5) break; }
    }
  }
  // Fieltro y tabla: un golpe sordo, breve.
  let soft = 0, wood = 0; const knock = Math.floor(rate * 0.09);
  for (let i = 0; i < knock; i++) { soft += (random() * 2 - 1 - soft) * 0.09; wood = Math.sin(2 * Math.PI * (92 + side * 9) * i / rate) * 0.05; out[i] += (soft * 0.5 + wood) * Math.exp(-i / rate * 55); }
  let peak = 0; for (const v of out) peak = Math.max(peak, Math.abs(v));
  const rise = Math.floor(rate * (0.0016 + Math.max(0, 60 - midi) * 0.00006)), fall = Math.floor(rate * 0.12);
  for (let i = 0; i < size; i++) out[i] *= (i < rise ? i / rise : 1) * (i > size - fall ? (size - i) / fall : 1) / (peak || 1);
  return out;
}

export class PianoVoice {
  private notes = new Map<number, AudioBuffer>();
  private queue: number[] = [];
  private busy = false;
  constructor(private ctx: AudioContext, private out: AudioNode, private bank: SampleBank) {}
  private note(midi: number): AudioBuffer {
    const root = sampleOf(midi), kept = this.notes.get(root);
    if (kept) return kept;
    const rate = Math.min(32000, this.ctx.sampleRate), left = strike(root, rate, 0), right = strike(root, rate, 1);
    const buffer = this.ctx.createBuffer(2, left.length, rate);
    buffer.copyToChannel(left, 0); buffer.copyToChannel(right, 1);
    this.notes.set(root, buffer);
    return buffer;
  }
  /** Prepara las notas de una canción de a una, sin frenar el dibujo. */
  warm(midis: Iterable<number>) {
    const wanted = [...midis];
    void this.bank.load("piano", wanted).then(() => { if (this.bank.failed(["piano"])) this.model(wanted); });
  }
  private model(midis: readonly number[]) {
    for (const midi of midis) { const root = sampleOf(midi); if (!this.notes.has(root) && !this.queue.includes(root)) this.queue.push(root); }
    if (this.busy) return;
    this.busy = true;
    const next = () => { const root = this.queue.shift(); if (root === undefined) { this.busy = false; return; } this.note(root); setTimeout(next, 24); };
    setTimeout(next, 60);
  }
  play(midi: number, seconds: number, loud: number, pan: number) {
    const { ctx } = this, t = ctx.currentTime, real = this.bank.take("piano", midi);
    if (!real) void this.bank.load("piano", [midi]);
    const root = sampleOf(midi);
    const source = ctx.createBufferSource(), tone = ctx.createBiquadFilter(), gain = ctx.createGain(), side = ctx.createStereoPanner();
    source.buffer = real?.buffer ?? this.note(root); source.playbackRate.value = real?.rate ?? 2 ** ((midi - root) / 12);
    // Tocar suave no es solo más bajo: también es más oscuro.
    const hz = 440 * 2 ** ((midi - 69) / 12);
    tone.type = "lowpass"; tone.Q.value = 0.3; tone.frequency.value = Math.min(12000, 700 + hz * 1.5 + 6200 * Math.min(1.2, loud) ** 1.7);
    const level = (real ? 0.5 * real.gain : 0.3) * Math.max(0.05, loud) ** 1.25, held = Math.max(0.18, seconds) + 0.22;
    gain.gain.setValueAtTime(level, t); gain.gain.setValueAtTime(level, t + held); gain.gain.setTargetAtTime(0, t + held, midi > 84 ? 0.5 : 0.2);
    side.pan.value = Math.max(-0.6, Math.min(0.6, pan + (midi - 66) / 70));
    source.connect(tone).connect(gain).connect(side).connect(this.out);
    source.start(t); source.stop(t + held + 1.8);
    source.onended = () => { for (const node of [source, tone, gain, side]) node.disconnect(); };
  }
}

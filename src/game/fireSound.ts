/**
 * Fuego de hoguera: solo chasquidos y crepitar de leña, sin soplo de fondo (sonaba
 * a lluvia) y sin ninguna nota. Es un bucle ya mezclado; el juego solo le sube o
 * baja el volumen según lo cerca que esté.
 */
const LOOP_SECONDS = 9;
const FADE_SECONDS = 0.6;

export function renderFireLoop(rate: number, random: () => number = Math.random): Float32Array {
  const size = Math.floor(rate * LOOP_SECONDS);
  const fade = Math.floor(rate * FADE_SECONDS);
  const raw = new Float32Array(size + fade);
  // Chasquidos: golpes secos y cortos, a veces en racimo.
  for (let t = 0.05; t < LOOP_SECONDS + FADE_SECONDS - 0.1;) {
    const force = 0.1 + random() ** 3 * 0.4;
    const length = 0.006 + random() * 0.022;
    const tone = 0.25 + random() * 0.4;
    const start = Math.floor(t * rate);
    let low = 0;
    for (let i = 0; i < length * 5 * rate && start + i < raw.length; i++) {
      low += (random() * 2 - 1 - low) * tone;
      raw[start + i] += low * force * Math.min(1, i / (rate * 0.0008)) * Math.exp(-i / (rate * length));
    }
    t += random() < 0.35 ? 0.03 + random() * 0.07 : 0.14 + random() * 0.55;
  }
  // La cola se funde con el principio: el bucle no tiene costura.
  const out = raw.slice(0, size);
  for (let i = 0; i < fade; i++) {
    const k = i / fade;
    out[i] = raw[i] * Math.sqrt(k) + raw[size + i] * Math.sqrt(1 - k);
  }
  return out;
}

export class FireSound {
  private gain: GainNode;
  private source: AudioBufferSourceNode;
  private level = 0;

  constructor(private ctx: AudioContext, output: AudioNode) {
    const data = renderFireLoop(ctx.sampleRate);
    const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buffer.getChannelData(0).set(data);
    this.source = ctx.createBufferSource();
    this.source.buffer = buffer;
    this.source.loop = true;
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    this.source.connect(this.gain).connect(output);
    this.source.start();
  }

  /** Volumen final, de 0 a 1. Sube y baja sin saltos. */
  set(level: number) {
    if (Math.abs(level - this.level) < 0.01 && !(level === 0 && this.level !== 0)) return;
    this.level = level;
    this.gain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.18);
  }
}

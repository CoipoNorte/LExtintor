/**
 * Voz inventada, letra a letra: cada vocal tiene su boca (dos resonancias) y
 * cada consonante su ruido. Con el tono de cada cual, suena a que alguien
 * habla sin que se entienda nada.
 */
type Sound = { kind: "vowel"; f1: number; f2: number } | { kind: "hum" } | { kind: "hiss"; at: number } | { kind: "tap"; at: number } | null;
const VOWELS: Record<string, [number, number]> = { a: [820, 1300], e: [500, 1950], i: [310, 2450], o: [520, 900], u: [340, 720] };
export function soundOf(ch: string): Sound {
  const c = ch.toLowerCase().normalize("NFD")[0];
  if (VOWELS[c]) return { kind: "vowel", f1: VOWELS[c][0], f2: VOWELS[c][1] };
  if (/[mn]/.test(c)) return { kind: "hum" };
  if (/[sfzjcxg]/.test(c)) return { kind: "hiss", at: /[szcx]/.test(c) ? 5200 : 2300 };
  if (/[bdpqtkvrlywñh]/.test(c)) return { kind: "tap", at: /[tkq]/.test(c) ? 2600 : 1100 };
  return /\d/.test(c) ? { kind: "vowel", f1: 500, f2: 1500 } : null;
}
/** Entonación: baja al cerrar la frase y sube si se pregunta. `left`: letras que faltan. */
export const tuneOf = (left: number, asks: boolean) => (left > 9 ? 1 : asks ? 1 + (9 - left) * 0.035 : 1 - (9 - left) * 0.014);

export function babble(ctx: AudioContext, out: AudioNode, noise: AudioBuffer | null, ch: string, hz: number, loud: number) {
  const sound = soundOf(ch), t = ctx.currentTime;
  if (!sound) return;
  const gain = ctx.createGain(); gain.connect(out);
  if (sound.kind === "hiss" || sound.kind === "tap") {
    if (!noise) return;
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), long = sound.kind === "hiss" ? 0.05 : 0.018;
    src.buffer = noise; band.type = "bandpass"; band.frequency.value = sound.at; band.Q.value = 0.9;
    gain.gain.setValueAtTime(0.0001, t); gain.gain.linearRampToValueAtTime(loud * (sound.kind === "hiss" ? 0.22 : 0.4), t + 0.006); gain.gain.exponentialRampToValueAtTime(0.0001, t + long);
    src.connect(band).connect(gain); src.start(t, Math.random()); src.stop(t + long + 0.02);
    src.onended = () => { for (const n of [src, band, gain]) n.disconnect(); };
    return;
  }
  const throat = ctx.createOscillator(), long = sound.kind === "hum" ? 0.06 : 0.095;
  throat.type = sound.kind === "hum" ? "triangle" : "sawtooth";
  throat.frequency.setValueAtTime(hz * 1.05, t); throat.frequency.exponentialRampToValueAtTime(hz * 0.95, t + long);
  gain.gain.setValueAtTime(0.0001, t); gain.gain.linearRampToValueAtTime(loud * (sound.kind === "hum" ? 0.45 : 1), t + 0.012); gain.gain.setValueAtTime(loud * (sound.kind === "hum" ? 0.45 : 1), t + long * 0.5); gain.gain.exponentialRampToValueAtTime(0.0001, t + long);
  const mouths: AudioNode[] = [];
  if (sound.kind === "hum") throat.connect(gain);
  // Las voces agudas son de cabezas chicas: sus resonancias también suben.
  else for (const [f, q, level] of [[sound.f1, 4.5, 1], [sound.f2, 7, 0.55]] as const) { const band = ctx.createBiquadFilter(), much = ctx.createGain(); band.type = "bandpass"; band.frequency.value = Math.min(7000, f * (0.72 + hz / 900)); band.Q.value = q; much.gain.value = level * 1.9; throat.connect(band).connect(much).connect(gain); mouths.push(band, much); }
  throat.start(t); throat.stop(t + long + 0.02);
  throat.onended = () => { for (const n of [throat, gain, ...mouths]) n.disconnect(); };
}

import type { DrumName } from "./bandSongs";

/**
 * Batería y percusión calculadas: parche, bordona, metal y semillas. Son golpes
 * cortos y así pesan cero. Puro: se puede medir sin altavoces.
 */
const LONG: Record<DrumName, number> = { kick: 0.34, snare: 0.3, rim: 0.08, hat: 0.07, open: 0.4, shaker: 0.1, clap: 0.22, bombo: 0.7, tom: 0.45, crash: 1.9 };
export function drumHit(name: DrumName, rate: number): Float32Array<ArrayBuffer> {
  const size = Math.floor(LONG[name] * rate), out = new Float32Array(size);
  let seed = 7919 + name.length * 104729 + name.charCodeAt(0);
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  let low = 0, lower = 0, phase = 0;
  /** Parche: tono que cae mientras se apaga. */
  const skin = (t: number, from: number, to: number, drop: number, decay: number) => { phase += (2 * Math.PI * (to + (from - to) * Math.exp(-t * drop))) / rate; return Math.sin(phase) * Math.exp(-t * decay); };
  for (let i = 0; i < size; i++) {
    const t = i / rate, n = noise();
    low += (n - low) * 0.25; lower += (n - lower) * 0.05;
    const high = n - low;
    let v = 0;
    if (name === "kick") v = skin(t, 150, 48, 38, 11) + low * Math.exp(-t * 180) * 0.5;
    else if (name === "bombo") v = skin(t, 105, 62, 20, 6.5) + lower * Math.exp(-t * 30) * 1.4 + low * Math.exp(-t * 120) * 0.3;
    else if (name === "tom") v = skin(t, 190, 110, 18, 9) + low * Math.exp(-t * 90) * 0.3;
    else if (name === "snare") v = skin(t, 230, 180, 30, 24) * 0.5 + (high * 0.55 + low * 0.35) * Math.exp(-t * 19);
    else if (name === "rim") v = (Math.sin(t * 2 * Math.PI * 1650) * 0.5 + Math.sin(t * 2 * Math.PI * 820) * 0.5) * Math.exp(-t * 75) + high * Math.exp(-t * 200) * 0.3;
    else if (name === "hat") v = high * Math.exp(-t * 70);
    else if (name === "open") v = high * Math.exp(-t * 10);
    else if (name === "shaker") v = high * Math.min(1, t / 0.025) * Math.exp(-Math.max(0, t - 0.025) * 55);
    else if (name === "clap") { const beat = t < 0.03 ? Math.exp(-(t % 0.01) * 260) : Math.exp(-(t - 0.03) * 26); v = (n - lower * 2) * 0.6 * beat; }
    else v = (high * 0.7 + Math.sin(t * 2 * Math.PI * 5230) * high * 0.4) * Math.exp(-t * 2.9) * Math.min(1, t / 0.004);
    out[i] = v * Math.min(1, i / (rate * 0.0008)) * Math.min(1, (size - i) / (rate * 0.012));
  }
  let peak = 0; for (const v of out) peak = Math.max(peak, Math.abs(v));
  const top = { kick: 0.95, bombo: 0.95, tom: 0.8, snare: 0.6, clap: 0.42, rim: 0.4, crash: 0.34, open: 0.26, hat: 0.24, shaker: 0.22 }[name];
  for (let i = 0; i < size; i++) out[i] *= top / (peak || 1);
  return out;
}

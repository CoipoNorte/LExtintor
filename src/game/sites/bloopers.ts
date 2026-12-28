/**
 * Tomas falsas: mientras la escena final presume de lo cuidado, a alguien le
 * sale mal la celebración. Mudas y breves; cada capítulo, la suya.
 */
export interface Act { /** Caído de espaldas, de 0 a 1. */ flat: number; hop: number; spin: number; lean: number; sign: string | null; /** No celebra: está a otra cosa. */ still?: boolean }
export interface Blooper { id: string; hero: (t: number) => Act; giver: (t: number) => Act }
const smooth = (v: number) => { const c = Math.min(1, Math.max(0, v)); return c * c * (3 - 2 * c); };
const span = (t: number, a: number, b: number, rise = 0.18, fall = 0.35) => smooth((t - a) / rise) * (1 - smooth((t - b) / fall));
const arc = (t: number, a: number, b: number) => t > a && t < b ? Math.sin((t - a) / (b - a) * Math.PI) : 0;
const calm: Act = { flat: 0, hop: 0, spin: 0, lean: 0, sign: null };
const on = (t: number, a: number, b: number, sign: string) => t > a && t < b ? sign : null;

/** Todas empiezan después de 1,3 s, cuando ya se ha mirado lo cuidado, y acaban de pie antes de 4,1. */
export const BLOOPERS: readonly Blooper[] = [
  // Salta de alegría, salta más… y aterriza de espaldas. Pulgar arriba.
  { id: "salto", giver: (t) => ({ ...calm, hop: arc(t, 1.4, 1.8) * 0.2 + arc(t, 1.85, 2.4) * 0.55, flat: span(t, 2.2, 3.35), sign: on(t, 2.45, 3.3, "✶ ✶") }), hero: (t) => ({ ...calm, still: t > 2.4 && t < 3.5, sign: on(t, 2.55, 3.3, "…") }) },
  // Una vuelta de la victoria. Y otra. Y el mundo sigue girando.
  { id: "vueltas", hero: (t) => ({ ...calm, spin: smooth((t - 1.4) / 1.5) * Math.PI * 6, lean: t > 2.8 ? Math.sin((t - 2.8) * 9) * 0.3 * (1 - smooth((t - 3.2) / 0.7)) : 0, still: t > 2.8, sign: on(t, 2.85, 3.8, "✶ ✶") }), giver: (t) => ({ ...calm, sign: on(t, 3, 3.7, "?") }) },
  // Aaa… aaa… ¡chis! Quien juega sale volando.
  { id: "estornudo", giver: (t) => ({ ...calm, still: t > 1.3 && t < 3, lean: -0.42 * span(t, 1.5, 2.35, 0.8, 0.08) + 0.6 * span(t, 2.38, 2.6, 0.08, 0.3), sign: on(t, 1.6, 2.35, "…") ?? on(t, 2.4, 2.9, "!") }), hero: (t) => ({ ...calm, hop: arc(t, 2.42, 2.85) * 0.5, flat: span(t, 2.7, 3.3), sign: on(t, 2.45, 3, "¡!") }) },
  // Tanto cuidar agota: se duerme de pie, se vence y despierta de un brinco.
  { id: "siesta", giver: (t) => ({ ...calm, still: t < 3.05, lean: 0.55 * smooth((t - 1.4) / 1.5) * (1 - smooth((t - 3) / 0.12)), hop: arc(t, 3.02, 3.45) * 0.4, sign: on(t, 1.6, 2.95, "z z") ?? on(t, 3.02, 3.7, "!") }), hero: () => calm },
];
export const blooperAt = (step: number) => BLOOPERS[step % BLOOPERS.length];

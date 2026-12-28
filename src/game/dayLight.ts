import * as THREE from "three";

/**
 * Hora del cielo: la del calendario del juego (o la del reloj de quien juega, si
 * así lo prefiere), más lo que se haya dormido.
 * Todo sale de una tabla de momentos y entre uno y otro se mezcla.
 */
interface Moment { at: number; sky: number; soil: number; hemi: number; amb: number; ambient: number; sun: number; beam: number; top: number; low: number; dark: number }
const MOMENTS: readonly Moment[] = [
  { at: 0, sky: 0xa9b4e2, soil: 0x34374c, hemi: 1.2, amb: 0xa3a6cc, ambient: 0.72, sun: 0xccd2f2, beam: 0.85, top: 0x101a3a, low: 0x33477c, dark: 1 },
  { at: 5.6, sky: 0xb0b8e4, soil: 0x383a4e, hemi: 1.22, amb: 0xaaaccf, ambient: 0.7, sun: 0xd0d2f2, beam: 0.9, top: 0x1a2650, low: 0x5a6ba0, dark: 1 },
  { at: 7, sky: 0xffd9d0, soil: 0x4a3a40, hemi: 1.4, amb: 0xffd2c4, ambient: 0.5, sun: 0xffc6a0, beam: 1.6, top: 0x7fa6d8, low: 0xffc9b0, dark: 0.15 },
  { at: 9, sky: 0xfff1e0, soil: 0x4a3b2a, hemi: 1.55, amb: 0xffe9d6, ambient: 0.46, sun: 0xffe9c6, beam: 2.2, top: 0x6fb4e6, low: 0xd8eef2, dark: 0 },
  { at: 13, sky: 0xfff4df, soil: 0x4a3527, hemi: 1.6, amb: 0xffe9cd, ambient: 0.45, sun: 0xffe4bd, beam: 2.3, top: 0x5faae4, low: 0xcfeaf2, dark: 0 },
  { at: 17.5, sky: 0xffecc8, soil: 0x4e382a, hemi: 1.55, amb: 0xffdfb6, ambient: 0.45, sun: 0xffd29a, beam: 2.25, top: 0x6aa6d8, low: 0xffe6bc, dark: 0 },
  { at: 19.6, sky: 0xffcaa0, soil: 0x523a3c, hemi: 1.4, amb: 0xffb894, ambient: 0.5, sun: 0xff9f68, beam: 1.85, top: 0x5a6fb4, low: 0xffa878, dark: 0.25 },
  { at: 20.8, sky: 0xb0a0e4, soil: 0x2e2a44, hemi: 1.25, amb: 0xa494d0, ambient: 0.66, sun: 0xc0aef0, beam: 1.05, top: 0x283566, low: 0xa87aa6, dark: 0.85 },
  { at: 22, sky: 0xa9b4e2, soil: 0x34374c, hemi: 1.2, amb: 0xa3a6cc, ambient: 0.72, sun: 0xccd2f2, beam: 0.85, top: 0x101a3a, low: 0x33477c, dark: 1 },
];
export type SkyClock = "game" | "real" | "day" | "night";
export const SKY_CLOCKS: ReadonlyArray<{ id: SkyClock; label: string }> = [{ id: "game", label: "Hora del juego" }, { id: "real", label: "Hora real" }, { id: "day", label: "Siempre de día" }, { id: "night", label: "Siempre de noche" }];
const KEY = "raton-bombero:cielo:v1";
export function loadClock(): SkyClock { try { const v = localStorage.getItem(KEY); return SKY_CLOCKS.some((c) => c.id === v) ? v as SkyClock : "game"; } catch { return "game"; } }
export function saveClock(mode: SkyClock) { try { localStorage.setItem(KEY, mode); } catch { /* sin almacenamiento */ } }

export interface Daylight { sky: THREE.Color; soil: THREE.Color; amb: THREE.Color; sun: THREE.Color; top: THREE.Color; low: THREE.Color; hemi: number; ambient: number; beam: number; dark: number }
export function daylightAt(hour: number): Daylight {
  const h = ((hour % 24) + 24) % 24;
  let i = MOMENTS.length - 1; while (MOMENTS[i].at > h) i--;
  const a = MOMENTS[i], b = MOMENTS[(i + 1) % MOMENTS.length], end = i + 1 < MOMENTS.length ? b.at : 24, k = (h - a.at) / (end - a.at);
  const mix = (key: "sky" | "soil" | "amb" | "sun" | "top" | "low") => new THREE.Color(a[key]).lerp(new THREE.Color(b[key]), k), num = (key: "hemi" | "ambient" | "beam" | "dark") => a[key] + (b[key] - a[key]) * k;
  return { sky: mix("sky"), soil: mix("soil"), amb: mix("amb"), sun: mix("sun"), top: mix("top"), low: mix("low"), hemi: num("hemi"), ambient: num("ambient"), beam: num("beam"), dark: num("dark") };
}
export class DayClock {
  mode: SkyClock = loadClock();
  /** Horas dormidas en la carpa: no se guardan. */
  private slept = 0;
  now: () => number = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
  /** Hora del calendario del juego, y cómo se adelanta al dormir. */
  game: { hour: () => number; skip: (hours: number) => void } | null = null;
  get hour() { if (this.mode === "game" && this.game) return this.game.hour(); return ((this.mode === "real" || this.mode === "game" ? this.now() : this.mode === "day" ? 11 : 23.5) + this.slept) % 24; }
  get light() { return daylightAt(this.hour); }
  get night() { return this.light.dark > 0.6; }
  /** Duerme hasta que cambie la luz: al alba si es de noche; hasta las diez de la noche si es de día. */
  sleep() { const h = this.hour; if (this.mode === "game" && this.game) { this.game.skip(((this.night ? 7.5 : 22) - h + 24) % 24); return; } this.slept = (this.slept + ((this.night ? 7.5 : 22) - h + 24) % 24) % 24; }
  set(mode: SkyClock) { this.mode = mode; this.slept = 0; saveClock(mode); }
  reset() { this.slept = 0; }
}
/** Cielo en degradado, pintado una vez y vuelto a teñir. */
export class SkyGradient {
  private canvas = document.createElement("canvas");
  readonly texture: THREE.CanvasTexture;
  constructor() { this.canvas.width = 4; this.canvas.height = 128; this.texture = new THREE.CanvasTexture(this.canvas); this.texture.colorSpace = THREE.SRGBColorSpace; }
  paint(top: THREE.Color, low: THREE.Color) {
    const g = this.canvas.getContext("2d");
    if (!g) return;
    const fill = g.createLinearGradient(0, 0, 0, 128), mid = top.clone().lerp(low, 0.45);
    fill.addColorStop(0, `#${top.getHexString()}`); fill.addColorStop(0.34, `#${mid.getHexString()}`); fill.addColorStop(0.62, `#${low.getHexString()}`); fill.addColorStop(1, `#${low.getHexString()}`);
    g.fillStyle = fill; g.fillRect(0, 0, 4, 128); this.texture.needsUpdate = true;
  }
}

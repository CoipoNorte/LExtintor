/**
 * Voz leída: los diálogos en voz alta con el lector de texto que ya trae el
 * navegador o el sistema. No descarga nada ni envía texto por su cuenta; qué
 * voces hay depende del equipo, y se prefieren las de Chile y Latinoamérica.
 */
export interface VoiceLike { lang: string; name: string; localService?: boolean }
const LATIN = ["es-cl", "es-419", "es-mx", "es-us", "es-ar", "es-co", "es-pe", "es-ve", "es-uy", "es-ec", "es-bo", "es-py", "es-cr", "es-gt", "es-pa", "es-do", "es-hn", "es-ni", "es-sv", "es-pr", "es-cu"];
const code = (v: VoiceLike) => v.lang.toLowerCase().replace("_", "-");
/** De más a menos cercana: Chile, el resto de Latinoamérica y, si no hay otra, cualquier español. */
export function rankVoices<T extends VoiceLike>(voices: readonly T[]): T[] {
  const rank = (v: T) => { const c = code(v), i = LATIN.indexOf(c); return i >= 0 ? i : c.startsWith("es") ? 100 : 999; };
  return voices.filter((v) => rank(v) < 999).sort((a, b) => rank(a) - rank(b) || Number(!!b.localService) - Number(!!a.localService));
}
/** A cada quien, siempre la misma voz entre las latinas que haya. */
export function voiceFor<T extends VoiceLike>(voices: readonly T[], who: string): T | null {
  const list = rankVoices(voices), latin = list.filter((v) => LATIN.includes(code(v))), pool = latin.length ? latin : list;
  let h = 0; for (const ch of who) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return pool.length ? pool[h % Math.min(pool.length, 6)] : null;
}
/** Lo que se lee: sin comillas, emojis ni signos que el lector pronuncie. */
export const spoken = (text: string) => text.replace(/[«»"“”*_~]/g, "").replace(/\p{Extended_Pictographic}/gu, "").replace(/…/g, ", ").replace(/\s*[·•]\s*/g, ", ").replace(/\s+/g, " ").trim();

const engine = () => (typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined" ? window.speechSynthesis : null);
class ReadAloud {
  /** Verdadero cuando se eligió voz leída en vez de tarareo. */
  on = false;
  volume = 0.5;
  private voices: SpeechSynthesisVoice[] = [];
  private listening = false;
  /** Se prepara al activarlo: en varios navegadores la lista de voces llega tarde. */
  set(on: boolean, volume: number) {
    this.volume = volume;
    if (this.on && !on) this.stop();
    this.on = on;
    const tts = engine(); if (!on || !tts) return;
    this.voices = tts.getVoices();
    if (!this.listening) { this.listening = true; tts.addEventListener?.("voiceschanged", () => { this.voices = tts.getVoices(); }); }
  }
  /** Hay lector y una voz en español. Si no, se sigue tarareando. */
  get ready() { const tts = engine(); if (!this.on || !tts) return false; if (!this.voices.length) this.voices = tts.getVoices(); return rankVoices(this.voices).length > 0; }
  /** Nombre de la voz que sonaría, para enseñarla en Ajustes. */
  get sample() { return voiceFor(this.voices, "")?.name ?? null; }
  say(text: string, who = "", pitch = 1) {
    const tts = engine(), voice = this.ready ? voiceFor(this.voices, who) : null, line = spoken(text);
    if (!tts || !voice) return false;
    tts.cancel();
    if (!line || this.volume <= 0) return true;
    const say = new SpeechSynthesisUtterance(line);
    say.voice = voice; say.lang = voice.lang; say.volume = Math.min(1, this.volume * 1.6); say.rate = 1.06; say.pitch = Math.max(0.6, Math.min(1.6, pitch));
    tts.speak(say); return true;
  }
  stop() { engine()?.cancel(); }
}
export const readAloud = new ReadAloud();

import { paintFace, type RabbitRig } from "./npc";

/**
 * Actuación: lee cada frase, adivina con qué ánimo se dice y mueve el cuerpo
 * para contarlo. Sirve para cualquiera con cuerpo de conejo, en todos los mapas.
 */
export type Feeling = "calm" | "joy" | "laugh" | "surprise" | "ask" | "sad" | "secret" | "alarm" | "think" | "proud" | "love" | "deny" | "greet" | "grumpy" | "sleepy" | "point";

const RULES: Array<[Feeling, RegExp]> = [
  ["laugh", /\bja(,? ja)+|jaja|je, je|¡ja!|\bme parto\b|chiste|cosquillas/i],
  ["alarm", /fuego|incendio|¡cuidado|¡corre|¡alto|¡rápido|peligro|se quema|¡ayuda|explot/i],
  ["secret", /secreto|no se lo digas|entre tú y yo|shh|psst|en voz baja|que no se entere|no lo cuentes/i],
  ["love", /te quiero|precios[oa]|guapísim|coraz[oó]n|abrazo|margaritas|me encanta|enamorad/i],
  ["sad", /triste|echo de menos|perd[íi] |se fue|sol[oa]s? en|llor|da pena|lo siento|ojalá/i],
  ["sleepy", /siesta|sueño\b|dormi|bostez|cansad|zzz/i],
  ["greet", /^¡?(hola|buenas|bienvenid|hombre, visita|vaya, el de|qué gusto verte|¡hey)/i],
  ["surprise", /¡(ay|uy|oh|anda|caramba|por mis|madre m[íi]a|qué|cómo|lo has visto|no me digas)\b|¿de verdad|increíble|de repente|¡zas|¡pum/i],
  ["grumpy", /\bhmf|manía|harto|otra vez tú|ni hablar|prohibid|quién ha tocado|enfad|terquedad/i],
  ["proud", /récord|orgullo|mejor que|lo hice yo|soy (el|la) |gané|campe[óo]n|perfecto/i],
  ["point", /mira |ahí |allí |allá|por aquí|detrás de|enfrente|al norte|al fondo|a la derecha/i],
  ["deny", /^no[,. ]|^nada de|nunca|jamás|imposible/i],
  ["think", /…|\.\.\.|creo que|quizá|tal vez|me pregunto|a veces pienso|digo yo|supongo/i],
];
export function feelingOf(sentence: string): Feeling {
  const text = sentence.trim();
  for (const [feeling, rule] of RULES) if (rule.test(text)) return feeling;
  if (/\?/.test(text)) return "ask";
  return /!/.test(text) ? "joy" : "calm";
}
export interface Beat { end: number; feeling: Feeling; /** De 0 a 1: exclamar y alargar suben la intensidad. */ force: number }
export function beatsOf(text: string): Beat[] {
  const beats: Beat[] = [];
  const cut = /[^.!?…]+[.!?…»)]*\s*/g;
  for (let m = cut.exec(text); m; m = cut.exec(text)) {
    const part = m[0];
    const force = Math.min(1, 0.55 + (part.match(/[!¡]/g)?.length ?? 0) * 0.17 + (/[A-ZÁÉÍÓÚÑ]{3,}/.test(part) ? 0.3 : 0));
    beats.push({ end: m.index + part.length, feeling: feelingOf(part), force });
  }
  return beats.length ? beats : [{ end: text.length, feeling: feelingOf(text), force: 0.55 }];
}
/** Lo que asoma sobre la cabeza al empezar una frase con fuerza. */
export const EMOTES: Partial<Record<Feeling, string>> = { laugh: "¡ja!", alarm: "!!", secret: "psst", love: "♥", surprise: "!", ask: "?", proud: "★", think: "…", joy: "♪", sad: "…", sleepy: "zzz", grumpy: "¡hmf!" };

/** Postura: brazos [x, z] izquierdo y derecho (z positivo, hacia fuera), cabeza, tronco, orejas, ojos y salto. */
interface Stance { arms: [number, number, number, number]; head: [number, number, number]; lean: number; tilt: number; ears: number; eyes: number; hop: number; mouth: number }
const REST: Stance = { arms: [0, 0, 0, 0], head: [0, 0, 0], lean: 0, tilt: 0, ears: 0, eyes: 1, hop: 0, mouth: 0 };
function stance(feeling: Feeling, t: number, age: number): Stance {
  const s = (speed: number, shift = 0) => Math.sin(t * speed + shift);
  const jolt = Math.max(0, 1 - age * 2.4);
  switch (feeling) {
    case "joy": return { ...REST, arms: [-1.5 + s(7) * 0.3, 0.55, -1.6 + s(7, 1) * 0.3, 0.55], head: [-0.08, 0, s(5) * 0.08], ears: 0.14, hop: Math.abs(s(6)) * 0.035 };
    case "laugh": return { ...REST, arms: [-0.85, -0.3, -0.85, -0.3], head: [-0.24 + s(16) * 0.05, 0, s(4) * 0.06], lean: -0.1 + s(16) * 0.035, ears: -0.1 + s(16) * 0.08, eyes: 0.3, hop: Math.abs(s(14)) * 0.02, mouth: 0.6 };
    case "surprise": return { ...REST, arms: [-2.1, 0.75, -2.1, 0.75], head: [-0.16, 0, 0], lean: -0.13 * jolt - 0.04, ears: 0.3 + jolt * 0.2, eyes: 1.38, hop: jolt * 0.11, mouth: 0.75 };
    case "alarm": return { ...REST, arms: [-2.5 + s(18) * 0.18, 0.5, -2.5 + s(18, 2) * 0.18, 0.5], head: [0, s(9) * 0.28, 0], lean: 0.06, ears: 0.25 + s(18) * 0.08, eyes: 1.3, hop: Math.abs(s(12)) * 0.03, mouth: 0.4 };
    case "ask": return { ...REST, arms: [-0.75, 0.85, -0.95, 0.9], head: [-0.05, 0, 0.24], lean: 0.05, tilt: 0.05, ears: 0.1, eyes: 1.12 };
    case "sad": return { ...REST, arms: [-0.12, -0.05, -0.12, -0.05], head: [0.34, 0, s(1.2) * 0.05], lean: 0.12, ears: -0.55, eyes: 0.6 };
    case "secret": return { ...REST, arms: [-0.3, 0.1, -2.05, -0.55], head: [0.1, s(2.4) * 0.22, -0.1], lean: 0.2, tilt: -0.06, ears: -0.15, eyes: 0.8 };
    case "love": return { ...REST, arms: [-1.35, -0.55, -1.35, -0.55], head: [-0.04, 0, s(2.2) * 0.16], tilt: s(2.2) * 0.07, ears: 0.05, eyes: 0.55, hop: Math.abs(s(2.2)) * 0.012 };
    case "think": return { ...REST, arms: [-0.95, -0.45, -2.05, -0.38], head: [-0.17, 0.2, 0.12], lean: -0.03, eyes: 0.85 };
    case "proud": return { ...REST, arms: [-0.45, 0.95, -0.45, 0.95], head: [-0.2, 0, 0], lean: -0.13, ears: 0.18, eyes: 0.7 };
    case "deny": return { ...REST, arms: [-1.15 + s(8) * 0.12, 0.35 + s(8) * 0.3, -1.15 + s(8) * 0.12, 0.35 - s(8) * 0.3], head: [0.03, s(8) * 0.3, 0], ears: -0.05 };
    case "greet": return { ...REST, arms: [-0.3, 0.1, -2.65, 0.4 + s(9) * 0.34], head: [-0.06, 0, 0.1], ears: 0.15, hop: jolt * 0.05 };
    case "grumpy": return { ...REST, arms: [-1.05, -0.62, -1.05, -0.62], head: [0.12, -0.18, 0], lean: 0.03, ears: -0.4, eyes: 0.55 };
    case "sleepy": return { ...REST, arms: [-0.2, 0.05, -1.9, -0.45], head: [-0.2 * Math.max(0, s(1.5)) + 0.12, 0, 0.12], ears: -0.35, eyes: 0.3, mouth: Math.max(0, s(1.5)) * 0.7 };
    case "point": return { ...REST, arms: [-0.25, 0.1, -1.55, 0.72], head: [0, -0.18, 0], lean: 0.05, ears: 0.08 };
    default: return { ...REST, arms: [-0.4 + s(2) * 0.1, 0.2, -0.85 + s(2.7) * 0.22, 0.3], head: [0, 0, s(2) * 0.06] };
  }
}

export class Acting {
  feeling: Feeling = "calm";
  private text = "";
  private beats: Beat[] = [];
  private at = -1;
  private age = 0;
  private weight = 0;
  private force = 0.55;
  private now: Stance = { ...REST, arms: [...REST.arms], head: [...REST.head] };
  /** Sigue la frase que se está diciendo. Devuelve el gesto nuevo, si acaba de cambiar. */
  follow(text: string, revealed: number, dt: number): Feeling | null {
    this.age += dt;
    if (text !== this.text) { this.text = text; this.beats = text ? beatsOf(text) : []; this.at = -1; }
    if (!text) { this.at = -1; return null; }
    const found = this.beats.findIndex((beat) => revealed < beat.end);
    const at = found < 0 ? this.beats.length - 1 : found;
    if (at === this.at) return null;
    const before = this.feeling;
    this.at = at;
    this.feeling = this.beats[at].feeling;
    this.force = this.beats[at].force;
    if (this.feeling === before && at > 0) return null;
    this.age = 0;
    return this.feeling;
  }
  /** Se suma a lo que ya hizo `animateRabbit`. */
  pose(rig: RabbitRig, t: number, dt: number, energy: number, on = true) {
    this.weight += ((on ? 1 : 0) - this.weight) * Math.min(1, dt * 7);
    const { weight, now } = this;
    if (weight < 0.01) return;
    const goal = stance(this.feeling, t, this.age);
    // Fuerte al empezar y más suave al rato; cada sílaba empuja un poco.
    const k = this.force * (0.72 + 0.28 * Math.exp(-this.age * 0.8)) + energy * 0.08;
    const pull = Math.min(1, dt * 11);
    goal.arms.forEach((v, i) => { now.arms[i] += (v - now.arms[i]) * pull; });
    goal.head.forEach((v, i) => { now.head[i] += (v * k * 1.3 - now.head[i]) * pull; });
    for (const key of ["lean", "tilt", "ears", "hop", "mouth"] as const) now[key] += (goal[key] * k * 1.25 - now[key]) * pull;
    now.eyes += (goal.eyes - now.eyes) * pull;
    const arm = (joint: { rotation: { x: number; z: number } }, side: number, i: number) => {
      joint.rotation.x += (now.arms[i] - joint.rotation.x) * weight * Math.min(1, k + 0.15);
      joint.rotation.z += (side * now.arms[i + 1] - joint.rotation.z) * weight * Math.min(1, k + 0.15);
    };
    // Con algo en las patas no se suelta: gesticula lo que queda libre.
    if (rig.holding === "none" || rig.holding === "right") arm(rig.armL, -1, 0);
    if (rig.holding === "none") arm(rig.armR, 1, 2);
    rig.head.rotation.x += now.head[0] * weight; rig.head.rotation.y += now.head[1] * weight; rig.head.rotation.z += now.head[2] * weight;
    rig.body.rotation.x += now.lean * weight; rig.body.rotation.z += now.tilt * weight;
    rig.body.position.y += now.hop * weight;
    rig.ears.rotation.x -= now.ears * weight * 0.6;
    rig.earL.rotation.z += now.ears * weight * 0.25; rig.earR.rotation.z -= now.ears * weight * 0.25;
    if (rig.eyes.scale.y > 0.2) rig.eyes.scale.y *= 1 + (now.eyes - 1) * weight;
    const open = Math.max(0, now.mouth) * weight * (energy > 0.05 || this.age < 0.9 ? 1 : 0);
    // Con fuerza se pone la cara del ánimo; en calma, la suya.
    if (weight > 0.45 && this.feeling !== "calm") { paintFace(rig, this.feeling, energy); if (rig.face.now.mouth) return; }
    if (open > 0.1) { rig.mouth.visible = true; rig.mouth.scale.y = Math.max(rig.mouth.scale.y, 0.004 + open * 0.02); }
  }
}
/** Gira la cabeza lo que el cuerpo no alcanzó, para mirar a los ojos. */
export function meetEyes(rig: Pick<RabbitRig, "head">, facing: number, from: { x: number; z: number }, to: { x: number; z: number }) {
  const turn = Math.atan2(to.x - from.x, to.z - from.z) - facing;
  rig.head.rotation.y += Math.max(-0.75, Math.min(0.75, Math.atan2(Math.sin(turn), Math.cos(turn))));
}

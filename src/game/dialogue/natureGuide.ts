import { LOOK_HERE, NATURE_LINES, NATURE_POSE, type NatureTopic } from "./natureLines";
import type { Gesture } from "../actors/habits";
import { BIRD_KINDS, BUG_KINDS } from "./fieldLines";
import type { LevelDef } from "../world/levelTypes";

/** Segundos entre comentarios y entre paradas para mirar algo de cerca. */
const CHAT_EVERY: [number, number] = [13, 22];
const AWE_EVERY = 48;
const AWE_MIN = 1.2;
const REACH = 4.6;

export interface GuideHost {
  level: LevelDef;
  player: { x: number; z: number; facing: number };
  /** Metros hasta el agua más cercana, y hacia dónde queda. */
  water: (x: number, z: number) => { distance: number; x: number; z: number };
  speak: (ch: string, voice: number) => void;
}
interface Subject { topic: NatureTopic; x: number; z: number }
/** Lo que se está señalando, para que aparezca de verdad. */
export interface Creature { kind: "bird" | "bug"; species: number }
interface Caption { name: string; text: string; revealed: number }

/**
 * Lola (o Anya) va señalando lo que hay alrededor. A veces basta un comentario
 * al paso; otras hace parar y mirar: la escena dura unos segundos y se corta
 * con cualquier movimiento.
 */
export class NatureGuide {
  caption: Caption | null = null;
  /** Parada en marcha: qué se mira y con qué gesto. */
  awe: { subject: Subject; time: number; span: number; gesture: Gesture; gaze: -1 | 0 | 1; creature: Creature | null } | null = null;
  private wait = 6;
  private sinceAwe = 26;
  private letters = 0;
  private hold = 0;
  private turn = new Map<NatureTopic, number>();
  private last: NatureTopic | null = null;

  constructor(private host: GuideHost, private readonly random: () => number = Math.random) {}

  /** Frase siguiente de un tema. Empieza en un punto distinto cada partida. */
  line(topic: NatureTopic): string {
    const lines = NATURE_LINES[topic];
    const at = this.turn.get(topic) ?? Math.floor(this.random() * lines.length);
    this.turn.set(topic, at + 1);
    return lines[at % lines.length];
  }

  /** Lo que se puede señalar desde aquí. */
  subjects(): Subject[] {
    const { player, level } = this.host;
    const found: Subject[] = [];
    let tree: Subject | null = null;
    let near = REACH;
    for (const f of level.furniture) {
      const d = Math.hypot(f.x - player.x, f.z - player.z);
      if (d > REACH) continue;
      if (f.kind === "rock" || f.kind === "log" || f.kind === "stump") found.push({ topic: "bichos", x: f.x, z: f.z });
      else if (f.kind === "flower" && d < 2.4) found.push({ topic: "flores", x: f.x, z: f.z });
      else if ((f.kind === "tree" || f.kind === "araucaria" || f.kind === "bigpine" || f.kind === "oak") && d < near) { near = d; tree = { topic: "arboles", x: f.x, z: f.z }; }
    }
    if (tree) found.push(tree, { ...tree, topic: "aves" });
    const water = this.host.water(player.x, player.z);
    if (water.distance < 3) found.push({ topic: "peces", x: water.x, z: water.z });
    return found;
  }

  private pick(): Subject {
    const { player, level } = this.host;
    const options = this.subjects().filter((s) => s.topic !== this.last);
    const general = options.length === 0 || this.random() < 0.3;
    if (!general) return options[Math.floor(this.random() * options.length)];
    const pool: NatureTopic[] = level.wild?.kind === "ancient" ? ["misterio", "misterio", "cuidado"] : ["cuidado", "datos"];
    return { topic: pool[Math.floor(this.random() * pool.length)], x: player.x + Math.sin(player.facing) * 3, z: player.z + Math.cos(player.facing) * 3 };
  }

  /** Ave o bicho que toca: van pasando todos antes de repetir. */
  private creature(topic: NatureTopic): Creature | null {
    if (topic !== "aves" && topic !== "bichos") return null;
    const kinds = topic === "aves" ? BIRD_KINDS : BUG_KINDS;
    const at = this.seen[topic] ??= Math.floor(this.random() * kinds.length);
    this.seen[topic] = at + 1;
    return { kind: topic === "aves" ? "bird" : "bug", species: at % kinds.length };
  }
  private seen: Partial<Record<NatureTopic, number>> = {};

  say(name: string, text: string) {
    this.caption = { name, text, revealed: 0 };
    this.letters = 0;
    this.hold = 2.6 + text.length * 0.025;
  }

  /** Empieza una parada. Las pruebas también la llaman directamente. */
  stopAndLook(name: string, subject = this.pick()) {
    const pose = NATURE_POSE[subject.topic];
    const creature = this.creature(subject.topic);
    const kind = creature && (creature.kind === "bird" ? BIRD_KINDS : BUG_KINDS)[creature.species];
    const text = `${LOOK_HERE[Math.floor(this.random() * LOOK_HERE.length)]} ${kind ? `${kind.name}. ${kind.fact}` : this.line(subject.topic)}`;
    this.say(name, text);
    this.last = subject.topic;
    this.sinceAwe = 0;
    this.awe = { subject, time: 0, span: 2.4 + text.length * 0.052, ...pose, creature };
  }

  /** `name`: quién acompaña y sabe de esto, o null. `free`: no está pasando nada más. */
  update(dt: number, name: string | null, free: boolean, moving: boolean) {
    this.type(dt);
    if (!name) { this.end(); return; }
    this.sinceAwe += dt;
    if (this.awe) {
      this.awe.time += dt;
      if (this.awe.time > this.awe.span || !free || moving && this.awe.time > AWE_MIN) this.awe = null;
      return;
    }
    if (!free || this.caption) return;
    if ((this.wait -= dt) > 0) return;
    this.wait = CHAT_EVERY[0] + this.random() * (CHAT_EVERY[1] - CHAT_EVERY[0]);
    if (this.sinceAwe > AWE_EVERY && this.subjects().length > 0) { this.stopAndLook(name); return; }
    const subject = this.pick();
    this.last = subject.topic;
    this.say(name, this.line(subject.topic));
  }

  private type(dt: number) {
    const { caption } = this;
    if (!caption) return;
    if (caption.revealed >= caption.text.length) {
      if ((this.hold -= dt) <= 0) this.caption = null;
      return;
    }
    this.letters += dt;
    while (this.letters > 0.034 && caption.revealed < caption.text.length) {
      this.letters -= 0.034;
      this.host.speak(caption.text[caption.revealed++], 1.18);
    }
  }

  /** Un toque completa el texto; el siguiente lo quita. */
  skip() {
    if (!this.caption) return;
    if (this.caption.revealed < this.caption.text.length) this.caption.revealed = this.caption.text.length;
    else { this.caption = null; this.awe = null; }
  }

  end() {
    this.awe = null;
    this.caption = null;
  }
}

import { GOALS, medal, MEDALS } from "../rules/tokens";

/**
 * Escalera de medallas: mientras se juega se ve cuánto falta para la siguiente,
 * dónde quedó la mejor marca propia y se celebra cada peldaño en el momento.
 */
export interface LadderHud { /** De 0 a 1. */ now: number; best: number | null; got: number; steps: number[]; next: string | null }
export interface Cheer { text: string; level: number }
const LINES = ["", "¡Bronce! Ahora, a brillar.", "¡Plata! Eso ya se cuenta en la sobremesa.", "¡ORO! Que alguien avise a la abuela."] as const;

export class Ladder {
  private got = 0;
  private beaten = false;
  private last = 0;
  private readonly marks: readonly number[] | null;
  constructor(private game: string, private record: number | undefined) {
    const goal = GOALS[game];
    // Contra el reloj no hay escalera: solo se sabe al llegar.
    this.marks = goal && !goal.low ? goal.marks : null;
  }
  /** Lo que haya que celebrar en este instante, si algo. */
  step(value: number | null): Cheer | null {
    if (!this.marks || value === null) return null;
    this.last = value;
    const got = medal(this.game, value);
    if (got > this.got) { this.got = got; return { text: LINES[got], level: got }; }
    if (!this.beaten && this.record && value > this.record) { this.beaten = true; return { text: "¡Superaste tu mejor marca!", level: 1 }; }
    return null;
  }
  hud(): LadderHud | null {
    const { marks, last, record } = this;
    if (!marks) return null;
    // Cada peldaño ocupa un tercio: así el bronce no se ve minúsculo junto al oro.
    const at = (v: number) => { let from = 0; for (let i = 0; i < 3; i++) { if (v < marks[i]) return (i + Math.max(0, v - from) / (marks[i] - from)) / 3; from = marks[i]; } return 1; };
    return { now: at(last), best: record ? at(record) : null, got: this.got, steps: [1 / 3, 2 / 3, 1], next: this.got < 3 ? `${MEDALS[this.got + 1]}: faltan ${Math.ceil(marks[this.got] - last)}` : "¡Oro!" };
  }
  /** Al acabar cerca de un peldaño, se dice: dan ganas de otra. */
  almost(value: number): string | null {
    if (!this.marks) return null;
    const next = this.marks.find((m) => value < m);
    return next && value > 0 && value >= next * 0.7 ? `¡Casi! Te faltó${next - value > 1 ? "aron" : ""} ${Math.ceil(next - value)} para ${MEDALS[this.marks.indexOf(next) + 1].toLowerCase()}.`.replace("faltóaron", "faltaron") : null;
  }
}
/** Lo que lleva sumado un juego, se llame como se llame por dentro. */
export function tallyOf(game: object): number | null {
  const o = game as Record<string, unknown>, inner = o.game as Record<string, unknown> | undefined;
  for (const v of [o.score, o.points, o.picked, o.height, o.total, inner?.score]) if (typeof v === "number" && Number.isFinite(v)) return v;
  return null;
}

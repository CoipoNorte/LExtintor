import { BUS_LINES } from "../sites/wayfinding";
import type { ScenarioId } from "../world/scenarios";
import { ZONE_LABEL } from "../rules/agenda";
import { isOpen, needs, openZones } from "../rules/journey";
import { markZone } from "../save/storage";
import { audio } from "../audio/audio";
import type { TriumphHud } from "./types";
import { System } from "./system";

export type Win = Omit<TriumphHud, "key">;
/** Las cuatro patitas: la firma musical del juego. */
const PAWS = [67, 72, 74, 79];
const SHOW = 6.5;

/**
 * Lo bien hecho se celebra: el personaje salta, llegan las monedas y los puntos,
 * suena la firma del juego y una tarjeta enseña el mensaje de quien lo encargó.
 * Van de uno en uno y nunca encima de una conversación.
 */
export class Triumph extends System {
  now: TriumphHud | null = null;
  private queue: Win[] = [];
  private left = 0;
  private key = 0;
  private bells: Array<{ at: number; midi: number }> = [];
  private known: Set<ScenarioId> | null = null;

  win(win: Win) { this.queue.push(win); }
  skip() { if (this.now) { this.left = 0.01; } }
  clear() { this.queue = []; this.now = null; this.left = 0; this.bells = []; }

  /** Se llegó y se habló con quien recibe: el lugar queda en el menú y quizá abre otros. */
  discover(id: ScenarioId) {
    this.known ??= new Set(openZones());
    markZone(id);
    this.win({ title: `Descubriste ${["gasolinera", "fundidora", "playa", "represa", "reserva"].includes(id) ? "la" : "el"} ${ZONE_LABEL[id]}`, say: "Ya puedes volver cuando quieras desde el menú." });
    this.look();
  }
  /** ¿Se abrió algún lugar desde la última vez? */
  look() {
    if (!this.known) { this.known = new Set(openZones()); return; }
    const fresh = openZones().filter((id) => !this.known!.has(id));
    if (!fresh.length) return;
    fresh.forEach((id) => this.known!.add(id));
    this.win({ title: fresh.length > 1 ? "¡Se abren lugares nuevos!" : "¡Se abre un lugar nuevo!", say: `${fresh.length > 4 ? "El Metro y los buses ya paran" : fresh.every((id) => BUS_LINES.azul.stops.includes(id)) ? "El bus azul ya para" : fresh.includes("laboratorio") ? "El bus rojo ya para" : "El Metro ya para"} ahí. Falta que llegues y te presentes.`, places: fresh.map((id) => ZONE_LABEL[id]) });
  }
  /** ¿Se puede viajar? Si no, se dice qué falta. */
  allow(station: string): boolean {
    const id = station as ScenarioId;
    if (!ZONE_LABEL[id] || isOpen(id)) return true;
    this.g.callbacks.onToast(`${ZONE_LABEL[id]}: todavía no. ${needs(id)}`, "info");
    return false;
  }

  update(dt: number) {
    for (const bell of this.bells) if ((bell.at -= dt) <= 0) audio.pianoNote(bell.midi, 0.9, 0.7);
    this.bells = this.bells.filter((b) => b.at > 0);
    if (this.now) {
      if ((this.left -= dt) <= 0) { this.now = null; this.g.report.emitHud(); }
      return;
    }
    if (!this.queue.length || this.g.talk.inDialogue || this.g.flight || this.g.arcade || this.g.veil.busy || this.g.phase !== "playing") return;
    // Dos premios a la vez se cuentan juntos si son del mismo asunto; si no, uno detrás de otro.
    const win = this.queue.shift()!;
    this.now = { ...win, key: ++this.key };
    this.left = SHOW + Math.min(4, (win.say?.length ?? 0) / 45);
    const { player } = this.g;
    if (Math.hypot(player.vx, player.vz) < 0.4 && !this.g.fires.length) player.facing = 0;
    this.g.cheer = Math.max(this.g.cheer, 2.6);
    this.g.burstConfetti(player.x, 1.2, player.z, win.places ? 70 : 40);
    if (win.coins) this.g.coinFx.toss(player.x, 1.2, player.z, Math.min(14, win.coins));
    if (win.points) this.g.marks.emitPopup(`+${win.points}`, player.x, 1.9, player.z, "puntos", "score");
    this.bells = PAWS.map((midi, i) => ({ at: 0.01 + i * 0.16, midi }));
    this.g.report.emitHud();
  }
}

import type { ActivityHud } from "../rules/campActivities";
import { STAKES } from "../rules/casino";
import { Arcade, type ArcadeStat } from "./stage";

/** Lo común a la ruleta y las tragaperras: apuesta, bolsa y elección con botones, flechas o mando. */
export abstract class CasinoTable extends Arcade {
  protected stake = 0;
  protected spinning = false;
  /** Premio ya decidido que aún no se ha cobrado: si se cierra a medias, se paga igual. */
  protected owed = 0;
  private prize = 0;
  private tilt = { x: 0, y: 0 };

  protected abstract spin(): void;
  /** Mueve la elección de la primera fila. */
  protected shift(_step: number) { /* sin primera fila */ }
  protected rows(): NonNullable<ActivityHud["choices"]> { return []; }
  protected get coins() { return this.host.coins?.left ?? 0; }
  protected get bet() { return STAKES[this.stake]; }

  protected action() { return this.spinning ? null : this.coins < 1 ? null : `${this.verb} · ${this.bet} ${this.bet === 1 ? "moneda" : "monedas"}`; }
  protected abstract verb: string;

  protected readChoices() {
    const { input } = this;
    const [x, y] = [Math.abs(input.move.x) > 0.5 ? Math.sign(input.move.x) : 0, Math.abs(input.move.y) > 0.5 ? Math.sign(input.move.y) : 0];
    if (!this.spinning) {
      if (x && x !== this.tilt.x) { this.shift(x); this.host.sfx("click", 0.4); }
      if (y && y !== this.tilt.y) this.raise(y);
    }
    this.tilt = { x, y };
    // Rozar la pantalla no gasta monedas: solo el botón o la tecla.
    if (input.pressed && !input.at && !this.spinning) this.pay();
  }
  private raise(step: number) {
    this.stake = Math.max(0, Math.min(STAKES.length - 1, this.stake + step));
    this.host.sfx("click", 0.4);
  }
  private pay() {
    if (this.coins < 1) { this.note("No te quedan monedas. Apaga focos o juega con los vecinos.", false, 2.4); return; }
    while (this.stake > 0 && this.coins < this.bet) this.stake -= 1;
    if (!this.host.coins?.spend(this.bet)) return;
    this.spinning = true;
    this.spin();
  }
  protected collect(): number {
    const won = this.owed;
    this.owed = 0;
    this.spinning = false;
    if (won > 0) {
      this.host.coins?.add(won);
      this.prize = Math.max(this.prize, won);
      this.host.buzz(won >= this.bet * 8 ? [30, 40, 30, 40, 60] : [16, 30, 16]);
    }
    return won;
  }
  choose(id: string) {
    if (this.spinning) return;
    if (id.startsWith("stake-")) { this.stake = Math.max(0, STAKES.findIndex((n) => `stake-${n}` === id)); this.host.sfx("click", 0.4); }
  }
  protected stats(): ArcadeStat[] {
    return [{ label: "Monedas", value: String(this.coins) }, ...(this.prize ? [{ label: "Mejor premio", value: String(this.prize) }] : [])];
  }
  hud(): ActivityHud {
    const rows = [...this.rows(), { label: "Apuesta", items: STAKES.map((n, i) => ({ id: `stake-${n}`, label: String(n), on: i === this.stake, off: n > this.coins })) }];
    return { ...super.hud(), leave: "Volver al piso", choices: this.spinning ? null : rows };
  }
  dispose() {
    if (this.owed > 0) { this.host.coins?.add(this.owed); this.owed = 0; }
    super.dispose();
  }
}

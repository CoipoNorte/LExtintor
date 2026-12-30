import { FORMS, type Life, PACE, readPet } from "../arcade/flat/petLife";
import { audio } from "../audio/audio";
import { buzz } from "../input/pad";
import { System } from "./system";

/** Cada cuántos segundos se le cuenta el tiempo, y cuánto calla entre un aviso y otro. */
const BEAT = 5, QUIET = 240;
const CALLS = { food: "tiene hambre", fun: "se aburre", sick: "está malito", light: "quiere dormir a oscuras", clean: "pide que limpies" } as const;

/** MiPudu en la mochila: sigue viviendo mientras se juega, y pía cuando necesita algo. */
export class PocketPet extends System {
  private life: Life | null = null;
  private wait = 0;
  private hush = 20;
  get ready() { return this.g.gadgets.finds.pet === "ready"; }
  /** Lo que se lee en la mochila: quién es y qué le pasa. */
  status(): string {
    const { save, need } = this.life ??= readPet();
    if (save.form === "egg") return "Un huevo a punto";
    if (need) return CALLS[need].replace(/^./, (c) => c.toUpperCase());
    return save.tantrum ? "Te llama" : save.asleep ? "Duerme" : `${FORMS[save.form].name} está bien`;
  }
  get calling() { return !!this.life?.calling; }
  /** Se abre en cualquier lugar: el mundo espera mientras tanto. */
  open() {
    const { g } = this;
    if (!this.ready || g.demo || g.arcade || g.veil.busy) return;
    if (g.talk.inDialogue) { g.callbacks.onToast("Primero termina la charla. MiPudu espera.", "info"); return; }
    this.life?.store(); this.life = null;
    g.games.pocket = true;
    g.games.playArcade("pet", undefined, true);
  }
  update(dt: number, running: boolean) {
    const { g } = this;
    // Con cualquier minijuego abierto se suelta la copia: quizá sea este mismo.
    if (g.arcade) { this.life = null; return; }
    if (!running || !this.ready) return;
    this.hush -= dt;
    if ((this.wait += dt) < BEAT) return;
    const life = this.life ??= readPet(), before = life.save.form;
    life.pass(this.wait * PACE.pocket, true); this.wait = 0; life.store();
    if (g.fires.length || g.scenarioWaveActive || g.talk.inDialogue || g.flight || g.duel) return;
    if (life.save.form !== before) { this.sing(`Tu MiPudu ha crecido: ${FORMS[life.save.form].name}. Ábrelo desde la mochila.`); return; }
    if (life.calling && this.hush <= 0) this.sing(`¡Pip, pip! Tu MiPudu ${life.need ? CALLS[life.need] : "te llama"}.`);
  }
  private sing(text: string) {
    this.hush = QUIET; audio.chime(5, 0.5); audio.chime(7, 0.45, 0.12); buzz([20, 60, 20]);
    this.g.callbacks.onToast(text, "info");
  }
}

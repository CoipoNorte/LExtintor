import { heroInfo, type HeroId } from "../actors/hero";
import { audio } from "../audio/audio";
import { System } from "./system";

/** Teléfonos de monedas de la ciudad: se llama a alguien y viene a tomar el relevo. */
export class PayPhone extends System {
  private before: HeroId | null = null;
  call() {
    const { g } = this;
    if (g.scenarioWaveActive || g.fires.length) { g.callbacks.onToast("Ahora no: primero el fuego. La llamada espera.", "fire"); return; }
    if (!g.callbacks.onPhone) return;
    if (g.coins.left > 0) { g.coins.spend(1); audio.sfx("pickup", 0.6); } else g.callbacks.onToast("Sin monedas: llamada por cobrar.", "info");
    this.before = g.heroId;
    g.controls.resetInput();
    g.callbacks.onPhone();
  }
  /** Al colgar: si contestó otra persona, el lugar se monta de nuevo para que nadie esté dos veces. */
  hangUp() {
    const { g, before } = this;
    this.before = null;
    if (!before || before === g.heroId) return;
    if (heroInfo(before).who !== g.who) g.debug.debugRemount();
    audio.sfx("clear", 0.5);
    g.callbacks.onToast(heroInfo(before).who === g.who ? "Cambio de ropa. Rápido, como en las películas." : `${heroInfo(before).name} se toma un descanso. ¡Llega ${heroInfo(g.heroId).name}!`, "good");
  }
}

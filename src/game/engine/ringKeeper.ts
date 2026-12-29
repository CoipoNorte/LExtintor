import { audio } from "../audio/audio";
import { TRIALS } from "../sites/reserveBlaze";
import { RESERVE_RING } from "../sites/reserveWorld";
import { getScenario } from "../world/scenarios";
import { FAR_RING } from "../world/wildPlaces";
import { RING_CARES, RING_STONES, stoneRing } from "../rules/stoneRing";
import { System } from "./system";

/** El aro de la Reserva: lo que le falta, cómo se levanta y a dónde lleva. */
export class RingKeeper extends System {
  /** Piedras que se ven puestas en el mapa montado. */
  private shown = stoneRing.laid;
  private wait = 0;
  mounted() { this.shown = stoneRing.laid; this.wait = 1.2; }

  private get here() { const { g } = this; return g.place === "ancient" ? FAR_RING : g.scenarioId === "reserva" && g.place === "site" ? RESERVE_RING : null; }
  /** Con la mano cerca del aro: cruzarlo o mirar qué le falta. */
  options() {
    const { g, here } = this;
    if (!here || Math.hypot(g.player.x - here.x, g.player.z - here.z) > 1.7) return [];
    const [label, name] = stoneRing.mended ? g.place === "ancient" ? ["Cruzar a la Reserva", "Cruzar"] : ["Cruzar al bosque antiguo", "Cruzar"] : ["Mirar el aro roto", "Aro roto"];
    return [{ id: "stone-ring", label, name, x: here.x, z: here.z, run: () => stoneRing.mended ? this.cross() : this.explain() }];
  }
  private explain() {
    const { cares, trials, laid } = stoneRing, left = RING_CARES - cares;
    const lines = [laid ? "Va subiendo. Las piedras que faltan están en el pasto, tibias." : "Se cayó entero. Las piedras están en el pasto, tibias."];
    if (this.g.place === "ancient") lines.push("Este aro da a la Reserva de Araucarias. Solo se puede arreglar desde ese lado.");
    else {
      if (left) lines.push(`Cuidar el lugar levanta ${left === 1 ? "una" : left}: habla con quienes viven aquí.`);
      if (trials < TRIALS.length) lines.push(stoneRing.ready ? `Un desafío levanta otra: «${TRIALS[trials].name}», en el tablero de la entrada.` : `La última es para el gran incendio. Antes, el lugar tiene que estar cuidado.`);
    }
    this.g.talk.openScenarioDialogue(null, "Aro roto", lines.join("\n"), [{ id: "close", label: "Entendido" }]);
    this.g.talk.scenarioDialogue!.role = `${laid} de ${RING_STONES} piedras`;
    this.g.report.emitHud();
  }

  /** Cada tanto, en calma: si hay piedras ganadas que aún están en el suelo, suben. */
  update(dt: number) {
    const { g } = this;
    if (g.scenarioId !== "reserva" || g.place !== "site" || g.level.wing || (this.wait -= dt) > 0) return;
    this.wait = 0.6;
    const cares = g.siteDef?.out?.care.filter((set) => g.cares.careBook.thanked.has(set.id)).length ?? 0;
    if (cares !== stoneRing.cares) stoneRing.tend(cares);
    if (stoneRing.laid === this.shown || g.talk.inDialogue || g.fires.length || g.flight || g.veil.busy || g.scenarioWaveActive) return;
    if (stoneRing.laid > this.shown) this.raise(); else this.shown = stoneRing.laid;
  }
  private raise() {
    const { g } = this;
    g.controls.resetInput();
    g.veil.cover("El aro de piedra", () => {
      if (g.disposed || g.scenarioId !== "reserva") return;
      g.trips.changePlace("site");
      this.stand(RESERVE_RING.x + 0.6, RESERVE_RING.z + 3, Math.PI);
      const { laid, mended } = stoneRing;
      g.burstConfetti(RESERVE_RING.x, 2, RESERVE_RING.z, mended ? 60 : 18); g.cheer = Math.max(g.cheer, 1);
      audio.office("bowl", 0.8);
      if (mended) { g.coins.add(30); g.triumph.win({ title: "El aro está entero", say: "La Reserva y el bosque antiguo vuelven a tocarse. Se puede cruzar.", coins: 30 }); }
      else g.triumph.win({ title: "Una piedra vuelve al aro", say: `${laid} de ${RING_STONES} en su sitio.` });
      g.saves.saveScenarioProgress(); g.report.emitHud();
    });
  }
  private stand(x: number, z: number, facing: number) {
    const { g } = this, { pal } = g;
    Object.assign(g.player, { x, z, vx: 0, vz: 0, facing });
    const near = pal && g.nav?.nearestFree(x + 1.2, z + 0.4);
    if (near) { pal.npc.x = near.x; pal.npc.z = near.z; }
    g.viewCam.reset(facing); g.camera3d.updateCamera(0, true);
  }

  /** De la Reserva al bosque antiguo y al revés: son mapas de zonas distintas. */
  private cross() {
    const { g } = this, back = g.place === "ancient", def = getScenario(g.scenarioId!)!;
    if (g.fires.length || g.scenarioWaveActive) { g.callbacks.onToast("Ahora no: primero hay que terminar con los focos.", "fire"); return; }
    g.controls.resetInput();
    g.veil.cover(back ? "La Reserva" : "Bosque antiguo", () => {
      if (g.disposed) return;
      g.saves.saveScenarioProgress();
      g.callbacks.onTravel?.(back ? "reserva" : "forest", g.trips.visitInfo(def));
      g.flight = null;
      if (back) this.stand(RESERVE_RING.x, RESERVE_RING.z - 1.7, Math.PI);
      else { g.ancientSeen = true; g.trips.changePlace("ancient"); this.stand(FAR_RING.x, FAR_RING.z - 1.8, Math.PI); }
      audio.office("bowl", 0.8); g.report.emitHud();
    });
  }
  /** Entero, brilla igual que el de la Pradera. */
  glow(t: number) {
    const { here } = this;
    if (!here || !stoneRing.mended || Math.hypot(here.x - this.g.player.x, here.z - this.g.player.z) > 34) return;
    this.g.fx.glow(here.x, 1.78, here.z, 4.2, 0.34 + Math.sin(t * 1.3) * 0.08);
    this.g.fx.glow(here.x, 0.08, here.z, 3.4, 0.28, true);
  }
}

import type { Season } from "../sites/reserveState";
import { AFTER_LOSS, Blaze, Brigade, GATE_Z, TRIALS, WHILE_CLOSED } from "../sites/reserveBlaze";
import { Flight } from "../render/flight";
import { audio } from "../audio/audio";
import { getScenario } from "../world/scenarios";
import { forceSeason, loseReserve, reserveSeason } from "../sites/reserveState";
import { arcadeCoins, rand } from "./constants";
import { stoneRing } from "../rules/stoneRing";
import { RingKeeper } from "./ringKeeper";
import { System } from "./system";

/** El gran incendio de la Reserva. */
export class ReserveBlaze extends System {
  /** La Reserva: el desafío de los nueve focos y lo que pasa después de perder. */
  blaze: Blaze | null = null;
  readonly ring = new RingKeeper(this.g);
  /** Desafío en juego. */
  private trial = TRIALS.length - 1;
  brigade: Brigade | null = null;
  season: Season | null = null;
  retreat: "none" | "scene" | "talk" = "none";
  /** «Reserva en apuros», del modo Arcade: nada de lo que pase aquí cambia la Reserva de verdad. */
  doom = false;
  setDoom(on: boolean) { this.doom = on; forceSeason(on ? "green" : null); }
  /** Directo al incendio: sin vuelo ni saludos. */
  beginDoom() {
    this.g.flight = null;
    Object.assign(this.g.player, { x: 0, z: 47, vx: 0, vz: 0, facing: Math.PI });
    this.g.camera3d.updateCamera(0, true);
    this.startBlaze();
    this.g.callbacks.onToast("No se puede ganar. Salva a quien puedas, hasta donde te den las patas.", "fire");
    this.g.report.emitHud();
  }
  private gateTold = 0;
  private blazeSign = (i: number, text: string | null, x: number, y: number, z: number) => {
    let el = this.g.shows.gagSigns[i];
    if (!text) { el?.remove(); this.g.shows.gagSigns[i] = null; return; }
    if (!el) { el = document.createElement("div"); el.className = "npc-emote is-alarm"; el.setAttribute("aria-hidden", "true"); el.append(document.createElement("b")); this.g.overlay.appendChild(el); this.g.shows.gagSigns[i] = el; }
    if (el.firstElementChild!.textContent !== text) el.firstElementChild!.textContent = text;
    const p = this.g.marks.project(x, y, z);
    el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
  };
  get reserveKit() {
    return {
      group: this.g.actorsGroup, builder: this.g.builder, mobile: this.g.mobile, player: this.g.player,
      puff: (x: number, y: number, z: number, color: number, size: number) => this.g.puffs.spawn(x, y, z, rand(-0.3, 0.3), rand(0.5, 1.5), rand(-0.3, 0.3), 1.1 + size, color, size * 0.4, size * 1.5, 0.5),
    };
  }
  reserveOptions() {
    if (this.g.scenarioId !== "reserva" || this.season !== "green" || this.g.fires.length || this.g.scenarioTimedOut || Math.hypot(this.g.player.x - 3.8, this.g.player.z - 51) > 2.2) return [];
    const { next, ready } = stoneRing, { name } = TRIALS[next];
    return [{ id: "blaze-start", label: `Desafío: ${name}`, name: "Desafío", x: 3.8, z: 51, run: () => {
      if (ready) this.startBlaze(next); else this.g.callbacks.onToast("Falta cuidar el lugar: basura, piñones, nidos y agua. Sin eso, el gran incendio no se resiste.", "info");
    } }];
  }
  private startBlaze(trial = TRIALS.length - 1) {
    if (this.blaze) return;
    this.trial = trial;
    this.g.shows.gag?.dispose(); this.g.shows.gag = null; this.g.shows.tale = null;
    this.g.holster.setExtinguisher("A");
    this.g.callbacks.onToast(TRIALS[trial].call, "fire");
    this.blaze = new Blaze({
      ...this.reserveKit, spawns: () => this.g.level.spawns, burning: (id) => this.g.fires.some((f) => f.id === id), fires: () => this.g.fires.length,
      ignite: (spawn) => { this.g.firefight.addFire(spawn, -0.3); this.g.report.emitHud(); },
      free: (x, z) => (this.g.blocked(x, z, 0.5) ? this.g.nav?.nearestFree(x, z) ?? null : { x, z }),
      sign: this.blazeSign,
      toast: (text, kind) => this.g.callbacks.onToast(text, kind),
      reward: (text, note, x, z, points) => { if (!this.doom) this.g.scenarioPoints += points; this.g.score += points; this.g.marks.emitPopup(text, x, 1.5, z, note, "score"); },
      sound: (name, volume) => audio.sfx(name, volume),
      lose: () => this.loseBlaze(),
      win: (saved, points) => {
        stoneRing.pass(this.trial);
        this.g.scenarioPoints += 150; this.g.score += 150; this.g.saves.saveScenarioProgress();
        audio.sfx("clear");
        this.g.talk.openScenarioDialogue(this.g.npcs.find((n) => n.name === "Pehuén") ?? null, "Pehuén", `Se acabó. El bosque está en pie. ${saved ? `Ayudaste a ${saved} y sumaste ${points + 150} puntos.` : "Sumaste 150 puntos."} Voy a tocar el silbato una vez, de pura alegría.`, [{ id: "close", label: "¡Lo logramos!" }]);
      },
    }, Math.random, this.doom, TRIALS[trial]);
  }
  /** Se perdió: retirada, carros de la 19 y la 33, y la Reserva cerrada. */
  private loseBlaze() {
    // En los dos primeros, la brigada llega a tiempo: se vuelve a la entrada y se intenta otra vez.
    if (!this.doom && this.trial < TRIALS.length - 1) {
      this.g.veil.cover("La brigada alcanzó a llegar", () => { this.g.fires = []; this.g.targetFire = null; this.g.trips.changePlace("site"); this.g.callbacks.onToast("La 19 apagó lo que quedaba. Respira, toma agua y prueba otra vez.", "info"); });
      return;
    }
    if (this.doom) this.lasted = { time: this.blaze?.time ?? 0, saved: this.blaze?.saved ?? 0 }; else loseReserve();
    this.g.fires = []; this.g.targetFire = null;
    this.g.controls.resetInput();
    Object.assign(this.g.player, { x: 0, z: 52, vx: 0, vz: 0, facing: Math.PI });
    this.brigade?.dispose();
    this.brigade = new Brigade(this.reserveKit, "arrive");
    this.retreat = "scene";
    audio.sfx("boom", 0.7);
    this.g.runFade(true);
    this.g.saves.saveScenarioProgress();
    this.g.flight = new Flight("retreat", [], [
      { at: 0, eye: [-16, 13, 50], look: [2, 3, 22] }, { at: 0.36, eye: [-9, 5, 56], look: [4, 1.4, 46] }, { at: 0.7, eye: [6, 3.4, 58], look: [0, 1, 46] }, { at: 1, eye: [1.8, 2, 56], look: [0, 0.8, 51.6] },
    ]);
    this.g.report.emitHud();
  }
  updateReserve(dt: number) {
    if (this.blaze && !this.blaze.update(dt, this.g.simTime)) { this.blaze.dispose(); this.blaze = null; }
    if (this.blaze) return;
    if (this.retreat === "none") this.ring.update(dt);
    if (this.retreat === "scene" && !this.g.flight) {
      this.retreat = "talk";
      const [[nurse, care], [captain, words]] = AFTER_LOSS;
      this.g.talk.openScenarioDialogue(null, nurse, care, [{ id: "reserve:captain", label: "Gracias…" }]);
      this.reserveNext = () => this.g.talk.openScenarioDialogue(null, captain, words, [{ id: "reserve:end", label: "Volveré a plantar" }]);
      return;
    }
    if (this.retreat === "talk") { this.brigade?.update(dt, this.g.simTime); if (!this.g.talk.scenarioDialogue) { this.retreat = "none"; if (this.doom) this.endDoom(); else this.reloadReserve(); } return; }
    const now = reserveSeason();
    if (this.season === null) {
      this.season = now;
      if (now !== "green") { this.brigade?.dispose(); this.brigade = new Brigade(this.reserveKit, now === "closed" ? "hold" : "plant"); this.g.callbacks.onToast(now === "closed" ? WHILE_CLOSED[0] : "Volvió la gente del Forestal: están replantando. Mira por dónde pisas.", "info"); }
    } else if (now !== this.season && !this.g.talk.inDialogue && !this.g.fires.length) { this.reloadReserve(); return; }
    this.brigade?.update(dt, this.g.simTime);
    if (now === "closed" && this.g.player.z < GATE_Z) {
      this.g.player.z = GATE_Z; this.g.player.vz = Math.max(0, this.g.player.vz);
      if (this.g.simTime - this.gateTold > 5) { this.gateTold = this.g.simTime; this.g.callbacks.onToast(WHILE_CLOSED[1 + Math.floor(Math.random() * 2)], "fire"); }
    }
  }
  private lasted = { time: 0, saved: 0 };
  /** Las compañías se quedan adentro; quien juega se lleva lo hecho. */
  private endDoom() {
    const { time, saved } = this.lasted, coins = arcadeCoins(this.g.score);
    this.g.coins.add(coins);
    this.g.phase = "gameover";
    this.g.callbacks.onGameOver({
      score: this.g.score, floor: 0, extinguished: this.g.extinguished, coins, saved, arcade: "apuros",
      cause: `Aguantaste ${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, "0")} y pusiste a salvo a ${saved}. La 19 y la 33 siguen adentro.`,
    });
  }
  reserveNext: (() => void) | null = null;
  /** El mapa cambia de estado: se monta otra vez tras el telón. */
  private reloadReserve() {
    const def = getScenario("reserva")!;
    this.season = reserveSeason();
    this.g.veil.cover(def.name, () => { this.g.saves.saveScenarioProgress(); this.g.callbacks.onTravel?.("reserva", this.g.trips.visitInfo(def)); });
  }
}

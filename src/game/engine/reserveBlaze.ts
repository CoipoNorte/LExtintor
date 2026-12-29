import type { Season } from "../sites/reserveState";
import { AFTER_LOSS, Blaze, Brigade, GATE_Z, WHILE_CLOSED } from "../sites/reserveBlaze";
import { Flight } from "../render/flight";
import { audio } from "../audio/audio";
import { getScenario } from "../world/scenarios";
import { loseReserve, reserveSeason } from "../sites/reserveState";
import { rand } from "./constants";
import { System } from "./system";

/** El gran incendio de la Reserva. */
export class ReserveBlaze extends System {
  /** La Reserva: el desafío de los nueve focos y lo que pasa después de perder. */
  blaze: Blaze | null = null;
  brigade: Brigade | null = null;
  season: Season | null = null;
  retreat: "none" | "scene" | "talk" = "none";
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
    return [{ id: "blaze-start", label: "Desafío: nueve focos", name: "Desafío", x: 3.8, z: 51, run: () => this.startBlaze() }];
  }
  private startBlaze() {
    if (this.blaze) return;
    this.g.shows.gag?.dispose(); this.g.shows.gag = null; this.g.shows.tale = null;
    this.g.setExtinguisher("A");
    this.g.callbacks.onToast("Agua lista. Los focos nacen de uno en uno: que nunca haya nueve.", "fire");
    this.blaze = new Blaze({
      ...this.reserveKit, spawns: () => this.g.level.spawns, burning: (id) => this.g.fires.some((f) => f.id === id), fires: () => this.g.fires.length,
      ignite: (spawn) => { this.g.firefight.addFire(spawn, -0.3); this.g.report.emitHud(); },
      free: (x, z) => (this.g.blocked(x, z, 0.5) ? this.g.nav?.nearestFree(x, z) ?? null : { x, z }),
      sign: this.blazeSign,
      toast: (text, kind) => this.g.callbacks.onToast(text, kind),
      reward: (text, note, x, z, points) => { this.g.scenarioPoints += points; this.g.score += points; this.g.marks.emitPopup(text, x, 1.5, z, note, "score"); },
      sound: (name, volume) => audio.sfx(name, volume),
      lose: () => this.loseBlaze(),
      win: (saved, points) => {
        this.g.scenarioPoints += 150; this.g.score += 150; this.g.saves.saveScenarioProgress();
        audio.sfx("clear");
        this.g.talk.openScenarioDialogue(this.g.npcs.find((n) => n.name === "Pehuén") ?? null, "Pehuén", `Se acabó. El bosque está en pie. ${saved ? `Ayudaste a ${saved} y sumaste ${points + 150} puntos.` : "Sumaste 150 puntos."} Voy a tocar el silbato una vez, de pura alegría.`, [{ id: "close", label: "¡Lo logramos!" }]);
      },
    });
  }
  /** Se perdió: retirada, carros de la 19 y la 33, y la Reserva cerrada. */
  private loseBlaze() {
    loseReserve();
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
    if (this.retreat === "scene" && !this.g.flight) {
      this.retreat = "talk";
      const [[nurse, care], [captain, words]] = AFTER_LOSS;
      this.g.talk.openScenarioDialogue(null, nurse, care, [{ id: "reserve:captain", label: "Gracias…" }]);
      this.reserveNext = () => this.g.talk.openScenarioDialogue(null, captain, words, [{ id: "reserve:end", label: "Volveré a plantar" }]);
      return;
    }
    if (this.retreat === "talk") { this.brigade?.update(dt, this.g.simTime); if (!this.g.talk.scenarioDialogue) { this.retreat = "none"; this.reloadReserve(); } return; }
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
  reserveNext: (() => void) | null = null;
  /** El mapa cambia de estado: se monta otra vez tras el telón. */
  private reloadReserve() {
    const def = getScenario("reserva")!;
    this.season = reserveSeason();
    this.g.veil.cover(def.name, () => { this.g.saves.saveScenarioProgress(); this.g.callbacks.onTravel?.("reserva", this.g.trips.visitInfo(def)); });
  }
}

import { audio } from "../audio/audio";
import { GAME_CONTROLS, modeOf, needsMotion, type PlayId } from "../input/gameControls";
import { GAZED } from "../arcade";
import { bindings } from "../input/controls";
import { Gyro, Lean } from "../input/gyro";
import { System } from "./system";

/** Del dedo, el ratón o el sensor del teléfono al minijuego o rato libre que esté abierto. */
export class ActivityInput extends System {
  press(down: boolean) {
    if (this.g.arcade) { if (!this.g.paused) { this.g.arcade.press(down); if (!down) this.g.arcade.letGo(); } return; }
    if (!this.g.paused && !this.g.talk.inDialogue) this.g.camp?.press(down);
  }

  /** Botones que se mantienen: el principal y el de saltar. */
  hold(id: string, down: boolean) {
    if (id !== "jump") { this.action(down); return; }
    if (this.g.arcade && (!this.g.paused || !down)) this.g.arcade.input.jump = down;
  }

  /** Dónde está el dedo o el ratón, para los juegos que se tocan de verdad. */
  point(x: number, y: number) {
    if (this.g.arcade && !this.g.paused) this.g.arcade.input.at = { x, y };
  }

  /** Arrastre en píxeles. */
  look(dx: number, dy: number) {
    if (this.g.arcade) { if (!this.g.paused) { this.g.arcade.input.drag.x += dx / this.g.viewH; this.g.arcade.input.drag.y += dy / this.g.viewH; } return; }
    if (!this.g.paused) this.g.camp?.look(dx / this.g.viewH, dy / this.g.viewH);
  }

  private gyro: Gyro | null = null;
  /** Mover la vista con el teléfono cuando se mira en primera persona. */
  setGyro(on: boolean) {
    this.gyroOn = on;
    this.syncMotion();
  }
  gyroOn = false;
  lean: Lean | null = null;
  dispose() { this.gyro?.dispose(); this.lean?.dispose(); }
  stepGyro(dt: number, on: boolean) { this.gyro?.step(dt, on); }
  /** Escucha el sensor solo si algo lo usa: el ajuste general o el de algún minijuego. */
  syncMotion() {
    const id = this.g.arcade?.id;
    const tilting = !!id && GAME_CONTROLS[id].group === "move" && modeOf(id, bindings.games, false) === "tilt";
    if (tilting !== !!this.lean) { this.lean?.dispose(); this.lean = tilting ? new Lean() : null; }
    const wanted = this.gyroOn || needsMotion(bindings.games);
    if (wanted === !!this.gyro) return;
    this.gyro?.dispose();
    this.gyro = wanted ? new Gyro((yaw, pitch) => {
      if (this.g.arcade) {
        const gain = GAZED[this.g.arcade.id];
        if (gain) { this.g.arcade.input.drag.x += yaw / gain[0]; this.g.arcade.input.drag.y -= pitch / gain[1]; }
      }
      else if (this.g.camera3d.chasing) this.g.viewCam.look(yaw, -pitch);
      else this.g.camp?.turnGaze(yaw, pitch);
    }) : null;
  }
  get gyroLook() {
    if (!this.gyro) return false;
    const by = (id: PlayId) => modeOf(id, bindings.games, this.gyroOn) === "gyro";
    if (this.g.arcade) return !!GAZED[this.g.arcade.id] && by(this.g.arcade.id);
    if (this.g.camp?.gazing) return by(this.g.camp.gazeId);
    return this.g.camera3d.chasing && this.gyroOn;
  }

  /** Botón principal en pantalla: se puede tocar o mantener. */
  action(down = true) {
    if (this.g.arcade) { if (!this.g.paused || !down) this.g.arcade.mainButton(down); return; }
    if (this.g.paused && down) return;
    this.g.camp?.press(down);
    if (down) this.g.camp?.tapAction();
  }

  choose(id: string) { if (this.g.arcade && !this.g.paused) { this.g.arcade.choose(id); this.g.report.emitHud(); } }

  leave() {
    if (this.g.arcade) { if (!this.g.paused) { audio.sfx("click"); if (!this.g.arcade.exit()) this.g.games.closeArcade(); } return; }
    if (this.g.paused || !this.g.camp?.active) return;
    audio.sfx("click");
    this.g.camp.leave();
    this.g.actionCooldown = 0.45;
    this.g.report.emitHud();
  }

  /** Tocar un comentario lo completa o lo quita; nunca dispara la acción. */
  skipCaption() {
    this.g.arcade?.skipCaption();
    this.g.camp?.skipCaption();
    this.g.office?.skipCaption();
    this.g.stroll.guide?.skip();
    this.g.report.emitHud();
  }
}

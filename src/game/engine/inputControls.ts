import type { PadButton } from "../input/pad";
import { audio } from "../audio/audio";
import { bindings } from "../input/controls";
import { emptyPad, readPad, readPair, type PadState } from "../input/pad";
import { RADIO_KEY, SWAP_KEY, clamp } from "./constants";
import { System } from "./system";

/** Para quien juega con las flechas: la acción segunda, a mano derecha. */
const MATE_USE = ["ShiftRight", "ControlRight", "Slash", "Minus"];

/** Teclado, mando y pantalla convertidos en intención. */
export class InputControls extends System {
  // ===================================================================== input
  onKeyDown = (event: KeyboardEvent) => {
    if (this.g.photos.snap && this.g.phase === "playing") {
      // Con la cámara en la mano solo se camina; las flechas mueven la mirada.
      if (["KeyW", "KeyA", "KeyS", "KeyD"].includes(event.code) && !(event.target instanceof HTMLInputElement && event.target.type === "text")) this.g.pressedKeys.add(event.code);
      return;
    }
    if (this.g.phase !== "playing" || this.g.paused) return;
    const key = event.code;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(key)) event.preventDefault();
    if (this.g.talk.inDialogue) {
      if (["ArrowUp", "KeyW", "ArrowLeft"].includes(key)) this.g.talk.moveDialogueCursor(-1);
      else if (["ArrowDown", "KeyS", "ArrowRight"].includes(key)) this.g.talk.moveDialogueCursor(1);
      else if ([bindings.interact, bindings.switchExtinguisher, "Enter", "Space"].includes(key)) {
        event.preventDefault();
        if (!event.repeat) this.g.talk.advanceDialogue();
      }
      return;
    }
    if (this.g.reading) return;
    if (this.g.arcade) {
      this.g.pressedKeys.add(key);
      if (event.repeat) return;
      // Quien pasa del ratón a las teclas manda con las teclas.
      if (/^Arrow|^Key[WASD]$/.test(key) || Object.values(bindings).includes(key)) this.g.arcade.input.at = null;
      const { mate } = this.g.arcade;
      if (mate && !this.g.arcade.over && (key === "Enter" || MATE_USE.includes(key))) { event.preventDefault(); if (key === "Enter") mate.pressed = true; else mate.use = true; return; }
      const own = this.g.arcade.over ? undefined : this.g.arcade.keys[key];
      if (own) this.g.play.choose(own);
      else if (key === bindings.switchExtinguisher || key === "Backspace") this.g.play.leave();
      else if (key === SWAP_KEY || key === "ShiftLeft") this.g.play.choose("scope");
      else if ([bindings.interact, bindings.spray, "Enter", "Space"].includes(key)) {
        event.preventDefault();
        if (this.g.arcade.over) this.g.arcade.tap(); else this.g.arcade.press(true);
      }
      return;
    }
    if (this.g.camp?.active) {
      this.g.pressedKeys.add(key);
      if (event.repeat) return;
      if (key === bindings.switchExtinguisher || key === "Backspace") this.g.play.leave();
      else if ([bindings.interact, bindings.spray, "Enter", "Space"].includes(key)) {
        event.preventDefault();
        this.g.camp.press(true);
        this.g.camp.tapAction();
      }
      return;
    }
    // Start y B del mando llegan como teclas de mentira: con ellas se sigue con el mando.
    if (bindings.pad && event.isTrusted) { bindings.pad = false; this.g.report.emitHud(); }
    this.g.pressedKeys.add(key);
    if (key === bindings.spray) this.g.sprayHeld = true;
    if (key === bindings.switchExtinguisher && !event.repeat) this.g.holster.pressSwap();
    if (key === RADIO_KEY && !event.repeat && !Object.values(bindings).includes(key)) this.g.stage.roots.call();
    if (key === SWAP_KEY && !event.repeat && !Object.values(bindings).includes(key)) this.g.prompts.swapPrompt();
    // Unificado: si estamos cerca de un extintor, interact (E) cambia de extintor;
    // si no, hace la acción normal (calmar, limpiar escombros, subir escaleras).
    if (key === bindings.interact) {
      this.g.interactHeld = true;
      this.g.interactQueued = true;
    }
  };

  onKeyUp = (event: KeyboardEvent) => {
    this.g.pressedKeys.delete(event.code);
    if ([bindings.interact, bindings.spray, "Enter", "Space"].includes(event.code)) { this.g.camp?.press(false); this.g.arcade?.press(false); }
    if (event.code === bindings.spray) this.g.sprayHeld = false;
    if (event.code === bindings.interact) this.g.interactHeld = false;
    if (event.code === bindings.switchExtinguisher) this.g.swapHeld = false;
  };

  onBlur = () => {
    this.resetInput();
    if (this.g.phase === "playing" && !this.g.paused) {
      this.g.pause();
      this.g.callbacks.onAutoPause();
    }
  };

  onVisibility = () => {
    if (document.hidden) this.onPageHide();
    else this.g.pacer.reset(performance.now());
  };

  onPageHide = () => {
    this.onBlur();
    this.g.saves.checkpoint();
  };

  resetInput() {
    this.g.touch.tap.stop();
    this.g.padStale = true;
    this.g.camp?.drop();
    this.g.arcade?.drop();
    this.g.pressedKeys.clear();
    this.g.sprayHeld = false;
    this.g.sprayButton = false;
    this.g.swapHeld = this.g.swapQueued = false;
    this.g.hold = null;
    this.g.interactHeld = false;
    this.g.interactQueued = false;
    this.g.virtualInput.x = 0;
    this.g.virtualInput.y = 0;
    this.g.input.x = this.g.input.y = 0;
    this.g.player.vx = this.g.player.vz = 0;
    this.g.spraying = false;
    audio.spray(false);
  }

  setVirtualInput(x: number, y: number) {
    this.g.virtualInput.x = clamp(x, -1, 1);
    this.g.virtualInput.y = clamp(y, -1, 1);
  }

  /** A: interactuar. X o RT: extintor. Y o LB: cambiar de tipo. RB: otra opción. B: dejar. */
  pollGamepad(dt: number) {
    const pair = this.g.arcade?.mate ? readPair() : null, pad = pair ? pair.lead : readPad();
    this.steerMate(pair?.mate ?? null);
    const before = this.g.pad;
    this.g.pad = pad ?? emptyPad();
    const { move, look } = this.g.pad;
    // Lo que venía pulsado de un menú no cuenta hasta soltarlo.
    if (this.g.padStale) {
      const { a, b, x, y, rt } = this.g.pad;
      if (a || b || x || y || rt) Object.assign(this.g.pad, { a: false, b: false, x: false, y: false, rt: false });
      else this.g.padStale = false;
    }
    const now = this.g.pad;
    const hit = (key: PadButton) => now[key] && !before[key];
    if (!bindings.pad && pad && (move.x || move.y || look.x || look.y || now.a || now.b || now.x)) { bindings.pad = true; this.g.report.emitHud(); }
    if (this.g.camera3d.chasing && !this.g.talk.inDialogue && !this.g.arcade && !this.g.camp?.active) this.g.viewCam.look(look.x * 2.7 * bindings.padSpeed * dt, look.y * 1.6 * bindings.padSpeed * dt);
    const grip = now.a || now.x || now.rt;
    const gripped = before.a || before.x || before.rt;
    if (this.g.talk.inDialogue) {
      if (hit("a") || hit("x")) this.g.interactQueued = true;
      else if (hit("b")) {
        const out = this.g.talk.scenarioDialogue?.options?.find((option) => option.id === "close");
        if (out) this.g.chats.chooseDialogue(out.id); else if (!this.g.talk.scenarioDialogue?.options) this.g.interactQueued = true;
      }
      return;
    }
    if (this.g.arcade) {
      // Un ratón quieto no le disputa el control al mando.
      if (move.x || move.y || look.x || look.y || grip) this.g.arcade.input.at = null;
      if (hit("b")) return this.g.play.leave();
      if (hit("rb") || hit("lt")) this.g.play.choose("scope");
      for (const key of ["y", "lb"] as const) { const own = this.g.arcade.padKeys[key]; if (own && hit(key)) this.g.play.choose(own); }
      if (grip && !gripped && this.g.arcade.over) this.g.arcade.tap();
      else if (grip !== gripped) this.g.arcade.press(grip);
      return;
    }
    if (this.g.camp?.active) {
      if (hit("b")) return this.g.play.leave();
      if (grip !== gripped) this.g.camp.press(grip);
      if (grip && !gripped) this.g.camp.tapAction();
      return;
    }
    if ((hit("y") || hit("lb")) && this.g.homes.ghost) this.g.homes.turnGhost(); else if ((hit("y") || hit("lb")) && !this.g.holster.isNearExtinguisher()) this.g.holster.cycleExtinguisher();
    if (hit("rb")) this.g.prompts.swapPrompt();
    if (hit("b") && this.g.office?.playing) this.g.office.leave();
    if (hit("b") && this.g.seats.lounge && !this.g.seats.lounge.held && !this.g.talk.inDialogue) this.g.roads.leaveLounge();
    if (hit("a")) {
      this.g.interactQueued = true;
    }
  }
  private matePad: PadState = emptyPad();
  /** Quien acompaña: flechas del teclado y, si hay, su propio mando. */
  private steerMate(pad: PadState | null) {
    const mate = this.g.arcade?.mate, before = this.matePad, now = this.matePad = pad ?? emptyPad();
    if (!mate) return;
    const k = this.g.pressedKeys, x = Number(k.has("ArrowRight")) - Number(k.has("ArrowLeft")) + now.move.x, y = Number(k.has("ArrowUp")) - Number(k.has("ArrowDown")) + now.move.y, size = Math.max(1, Math.hypot(x, y));
    mate.move = { x: x / size, y: y / size };
    if (now.a && !before.a) mate.pressed = true;
    if (now.x && !before.x || now.y && !before.y || now.rb && !before.rb) mate.use = true;
  }
  /** Con dos manos, las letras mueven y las flechas quedan para apuntar. */
  twinInput() {
    const k = this.g.pressedKeys;
    const x = Number(k.has("KeyD")) - Number(k.has("KeyA")) + this.g.virtualInput.x + this.g.pad.move.x;
    const y = Number(k.has("KeyW")) - Number(k.has("KeyS")) + this.g.virtualInput.y + this.g.pad.move.y;
    const size = Math.max(1, Math.hypot(x, y));
    return { x: x / size, y: y / size };
  }
  /** Palanca izquierda y teclado, más la derecha: en los ratos libres apuntan las dos. */
  aimInput() {
    const input = this.g.motion.readInput();
    return { x: clamp(input.x + this.g.pad.look.x * bindings.padSpeed, -1.6, 1.6), y: clamp(input.y - this.g.pad.look.y * bindings.padSpeed, -1.6, 1.6) };
  }
}

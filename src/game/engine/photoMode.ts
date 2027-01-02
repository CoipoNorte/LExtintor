import * as THREE from "three";
import { PHOTO_AGAIN, PHOTO_LINES, PHOTO_TIERS } from "../dialogue/fieldLines";
import { PhotoCall } from "../actors/posing";
import { SnapCam } from "../render/snapCam";
import { audio } from "../audio/audio";
import { buzz } from "../input/pad";
import { heroInfo } from "../actors/hero";
import type { GameNpc, ScenarioDialogueOption, Snapshot } from "./types";
import { System } from "./system";

/** Cámara Polaroid, poses y álbum. */
export class PhotoMode extends System {
  /** Foto al álbum. Las etapas se celebran al volver con Lola o Anya. */
  photoTaken() {
    const tier = this.g.field.snap();
    const { size } = this.g.field.save.birds;
    if (tier) this.g.callbacks.onToast(`¡${PHOTO_TIERS[tier - 1]} aves en el álbum! Cuéntaselo a Lola o a Anya.`, "good");
    else this.g.callbacks.onToast(`Álbum de aves: ${size} de ${PHOTO_TIERS[2]}.`, "good");
  }
  /** Lola y Anya comparten el mismo álbum. */
  photoOption(): ScenarioDialogueOption[] {
    return this.g.place === "camp" && this.g.level.brooks ? [{ id: "photo-menu", label: this.g.field.photo ? "Las fotos" : "Fotografiar aves" }] : [];
  }
  choosePhotoDialogue(id: string, npc: GameNpc): boolean {
    const { field } = this.g;
    const by = npc.name === "Anya" ? "Anya" as const : "Lola" as const;
    const lines = PHOTO_LINES[by];
    const say = (text: string, options: ScenarioDialogueOption[] | null = null) => this.g.talk.openScenarioDialogue(npc, npc.name, text, options);
    if (id === "photo-menu") {
      const tier = field.tierJustDone;
      const { size } = field.save.birds;
      if (tier) {
        field.celebrate();
        say(lines.tiers[tier - 1], tier === 3 ? [{ id: "photo-suit", label: "¡Gracias!" }] : [{ id: "photo-go", label: "¡A por la siguiente!" }, { id: "close", label: "Luego sigo" }]);
      } else if (field.photo) say("La señal te lleva hasta ella. Al llegar, pasos cortos y mucha calma.", [{ id: "close", label: "¡Voy!" }, { id: "photo-stop", label: "Dejarlo por hoy" }]);
      else say(size >= PHOTO_TIERS[2] ? this.g.chats.nextLine("photo-again", PHOTO_AGAIN) : size ? `Llevamos ${size} de ${PHOTO_TIERS[2]}. ¿Seguimos?` : lines.ask, [{ id: "photo-go", label: "¡Vamos!" }, { id: "close", label: "Ahora no" }]);
    } else if (id === "photo-go") { field.stop(); field.startPhotos(by, this.g.player); say(lines.go); }
    else if (id === "photo-stop") { field.stop(); say("Las aves no se van a ninguna parte. Bueno, sí. Pero vuelven."); }
    else if (id === "photo-suit") { this.g.talk.closeScenarioDialogue(); this.g.callbacks.onUnlock("chick"); }
    else return false;
    return true;
  }

  snap: SnapCam | null = null;
  photoCall: PhotoCall<GameNpc> | null = null;
  /** El aro del suelo no sale en las fotos. */
  ringOff = false;
  /** «¡Atención!»: los que están cerca posan unos segundos. Devuelve cuántos son. */
  callPose(): number {
    if (!this.snap) return 0;
    this.endPose();
    const call = new PhotoCall(this.g.npcs.filter((n) => n.rig.root.visible && !(this.g.talk.dialogueNpc === n && this.g.talk.scenarioDialogue)), this.snap.eye.position);
    audio.sfx("rescue", 0.4);
    buzz(10);
    if (call.size) this.photoCall = call;
    if (this.snap.selfie) this.g.player.facing = this.snap.yaw;
    return call.size;
  }
  endPose() {
    this.photoCall?.release((npc) => npc.rig);
    this.photoCall = null;
  }
  /** Con la partida en pausa se pasea igual para encuadrar: el fuego y el reloj esperan. */
  photoWalk(dt: number) {
    const { player } = this.g;
    const { x, z } = player;
    this.g.motion.updateMovement(dt);
    // Aunque esté quieto, un fuego no se cruza.
    const hot = (px: number, pz: number) => Math.min(9, ...this.g.fires.map((f) => Math.hypot(f.spawn.x - px, f.spawn.z - pz)));
    const now = hot(player.x, player.z);
    if (now < 1.5 && now < hot(x, z)) { player.x = x; player.z = z; player.vx = player.vz = 0; }
  }
  /** Saca la Polaroid: el mundo sigue como estaba y solo cambia por dónde se mira. */
  openCamera(): SnapCam | null {
    if (this.g.phase !== "playing" || this.g.demo || this.g.arcade || this.g.flight || this.g.camp?.active) return null;
    this.g.controls.resetInput();
    this.snap = new SnapCam(this.g.player.facing);
    this.g.overlay.style.visibility = "hidden";
    return this.snap;
  }
  closeCamera() {
    if (!this.snap) return;
    this.endPose();
    this.g.controls.resetInput();
    this.snap = null;
    this.g.overlay.style.visibility = "";
    this.g.camera3d.updateCamera(0, true);
  }
  /** Dispara: la foto ya encuadrada, con el nombre de quien sale. */
  shootCamera(): Snapshot | null {
    const { snap } = this;
    if (!snap) return null;
    audio.sfx("click", 0.9);
    buzz(14);
    const hero = heroInfo(this.g.heroId).name;
    const seen = snap.subject([
      ...this.g.npcs.filter((n) => n.rig.root.visible).map((n) => ({ name: n.name ?? "Un conejito", x: n.x, y: 0.6, z: n.z })),
      ...(this.g.fauna?.beasts ?? []).filter((b) => b.gone <= 0).map((b) => ({ name: b.rig.kind.name, x: b.x, y: b.rig.root.position.y + 0.35, z: b.z })),
    ]);
    this.g.stage.shot(seen);
    const place = this.g.level.layoutName;
    const caption = snap.selfie ? seen ? `${hero} y ${seen}` : hero : seen ?? place;
    this.g.light.prepareView(snap.eye);
    return { shot: this.grab(this.g.scene, snap.eye, snap.frame), caption, place: caption === place ? "" : place };
  }
  /** Copia el cuadrado central de lo que ve una cámara; `part` es su lado respecto al alto. */
  grab(scene: THREE.Scene, camera: THREE.Camera, part: number, size = 960): HTMLCanvasElement {
    const { renderer } = this.g;
    const sharp = Math.min(3, size / (part * this.g.viewH));
    // Con poca resolución de juego se vuelve a dibujar más fina, solo para la foto.
    const finer = sharp > this.g.pixelRatio;
    if (finer) { renderer.setPixelRatio(sharp); renderer.setSize(this.g.viewW, this.g.viewH, false); }
    this.g.paint(scene, camera);
    const from = renderer.domElement;
    const side = Math.min(from.width, part * from.height);
    const shot = document.createElement("canvas");
    shot.width = shot.height = size;
    shot.getContext("2d")!.drawImage(from, (from.width - side) / 2, (from.height - side) / 2, side, side, 0, 0, size, size);
    if (finer) { renderer.setPixelRatio(this.g.pixelRatio); renderer.setSize(this.g.viewW, this.g.viewH, false); this.g.paint(scene, camera); }
    return shot;
  }
}

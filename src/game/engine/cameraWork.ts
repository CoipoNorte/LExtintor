import * as THREE from "three";
import type { Sight } from "../render/seeThrough";
import { groundAt, liftAt } from "../look/relief";
import type { ViewMode } from "../render/viewCam";
import { northEdge, southEdge } from "../world/levelShape";
import { clamp } from "./constants";
import { System } from "./system";

/** La cámara: encuadre, giro y seguimiento. */
export class CameraWork extends System {
  /** Cámara en perspectiva, si la escena la pide. */
  get lens(): THREE.PerspectiveCamera | null {
    return this.g.flight?.eye ?? this.g.photos.snap?.eye ?? (this.g.camp?.firstPerson ? this.g.camp.eye : this.chasing ? this.g.viewCam.eye : null);
  }

  private wide = false;
  /** Pasar de la vista de siempre a una con perspectiva, o volver, se funde con lo que se veía. */
  blend(view: THREE.Camera | null) {
    if (!!view === this.wide) return;
    this.wide = !!view;
    if (!this.g.demo && !this.g.veil.busy && !this.g.veil.waiting) this.g.runFade();
  }
  /** La vista elegida no es la isométrica. Los ratos libres y minijuegos conservan su propia cámara. */
  get chasing(): boolean {
    return this.g.viewCam.mode !== "iso" && !this.g.demo && !this.g.arcade && !this.g.flight && !this.g.camp?.active && !this.g.office?.playing;
  }
  setView(mode: ViewMode) {
    if (mode === this.g.viewCam.mode) return;
    this.g.viewCam.mode = mode;
    this.g.viewCam.reset(this.g.player.facing);
    this.updateView(0);
  }
  /** «Adelante» y «derecha» del mando, según la cámara. */
  syncAxes() {
    if (this.g.photos.snap) { this.g.photos.snap.axes(this.g.cameraRight, this.g.cameraUp); return; }
    if (this.chasing) { this.g.viewCam.axes(this.g.cameraRight, this.g.cameraUp); return; }
    this.g.cameraRight.set(this.g.cameraDir.z, 0, -this.g.cameraDir.x).normalize();
    this.g.cameraUp.set(-this.g.cameraDir.x, 0, -this.g.cameraDir.z).normalize();
  }
  updateView(dt: number) {
    if (this.chasing) {
      // En una charla, la vista se vuelve hacia quien habla.
      if (this.g.talk.inDialogue && this.g.talk.speakingActor && this.g.viewCam.mode !== "andes") this.g.viewCam.yaw = this.g.angleLerp(this.g.viewCam.yaw, this.g.player.facing, Math.min(1, dt * 5));
      this.g.viewCam.place(this.g.player, this.g.training.playerFallY + this.g.playerHeight, this.g.gestures.pinchScale, dt);
    }
    this.g.photos.snap?.place(this.g.player, this.g.training.playerFallY + this.g.playerHeight, this.g.viewCam.solid);
    this.g.scenery.cullDistant(this.g.viewCam.eye);
    if (this.g.ceiling) this.g.ceiling.group.visible = this.chasing || !!this.g.photos.snap;
    this.g.world.turnSigns();
    this.syncAxes();
    const { eye } = this.g.viewCam, { chasing } = this;
    const sightOf = (x: number, y: number, z: number): Sight => {
      const to = chasing ? new THREE.Vector3(eye.position.x - x, eye.position.y - y - liftAt(x, z) - 0.8, eye.position.z - z) : this.g.viewDir.clone().multiplyScalar(40), reach = Math.max(0.01, to.length());
      return { from: { x, y: y + groundAt(x, z), z }, dir: to.divideScalar(reach), reach };
    };
    const me = sightOf(this.g.player.x, this.g.playerHeight, this.g.player.z);
    this.g.seeThrough?.update(dt, me.from, me.dir, me.reach, !this.g.demo && (chasing ? this.g.viewCam.mode !== "first" : !this.lens), this.g.camp?.spy ?? null, this.watched().map((p) => sightOf(p.x, p.y ?? 0, p.z)), this.g.camp?.table ?? null);
  }

  /** Lo que la cámara enfoca ahora: quien habla o lo señalado. Nada debe ponerse delante. */
  private focus: { x: number; z: number } | null = null;
  watched(): Array<{ x: number; y?: number; z: number }> {
    const { speakingActor } = this.g.talk, seen = speakingActor ?? this.focus;
    return seen && Math.hypot(seen.x - this.g.player.x, seen.z - this.g.player.z) > 0.05 ? [seen] : speakingActor || this.focus ? [this.g.player] : [];
  }

  updateCamera(dt: number, snap = false) {
    const aspect = this.g.viewW / this.g.viewH;
    let halfH: number;
    let shiftX = 0;
    let talkShift = 0;
    let yaw = 0;
    if (this.g.demo) {
      // Portada: de cerca, de un rincón a otro y con un vaivén lento. El encuadre
      // deja la escena en el hueco que no tapa el papel del menú.
      this.g.backdrop.menuTime += dt;
      const stay = 13;
      const n = this.g.backdrop.menuStops.length;
      const at = this.g.backdrop.menuTime / stay;
      const from = this.g.backdrop.menuStops[Math.floor(at) % n];
      const to = this.g.backdrop.menuStops[(Math.floor(at) + 1) % n];
      const k = clamp(((at % 1) - 0.62) / 0.38, 0, 1);
      const ease = k * k * (3 - 2 * k);
      this.g.cameraTarget.set(from.x + (to.x - from.x) * ease, 0.35, from.z + (to.z - from.z) * ease);
      yaw = Math.sin(this.g.backdrop.menuTime * 0.11) * 0.2;
      const wide = aspect > 1;
      halfH = wide ? 3.5 : Math.min(6.4, 3.4 / aspect);
      // En el teléfono tumbado el papel va a la derecha; en pantallas altas, a la izquierda.
      if (wide) shiftX = halfH * aspect * (this.g.viewH <= 480 ? 0.48 : -0.42);
      else talkShift = 0.24;
    } else {
      const portrait = aspect < 1;
      const landscapeMobile = this.g.mobile && aspect >= 1;
      // Anchura visible de mundo; en retrato móvil no encoger ni
      // reutilizar el insets del escritorio, sino dar aire vertical.
      let span: number;
      // Una sala (6.5 × 6.5) ocupa unas 7 unidades de alto y 9 de ancho en
      // esta vista: se encuadra una habitación con un poco de las vecinas.
      if (portrait) span = 7.5;
      else if (landscapeMobile) span = 6.6;
      else span = 6.7;
      span /= this.g.closeness;
      // Entre gigantes hace falta ver un poco más lejos.
      if (this.g.place === "ancient") span *= 1.28;
      halfH = portrait ? span / 2 / aspect : span / 2;
      if (portrait && this.g.mobile) halfH = Math.max(halfH, span / 2 * 1.15);
      const lead = 0.42;
      const tx = clamp(this.g.player.x + this.g.player.vx * lead, -this.g.level.width / 2 + 1.6, this.g.level.width / 2 - 1.6);
      const tz = clamp(this.g.player.z + this.g.player.vz * lead, northEdge(this.g.level) + 1.6, (this.g.lab?.south ?? southEdge(this.g.level)) - 1.6);
      const k = snap ? 1 : 1 - Math.exp(-5.5 * dt);
      // Conversación: la cámara se acerca a quien habla y deja sitio al texto.
      const actor = this.g.talk.speakingActor;
      this.g.talk.talkFocus += ((actor ? 1 : 0) - this.g.talk.talkFocus) * (1 - Math.exp(-5 * dt));
      if (this.g.talk.talkFocus < 0.002) this.g.talk.talkFocus = 0;
      if (actor) {
        const near = Math.hypot(actor.x - this.g.player.x, actor.z - this.g.player.z) < 3 ? 0.66 : 1;
        this.g.talk.talkPoint.x = this.g.player.x + (actor.x - this.g.player.x) * near;
        this.g.talk.talkPoint.z = this.g.player.z + (actor.z - this.g.player.z) * near;
      }
      const awe = this.g.stroll.guide?.awe;
      if (this.g.nature.signLook && !this.g.talk.scenarioDialogue) this.g.nature.signLook = null;
      const scene = this.g.nature.signLook ?? this.g.camp?.focus ?? this.g.quests.focus ?? this.g.larder.focus ?? this.g.cares.care?.focus ?? (this.g.seats.meal && !this.g.seats.meal.quick ? { x: this.g.player.x, z: this.g.player.z } : null) ?? (awe ? this.g.stroll.sighting ? { x: this.g.stroll.sighting.at.x * 0.72 + this.g.player.x * 0.28, z: this.g.stroll.sighting.at.z * 0.72 + this.g.player.z * 0.28 } : { x: (this.g.player.x + awe.subject.x) / 2, z: (this.g.player.z + awe.subject.z) / 2 } : null);
      this.focus = scene ?? null;
      const goalX = actor ? this.g.talk.talkPoint.x : scene?.x ?? tx;
      const goalZ = actor ? this.g.talk.talkPoint.z : scene?.z ?? tz;
      this.g.cameraTarget.x += (goalX - this.g.cameraTarget.x) * k;
      this.g.cameraTarget.z += (goalZ - this.g.cameraTarget.z) * k;
      const f = this.g.talk.talkFocus * this.g.talk.talkFocus * (3 - 2 * this.g.talk.talkFocus);
      const close = portrait ? 3.3 / 2 / aspect : 3.3 / 2;
      halfH = (halfH * (1 - f) + close * f) / (1 - f + this.g.gestures.pinchScale * f);
      this.g.climbView += (this.g.playerHeight * 0.8 - this.g.climbView) * k;
      this.g.cameraTarget.y = 0.5 * f + this.g.climbView;
      // Un rato libre se mira de cerca.
      this.g.campFocus += ((this.g.nature.signLook ? 0.55 : awe ? this.g.stroll.sighting ? 0.5 : 0.36 : this.g.seats.meal && !this.g.seats.meal.quick ? 0.52 : this.g.quests.cleaning ? 0.5 : this.g.quests.busy || this.g.larder.busy || this.g.cares.care?.busy ? 0.3 : this.g.camp?.closeness ?? 0) - this.g.campFocus) * (snap ? 1 : 1 - Math.exp(-4 * dt));
      halfH *= 1 - this.g.campFocus * (1 - f);
      talkShift = f * (portrait ? 0.1 : 0.17);
    }
    halfH *= 1 - this.g.zoomPunch * 0.045;
    halfH *= this.g.gestures.pinchScale;
    // Al hablar o comer la vista baja un poco: bajo el ala del sombrero hay una cara.
    this.g.seats.mealFocus += ((this.g.seats.meal && !this.g.seats.meal.quick ? 1 : 0) - this.g.seats.mealFocus) * (snap ? 1 : 1 - Math.exp(-4 * dt));
    const low = this.g.demo ? 0 : Math.max(this.g.talk.talkFocus, this.g.seats.mealFocus);
    const dir = this.g.viewDir.copy(this.g.cameraDir);
    if (low > 0.002) { const s = low * low * (3 - 2 * low); dir.y *= 1 - 0.36 * s; dir.normalize(); }
    if (yaw) dir.applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
    this.g.camera.position.copy(this.g.cameraTarget).addScaledVector(dir, 40);
    this.g.camera.lookAt(this.g.cameraTarget);
    if (this.g.demo) this.g.fx.setBillboard(this.g.camera.quaternion);
    const halfW = halfH * aspect;
    const sx = (Math.random() - 0.5) * this.g.shake * 0.3;
    const sy = (Math.random() - 0.5) * this.g.shake * 0.24;
    this.g.camera.left = -halfW + shiftX + sx;
    this.g.camera.right = halfW + shiftX + sx;
    const shiftY = -halfH * talkShift;
    this.g.camera.top = halfH + sy + shiftY;
    this.g.camera.bottom = -halfH + sy + shiftY;
    this.g.camera.updateProjectionMatrix();
    this.g.camera.updateMatrixWorld();

    const pxPerUnit = (this.g.viewH * this.g.pixelRatio) / (2 * halfH);
    this.g.water.setScale(pxPerUnit);
    this.g.puffs.setScale(pxPerUnit);
    this.g.embers.setScale(pxPerUnit);
    this.g.confetti.setScale(pxPerUnit);

    if (this.g.dirLight.castShadow) {
      const focus = this.g.cameraTarget;
      this.g.dirLight.position.copy(focus).add(this.g.lightOffset);
      this.g.dirLight.target.position.copy(focus);
      const size = 11;
      const cam = this.g.dirLight.shadow.camera;
      if (cam.right !== size) {
        cam.left = -size;
        cam.right = size;
        cam.top = size;
        cam.bottom = -size;
        cam.updateProjectionMatrix();
      }
    }
  }
}

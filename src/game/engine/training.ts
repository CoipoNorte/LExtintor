import * as THREE from "three";
import type { ExtinguisherType } from "../rules/extinguishers";
import type { RabbitRig } from "../actors/npc";
import { COSPLAY_LOOKS } from "../actors/rabbitCast";
import { EXTINGUISHER_VISUALS, canExtinguish, idealExtinguisherForFireType } from "../rules/extinguishers";
import { Flight } from "../render/flight";
import { SecretLab } from "../world/secretLab";
import { TUTORIAL_COMPLETE_MESSAGE, TUTORIAL_STAGES, generateTutorialLevel, tutorialScientistSpots } from "../world/tutorial";
import { audio } from "../audio/audio";
import { createRabbit } from "../actors/npc";
import { levelColliders } from "../world/levelShape";
import { readAloud } from "../audio/readAloud";
import { EXTINGUISHER_SFX_MAP, rand, sprayAgent } from "./constants";
import type { GameNpc } from "./types";
import { System } from "./system";

/** Academia de extintores: salas, Profesor Mara, rescates y caídas. */
export class Training extends System {
  tutorialRoom = 0;
  tutorialDone = false;
  tutorialPhase: "talk" | "choose" | "guide" | "done" = "talk";
  tutorialPages: string[] = [];
  tutorialPage = 0;
  tutorialGuideMessage = "";
  tutorialActors: Array<{ rig: RabbitRig; x: number; z: number; seed: number; vx: number; vz: number }> = [];
  tutorialGate: { mesh: THREE.Mesh; geometry: THREE.BufferGeometry; material: THREE.Material } | null = null;
  guidePath: Array<{ x: number; z: number }> = [];
  guideReadyRoom = -1;
  guideBlockedNow = false;
  guideBlockedEvents = 0;
  guideBlockedHeld = 0;
  guideShoutTimer = 0;
  guideBaseMessage = "";
  guideHole: THREE.Group | null = null;
  guideHolePhase: "none" | "open" | "wait" | "sink" | "close" = "none";
  guideHoleTimer = 0;
  private guideHoleOrigin = { x: 0, z: 0 };
  // Diálogo del tutorial: texto que aparece letra a letra y voz sincronizada.
  tutorialSpeechText = "";
  tutorialReveal = 0;
  tutorialRevealActive = false;
  tutorialRevealAcc = 0;
  // Espera tras encender el fuego y rescate automático del conejo.
  tutorialChooseTime = 0;
  tutorialOverrideMessage = "";
  scientistRescue: "none" | "toStation" | "toFire" | "spray" = "none";
  scientistRescueTime = 0;
  scientistRescueType: ExtinguisherType | null = null;
  scientistRescueStation: { x: number; z: number } | null = null;
  scientistDidRescue = false;
  scientistExtinguish = false;
  scientistCarry: THREE.Group | null = null;
  scientistCarryDisposables: Array<{ dispose: () => void }> = [];
  // Espera para avanzar de sala y agujero que devuelve al menú.
  guideAdvanceTime = 0;
  playerFall: THREE.Group | null = null;
  playerFallPhase: "none" | "open" | "wait" | "sink" = "none";
  playerFallTimer = 0;
  private playerFallOrigin = { x: 0, z: 0 };
  playerFallY = 0;

  /** Puerta de ratón del tutorial, en la pared norte de la última sala. */
  buildTutorialDecor() {
    const b = this.g.builder;
    const g = this.g.levelGroup;
    const exitRoom = this.g.level.rooms[this.g.level.rooms.length - 1];
    const dx = (exitRoom.x0 + exitRoom.x1) / 2;
    const dz = exitRoom.z0 + 0.24;
    // Marco de madera con orejas de ratón.
    b.box(g, dx - 0.52, 0.62, dz, 0.14, 1.24, 0.18, "#6d5138");
    b.box(g, dx + 0.52, 0.62, dz, 0.14, 1.24, 0.18, "#6d5138");
    b.box(g, dx, 1.3, dz, 1.18, 0.16, 0.2, "#6d5138");
    const earL = b.cylinder(g, dx - 0.34, 1.42, dz, 0.19, 0.14, "#8a6844");
    earL.rotation.x = Math.PI / 2;
    const earR = b.cylinder(g, dx + 0.34, 1.42, dz, 0.19, 0.14, "#8a6844");
    earR.rotation.x = Math.PI / 2;
    // Hueco oscuro y hoja de puerta entreabierta.
    b.box(g, dx, 0.52, dz + 0.02, 0.86, 1.04, 0.06, "#231a12");
    b.box(g, dx - 0.1, 0.5, dz + 0.07, 0.62, 0.95, 0.06, "#b98f61");
    for (const off of [-0.18, 0, 0.18]) {
      b.box(g, dx - 0.1 + off, 0.5, dz + 0.105, 0.03, 0.88, 0.02, "#8a6844");
    }
    b.sphere(g, dx + 0.14, 0.55, dz + 0.11, 0.05, "#e0b24c");
    // Cartel SALIDA / PUERTA DE MOMO.
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#2c241c";
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = "#f2b968";
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 492, 172);
    ctx.fillStyle = "#f2b968";
    ctx.font = "800 78px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SALIDA", 256, 72);
    ctx.fillStyle = "#eadfc9";
    ctx.font = "700 34px monospace";
    ctx.fillText("PUERTA DE MOMO", 256, 140);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const signMat = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
    const sign = new THREE.Mesh(this.g.builder.unitPlane, signMat);
    sign.position.set(dx, 2.1, dz + 0.12);
    sign.scale.set(1.5, 0.56, 1);
    sign.userData.dynamic = true;
    g.add(sign);
    this.g.levelDisposables.push(texture, signMat);
  }

  createSecretLab() {
    return new SecretLab({
      level: this.g.level, builder: this.g.builder, group: this.g.levelGroup, mobile: this.g.mobile, audio, fx: this.g.fx,
      puffs: this.g.puffs, water: this.g.water, embers: this.g.embers, confetti: this.g.confetti, player: this.g.player,
      toast: (text) => this.g.callbacks.onToast(text, "good"),
      // Quien habla aquí solo necesita sitio, nombre, oficio y cara.
      talk: (who, text, options) => this.g.talk.openScenarioDialogue(who as unknown as GameNpc, who.name, text, options ?? null),
      speaking: () => ({ who: this.g.talk.scenarioDialogue ? this.g.talk.dialogueNpc : null, energy: this.g.talk.voiceEnergy }),
      shake: (power) => { this.g.shake = Math.max(this.g.shake, power); },
      opened: (walls) => { this.g.colliders.push(...walls); this.g.world.emitLevelInfo(); },
      unlock: () => this.g.callbacks.onUnlock("mono"),
    });
  }

  spawnTutorialScientists() {
    const spot = tutorialScientistSpots(this.g.level)[0];
    if (!spot) return;
    // Si el jugador ya es el Científico, la clase la da Momo con bata prestada.
    const rig = createRabbit(this.g.mobile, { scientist: true, look: this.g.who === "scientist" ? COSPLAY_LOOKS.scientist : undefined });
    rig.root.position.set(spot.x, 0, spot.z);
    rig.root.rotation.y = Math.PI * 0.25;
    this.g.actorsGroup.add(rig.root);
    this.tutorialActors.push({ rig, x: spot.x, z: spot.z, seed: 0.3, vx: 0, vz: 0 });
  }

  /** El mismo Profesor Mara espera en cada sala. */
  private placeTutorialScientist(roomIndex: number) {
    const actor = this.tutorialActors[0];
    const spot = tutorialScientistSpots(this.g.level)[roomIndex];
    if (!actor || !spot) return;
    actor.x = spot.x;
    actor.z = spot.z;
    actor.vx = 0;
    actor.vz = 0;
    actor.rig.root.position.set(spot.x, 0, spot.z);
  }

  aheadNudge = -10;
  private lockTutorialGate(fromRoom: number) {
    const portal = this.g.level.portals.find((p) => p.from === fromRoom);
    if (!portal) return;
    const geometry = new THREE.BoxGeometry(0.16, 2.2, portal.d);
    const material = new THREE.MeshBasicMaterial({ color: 0xff7a3d, transparent: true, opacity: 0.5, depthWrite: false });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(portal.x, 1.1, portal.z);
    mesh.userData.dynamic = true;
    this.g.levelGroup.add(mesh);
    this.tutorialGate = { mesh, geometry, material };
    // Si nace justo encima del jugador, no se cierra hasta que salga: nadie se queda dentro.
    this.g.gateOnPlayer = Math.abs(this.g.player.x - portal.x) < 0.62 && Math.abs(this.g.player.z - portal.z) < portal.d / 2 + 0.35;
    if (!this.g.gateOnPlayer) this.g.colliders.push({ x: portal.x, z: portal.z, w: 0.5, d: portal.d });
  }

  /** Suelta a quien quedó en medio de la barrera y la cierra cuando ya está fuera. */
  freeFromGate() {
    if (!this.g.gateOnPlayer) return;
    const portal = this.g.level.portals.find((p) => p.from === this.tutorialRoom);
    if (!portal || !this.tutorialGate) { this.g.gateOnPlayer = false; return; }
    if (this.g.player.x > portal.x - 0.6) {
      // La salida es siempre hacia el conejo: hacia el otro lado no se avanza.
      this.g.player.x = Math.min(this.g.player.x, portal.x + 0.3);
      return;
    }
    this.g.gateOnPlayer = false;
    this.g.colliders.push({ x: portal.x, z: portal.z, w: 0.5, d: portal.d });
    this.g.callbacks.onToast("¡Libre! La barrera ya no te pilla.", "good");
  }

  private unlockTutorialGate() {
    if (this.tutorialGate) {
      this.g.levelGroup.remove(this.tutorialGate.mesh);
      this.tutorialGate.geometry.dispose();
      this.tutorialGate.material.dispose();
      this.tutorialGate = null;
    }
    this.g.colliders = levelColliders(this.g.level);
  }

  /** Empieza la explicación de una sala; el fuego sigue apagado. */
  beginTutorialRoom(roomIndex: number) {
    const stage = TUTORIAL_STAGES[Math.min(roomIndex, TUTORIAL_STAGES.length - 1)];
    this.tutorialRoom = roomIndex;
    this.tutorialPhase = "talk";
    this.tutorialPages = [...stage.pages];
    if (roomIndex === 0 && this.g.who === "scientist") {
      this.tutorialPages[0] = "¡Hola! Hoy el Profesor Mara soy yo. Lo dice la bata. Tú haz como que no sabes nada, profe. ¿Para qué sirve un extintor? Para apagar un fuego pequeño antes de que crezca.";
    }
    this.tutorialPage = 0;
    this.tutorialDone = false;
    this.g.cleared = false;
    this.guidePath = [];
    this.guideReadyRoom = -1;
    this.guideBlockedNow = false;
    this.guideBlockedEvents = 0;
    this.guideBlockedHeld = 0;
    this.guideShoutTimer = 0;
    this.guideBaseMessage = "";
    this.guideHolePhase = "none";
    if (this.guideHole) {
      this.g.levelGroup.remove(this.guideHole);
      this.guideHole = null;
    }
    this.tutorialChooseTime = 0;
    this.tutorialOverrideMessage = "";
    this.scientistDidRescue = false;
    this.clearScientistRescue();
    this.clearPlayerFall();
    this.guideAdvanceTime = 0;
    this.placeTutorialScientist(roomIndex);
    this.lockTutorialGate(roomIndex);
    if (this.g.gateOnPlayer) {
      this.tutorialPages.unshift("¡Eh! ¿Qué haces ahí? Te has quedado pillado en la barrera. Cuando acabe de hablar, muévete hacia mí y saldrás sin problema.");
    }
    this.setTutorialSpeech(this.tutorialPages[0] ?? "");
    this.g.rooms.updateStairState();
    this.g.report.emitHud();
  }

  /** Empieza a mostrar el diálogo letra a letra (la voz suena con cada letra). */
  setTutorialSpeech(text: string) {
    this.tutorialSpeechText = text;
    this.tutorialReveal = 0;
    this.tutorialRevealAcc = 0;
    this.tutorialRevealActive = text.length > 0;
    this.g.talk.aloud = readAloud.on && readAloud.say(text, "Conejo Instructor", 0.95);
  }

  /** Revela letras del diálogo al ritmo de la voz. Devuelve true si cambió. */
  updateTutorialSpeech(dt: number): boolean {
    if (!this.tutorialRevealActive) return false;
    this.tutorialRevealAcc += dt;
    let changed = false;
    while (this.tutorialReveal < this.tutorialSpeechText.length && this.tutorialRevealAcc >= 0.03) {
      this.tutorialRevealAcc -= 0.03;
      const ch = this.tutorialSpeechText[this.tutorialReveal];
      this.tutorialReveal += 1;
      changed = true;
      if (ch === " ") {
        this.tutorialRevealAcc += 0.012;
      } else if (/[.,!?;:¡¿]/.test(ch)) {
        this.g.talk.speak(ch);
        this.tutorialRevealAcc -= 0.12;
      } else {
        this.g.talk.speak(ch);
      }
    }
    if (this.tutorialReveal >= this.tutorialSpeechText.length) {
      this.tutorialReveal = this.tutorialSpeechText.length;
      this.tutorialRevealActive = false;
      this.tutorialRevealAcc = 0;
    }
    if (changed) this.g.report.emitHud();
    return changed;
  }

  /** Muestra el texto completo sin cortar de golpe el último sonido de voz. */
  private completeTutorialSpeech(): boolean {
    if (!this.tutorialRevealActive) return false;
    this.tutorialReveal = this.tutorialSpeechText.length;
    this.tutorialRevealActive = false;
    this.tutorialRevealAcc = 0;
    this.g.report.emitHud();
    return true;
  }

  /** Avanza una página del diálogo. La última enciende el foco de la sala. */
  advanceTutorialDialogue(): boolean {
    if (!this.g.tutorial || this.g.paused || this.tutorialPhase !== "talk") return false;
    // Si el texto aún se está escribiendo, el primer toque solo lo completa.
    if (this.completeTutorialSpeech()) return true;
    if (this.tutorialPage >= this.tutorialPages.length - 1) return false;
    this.tutorialPage += 1;
    this.setTutorialSpeech(this.tutorialPages[this.tutorialPage] ?? "");
    if (this.tutorialPage === this.tutorialPages.length - 1) {
      this.tutorialPhase = "choose";
      this.tutorialChooseTime = 0;
      const spawn = this.g.level.spawns.find((s) => s.room === this.tutorialRoom);
      if (spawn) this.g.firefight.addFire(spawn, 0);
      audio.sfx("spread", 0.4);
    }
    this.g.report.emitHud();
    return true;
  }

  handleTutorialFireOut() {
    const finishedRoom = this.tutorialRoom;
    const rescued = this.scientistDidRescue;
    this.unlockTutorialGate();
    this.clearScientistRescue();
    this.tutorialChooseTime = 0;
    this.guideAdvanceTime = 0;
    if (finishedRoom < TUTORIAL_STAGES.length - 1) {
      this.tutorialPhase = "guide";
      this.tutorialGuideMessage = rescued
        ? "¡Listo! Yo apagué el fuego. ¡Ahora sígueme al siguiente cuarto!"
        : TUTORIAL_STAGES[finishedRoom].guide;
      this.guideBaseMessage = this.tutorialGuideMessage;
      this.guideBlockedNow = false;
      this.guideBlockedEvents = 0;
      this.guideBlockedHeld = 0;
      this.guideShoutTimer = 0;
      this.startGuidePath(finishedRoom + 1);
      this.setTutorialSpeech(this.tutorialGuideMessage);
      this.g.callbacks.onToast("¡BIEN! SIGUE AL PROFESOR AL SIGUIENTE CUARTO", "good");
    } else {
      this.tutorialDone = true;
      this.g.cleared = true;
      this.tutorialPhase = "done";
      this.g.callbacks.onToast("¡TUTORIAL COMPLETO! SAL POR LA PUERTA DE MADERA", "good");
      audio.sfx("clear");
      this.setTutorialSpeech(TUTORIAL_COMPLETE_MESSAGE);
      this.g.burstConfetti(this.g.level.stairs.x, 1.2, this.g.level.stairs.z, 40);
    }
    this.g.rooms.updateStairState();
    this.g.report.emitHud();
  }

  /** El científico camina hasta la puerta de la sala siguiente y luego a su sitio. */
  private startGuidePath(targetRoom: number) {
    const actor = this.tutorialActors[0];
    const spot = tutorialScientistSpots(this.g.level)[targetRoom];
    const portal = this.g.level.portals.find((p) => p.to === targetRoom);
    this.guidePath = [];
    this.guideReadyRoom = -1;
    if (!actor || !spot) return;
    if (portal) this.guidePath.push({ x: portal.x, z: portal.z });
    this.guidePath.push({ x: spot.x, z: spot.z });
  }

  private clearGuideHole() {
    if (this.guideHole) this.g.levelGroup.remove(this.guideHole);
    this.guideHole = null;
    this.guideHolePhase = "none";
    this.guideHoleTimer = 0;
    const actor = this.tutorialActors[0];
    if (actor) actor.rig.root.position.y = 0;
  }

  private openGuideHole(actor: { x: number; z: number; rig: RabbitRig; vx: number; vz: number }) {
    this.clearGuideHole();
    const group = new THREE.Group();
    group.position.set(actor.x, 0, actor.z);
    const discGeo = new THREE.CircleGeometry(0.44, 22);
    const discMat = new THREE.MeshBasicMaterial({ color: 0x120b07, transparent: true, opacity: 0.96, depthWrite: false });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.037;
    disc.renderOrder = 5;
    const rimGeo = new THREE.TorusGeometry(0.44, 0.075, 8, 22);
    const rimMat = new THREE.MeshToonMaterial({ color: 0x6e4b2c });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.03;
    group.add(disc, rim);
    group.scale.setScalar(0.01);
    this.g.levelGroup.add(group);
    this.g.levelDisposables.push(discGeo, discMat, rimGeo, rimMat);
    this.guideHole = group;
    this.guideHoleOrigin = { x: actor.x, z: actor.z };
    this.guideHolePhase = "open";
    this.guideHoleTimer = 0;
    this.guideShoutTimer = 0;
    actor.vx = 0;
    actor.vz = 0;
    audio.sfx("rubble", 0.6);
    this.g.report.emitHud();
  }

  private onGuideBlocked() {
    if (this.guideBlockedEvents >= 2) return;
    this.guideShoutTimer = 2.4;
    this.tutorialGuideMessage = "¡Muévete, por favor! Me tapas el camino.";
    this.setTutorialSpeech(this.tutorialGuideMessage);
    this.g.callbacks.onToast("¡Déjame pasar, por favor!", "info");
    this.g.report.emitHud();
  }

  /** El científico va por un extintor a la fila central y apaga el foco él mismo. */
  private beginScientistRescue() {
    const fire = this.g.fires[0];
    const actor = this.tutorialActors[0];
    if (!fire || !actor) return;
    const ideal = idealExtinguisherForFireType(fire.fireType);
    const stations = this.g.level.extinguisherStations.filter((s) => s.room === this.tutorialRoom);
    const station =
      stations.find((s) => s.extinguisher === ideal && canExtinguish(fire.fireType, s.extinguisher)) ??
      stations.find((s) => canExtinguish(fire.fireType, s.extinguisher));
    if (!station) return;
    this.scientistRescue = "toStation";
    this.scientistRescueType = station.extinguisher;
    this.scientistRescueStation = { x: station.x, z: station.z };
    this.scientistDidRescue = true;
    this.tutorialOverrideMessage = "¡Tranquilo! Voy por un extintor y apago yo este fuego.";
    this.setTutorialSpeech(this.tutorialOverrideMessage);
    this.g.callbacks.onToast("Tranquilo: el profesor apaga este fuego.", "info");
    this.g.report.emitHud();
  }

  private attachScientistExtinguisher(type: ExtinguisherType) {
    const actor = this.tutorialActors[0];
    if (!actor) return;
    this.removeScientistExtinguisher();
    const v = EXTINGUISHER_VISUALS[type];
    const group = new THREE.Group();
    const bodyGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.26, 10);
    const bodyMat = new THREE.MeshToonMaterial({ color: v.body });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.42;
    const bandGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.07, 10);
    const bandMat = new THREE.MeshToonMaterial({ color: v.band });
    const band = new THREE.Mesh(bandGeo, bandMat);
    band.position.y = 0.45;
    const topGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8);
    const topMat = new THREE.MeshToonMaterial({ color: 0x2c2b29 });
    const top = new THREE.Mesh(topGeo, topMat);
    top.position.y = 0.59;
    group.add(body, band, top);
    group.position.set(0.26, 0.12, 0.12);
    group.rotation.z = -0.18;
    actor.rig.root.add(group);
    this.scientistCarry = group;
    this.scientistCarryDisposables.push(bodyGeo, bodyMat, bandGeo, bandMat, topGeo, topMat);
  }

  private removeScientistExtinguisher() {
    if (this.scientistCarry) {
      this.scientistCarry.parent?.remove(this.scientistCarry);
      this.scientistCarry = null;
    }
    for (const d of this.scientistCarryDisposables) d.dispose();
    this.scientistCarryDisposables = [];
  }

  private clearScientistRescue() {
    this.removeScientistExtinguisher();
    if (this.scientistRescue !== "none") {
      audio.spray(false);
      audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[this.g.extinguisherType]);
    }
    this.scientistRescue = "none";
    this.scientistRescueTime = 0;
    this.scientistRescueType = null;
    this.scientistRescueStation = null;
    this.tutorialOverrideMessage = "";
  }

  private moveScientistToward(
    actor: { x: number; z: number; rig: RabbitRig; vx: number; vz: number },
    tx: number,
    tz: number,
    dt: number,
    speed: number,
    stopDist = 0.12,
  ): boolean {
    const dx = tx - actor.x;
    const dz = tz - actor.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= stopDist) {
      actor.vx = 0;
      actor.vz = 0;
      actor.rig.root.position.set(actor.x, 0, actor.z);
      return true;
    }
    const step = Math.min(dist, speed * dt);
    const nx = actor.x + (dx / dist) * step;
    const nz = actor.z + (dz / dist) * step;
    let moved = false;
    if (!this.g.blocked(nx, actor.z, 0.2)) {
      actor.x = nx;
      moved = true;
    }
    if (!this.g.blocked(actor.x, nz, 0.2)) {
      actor.z = nz;
      moved = true;
    }
    if (moved) {
      actor.vx = (dx / dist) * speed;
      actor.vz = (dz / dist) * speed;
    } else {
      actor.vx = 0;
      actor.vz = 0;
    }
    actor.rig.root.position.set(actor.x, 0, actor.z);
    return false;
  }

  private updateScientistRescue(dt: number) {
    const actor = this.tutorialActors[0];
    if (!actor || this.scientistRescue === "none") return;
    if (this.scientistRescue === "toStation") {
      const st = this.scientistRescueStation;
      if (!st || !this.scientistRescueType) {
        this.clearScientistRescue();
        return;
      }
      if (this.moveScientistToward(actor, st.x, st.z + 0.55, dt, 2.25, 0.1)) {
        this.attachScientistExtinguisher(this.scientistRescueType);
        audio.sfx("pickup", 0.7);
        this.scientistRescue = "toFire";
      }
      return;
    }
    const fire = this.g.fires[0];
    if (!fire) {
      this.clearScientistRescue();
      this.g.report.emitHud();
      return;
    }
    const fx = fire.spawn.x;
    const fz = fire.spawn.z;
    if (this.scientistRescue === "toFire") {
      const dx = actor.x - fx;
      const dz = actor.z - fz;
      const dist = Math.hypot(dx, dz) || 1;
      const reach = Math.min(dist, 1.35);
      const tx = fx + (dx / dist) * reach;
      const tz = fz + (dz / dist) * reach;
      if (this.moveScientistToward(actor, tx, tz, dt, 2.25, 0.08)) {
        this.scientistRescue = "spray";
        this.scientistRescueTime = 0;
        this.tutorialOverrideMessage = `¡Aparta! Así se apaga un fuego clase ${fire.fireType}.`;
        this.setTutorialSpeech(this.tutorialOverrideMessage);
        if (this.scientistRescueType) {
          audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[this.scientistRescueType]);
        }
        audio.spray(true);
        this.g.report.emitHud();
      }
      return;
    }
    if (this.scientistRescue === "spray") {
      this.scientistRescueTime += dt;
      actor.vx = 0;
      actor.vz = 0;
      const face = Math.atan2(fx - actor.x, fz - actor.z);
      actor.rig.root.rotation.y = this.g.angleLerp(actor.rig.root.rotation.y, face, dt * 10);
      const type = this.scientistRescueType ?? "ABC";
      const agent = sprayAgent(type);
      const color = type === "X" ? 0xffd84d : agent === "gas" ? 0xa0a0a0 : type === "D" ? 0x3b3832 : 0xf5f5f5;
      const nx = Math.cos(face) * 0.32;
      const nz = Math.sin(face) * 0.32;
      if (Math.random() < dt * 40) {
        this.g.puffs.spawn(
          actor.x + nx,
          0.48,
          actor.z + nz,
          (fx - actor.x) * 1.5 + rand(-0.3, 0.3),
          rand(0.3, 0.8),
          (fz - actor.z) * 1.5 + rand(-0.3, 0.3),
          rand(0.5, 0.9),
          color,
          rand(0.12, 0.22),
          rand(0.3, 0.5),
          0.6,
        );
      }
      if (this.scientistRescueTime >= 1.8) {
        const extType = this.scientistRescueType ?? "ABC";
        this.clearScientistRescue();
        const prevType = this.g.extinguisherType;
        this.g.extinguisherType = extType;
        this.scientistExtinguish = true;
        this.g.firefight.extinguishFire(fire);
        this.scientistExtinguish = false;
        this.g.extinguisherType = prevType;
        audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[prevType]);
      }
    }
  }

  /** Agujero bajo Momo cuando no avanza de sala a tiempo. */
  startPlayerFall() {
    if (this.playerFallPhase !== "none") return;
    this.clearPlayerFall();
    const group = new THREE.Group();
    group.position.set(this.g.player.x, 0, this.g.player.z);
    const discGeo = new THREE.CircleGeometry(0.48, 24);
    const discMat = new THREE.MeshBasicMaterial({ color: 0x120b07, transparent: true, opacity: 0.96, depthWrite: false });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.038;
    disc.renderOrder = 5;
    const rimGeo = new THREE.TorusGeometry(0.48, 0.08, 8, 24);
    const rimMat = new THREE.MeshToonMaterial({ color: 0x6e4b2c });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.03;
    group.add(disc, rim);
    group.scale.setScalar(0.01);
    this.g.levelGroup.add(group);
    this.g.levelDisposables.push(discGeo, discMat, rimGeo, rimMat);
    this.playerFall = group;
    this.playerFallOrigin = { x: this.g.player.x, z: this.g.player.z };
    this.playerFallPhase = "open";
    this.playerFallTimer = 0;
    this.playerFallY = 0;
    this.g.controls.resetInput();
    this.g.spraying = false;
    audio.spray(false);
    audio.sfx("rubble", 0.7);
    this.g.callbacks.onToast("¡SE ABRIÓ UN AGUJERO DE CONEJO!", "fire");
    this.g.report.emitHud();
  }

  private clearPlayerFall() {
    if (this.playerFall) this.g.levelGroup.remove(this.playerFall);
    this.playerFall = null;
    this.playerFallPhase = "none";
    this.playerFallTimer = 0;
    this.playerFallY = 0;
  }

  updatePlayerFall(dt: number) {
    if (this.playerFallPhase === "none" || !this.playerFall) return;
    const hole = this.playerFall;
    this.playerFallTimer += dt;
    this.g.player.x = this.playerFallOrigin.x;
    this.g.player.z = this.playerFallOrigin.z;
    this.g.player.vx = 0;
    this.g.player.vz = 0;
    if (this.playerFallPhase === "open") {
      const k = Math.min(1, this.playerFallTimer / 0.5);
      const c1 = 1.70158;
      const c3 = c1 + 1;
      const s = k >= 1 ? 1 : 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
      hole.scale.setScalar(Math.max(0.01, s));
      if (k >= 1) {
        hole.scale.setScalar(1);
        this.playerFallPhase = "wait";
        this.playerFallTimer = 0;
      }
    } else if (this.playerFallPhase === "wait") {
      this.playerFallY = 0;
      if (this.playerFallTimer >= 1) {
        this.playerFallPhase = "sink";
        this.playerFallTimer = 0;
      }
    } else if (this.playerFallPhase === "sink") {
      const k = Math.min(1, this.playerFallTimer / 1);
      const ease = k * k * (3 - 2 * k);
      this.playerFallY = -1.15 * ease;
      if (k >= 1) {
        this.clearPlayerFall();
        if (this.g.tutorial) this.g.callbacks.onTutorialFall();
        else this.g.callbacks.onRabbitHole();
      }
    }
  }

  /** Relojes del tutorial: rescate del conejo y caída por el agujero. */
  updateTutorialRescueTimers(dt: number) {
    if (!this.g.tutorial) return;
    if (this.playerFallPhase !== "none") return;
    if (this.tutorialPhase === "choose") {
      if (this.scientistRescue === "none") {
        this.tutorialChooseTime += dt;
        if (this.tutorialChooseTime >= 30 && this.g.fires.length > 0) this.beginScientistRescue();
      } else {
        this.updateScientistRescue(dt);
      }
      return;
    }
    if (this.tutorialPhase === "guide" || this.tutorialPhase === "done") {
      // Quien curiosea en el laboratorio secreto no tiene prisa.
      if (this.g.lab?.open) return;
      this.guideAdvanceTime += dt;
      if (this.guideAdvanceTime >= 30) this.startPlayerFall();
    }
  }

  /** El científico avanza por el camino; el jugador puede estorbarle. */
  updateTutorialGuide(dt: number) {
    if (!this.g.tutorial) return;
    const actor = this.tutorialActors[0];
    if (!actor) return;
    if (this.scientistRescue !== "none") return;

    if (this.guideShoutTimer > 0) {
      this.guideShoutTimer = Math.max(0, this.guideShoutTimer - dt);
      if (this.guideShoutTimer === 0 && this.guideBaseMessage) {
        this.tutorialGuideMessage = this.guideBaseMessage;
        this.guideBlockedNow = false;
        this.guideBlockedHeld = 0;
        this.setTutorialSpeech(this.guideBaseMessage);
        this.g.report.emitHud();
      }
    }

    if (this.guideHolePhase !== "none" && this.guideHole) {
      this.guideHoleTimer += dt;
      const hole = this.guideHole;
      if (this.guideHolePhase === "open") {
        const k = Math.min(1, this.guideHoleTimer / 0.5);
        const c1 = 1.70158;
        const c3 = c1 + 1;
        const s = k >= 1 ? 1 : 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
        hole.scale.setScalar(Math.max(0.01, s));
        actor.x = this.guideHoleOrigin.x;
        actor.z = this.guideHoleOrigin.z;
        actor.rig.root.position.set(actor.x, 0, actor.z);
        if (k >= 1) {
          hole.scale.setScalar(1);
          this.guideHolePhase = "wait";
          this.guideHoleTimer = 0;
        }
      } else if (this.guideHolePhase === "wait") {
        // El agujero ya está abierto: el conejo se queda quieto un momento antes de entrar.
        actor.x = this.guideHoleOrigin.x;
        actor.z = this.guideHoleOrigin.z;
        actor.rig.root.position.set(actor.x, 0, actor.z);
        if (this.guideHoleTimer >= 1) {
          this.guideHolePhase = "sink";
          this.guideHoleTimer = 0;
        }
      } else if (this.guideHolePhase === "sink") {
        const k = Math.min(1, this.guideHoleTimer / 1);
        const ease = k * k * (3 - 2 * k);
        actor.x = this.guideHoleOrigin.x;
        actor.z = this.guideHoleOrigin.z;
        actor.rig.root.position.set(actor.x, -1.1 * ease, actor.z);
        if (k >= 1) {
          const target = this.tutorialRoom + 1;
          const spot = tutorialScientistSpots(this.g.level)[target];
          if (spot) {
            actor.x = spot.x;
            actor.z = spot.z;
            actor.vx = 0;
            actor.vz = 0;
            actor.rig.root.position.set(spot.x, 0, spot.z);
            for (let i = 0; i < 10; i++) {
              const a = Math.random() * Math.PI * 2;
              const r = rand(0.5, 1.4);
              this.g.puffs.spawn(spot.x, 0.1, spot.z, Math.cos(a) * r, rand(0.5, 1.2), Math.sin(a) * r, rand(0.5, 1), 0xcbb89e, rand(0.2, 0.35), rand(0.6, 0.9), 0.6);
            }
            // Ya llegó a su sitio en la sala nueva: no debe volver a caminar
            // hacia la puerta ni hacer una vuelta extra.
            this.guidePath = [];
            this.guideBlockedNow = false;
            this.guideBlockedHeld = 0;
            this.guideReadyRoom = target;
          }
          audio.sfx("pow", 0.6);
          this.tutorialGuideMessage = this.guideBaseMessage;
          this.guideHolePhase = "close";
          this.guideHoleTimer = 0;
          this.g.report.emitHud();
        }
      } else if (this.guideHolePhase === "close") {
        const k = Math.min(1, this.guideHoleTimer / 0.35);
        hole.scale.setScalar(Math.max(0.01, 1 - k));
        if (k >= 1) {
          this.g.levelGroup.remove(hole);
          this.guideHole = null;
          this.guideHolePhase = "none";
          this.guideHoleTimer = 0;
        }
      }
      return;
    }

    if (this.tutorialPhase !== "guide") {
      actor.vx = 0;
      actor.vz = 0;
      actor.rig.root.position.set(actor.x, 0, actor.z);
      return;
    }

    if (this.guidePath.length) {
      const wp = this.guidePath[0];
      let dx = wp.x - actor.x;
      let dz = wp.z - actor.z;
      let dist = Math.hypot(dx, dz);
      if (dist < 0.09) {
        if (this.guidePath.length === 1) {
          this.guidePath.shift();
          actor.x = wp.x;
          actor.z = wp.z;
          actor.vx = 0;
          actor.vz = 0;
          actor.rig.root.position.set(actor.x, 0, actor.z);
          this.guideReadyRoom = this.tutorialRoom + 1;
          this.guideBlockedNow = false;
          this.guideBlockedHeld = 0;
          return;
        }
        this.guidePath.shift();
        return;
      }
      const toPlayer = Math.hypot(this.g.player.x - actor.x, this.g.player.z - actor.z);
      const dot = ((this.g.player.x - actor.x) * dx + (this.g.player.z - actor.z) * dz) / Math.max(0.001, toPlayer * dist);
      const blockedByPlayer = toPlayer < 0.95 && dot > -0.15;
      if (blockedByPlayer) {
        actor.vx = 0;
        actor.vz = 0;
        if (!this.guideBlockedNow) {
          this.guideBlockedNow = true;
          this.guideBlockedEvents += 1;
          this.guideBlockedHeld = 0;
          if (this.guideBlockedEvents === 1) {
            this.onGuideBlocked();
          } else {
            this.openGuideHole(actor);
          }
        } else {
          this.guideBlockedHeld += dt;
          if (this.guideBlockedEvents === 1 && this.guideBlockedHeld > 1.4) {
            this.guideBlockedEvents = 2;
            this.openGuideHole(actor);
          }
        }
      } else {
        this.guideBlockedNow = false;
        this.guideBlockedHeld = 0;
        const speed = 2.05;
        const step = Math.min(dist, speed * dt);
        dx /= dist;
        dz /= dist;
        const nx = actor.x + dx * step;
        const nz = actor.z + dz * step;
        let moved = false;
        if (!this.g.blocked(nx, actor.z, 0.2)) {
          actor.x = nx;
          moved = true;
        }
        if (!this.g.blocked(actor.x, nz, 0.2)) {
          actor.z = nz;
          moved = true;
        }
        dist = Math.hypot(wp.x - actor.x, wp.z - actor.z);
        if (moved) {
          actor.vx = dx * speed;
          actor.vz = dz * speed;
        } else {
          actor.vx = 0;
          actor.vz = 0;
        }
        actor.rig.root.position.set(actor.x, 0, actor.z);
      }
    } else {
      actor.vx = 0;
      actor.vz = 0;
      actor.rig.root.position.set(actor.x, 0, actor.z);
    }
  }

  // ===================================================================== flow
  /** Inicia el nivel especial "Tipos de Extintores" (no se guarda). */
  startTutorial() {
    audio.init();
    this.g.controls.resetInput();
    this.g.runId = "";
    this.g.score = 0;
    this.g.panic = 0;
    this.g.streak = 1;
    this.g.extinguished = 0;
    this.g.lastExtinguish = -100;
    this.g.xUsed = false;
    this.g.holster.setExtinguisher("ABC");
    this.g.phase = "playing";
    this.g.paused = false;
    this.g.world.buildLevel(0, false, generateTutorialLevel(), true);
    this.g.flight = new Flight("tutorial", this.g.level.rooms.map((r) => ({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 })));
    this.g.report.emitHud();
  }
}

import * as THREE from "three";
import type { FurnitureDef } from "../world/levelTypes";
import type { Verb } from "../actors/actions";
import { DANGER_RADIUS, RESCUE_RANGE } from "../rules/balance";
import { DECAL_PUDDLE, DECAL_RING, DECAL_RIPPLE, DECAL_SCORCH } from "../render/fx";
import { ELBOW, YIELD, slide, stepAside } from "../actors/bodies";
import { Ending } from "../sites/ending";
import { FLORA_ALTAR } from "../world/tentLevel";
import { KidRange } from "../actors/campKids";
import { MEADOW_Z } from "../world/campLands";
import { SHAKE_TIME, breath, envelope, wobble } from "../actors/gestures";
import { animateRabbit } from "../actors/npc";
import { audio } from "../audio/audio";
import { bindings } from "../input/controls";
import { getScenario } from "../world/scenarios";
import { meetEyes } from "../actors/expression";
import { northEdge, southEdge, usableFurniture } from "../world/levelShape";
import { plantFeet, treadHeight } from "../actors/footing";
import { restWhenHidden } from "../render/lighten";
import { sculptBody } from "../look/body";
import { turnOutside } from "../sites/outFurniture";
import { LEAP_TIME, STEP_HEARING, clamp, easeOutBack, liquidDropColors, rand, sprayAgent } from "./constants";
import type { GameNpc } from "./types";
import { System } from "./system";

/** El cuerpo de quien juega: andar, saltar, trepar y animarse. */
export class HeroMotion extends System {
  /** Salto de un arroyo en marcha. */
  leap: { from: { x: number; z: number }; to: { x: number; z: number }; time: number; /** Salto de susto, hacia atrás. */ fright?: boolean } | null = null;
  /** Orilla de enfrente, si se está junto a unas losas de salto. */
  leapSpot(): { hop: FurnitureDef; to: { x: number; z: number } } | null {
    if (this.leap || !this.g.scenarioId || this.g.scenarioTimedOut) return null;
    const { player } = this.g;
    for (const hop of usableFurniture(this.g.level)) {
      if (hop.kind !== "hop") continue;
      const [nx, nz] = [Math.sin(hop.rot), Math.cos(hop.rot)];
      const [dx, dz] = [player.x - hop.x, player.z - hop.z];
      const along = dx * nx + dz * nz;
      const side = dx * nz - dz * nx;
      const bank = hop.d / 2 - 0.45;
      if (Math.abs(side) > 1.15 || Math.abs(along) > hop.d / 2 + 0.55) continue;
      const s = along > 0 ? -1 : 1;
      return { hop, to: { x: hop.x + nx * bank * s, z: hop.z + nz * bank * s } };
    }
    return null;
  }
  startLeap(to: { x: number; z: number }) {
    const { player } = this.g;
    this.leap = { from: { x: player.x, z: player.z }, to, time: 0 };
    player.vx = player.vz = 0;
    player.facing = Math.atan2(to.x - player.x, to.z - player.z);
    audio.sfx("step", 1);
    for (let i = 0; i < 6; i++) this.g.puffs.spawn(player.x + rand(-0.2, 0.2), 0.12, player.z + rand(-0.2, 0.2), rand(-0.7, 0.7), rand(0.2, 0.6), rand(-0.7, 0.7), 0.5, 0xe8dcc6, 0.2, 0.4, 0.5);
  }
  private updateLeap(dt: number) {
    const jump = this.leap!;
    jump.time += dt;
    const k = Math.min(1, jump.time / LEAP_TIME);
    const { player } = this.g;
    player.x = jump.from.x + (jump.to.x - jump.from.x) * k;
    player.z = jump.from.z + (jump.to.z - jump.from.z) * k;
    this.g.stepY = Math.sin(k * Math.PI) * 0.85;
    if (k < 1) return;
    this.leap = null;
    this.g.stepY = 0;
    this.g.grounded = true;
    this.g.stepAccum = 0;
    this.footstep(player.x, player.z, 1);
    audio.sfx("thud", 0.35);
    for (let i = 0; i < 9; i++) this.g.puffs.spawn(player.x, 0.12, player.z, rand(-1, 1), rand(0.2, 0.6), rand(-1, 1), 0.6, 0xe8dcc6, 0.22, 0.4, 0.5);
    if (jump.fright) return;
    // Quien acompaña salta justo detrás.
    const { pal } = this.g;
    const near = pal && Math.hypot(pal.npc.x - player.x, pal.npc.z - player.z) < 9 ? this.g.nav?.nearestFree(player.x + 0.8, player.z + 0.5) : null;
    if (pal && near) { pal.npc.x = near.x; pal.npc.z = near.z; pal.npc.vx = pal.npc.vz = 0; for (let i = 0; i < 5; i++) this.g.puffs.spawn(near.x, 0.12, near.z, rand(-0.7, 0.7), 0.4, rand(-0.7, 0.7), 0.5, 0xe8dcc6, 0.2, 0.4, 0.5); }
  }

  /** Los troncos no cortan el paso: se salta encima y se baja al otro lado. */
  private updateStep(dt: number) {
    const { player } = this.g;
    const floor = this.g.floorAt(player.x, player.z);
    const next = this.g.floorAt(player.x + player.vx * 0.11, player.z + player.vz * 0.11);
    const GRAVITY_STEP = 15;
    if (this.g.grounded) {
      if (next > this.g.stepY + 0.3) {
        this.g.stepV = Math.sqrt(2 * GRAVITY_STEP * (next - this.g.stepY + 0.2));
        this.g.grounded = false;
        audio.sfx("step", 0.7);
      } else if (floor < this.g.stepY - 0.3) {
        this.g.stepV = 1.2;
        this.g.grounded = false;
      } else this.g.stepY = floor;
    }
    if (this.g.grounded) return;
    this.g.stepV -= GRAVITY_STEP * dt;
    this.g.stepY += this.g.stepV * dt;
    if (this.g.stepV > 0 || this.g.stepY > floor) return;
    this.g.stepY = floor;
    this.g.stepV = 0;
    this.g.grounded = true;
    this.footstep(player.x, player.z, 0.9);
  }

  updateMovement(dt: number) {
    if (this.g.training.playerFallPhase !== "none" || (this.g.duel !== null && this.g.duel.countdown > 0)) {
      this.g.player.vx = 0;
      this.g.player.vz = 0;
      this.g.input.x = 0;
      this.g.input.y = 0;
      return;
    }
    if (this.leap) { this.updateLeap(dt); return; }
    if (this.g.seats.lounge) { this.g.seats.updateLounge(dt); return; }
    let { x, y } = this.readInput();
    if (x || y || this.g.talk.inDialogue) { this.g.touch.tap.stop(); this.g.auto.stop(); }
    else {
      const way = this.g.touch.steerTap(dt);
      if (way) { x = way.x * this.g.cameraRight.x + way.z * this.g.cameraRight.z; y = way.x * this.g.cameraUp.x + way.z * this.g.cameraUp.z; }
    }
    const ki = 1 - Math.exp(-18 * dt);
    this.g.input.x += (x - this.g.input.x) * ki;
    this.g.input.y += (y - this.g.input.y) * ki;
    const speed = 3.9 * (this.g.cares.bathing?.pace ?? 1) * this.g.gadgets.pace * (this.g.photos.snap ? 0.62 : 1) * this.g.field.pace * (this.g.scenarioId && this.g.purse.has("volantin") ? 1.08 : 1);
    this.g.nature.sowSteps(dt);
    if (this.g.photos.snap) this.g.camera3d.syncAxes();
    else if (this.g.camera3d.chasing) { this.g.viewCam.steer(this.g.input.x, dt); this.g.camera3d.syncAxes(); }
    const dx = (this.g.cameraRight.x * this.g.input.x + this.g.cameraUp.x * this.g.input.y) * speed;
    const dz = (this.g.cameraRight.z * this.g.input.x + this.g.cameraUp.z * this.g.input.y) * speed;
    const kv = 1 - Math.exp(-(this.g.cares.bathing?.mode === "kayak" ? 1.9 : this.g.cares.bathing?.active ? 5 : 20) * dt);
    this.g.player.vx += (dx - this.g.player.vx) * kv;
    this.g.player.vz += (dz - this.g.player.vz) * kv;
    this.g.stepTime = dt;
    this.tryMove(this.g.player.vx * dt, this.g.player.vz * dt);
    this.updateStep(dt);
    const moving = Math.hypot(this.g.player.vx, this.g.player.vz);
    const locked = this.g.spraying && this.g.targetInRange;
    const framing = !!this.g.photos.snap && !this.g.photos.snap.selfie;
    const turned = framing || !this.g.photos.snap && this.g.camera3d.chasing && this.g.viewCam.aims;
    if (turned && !locked) this.g.player.facing = framing ? this.g.photos.snap!.yaw : this.g.viewCam.yaw;
    if (moving > 0.25) {
      if (!locked && !turned) this.g.player.facing = Math.atan2(this.g.player.vx, this.g.player.vz);
      this.g.stepAccum += dt * moving;
      if (this.g.stepAccum > 1.15 && this.g.grounded && !this.g.cares.bathing?.active) {
        this.g.stepAccum = 0;
        // Volume based on moving speed: louder when faster
        const stepVol = 0.55 + 0.45 * Math.min(1, moving / 3.9);
        this.footstep(this.g.player.x, this.g.player.z, stepVol);
        this.g.puffs.spawn(this.g.player.x, 0.06, this.g.player.z, rand(-0.2, 0.2), 0.3, rand(-0.2, 0.2), 0.5, 0xe8dcc6, 0.18, 0.4, 0.45);
      }
    }
  }

  footstep(x: number, z: number, volume: number) {
    if (volume <= 0.01) return;
    audio.footstep(this.g.surfaces?.at(x, z) ?? "interior", volume);
    if (this.g.surfaces?.rustles(x, z)) audio.rustle(volume);
  }

  readInput(): { x: number; y: number } {
    if (this.g.reading && !this.g.photos.snap || this.g.seats.winding) return { x: 0, y: 0 };
    const k = this.g.pressedKeys, arrows = !this.g.arcade?.mate;
    let x = 0;
    let y = 0;
    if (k.has("KeyA") || arrows && k.has("ArrowLeft")) x -= 1;
    if (k.has("KeyD") || arrows && k.has("ArrowRight")) x += 1;
    if (k.has("KeyW") || arrows && k.has("ArrowUp")) y += 1;
    if (k.has("KeyS") || arrows && k.has("ArrowDown")) y -= 1;
    x += this.g.virtualInput.x + this.g.pad.move.x;
    y += this.g.virtualInput.y + this.g.pad.move.y;
    // En los minijuegos manda lo elegido para cada uno.
    if (this.g.gestures.tiltEnabled && !this.g.arcade && !this.g.play.gyroLook) {
      x += this.g.gestures.tilt.x;
      y += this.g.gestures.tilt.y;
    }
    const mag = Math.hypot(x, y);
    if (mag > 1) {
      x /= mag;
      y /= mag;
    }
    return { x, y };
  }

  /** Contra quién se empuja y desde cuándo. */
  shove: { npc: GameNpc; time: number } | null = null;
  /** El paso que queda al chocar con los vecinos. Si se insiste, se hacen a un lado. */
  private bump(dx: number, dz: number): [number, number] {
    const { player } = this.g;
    const step = Math.hypot(dx, dz);
    if (step < 1e-5 || this.g.climbY > 0) return [dx, dz];
    const stubborn = this.shove && this.shove.time > YIELD.through ? this.shove.npc : null;
    const others = this.g.npcs.filter((n) => n !== stubborn && n !== this.g.calm.waking?.npc && n.rig.root.visible && !this.g.field.leads(n));
    const at = slide(player, { x: player.x + dx, z: player.z + dz }, others);
    if (!at.hit) {
      // Al que se le deja pasar por encima sigue contando hasta separarse.
      if (this.shove && Math.hypot(this.shove.npc.x - player.x, this.shove.npc.z - player.z) > ELBOW + 0.12) this.shove = null;
      return [dx, dz];
    }
    const time = (this.shove?.npc === at.hit ? this.shove.time : 0) + this.g.stepTime;
    this.shove = { npc: at.hit, time };
    if (time > YIELD.aside) this.giveWay(at.hit, this.g.stepTime * 1.5);
    return [at.x - player.x, at.z - player.z];
  }
  private giveWay(npc: GameNpc, step: number) {
    const to = stepAside(npc, this.g.player, step);
    if (!this.g.blocked(to.x, npc.z, 0.28)) npc.x = to.x;
    if (!this.g.blocked(npc.x, to.z, 0.28)) npc.z = to.z;
  }
  /** Quien camina hacia el jugador lo rodea en vez de meterse dentro. */
  keepApart(dt: number) {
    if (this.g.climbY > 0) return;
    for (const npc of this.g.npcs) {
      if (npc.y || Math.hypot(npc.vx, npc.vz) < 0.05 || npc === this.shove?.npc || npc === this.g.calm.waking?.npc || this.g.field.leads(npc)) continue;
      if (Math.hypot(npc.x - this.g.player.x, npc.z - this.g.player.z) < ELBOW) this.giveWay(npc, dt * 3.6);
    }
  }
  tryMove(dx: number, dz: number) {
    const r = 0.3;
    const free = (x: number, z: number) => this.g.cares.bathing?.free(x, z, r) ?? (!this.g.blocked(x, z, r) || this.inPassage(x, z));
    [dx, dz] = this.bump(dx, dz);
    const nx = this.g.player.x + dx;
    if (free(nx, this.g.player.z)) this.g.player.x = nx;
    else this.g.player.vx *= 0.3;
    const nz = this.g.player.z + dz;
    if (free(this.g.player.x, nz)) this.g.player.z = nz;
    else this.g.player.vz *= 0.3;
    const edge = this.inPassage(this.g.player.x, this.g.player.z) ? 0.1 : 0.5;
    this.g.player.x = clamp(this.g.player.x, -this.g.level.width / 2 + edge, this.g.level.width / 2 - edge);
    this.g.player.z = clamp(this.g.player.z, northEdge(this.g.level) + edge, (this.g.lab?.south ?? southEdge(this.g.level)) - edge);
    this.updateClimb(dx);
  }

  /**
   * Huecos por los que solo pasa el jugador: los peldaños, la carpa EXIT y las
   * puertas. Nadie más puede quedarse dentro, así que ahí nunca se cruza una charla.
   */
  private inPassage(x: number, z: number): boolean {
    if (this.g.stairsOpen) {
      const s = this.g.level.stairs;
      return x > s.x - 1.42 && x < s.x + 1.6 && Math.abs(z - s.z) < 0.5;
    }
    if (this.g.tutorial) {
      const s = this.g.level.stairs;
      return this.g.training.tutorialDone && Math.abs(x - s.x) < 0.38 && z < s.z && z > s.z - 0.82;
    }
    if (!this.g.scenarioId) return false;
    const door = this.g.trips.cabinDoor();
    if (door) {
      const dz = z - door.z;
      if (Math.abs(x - door.x) < 0.42 && (this.g.place !== "camp" ? dz < 0.12 && dz > -0.6 : dz > -0.12 && dz < 0.6)) return true;
    }
    const local = this.exitLocal(x, z);
    return !!local && Math.abs(local.side) < 0.5 && local.front > 0.15 && local.front < 1.7;
  }

  /** Punto visto desde la carpa EXIT: cuánto delante y cuánto al lado. */
  exitLocal(x: number, z: number): { front: number; side: number } | null {
    const tent = this.g.scenarioId && this.g.place === this.g.home && !this.g.level.wing ? getScenario(this.g.scenarioId)?.exitTent : undefined;
    if (!tent) return null;
    const dx = x - tent.x;
    const dz = z - tent.z;
    return { front: dx * Math.sin(tent.rot) + dz * Math.cos(tent.rot), side: dx * Math.cos(tent.rot) - dz * Math.sin(tent.rot) };
  }

  /** Altura sobre los peldaños, y una ayuda para embocarlos sin afinar. */
  private updateClimb(dx: number) {
    const s = this.g.level.stairs;
    const ahead = this.g.player.x - s.x;
    const off = this.g.player.z - s.z;
    this.g.climbY = 0;
    if (!this.g.stairsOpen || ahead > 1.95 || ahead < -1.5 || Math.abs(off) > 1) return;
    if (dx < -0.001 && ahead > 1) this.g.player.z -= Math.sign(off) * Math.min(Math.abs(off), -dx * 0.9);
    if (Math.abs(this.g.player.z - s.z) < 0.52) this.g.climbY = clamp((1.2 - ahead) / 2.16, 0, 1) * 1.92;
  }

  // ===================================================================== visuals
  animate(dt: number, running: boolean) {
    const t = this.g.simTime;
    // Ondas del río: se desplazan río abajo (+x) aunque el juego esté en pausa.
    for (const flow of this.g.riverFlow) {
      const tex = flow.mat.map;
      if (tex) tex.offset.x = -(((t * flow.speed) / 4.5) % 1);
    }
    this.g.terrain.coast?.update(t);
    this.g.people.act(dt);
    for (const { npc, tools, facing } of this.g.rangers) {
      const talking = this.g.talk.dialogueNpc === npc && this.g.talk.scenarioDialogue !== null;
      const visited = this.g.camp?.perched && Math.hypot(npc.x - this.g.player.x, npc.z - this.g.player.z) < 3;
      npc.facing = this.g.angleLerp(npc.facing, talking || visited ? this.g.talk.talkAngle(npc, this.g.player) : facing + Math.sin(t * 0.55 + npc.x) * 0.55, dt * 6);
      npc.rig.root.rotation.y = npc.facing;
      npc.rig.holding = visited ? "none" : "eyes";
      tools.visible = !visited;
      animateRabbit(npc.rig, "walk", false, 0, t, dt, talking ? "talk" : undefined, this.g.talk.voiceEnergy);
      if (talking) { this.g.people.acting.pose(npc.rig, t, dt, this.g.talk.voiceEnergy); meetEyes(npc.rig, npc.facing, npc, this.g.player); }
      if (!talking) npc.habit?.pose(npc.rig, t);
    }
    for (const flag of this.g.towerFlags) {
      const attr = flag.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const base = flag.base;
      const w = flag.width;
      for (let i = 0; i < arr.length; i += 3) {
        const x = base[i];
        const y = base[i + 1];
        const k = x / w;
        arr[i + 2] = Math.sin(x * 6.5 - t * 5.2 + y * 1.3) * 0.13 * k + Math.sin(x * 3.1 - t * 3.1) * 0.04 * k;
        arr[i + 1] = y + Math.sin(x * 5.0 - t * 4.0) * 0.025 * k;
      }
      attr.needsUpdate = true;
      flag.geometry.computeVertexNormals();
    }
    const fx = this.g.fx;
    fx.begin(t);

    // --- rat
    const speed = Math.hypot(this.g.player.vx, this.g.player.vz) / 3.9;
    // Timer para danzaIdle: si el jugador se queda quieto demasiado tiempo
    if (speed < 0.1) {
      this.g.idleTimer += dt;
      // Si no pasa nada, busca en qué entretenerse. No siempre con acierto.
      if (this.g.idleTimer > 7 && !this.g.seats.gesture && !this.g.talk.inDialogue && !this.g.seats.lounge && !this.g.seats.meal && Math.floor(this.g.idleTimer / 9) !== Math.floor((this.g.idleTimer - dt) / 9)) {
        const bored: Verb[] = ["lift", "read", "photo", "listen", "sweep", "wash", "dress", "gaze", "smell"];
        this.g.seats.makeGesture(bored[Math.floor(Math.random() * bored.length)]);
        this.g.seats.gesture!.span *= 1.7;
      }
    } else {
      this.g.idleTimer = 0;
    }
    const free = this.g.camp?.active ? this.g.camp.pose() : null;
    /** Sin fuego cerca se pueden llevar cosas en las patas. */
    const calmHands = !this.g.scenarioWaveActive && !this.g.scenarioTimedOut && !this.g.duel && this.g.fires.length === 0;
    const deed = this.g.office?.pose() ?? null;
    if (running) this.g.roads.followRide(dt);
    this.g.rig.root.position.set(this.g.player.x, this.g.training.playerFallY + this.g.playerHeight, this.g.player.z);
    if (this.g.seats.hopping) {
      const hop = this.g.seats.hopping, k = Math.min(1, (hop.t += dt) / 0.34), left = 1 - k * k * (3 - 2 * k);
      this.g.rig.root.position.x += hop.x * left; this.g.rig.root.position.z += hop.z * left; this.g.rig.root.position.y += hop.y * left + Math.sin(k * Math.PI) * 0.2;
      if (k >= 1) { this.g.seats.hopping = null; if (this.g.seats.lounge) audio.sfx("thud", 0.25); }
    }
    this.g.rig.root.visible = !free?.hidden && !this.g.demo && !(this.g.photos.snap && !this.g.photos.snap.selfie) && !(this.g.camera3d.chasing && this.g.viewCam.mode === "first");
    if (this.g.photos.snap || this.g.roads.ride) this.g.rig.marker.visible = false;
    else if (this.g.photos.ringOff) this.g.rig.marker.visible = true;
    this.g.photos.ringOff = !!this.g.photos.snap || !!this.g.roads.ride;
    this.g.rig.root.rotation.y = this.g.angleLerp(this.g.rig.root.rotation.y, this.g.player.facing, dt * 14);
    this.g.recline(this.g.rig.root, !!free?.lie || !!deed?.lie, dt);
    if (this.g.cheer > 0) this.g.cheer -= dt;
    if (this.g.switchAnim > 0) this.g.switchAnim = Math.max(0, this.g.switchAnim - dt * 2.2);
    this.g.rig.animate(
      {
        speed: running ? Math.max(speed, free?.walk ?? 0) : this.g.photos.snap ? speed : 0,
        sit: free?.sit || deed?.sit || (this.g.seats.lounge?.seat ?? null) !== null || this.g.cares.bathing?.mode === "kayak",
        asleep: deed?.lie,
        spraying: running && (this.g.spraying || !!deed?.reach && !this.g.office?.doing || !!free?.hold || this.g.larder.holding && calmHands || this.g.field.rescue?.phase === "carry"),
        heat: running && this.g.nearHeat,
        cheer: !!this.g.photos.snap?.selfie || this.g.cheer > 0 || this.g.phase === "floorclear" || !!free?.cheer,
        blocked: running && this.g.nearHeat && (this.g.sprayHeld || this.g.sprayButton),
        dancing: !!deed?.dancing && !this.g.office?.doing || this.g.idleTimer > 8 && !this.g.seats.gesture && !this.g.seats.lounge && !this.g.photos.snap && !this.g.talk.inDialogue && !free && !deed,
        eating: running && (!this.g.seats.meal || this.g.seats.meal.quick) && (this.g.treats.eatingCheese !== null || this.g.eatAnim > 0 || !!free?.eating || !!deed?.eating),
      },
      t,
      dt
    );
    // Cada pie, a la altura de lo que pisa: puentes, rampas y peldaños.
    if (this.g.climbY > 0) { const s = this.g.level.stairs; plantFeet(this.g.rig, { height: (x, z) => Math.abs(z - s.z) < 0.75 ? treadHeight(x - s.x) : this.g.climbY, steps: true }); }
    else if (this.g.grounded && !this.leap && !this.g.seats.lounge && !this.g.seats.hopping && (this.g.stepY > 0.01 || this.g.level.relief) && !free && !this.g.office?.lift) this.g.plant(this.g.rig);
    if (this.g.carved !== this.g.rig) { this.g.carved = this.g.rig; sculptBody(this.g.rig.root, this.g.ambience.sculpt); }
    this.g.inertia.update({ root: this.g.rig.root, body: this.g.rig.body, tail: this.g.rig.bones, loose: this.g.rig.loose }, speed, t, dt, this.g.ambience.bones);
    // Quien juega mira a quien le habla, o a lo que tiene a mano.
    const seen = this.g.talk.dialogueNpc && this.g.talk.scenarioDialogue ? this.g.talk.dialogueNpc : this.g.promptOptions.find((o) => o.id === this.g.promptChoice) ?? this.g.promptOptions[0], view = seen && "target" in seen ? { ...seen.target, y: -0.25 } : seen ? { x: seen.x, z: seen.z } : null;
    if (!this.g.seats.gesture && !this.g.spraying && !this.g.seats.meal) this.g.gaze.update(this.g.rig.head, this.g.rig.root.rotation.y, this.g.player, (free || deed) && !(this.g.seats.seated && this.g.talk.scenarioDialogue) || speed > 0.5 || this.g.cheer > 0 ? null : view, dt, 0.8);
    this.g.seats.poseGesture(dt, t);
    this.g.shows.poseBlooper(0, this.g.rig, this.g.player.facing);
    this.g.seats.updateMeal(dt);
    this.g.office?.grip(this.g.rig); this.g.camp?.grip(this.g.rig);
    this.g.cares.bathing?.pose(this.g.rig, dt, t);
    if (this.g.seats.lounge?.pose === "stretch") {
      // Brazos arriba, a un lado, al otro y toque de puntas.
      const p = this.g.seats.lounge.time, up = Math.min(1, p * 2), fold = Math.max(0, Math.sin((p - 4.2) * 1.2)) * (p > 4.2 ? 1 : 0);
      this.g.rig.arm.rotation.set(-2.8 * up + fold * 1.5, 0, 0.25 * up); this.g.rig.armL.rotation.set(-2.8 * up + fold * 1.5, 0, -0.25 * up);
      this.g.rig.body.rotation.z += Math.sin(p * 1.7) * 0.24 * up * (1 - fold);
      this.g.rig.body.rotation.x += fold * 0.75;
    }
    if (this.g.switchAnim > 0) {
      const s = Math.sin(this.g.switchAnim * Math.PI); // 0->1->0
      this.g.rig.arm.rotation.x -= s * 0.9;
      this.g.rig.arm.rotation.z += s * 0.5;
      this.g.rig.body.rotation.y += s * 0.35;
      this.g.rig.root.position.y += s * 0.06;
    }

    if (this.g.calm.waking) {
      // Le pone las dos patas en los hombros y respira a la par; las piernas siguen a lo suyo.
      const k = this.g.calm.waking.t / SHAKE_TIME;
      const grip = envelope(k);
      const swing = wobble(k);
      if (!this.g.spraying) this.g.rig.arm.rotation.set(-1.4 * grip + swing * 0.07, 0, -0.18 * grip);
      this.g.rig.armL.rotation.set(-1.4 * grip - swing * 0.07, 0, 0.18 * grip);
      this.g.rig.body.rotation.x += 0.1 * grip - breath(k) * 0.07;
      this.g.rig.body.rotation.z += swing * 0.05;
    }
    this.g.holster.animateSwap(running ? dt : 0);
    this.g.calm.animateLeaving(running ? dt : 0, t);
    if (this.g.startle > 0) { this.g.startle = Math.max(0, this.g.startle - dt); this.g.rig.body.position.y += Math.sin(this.g.startle / 0.45 * Math.PI) * 0.07; this.g.rig.body.rotation.x -= Math.sin(this.g.startle / 0.45 * Math.PI) * 0.12; }
    // Mientras escucha, asiente y ladea el cuerpo hacia quien habla.
    if (this.g.talk.inDialogue && this.g.talk.speakingActor && speed < 0.1) { this.g.rig.body.rotation.x += 0.03 + Math.max(0, Math.sin(t * 1.9)) ** 6 * 0.1; this.g.rig.body.rotation.z += Math.sin(t * 0.9) * 0.03; }
    const shovel = this.g.quests.arm;
    if (shovel !== null) this.g.rig.armL.rotation.set(shovel, 0, -0.12);
    const awe = this.g.stroll.guide?.awe;
    if (awe) {
      // Se agacha a mirar el suelo, o se estira para ver las copas.
      const k = Math.min(1, awe.time / 0.5, Math.max(0, awe.span - awe.time) / 0.4);
      this.g.rig.body.rotation.x += (awe.gaze < 0 ? 0.36 : awe.gaze > 0 ? -0.2 : 0) * k;
      this.g.rig.body.rotation.z += Math.sin(t * 1.4) * 0.05 * k;
      this.g.rig.body.position.y += (awe.gaze > 0 ? 0.025 : 0) * k;
    }
    this.g.air.animate(t, dt, running);

    // --- quesos escondidos: flotan suave y brillan para que se vean
    for (const cheese of this.g.treats.cheeses) {
      if (cheese.eaten) continue;
      cheese.group.position.y = cheese.baseY + Math.sin(t * 2.2 + cheese.bob) * 0.035;
      cheese.group.rotation.y += dt * 0.7;
      cheese.glow.scale.setScalar(1 + Math.sin(t * 3.4 + cheese.bob) * 0.12);
      cheese.glowMat.opacity = 0.2 + Math.sin(t * 3.4 + cheese.bob) * 0.08;
    }

    // --- decals (scorch → puddles → ripples → rings) in draw order
    for (const s of this.g.scorches) {
    let color = 0x2a1a10;
    if (s.type === "water") color = 0x9fd6e6;
    else if (s.type === "powder") color = 0xf5f5f5;
    else if (s.type === "co2") color = 0xa0a0a0;
    else if (s.type === "dust") color = 0x3b3832;
    else if (s.type === "wetChemical") color = 0xffe0b2;
    else if (s.type === "foam") color = 0xe8f4f8;
    fx.decal(DECAL_SCORCH, s.x, 0.04, s.z, s.r, 1, color, s.seed);
  }
    for (let i = this.g.puddles.length - 1; i >= 0; i--) {
      const p = this.g.puddles[i];
      p.r += (p.target - p.r) * Math.min(1, dt * 3);
      if (running) p.life -= dt;
      if (p.life <= 0) {
        this.g.puddles.splice(i, 1);
        continue;
      }
      fx.decal(DECAL_PUDDLE, p.x, 0.042, p.z, p.r * 2, Math.min(1, p.life / 3), p.color, p.seed);
    }
    for (let i = this.g.ripples.length - 1; i >= 0; i--) {
      const r = this.g.ripples[i];
      r.age += dt;
      if (r.age > 0.7) {
        this.g.ripples.splice(i, 1);
        continue;
      }
      const k = r.age / 0.7;
      fx.decal(DECAL_RIPPLE, r.x, r.y ?? 0.046, r.z, r.size * (0.3 + k), (1 - k) * 0.85, 0xeefcff, 0);
    }

    // --- interact ring around whatever Momo can act on right now
    if (this.g.promptKind === "debris" && this.g.promptDebris) {
      const d = this.g.promptDebris;
      const holding = this.g.interactHeld || this.g.pad.a;
      fx.decal(DECAL_RING, d.x, 0.048, d.z, Math.max(d.w, d.d) * 1.15, holding ? 0.75 : 0.4, 0xd8a24a, 0.4);
    }
    if (this.g.promptOffice) fx.decal(DECAL_RING, this.g.promptOffice.x, 0.052, this.g.promptOffice.z, 1.35, 0.4 + Math.sin(t * 5) * 0.15, 0xf7d774, 0.4);
    if (this.g.promptKind === "camp" && this.g.promptSpot) {
      const { x, z, kind } = this.g.promptSpot;
      fx.decal(DECAL_RING, x, 0.052, z, kind === "tent" || kind === "canoe" ? 2.1 : 1.6, 0.5 + Math.sin(t * 5) * 0.2, 0xf7d774, 0.4);
    }
    if (this.g.promptKind === "quest" && this.g.promptTarget) fx.decal(DECAL_RING, this.g.promptTarget.x, 0.052, this.g.promptTarget.z, 1.5, 0.5 + Math.sin(t * 5) * 0.2, 0xf7d774, 0.4);
    if (this.g.promptKind === "cheese" && this.g.treats.promptCheese) {
      const c = this.g.treats.promptCheese;
      fx.decal(DECAL_RING, c.x, c.baseY - 0.12, c.z, 0.9, 0.55 + Math.sin(t * 6) * 0.2, 0xf7c948, 0.4);
    }
    if (this.g.promptNpc) {
      const pulse = 0.5 + Math.sin(t * 7) * 0.5;
      fx.decal(
        DECAL_RING,
        this.g.promptNpc.x,
        0.048,
        this.g.promptNpc.z,
        RESCUE_RANGE * 1.35,
        0.55 + pulse * 0.35,
        0x6fce8f,
        0.4
      );
      fx.glow(this.g.promptNpc.x, 0.55, this.g.promptNpc.z, 1.5, 0.16 + pulse * 0.1, false);
    }

    // --- fires
    const all = this.g.fires.concat(this.g.dyingFires);
    for (const fire of all) {
      fire.age += dt;
      if (fire.age < 0) continue;
      const { x, y, z } = fire.spawn;
      const pop = fire.age < 0.5 ? Math.max(0, easeOutBack(fire.age / 0.5)) : 1;
      const hpr = clamp(fire.hp / fire.maxHp, 0, 1);
      fire.hit = Math.max(0, fire.hit - dt * 4);
      let s = (0.5 + 0.5 * hpr) * pop;
      if (fire.dying > 0) {
        fire.dying -= dt;
        s *= Math.max(0, fire.dying / 0.5);
      }
      s *= 1 - fire.hit * (0.06 + Math.sin(t * 38 + fire.seed * 9) * 0.06);
      const breath = 1 + Math.sin(t * 5 + fire.seed * 20) * 0.05;
      const heat = clamp(0.35 + hpr * 0.65 - fire.hit * 0.25, 0, 1);
      const ox = this.g.cameraRight.x;
      const oz = this.g.cameraRight.z;
      fx.flame(x - ox * 0.24 * s, y + 0.02, z - oz * 0.24 * s, 0.62 * s, 1.0 * s * breath, fire.seed + 0.37, heat * 0.85);
      fx.flame(x + ox * 0.26 * s, y + 0.02, z + oz * 0.26 * s, 0.58 * s, 0.92 * s * breath, fire.seed + 0.71, heat * 0.85);
      fx.flame(x, y + 0.03, z, 1.0 * s, 1.65 * s * breath, fire.seed, heat);
      const flicker = 0.75 + Math.sin(t * 11 + fire.seed * 30) * 0.12 + Math.sin(t * 23 + fire.seed * 7) * 0.08;
      fx.glow(x, 0.06, z, 3.6 * s, 0.42 * flicker, true);
      fx.glow(x, y + 0.65 * s, z, 2.5 * s, 0.38 * flicker);
      if (fire.dying <= 0) {
        const d = Math.hypot(this.g.player.x - x, this.g.player.z - z);
        const inside = d < DANGER_RADIUS && this.g.phase === "playing";
        const ringAlpha = (inside ? 0.85 + Math.sin(t * 14) * 0.15 : 0.42) * pop;
        fx.decal(DECAL_RING, x, 0.05, z, DANGER_RADIUS * 2, ringAlpha, inside ? 0xff3b1f : 0xe2582c, 0);
      }

      // particles: smoke, embers, steam when hit
      if (fire.dying <= 0) {
        fire.smokeAcc += dt;
        if (fire.smokeAcc > (this.g.mobile ? 0.24 : 0.17)) {
          fire.smokeAcc = 0;
          this.g.puffs.spawn(x + rand(-0.15, 0.15), y + 1.2 * s, z + rand(-0.15, 0.15), rand(-0.15, 0.15), rand(0.7, 1.1), rand(-0.15, 0.15), rand(1.6, 2.4), Math.random() > 0.5 ? 0x5b4d43 : 0x6e6159, 0.35 * s, 1.3 * s, 0.32);
        }
        fire.emberAcc += dt;
        if (fire.emberAcc > 0.08) {
          fire.emberAcc = 0;
          this.g.embers.spawn(x + rand(-0.3, 0.3) * s, y + rand(0.3, 0.9) * s, z + rand(-0.3, 0.3) * s, rand(-0.5, 0.5), rand(0.8, 2.0), rand(-0.5, 0.5), rand(0.6, 1.2), Math.random() > 0.5 ? 0xffb347 : 0xff7a3c, rand(0.06, 0.1), 0.02, 1);
        }
        if (fire.hit > 0.5 && Math.random() < dt * 22) {
          this.g.puffs.spawn(x + rand(-0.3, 0.3), y + rand(0.3, 0.9) * s, z + rand(-0.3, 0.3), rand(-0.3, 0.3), rand(1, 1.8), rand(-0.3, 0.3), rand(0.7, 1.1), 0xf6f4ee, 0.3, 0.95, 0.6);
        }
      }
    }
    this.g.dyingFires = this.g.dyingFires.filter((f) => f.dying > 0);

    // --- Profesor Mara del tutorial (camina al siguiente cuarto o mira a Momo)
    for (const actor of this.g.training.tutorialActors) {
      const moving = Math.hypot(actor.vx, actor.vz) > 0.05;
      const sprayFire = this.g.training.scientistRescue === "spray" ? this.g.fires[0] : null;
      const targetAngle = sprayFire
        ? Math.atan2(sprayFire.spawn.x - actor.x, sprayFire.spawn.z - actor.z)
        : moving
          ? Math.atan2(actor.vx, actor.vz)
          : this.g.talk.inDialogue ? this.g.talk.talkAngle(actor, this.g.player) : Math.atan2(this.g.player.x - actor.x, this.g.player.z - actor.z);
      actor.rig.root.rotation.y = this.g.angleLerp(actor.rig.root.rotation.y, targetAngle, dt * (moving ? 8 : 5));
      const lecturing = this.g.tutorial && this.g.training.tutorialPhase === "talk";
      animateRabbit(actor.rig, moving || lecturing ? "walk" : "safe", false, moving ? 1 : 0, t + actor.seed, dt, sprayFire ? "spray" : lecturing ? "talk" : undefined, this.g.talk.voiceEnergy);
      if (lecturing && !sprayFire && actor === this.g.talk.speakingActor) { this.g.people.acting.pose(actor.rig, t, dt, this.g.talk.voiceEnergy); meetEyes(actor.rig, actor.rig.root.rotation.y, actor, this.g.player); }
    }

    // --- NPC rabbits
    const farAway = !!this.g.level.brooks && !this.g.demo && !this.g.camera3d.lens;
    for (const npc of this.g.npcs) {
      if (this.g.demo && !this.g.backdrop.menu.fire) {
        this.g.people.animateMenuNpc(npc, t, dt);
        continue;
      }
      // En un mapa tan grande, a quien no cabe en pantalla no hace falta posarlo.
      if (farAway) {
        const show = Math.hypot(npc.x - this.g.player.x, npc.z - this.g.player.z) < 27;
        npc.rig.root.visible = show;
        if (!npc.rig.root.userData.rests) { npc.rig.root.userData.rests = true; restWhenHidden(npc.rig.root); }
        npc.panicSign.visible &&= show;
        if (!show) continue;
      } else npc.rig.root.visible = true;
      const posing = this.g.photos.photoCall?.hold(npc) ?? null;
      const ground = this.g.floorAt(npc.x, npc.z);
      const before = npc.rig.root.position.y;
      npc.rig.root.position.set(npc.x, npc.y || (Math.abs(ground - before) < 0.02 ? ground : before + (ground - before) * Math.min(1, dt * 14)), npc.z);
      const helper = this.g.helperOf(npc);
      const isPal = helper?.ally.mode === "follow" || npc === this.g.guest || npc === this.g.company.buddy && !!this.g.camp?.active;
      const speed = posing !== null || this.g.photos.snap && !running ? 0 : isPal && this.g.camp?.palStride ? this.g.camp.palStride * 3.4 : Math.hypot(npc.vx, npc.vz);
      const talking = this.g.talk.dialogueNpc === npc && this.g.talk.scenarioDialogue !== null;
      const calmWild = !!this.g.scenarioId && !this.g.scenarioWaveActive && !npc.role;
      const greet = calmWild && !talking && Math.hypot(this.g.player.x - npc.x, this.g.player.z - npc.z) < 2.8;
      const mark = this.g.cast?.marks.get(npc);
      /** Compañía sentada en el mismo banco: habla y escucha sin levantarse. */
      const benched = isPal && !!this.g.camp?.seated && this.g.camp.palPose() === "sit";
      if (posing !== null) { /* Mira a la cámara. */ }
      else if (mark) npc.facing = mark.facing;
      else if (benched) { /* Mira hacia donde mira su asiento. */ }
      else if ((helper || npc === this.g.guest) && !talking) {
        // Su cabeza ya decide hacia dónde mira.
      } else if (this.g.seats.service?.owns(npc.name) && !talking) {
        // El trabajo decide hacia dónde mira; a la mesa, siempre al plato.
      } else if (npc.seat !== undefined) {
        npc.facing = npc.seat;
      } else if (talking || greet || npc === this.g.safeTalk || npc === this.g.calm.waking?.npc || this.g.people.attends(npc)) {
        npc.facing = this.g.angleLerp(npc.facing, talking ? this.g.talk.talkAngle(npc, this.g.player) : Math.atan2(this.g.player.x - npc.x, this.g.player.z - npc.z), dt * 10);
      } else if (speed > 0.1) {
        npc.facing = this.g.angleLerp(npc.facing, Math.atan2(npc.vx, npc.vz), dt * 10);
      }
      npc.rig.root.rotation.y = npc.facing;
      if (isPal) this.g.recline(npc.rig.root, !!free?.lie, dt);
      const scared = npc.state === "panic" && !talking && !calmWild && !((posing ?? 0) > 0.2);
      const mood = talking || npc === this.g.safeTalk || calmWild ? "walk" : npc.state === "safe" ? (this.g.office && speed > 0.3 && (this.g.tower.settled || npc.carefree) ? "walk" : "safe") : npc.state === "walk" ? "walk" : "panic";
      npc.button = Math.max(0, npc.button - dt);
      npc.blink -= dt;
      if (npc.blink <= 0) npc.blink = Math.random() * 3 + 1.4;
      if (npc.state === "panic" && Math.random() < dt * 0.8) {
        this.g.puffs.spawn(npc.x + rand(-0.15, 0.15), 0.72, npc.z + rand(-0.15, 0.15), rand(-0.2, 0.2), 0.4, rand(-0.2, 0.2), 0.8, 0xe8dcc6, 0.2, 0.5, 0.5);
      }
      const stride = Math.floor(npc.rig.phase / Math.PI);
      const craft = npc.role === "paseante" && speed < 0.1 && calmHands && npc !== this.g.guest && !npc.habit?.gesture ? KidRange.action(npc.name, t) : undefined;
      const duty = this.g.seats.service?.owns(npc.name) && (!talking || npc.y) ? this.g.seats.service.act(npc.name) : npc.seat !== undefined ? "sit" as const : undefined;
      const action = duty ? duty : benched ? "sit" as const : npc === this.g.seats.server?.npc && !talking ? this.g.seats.server.act === "work" && this.g.seats.server.age > 1.6 ? "talk" as const : this.g.seats.server.act : mark ? this.g.flight instanceof Ending && this.g.flight.time > 1.3 && !this.g.shows.bloop(1)?.still ? "cheer" as const : undefined : talking ? "talk" as const : isPal && this.g.camp?.active ? this.g.camp.palPose() : helper?.ally.spraying ? "spray" as const : isPal && !awe && this.g.stroll.guide?.caption && this.g.stroll.guide.caption.revealed < this.g.stroll.guide.caption.text.length ? "talk" as const : npc.busy ? "work" as const : craft;
      animateRabbit(npc.rig, mood, scared, speed, t, dt, action, action === "talk" ? this.g.talk.voiceEnergy : 0);
      if (!talking && !scared && !action) npc.rig.gaze.update(npc.rig.head, npc.facing, npc, Math.hypot(this.g.player.x - npc.x, this.g.player.z - npc.z) < 3.4 ? this.g.player : null, dt);
      if (talking) { this.g.people.acting.pose(npc.rig, t, dt, this.g.talk.voiceEnergy); meetEyes(npc.rig, npc.facing, npc, this.g.player); }
      if (npc === this.g.calm.waking?.npc) this.g.calm.poseShaken(npc);
      if (this.g.seats.service?.owns(npc.name) && !(talking && !npc.y)) this.g.seats.service.pose(npc.name, npc);
      else if (!scared && !action && posing === null) npc.habit?.pose(npc.rig, t + npc.seed * 20);
      this.g.people.workTrade(npc, running && calmHands && speed < 0.1 && !scared && !action && !mark && !isPal && posing === null && !npc.y, t, dt);
      if (mark && !this.g.people.flightCrowd) this.g.shows.poseBlooper(1, npc.rig, npc.facing);
      if (posing !== null) this.g.photos.photoCall!.apply(npc, npc.rig, t);
      if (this.g.surfaces && !npc.y && (ground > 0.01 || this.g.level.relief)) this.g.plant(npc.rig);
      // Pasos: suenan al pisar, flojitos y solo si el conejo está al lado.
      if (running && npc.rig.gait > 0.25 && Math.floor(npc.rig.phase / Math.PI) !== stride) {
        this.footstep(npc.x, npc.z, 0.45 * this.g.hearing(npc.x, npc.z, STEP_HEARING));
      }
      npc.panicSign.visible = scared;
      npc.panicSign.position.y = 1.22 + Math.sin(t * 4 + npc.seed * 50) * 0.07;
      if (npc.coin) {
        npc.coin.visible = !scared && !this.g.photos.snap && !this.g.cast && !this.g.talk.scenarioDialogue && !this.g.scenarioWaveActive && !this.g.camp?.active && npc !== this.g.guest;
        npc.coin.position.y = 1.42 + Math.sin(t * 2.2 + npc.seed * 50) * 0.05;
        // Gira como una moneda de verdad.
        npc.coin.scale.set(0.34 * (0.35 + 0.65 * Math.abs(Math.cos(t * 1.3 + npc.seed * 20))), 0.34, 1);
      }
    }

    this.g.people.animateMurmurs(dt);
    if (this.g.buu) this.g.tower.animateBuu(t, dt);
    this.g.camp?.ambient(dt, t);
    if (running) this.g.quests.update(dt, t);
    // Volver al campamento con la pala en la mano da por terminado el encargo.
    if (this.g.quests.errand?.armed && this.g.place === "camp" && this.g.player.z < MEADOW_Z - 4) this.g.chats.leaveErrand();
    if (running) this.g.lab?.update(dt, t, this.g.training.tutorialDone);
    this.g.dressHero();
    turnOutside(this.g.spinners, this.g.simTime, dt);
    if (running) this.g.cares.care?.update(dt);
    if (running) this.g.cares.bathing?.update(dt);
    if (running && !this.g.scenarioWaveActive) this.g.missions.trek?.update(dt);
    this.g.missions.trek?.draw(t);
    this.g.debug.drawBrought(t, dt);
    if (running) { this.g.hints.updateCoach(dt); this.g.stage.update(dt); this.g.course.updateLesson(dt); this.g.signpost.update(dt); }
    this.g.touch.updateTapMark();
    if (this.g.hints.nudge) { this.g.hints.nudge.on = bindings.guide; if (running) this.g.hints.nudge.update(dt); this.g.hints.nudge.draw(t, dt); }
    this.g.cares.bathing?.draw(dt, t);
    if (running) this.g.larder.update(dt, !calmHands || !!this.g.camp?.active || !!this.g.field.rescue);
    if (running) this.g.field.update(dt, calmHands);
    if (running && this.g.mate === "lola" && this.g.lolaMap.walk(dt)) {
      this.g.callbacks.onToast("¡El Mapa de Lola es tuyo! Ahora ves dónde está cada quien.", "good");
      audio.sfx("clear", 0.6);
      this.g.report.emitHud();
    }
    if (running) this.g.kids?.update(dt, this.g.npcs, (name) => this.g.scenarioWaveActive || this.g.talk.dialogueNpc?.name === name || this.g.npcs.some((n) => n.name === name && this.g.people.attends(n)));
    if (this.g.place === "tent" && this.g.camp && this.g.quests.save.told) this.g.fx.glow(FLORA_ALTAR.x, 1, FLORA_ALTAR.z - 0.3, 2.6, 0.2 + Math.sin(t * 1.6) * 0.05);
    if (running) this.g.wild?.update(dt, t);
    if (running) this.g.fauna?.update(dt, t);
    this.g.party?.update(t, (x, y, z, size, alpha) => this.g.fx.glow(x, y, z, size, alpha));
    this.g.lightHome(t);
    if (running) this.g.bloom?.update(dt);
    if (running && this.g.balls) {
      const kickers = [this.g.player, ...this.g.npcs.filter((n) => n.role === "nino" || n.role === "zorro")];
      this.g.balls.update(Math.min(dt, 0.05), this.g.camp?.active ? kickers.slice(1) : kickers);
    }
    if (this.g.reader) {
      animateRabbit(this.g.reader, "walk", false, 0, t + 3, dt, "sit");
      // De vez en cuando levanta la vista del libro.
      this.g.reader.head.rotation.x += Math.sin(t * 0.37) > 0.82 ? -0.12 : 0.22;
    }
    audio.fire(running ? Math.max(this.g.fires.length ? this.g.crackle : 0, this.g.camp?.crackle ?? 0) : 0);
    if (running) { this.g.office?.ambient(dt); this.g.scenes.update(dt); }
    if (running && this.g.mood) this.g.mood.update(dt, {
      puffs: this.g.puffs, embers: this.g.embers, player: this.g.player,
      spark: (far) => audio.sfx("click", Math.max(0.05, 0.4 - far * 0.04)),
      smokers: this.g.npcs.filter((n) => n.state !== "panic" && n.rig.look.gear.some((item) => item === "cigarette" || item === "cigar")),
    });
    const { eye } = this.g.viewCam;
    this.g.holograms?.update(t, (x, z) => (this.g.camera3d.chasing ? Math.atan2(eye.position.x - x, eye.position.z - z) : Math.PI / 4), (id) => this.g.fires.some((f) => f.id === id));
    this.g.light.followClock(); this.g.light.updateSky(dt, running);
    audio.cozy(dt, { rain: this.g.skyFx?.group.visible ? this.g.skyFx.feel.rain : 0, wind: this.g.underSky ? this.g.skyFx?.feel.wind ?? 0 : 0, outdoors: !this.g.indoors && !!this.g.scenarioId, night: this.g.night, calm: running && this.g.fires.length === 0 && !this.g.talk.inDialogue, wild: this.g.scenery.deepWoods });
    if (running) this.g.air.update(dt, t);
    if (this.g.night && !this.g.sky) this.g.light.animateNight(t);

    // --- water stream
    if (running && this.g.spraying) this.g.firefight.emitWater(dt);
    else if (running && this.g.nearHeat && (this.g.sprayHeld || this.g.sprayButton) && Math.random() < dt * 10) {
      const tip = this.g.rig.nozzleTip.getWorldPosition(this.g.tmpV);
      const agent = sprayAgent(this.g.extinguisherType);
      if (agent === "liquid") {
        const [c1] = liquidDropColors(this.g.extinguisherType);
        this.g.water.spawn(tip.x, tip.y, tip.z, rand(-0.3, 0.3), 0.3, rand(-0.3, 0.3), 0.8, c1, 0.08, 0.06, 0.8);
      } else if (this.g.extinguisherType === "X") {
        this.g.water.spawn(tip.x, tip.y, tip.z, rand(-0.3, 0.3), 0.3, rand(-0.3, 0.3), 0.8, 0xffd84d, 0.09, 0.08, 0.85);
      } else {
        const color = agent === "gas" ? 0xa0a0a0 : this.g.extinguisherType === "D" ? 0x3b3832 : 0xf5f5f5;
        this.g.puffs.spawn(tip.x, tip.y, tip.z, rand(-0.3, 0.3), 0.3, rand(-0.3, 0.3), 0.8, color, 0.08, 0.2, 0.5);
      }
    }

    this.g.water.update(dt);
    this.g.puffs.update(dt);
    this.g.coinFx.update(dt, this.g.player);
    this.g.embers.update(dt);
    this.g.confetti.update(dt);

    // droplets reaching the floor create ripples + puddles
    if (this.g.water.hits.length) {
      this.g.rippleAccum += dt;
      for (let i = 0; i < this.g.water.hits.length; i++) {
        const h = this.g.water.hits[i];
        if (i === 0 && this.g.rippleAccum > 0.07) {
          this.g.rippleAccum = 0;
          this.g.ripples.push({ x: h.x, z: h.z, age: 0, size: rand(0.45, 0.8) });
          if (this.g.ripples.length > 22) this.g.ripples.shift();
        }
        // Solo agregar puddle de agua cuando se usa extintor A; los otros tipos ya añaden el suyo en extinguishFire
    if (this.g.extinguisherType === "A" && Math.random() < 0.08) this.g.firefight.addPuddle(h.x, h.z, rand(0.45, 0.75));
      }
    }

    // --- stairs beacon
    if (this.g.stairsArrow && this.g.stairsRing && this.g.stairsBeam) {
      this.g.stairsArrow.position.y = this.g.stairsArrow.userData.base + Math.sin(t * 3) * 0.12;
      this.g.stairsArrow.rotation.y += dt * 2.4;
      const [ringMat, , beamMat] = this.g.stairsMats;
      ringMat.opacity = 0.65 + Math.sin(t * 4) * 0.3;
      beamMat.opacity = 0.14 + Math.sin(t * 2.4) * 0.05;
      this.g.stairsRing.scale.setScalar(1 + Math.sin(t * 4) * 0.08);
    }

    fx.end();
  }
}

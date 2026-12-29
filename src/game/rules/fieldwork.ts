import * as THREE from "three";
import { sculptBird, type BirdRig } from "../arcade/chileBirds";
import type { Builder } from "../render/builder";
import { BIRD_KINDS, BUG_KINDS, CALENDULA, PHOTO_FLED, PHOTO_MOVED, PHOTO_TIERS, photoTier, type BugKind } from "../dialogue/fieldLines";
import { storeField, type FieldSave } from "../save/fieldSave";
import type { QuestHost, QuestOption } from "./trailQuests";

/**
 * Trabajo de campo en el Forestal: fotografiar aves sin espantarlas, llevar
 * bichitos heridos en una camilla enorme y mirar hormigas de cerca. Las reglas
 * no dependen del dibujo; `attach` monta la parte visible.
 */
export interface Spot { x: number; z: number }
export const BIRD_SPOTS: Spot[] = [
  { x: 4.6, z: -29.4 }, { x: -18, z: -33.4 }, { x: 22, z: -31.4 }, { x: 39.4, z: -26.6 }, { x: 40, z: -1.6 }, { x: 39.6, z: 16.6 },
  { x: -39.2, z: -20 }, { x: -43.8, z: 9.6 }, { x: -40.2, z: 28.4 }, { x: 17.6, z: 38.8 }, { x: -24, z: 34.4 }, { x: 14.6, z: -14 }, { x: -18, z: 12.4 },
];
export const BUG_SPOTS: Spot[] = [
  { x: 14.8, z: 3 }, { x: -15.6, z: -9.6 }, { x: 2.8, z: -26.6 }, { x: 34.4, z: 3.4 }, { x: -35.4, z: 3 }, { x: -8, z: 25 }, { x: -13, z: 14.6 }, { x: 20, z: -12 },
];
/** Hormigueros del campamento y de las afueras. */
export const ANT_HILLS: Spot[] = [{ x: 4.6, z: 10.4 }, { x: -38.6, z: 13.2 }, { x: 38.4, z: 10.6 }];
export const AID_FRONT: Spot = { x: 6.6, z: -3.5 };

/** Aves y bichos, más grandes que de verdad: desde la cámara tienen que verse. */
export const WILD_BIRD = 1.45;
export const WILD_BUG = 2.3;
export const WARY = { near: 7, shot: 4, /** Por debajo de esta velocidad no la asustas. */ calm: 1.5, stay: 80 };
/** Cuánto se inquieta un ave cada segundo, según lo cerca y lo deprisa que vayas. */
export function alarm(distance: number, speed: number): number {
  if (distance > WARY.near || speed < WARY.calm) return -0.5;
  return (0.35 + (1 - distance / WARY.near) * 1.25) * Math.min(1, speed / 3.6);
}
export const LITTER = { pace: 0.62, length: 2.3, /** Lo que se tarda en recuperar el equilibrio. */ stagger: 1.3 };
/** Balanceo de la camilla por segundo: correr y girar de golpe lo suben; ir despacio lo calma. */
export function swayRate(speed: number, turn: number): number {
  const k = Math.min(1, speed / (3.9 * LITTER.pace));
  return k < 0.45 ? -0.65 : k * k * 0.26 + Math.min(4, Math.abs(turn)) * 0.16 - 0.03;
}
/** Tiempo holgado para un recorrido, en segundos. */
export const goTime = (distance: number) => Math.round(distance / 2.6 + 14);
export const carryTime = (distance: number) => Math.round(distance / 1.55 + 18);

export interface Photo { by: "Lola" | "Anya"; species: number; spot: Spot; left: number; alert: number; fled: number; from: Spot | null }
export interface Rescue { bug: number; spot: Spot; phase: "go" | "carry"; left: number; late: boolean; sway: number; stagger: number; falls: number }
export interface FieldNpc { x: number; z: number; vx: number; vz: number; facing: number; homeX: number; homeZ: number }
export interface FieldHost extends Pick<QuestHost, "level" | "builder" | "group" | "audio" | "fx" | "puffs" | "confetti" | "say" | "hero"> {
  player: { x: number; z: number; vx: number; vz: number; facing: number };
  /** Sitio despejado más cercano a un punto. */
  free: (x: number, z: number) => Spot | null;
  medic: () => FieldNpc | null;
  camera: (species: number) => void;
  ants: () => void;
  points: (count: number) => void;
}
const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const dist = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

export class FieldWork {
  /** Ventajas ganadas: aves menos asustadizas y camilla más firme. */
  hush = 1;
  steady = 1;
  photo: Photo | null = null;
  rescue: Rescue | null = null;
  private host: FieldHost | null = null;
  private crumbs: Spot[] = [];
  private bird: { key: number; rig: BirdRig; ring: THREE.Mesh } | null = null;
  private litter: { root: THREE.Group; bug: THREE.Group } | null = null;
  private patient: { key: number; mesh: THREE.Group } | null = null;
  private hills: { group: THREE.Group; ants: THREE.InstancedMesh } | null = null;
  private cured: { mesh: THREE.Group; time: number; kind: BugKind } | null = null;
  private heading = 0;
  private time = 0;
  private lastBird = -1;

  constructor(readonly save: FieldSave) {}

  // ------------------------------------------------------------------ encargos
  /** Prefiere una especie que falte en el álbum y un sitio que no esté al lado. */
  startPhotos(by: Photo["by"], from: Spot, random = Math.random) {
    const missing = BIRD_KINDS.map((_, i) => i).filter((i) => !this.save.birds.has(i));
    const pool = missing.length ? missing : BIRD_KINDS.map((_, i) => i).filter((i) => i !== this.lastBird);
    const species = pool[Math.floor(random() * pool.length)];
    this.lastBird = species;
    this.rescue = null;
    this.photo = { by, species, spot: this.birdSpot(from, random), left: WARY.stay, alert: 0, fled: 0, from: null };
  }
  private birdSpot(from: Spot, random = Math.random): Spot {
    const far = BIRD_SPOTS.filter((s) => dist(s, from) > 11).sort((a, b) => dist(a, from) - dist(b, from)).slice(0, 5);
    const spot = far[Math.floor(random() * far.length)];
    return this.host?.free(spot.x, spot.z) ?? spot;
  }
  /** Foto conseguida: al álbum. Devuelve la etapa recién cerrada, si la hay. */
  snap(): number | null {
    const { photo, save } = this;
    if (!photo) return null;
    const before = photoTier(save.birds.size);
    save.birds.add(photo.species);
    storeField(save);
    this.photo = null;
    const tier = photoTier(save.birds.size);
    return tier > before ? tier : null;
  }
  /** Etapa cerrada que aún no se ha celebrado con quien lleva el álbum. */
  get tierJustDone(): number | null { const tier = photoTier(this.save.birds.size); return tier > this.save.told ? tier : null; }
  celebrate() { this.save.told = photoTier(this.save.birds.size); storeField(this.save); }

  startRescue(from: Spot, random = Math.random) {
    const missing = BUG_KINDS.map((_, i) => i).filter((i) => !this.save.bugs.has(i));
    const pool = missing.length ? missing : BUG_KINDS.map((_, i) => i);
    const far = BUG_SPOTS.filter((s) => dist(s, from) > 9);
    const raw = far[Math.floor(random() * far.length)];
    const spot = this.host?.free(raw.x, raw.z) ?? raw;
    this.photo = null;
    this.crumbs = [];
    this.rescue = { bug: pool[Math.floor(random() * pool.length)], spot, phase: "go", left: goTime(dist(from, spot)), late: false, sway: 0, stagger: 0, falls: 0 };
  }
  lift() {
    const { rescue } = this;
    if (rescue?.phase !== "go") return;
    Object.assign(rescue, { phase: "carry", left: carryTime(dist(rescue.spot, AID_FRONT)), late: false, sway: 0 });
  }
  /** Entrega en la carpa: puntos por llegar a tiempo y sin tambaleos. */
  deliver(): number {
    const { rescue } = this;
    if (rescue?.phase !== "carry") return 0;
    const points = 6 + (rescue.late ? 0 : 5) + Math.max(0, 4 - rescue.falls * 2);
    this.save.bugs.add(rescue.bug);
    storeField(this.save);
    this.rescue = null;
    return points;
  }
  /** Paso que permite la camilla: cero mientras se recupera el equilibrio. */
  get pace() { return this.rescue?.phase !== "carry" ? 1 : this.rescue.stagger > 0 ? 0 : LITTER.pace; }
  /** Avanza el balanceo y dice si acaba de tambalearse. */
  swing(dt: number, speed: number, turn: number): boolean {
    const { rescue } = this;
    if (rescue?.phase !== "carry") return false;
    if (rescue.stagger > 0) { rescue.stagger = Math.max(0, rescue.stagger - dt); rescue.sway = Math.max(0, rescue.sway - dt); return false; }
    rescue.sway = Math.max(0, rescue.sway + swayRate(speed, turn) * this.steady * dt);
    if (rescue.sway < 1) return false;
    rescue.sway = 0.9;
    rescue.stagger = LITTER.stagger;
    rescue.falls++;
    return true;
  }

  get beacon(): Spot | null { return this.photo?.spot ?? (this.rescue ? this.rescue.phase === "go" ? this.rescue.spot : AID_FRONT : null); }
  get tracker(): string | null {
    const { photo, rescue } = this;
    if (photo) {
      const near = this.host ? dist(photo.spot, this.host.player) : Infinity;
      if (near < WARY.near) return photo.alert > 0.45 ? "¡Quieto! Te ha oído." : near < WARY.shot ? "Ahora: saca la cámara." : "Despacito… a pasos cortos.";
      return `${BIRD_KINDS[photo.species].name}: sigue la señal antes de que se vaya. Álbum: ${this.save.birds.size} de ${PHOTO_TIERS[2]}.`;
    }
    if (!rescue) return null;
    if (rescue.phase === "go") return `Busca a la especie herida: ${BUG_KINDS[rescue.bug].name}.${rescue.late ? "" : ` ${Math.ceil(rescue.left / 5) * 5} s.`}`;
    if (rescue.stagger > 0) return "¡Quietos! Recuperad el equilibrio.";
    return rescue.sway > 0.6 ? "¡Se ladea! Más despacio." : `A primeros auxilios, con suavidad.${rescue.late ? "" : ` ${Math.ceil(rescue.left / 5) * 5} s.`}`;
  }
  get meter() { return this.rescue?.phase === "carry" ? this.rescue.sway : this.photo && this.host && dist(this.photo.spot, this.host.player) < WARY.near ? this.photo.alert : null; }

  // ------------------------------------------------------------------ montaje
  attach(host: FieldHost) { this.detach(); this.host = host; }
  detach() {
    this.bird?.rig.dispose();
    for (const o of [this.bird?.rig.root, this.bird?.ring, this.litter?.root, this.patient?.mesh, this.hills?.group, this.cured?.mesh]) o?.removeFromParent();
    this.hills?.ants.dispose();
    this.bird = this.litter = this.patient = this.hills = this.cured = this.host = null;
    this.crumbs = [];
  }
  stop() {
    if (this.rescue) this.sendHome();
    this.photo = this.rescue = null;
  }
  /** Quien lleva la camilla no pasea por su cuenta. */
  leads(npc: object) { return !!this.rescue && this.host?.medic() === npc; }

  options(): QuestOption[] {
    const { host, photo, rescue } = this;
    if (!host) return [];
    const { player } = host;
    const list: QuestOption[] = [];
    if (photo && !photo.from && dist(photo.spot, player) < WARY.shot) list.push({ id: "field-photo", label: "Sacar la cámara", ...photo.spot, run: () => host.camera(photo.species) });
    if (rescue?.phase === "go" && dist(rescue.spot, player) < 1.7) list.push({ id: "field-lift", label: "Subir a la camilla", ...rescue.spot, run: () => this.pickUp() });
    if (!photo && !rescue) for (const hill of ANT_HILLS) if (dist(hill, player) < 1.5) list.push({ id: "field-ants", label: "Mirar hormigas", ...hill, run: () => host.ants() });
    return list;
  }

  private pickUp() {
    const { host } = this;
    this.lift();
    this.heading = host!.player.facing;
    host!.audio.sfx("pickup", 0.7);
    host!.say(CALENDULA.name, pick(CALENDULA.found));
  }
  private sendHome() {
    const medic = this.host?.medic();
    if (!medic || !this.host) return;
    // Si está lejos, vuelve sin que se la vea cruzar medio mapa a paso de paseo.
    if (Math.hypot(medic.x - medic.homeX, medic.z - medic.homeZ) > 8) { medic.x = medic.homeX; medic.z = medic.homeZ; }
    medic.vx = medic.vz = 0;
  }

  // ------------------------------------------------------------------ cada paso
  /** `calm`: no hay fuego ni oleada. */
  update(dt: number, calm: boolean) {
    const { host } = this;
    if (!host) return;
    this.time += dt;
    if (!calm && (this.photo || this.rescue)) { this.stop(); }
    const { player } = host;
    const speed = Math.hypot(player.vx, player.vz);
    if (this.photo) this.updatePhoto(dt, speed);
    if (this.rescue) this.updateRescue(dt, speed);
    this.drawBird();
    this.drawPatient();
    this.drawLitter();
    this.drawHills();
    this.drawCured(dt);
  }

  private updatePhoto(dt: number, speed: number) {
    const host = this.host!;
    const photo = this.photo!;
    if (photo.from) {
      photo.fled += dt;
      if (photo.fled < 1.3) return;
      photo.from = null;
      photo.fled = 0;
      return;
    }
    const near = dist(photo.spot, host.player);
    photo.alert = Math.max(0, photo.alert + (alarm(near, speed) > 0 ? alarm(near, speed) * this.hush : -0.5) * dt);
    if (near > WARY.near) photo.left -= dt;
    const fled = photo.alert >= 1;
    if (!fled && photo.left > 0) return;
    host.audio.nature("flutter", fled ? 0.9 : 0.3);
    host.say(host.hero(), fled ? pick(PHOTO_FLED) : PHOTO_MOVED);
    const from = photo.spot;
    Object.assign(photo, { from, spot: this.birdSpot(from), left: WARY.stay, alert: 0, fled: 0 });
  }

  private updateRescue(dt: number, speed: number) {
    const host = this.host!;
    const rescue = this.rescue!;
    const { player } = host;
    rescue.left = Math.max(0, rescue.left - dt);
    if (rescue.left === 0 && !rescue.late) { rescue.late = true; host.say(CALENDULA.name, CALENDULA.late); }
    // Caléndula pisa por donde se ha pisado: así cruza los puentes sin perderse.
    const last = this.crumbs[this.crumbs.length - 1];
    if (!last || dist(last, player) > 0.16) this.crumbs.push({ x: player.x, z: player.z });
    if (this.crumbs.length > 90) this.crumbs.shift();
    const medic = host.medic();
    if (medic) this.follow(medic, rescue.phase === "carry" ? LITTER.length : 1.5, dt);
    if (rescue.phase !== "carry") return;
    const turn = Math.atan2(Math.sin(player.facing - this.heading), Math.cos(player.facing - this.heading)) / Math.max(dt, 0.001);
    this.heading = player.facing;
    if (this.swing(dt, speed, speed > 0.4 ? turn : 0)) {
      host.say(CALENDULA.name, pick(CALENDULA.sway));
      host.audio.sfx("thud", 0.5);
      for (let i = 0; i < 8; i++) host.puffs.spawn(player.x + rand(-0.4, 0.4), 0.15, player.z + rand(-0.4, 0.4), rand(-0.6, 0.6), 0.4, rand(-0.6, 0.6), 0.6, 0xe8dcc6, 0.15, 0.4, 0.4);
    }
    if (dist(player, AID_FRONT) < 1.9) this.arrive();
  }

  private follow(medic: FieldNpc, gap: number, dt: number) {
    const { crumbs } = this;
    const player = this.host!.player;
    let left = gap;
    let goal = crumbs[0] ?? player;
    let from: Spot = player;
    for (let i = crumbs.length - 1; i >= 0; i--) {
      const step = dist(from, crumbs[i]);
      if (step >= left) { const k = left / step; goal = { x: from.x + (crumbs[i].x - from.x) * k, z: from.z + (crumbs[i].z - from.z) * k }; break; }
      left -= step;
      from = crumbs[i];
    }
    const dx = goal.x - medic.x;
    const dz = goal.z - medic.z;
    const d = Math.hypot(dx, dz);
    if (d > 9) { medic.x = goal.x; medic.z = goal.z; medic.vx = medic.vz = 0; return; }
    const v = d < 0.12 ? 0 : Math.min(4.8, d * 5);
    medic.vx = d ? (dx / d) * v : 0;
    medic.vz = d ? (dz / d) * v : 0;
    medic.x += medic.vx * dt;
    medic.z += medic.vz * dt;
    if (v < 0.3 && this.rescue?.phase === "carry") medic.facing = Math.atan2(player.x - medic.x, player.z - medic.z);
  }

  private arrive() {
    const host = this.host!;
    const rescue = this.rescue!;
    const kind = BUG_KINDS[rescue.bug];
    const clean = !rescue.late && rescue.falls === 0;
    const at = this.litter?.bug.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3(host.player.x, 0.7, host.player.z);
    const points = this.deliver();
    host.points(points);
    host.audio.sfx("clear", 0.6);
    host.say(CALENDULA.name, `${kind.fact} ${kind.thanks} +${points} puntos.`);
    const mesh = buildBug(host.builder, kind, false);
    mesh.position.copy(at);
    host.group.add(mesh);
    this.cured = { mesh, time: 0, kind };
    for (let i = 0; i < (clean ? 34 : 20); i++) host.confetti.spawn(at.x + rand(-0.4, 0.4), at.y, at.z + rand(-0.4, 0.4), rand(-1.4, 1.4), rand(1, 2.8), rand(-1.4, 1.4), rand(0.7, 1.3), [0xfff3c4, 0xf4a6b8, 0x8fc0e0, 0xf6a53a][i % 4], 0.1, 0.04, 3);
    this.sendHome();
  }

  // ------------------------------------------------------------------ dibujo
  private drawBird() {
    const { host, photo } = this;
    if (!photo || this.bird && this.bird.key !== photo.species) { this.bird?.rig.dispose(); this.bird?.rig.root.removeFromParent(); this.bird?.ring.removeFromParent(); this.bird = null; }
    if (!photo || !host) return;
    if (!this.bird) {
      const kind = BIRD_KINDS[photo.species];
      const rig = sculptBird(kind.name);
      rig.root.scale.setScalar(WILD_BIRD * kind.size);
      const ring = host.builder.hoop(host.group, 0, 0.09, 0, 1.05, 0.04, "#8fc97a");
      ring.rotation.x = Math.PI / 2;
      ring.material = new THREE.MeshBasicMaterial({ color: "#8fc97a", transparent: true, opacity: 0.7 });
      host.group.add(rig.root);
      this.bird = { key: photo.species, rig, ring };
    }
    const { rig, ring } = this.bird;
    const base = rig.stand * WILD_BIRD * BIRD_KINDS[photo.species].size;
    if (!photo.from) host.fx.glow(photo.spot.x, 0.09, photo.spot.z, 2.6 + Math.sin(this.time * 3) * 0.2, 0.3, true);
    const { root } = rig;
    if (photo.from) {
      const k = photo.fled / 1.3;
      root.position.set(photo.from.x + k * 3, base + k * k * 9 + k * 2, photo.from.z - k * 4);
      rig.flap(Math.sin(this.time * 36));
      ring.visible = false;
      return;
    }
    const peck = Math.sin(this.time * 1.3) > 0.55 && photo.alert < 0.3;
    root.position.set(photo.spot.x, base + Math.abs(Math.sin(this.time * 3)) * 0.02, photo.spot.z);
    root.rotation.set(0, photo.alert > 0.3 ? Math.atan2(-(host.player.z - photo.spot.z), host.player.x - photo.spot.x) : -0.8 + Math.sin(this.time * 0.6) * 0.7, peck ? -0.45 - Math.abs(Math.sin(this.time * 9)) * 0.25 : 0);
    rig.flap(photo.alert > 0.55 ? Math.sin(this.time * 22) * 0.5 : null);
    ring.visible = true;
    ring.position.set(photo.spot.x, 0.09, photo.spot.z);
    ring.scale.setScalar(1 + Math.sin(this.time * 4) * 0.06);
    (ring.material as THREE.MeshBasicMaterial).color.set("#8fc97a").lerp(new THREE.Color("#e2552f"), Math.min(1, photo.alert * 1.2));
    if (Math.random() < 0.004) host.audio.nature("chirp", Math.max(0, 0.6 - dist(photo.spot, host.player) / 22));
  }

  private drawPatient() {
    const { host, rescue } = this;
    const show = rescue?.phase === "go";
    if (this.patient && (!show || this.patient.key !== rescue!.bug)) { this.patient.mesh.removeFromParent(); this.patient = null; }
    if (!show || !host) return;
    if (!this.patient) {
      const mesh = buildBug(host.builder, BUG_KINDS[rescue!.bug], true);
      mesh.scale.multiplyScalar(WILD_BUG / 1.25);
      host.group.add(mesh);
      this.patient = { key: rescue!.bug, mesh };
    }
    this.patient.mesh.position.set(rescue!.spot.x, 0.1, rescue!.spot.z);
    this.patient.mesh.rotation.set(0, Math.PI / 4 + Math.sin(this.time * 5) * 0.12, 0);
    host.fx.glow(rescue!.spot.x, 0.09, rescue!.spot.z, 1.9 + Math.sin(this.time * 3) * 0.2, 0.32, true);
  }

  private drawLitter() {
    const { host, rescue } = this;
    const show = rescue?.phase === "carry";
    if (!show || !host) { this.litter?.root.removeFromParent(); this.litter = null; return; }
    if (!this.litter) {
      const root = new THREE.Group();
      const b = host.builder;
      for (const s of [-1, 1]) { const pole = b.cylinder(root, s * 0.34, 0, 0, 0.035, 2.35, "#a9794c"); pole.rotation.x = Math.PI / 2; for (const e of [-1, 1]) { const grip = b.cylinder(root, s * 0.34, 0, e * 1.06, 0.045, 0.2, "#d9483b"); grip.rotation.x = Math.PI / 2; } }
      b.soft(root, 0, -0.02, 0, 0.7, 0.06, 1.65, "#fffaf0", 0.03);
      b.box(root, 0, 0.015, 0.05, 0.6, 0.025, 1.05, "#8fc0e0"); b.soft(root, 0, 0.05, -0.62, 0.46, 0.1, 0.28, "#fffdf8", 0.04);
      b.box(root, 0, 0.032, 0.35, 0.09, 0.012, 0.3, "#d9483b"); b.box(root, 0, 0.032, 0.35, 0.3, 0.012, 0.09, "#d9483b");
      const bug = buildBug(b, BUG_KINDS[rescue!.bug], true);
      bug.position.set(0, 0.04, -0.28);
      root.add(bug);
      host.group.add(root);
      this.litter = { root, bug };
    }
    const medic = host.medic();
    const { player } = host;
    const back = medic ?? { x: player.x - Math.sin(player.facing) * LITTER.length, z: player.z - Math.cos(player.facing) * LITTER.length };
    const { root, bug } = this.litter;
    const { sway, stagger } = rescue!;
    root.position.set((player.x + back.x) / 2, 0.56, (player.z + back.z) / 2);
    const shake = stagger > 0 ? Math.sin(this.time * 15) * 0.2 * (stagger / LITTER.stagger) : Math.sin(this.time * 6) * sway * 0.17;
    root.rotation.set(0, Math.atan2(player.x - back.x, player.z - back.z), shake, "YXZ");
    bug.position.x = -shake * 0.8;
  }

  private drawHills() {
    const host = this.host!;
    const { builder: b } = host;
    if (!this.hills) {
      const group = new THREE.Group();
      for (const { x, z } of ANT_HILLS) { b.sphere(group, x, 0.06, z, 0.42, "#a37b4c", 0.6); b.sphere(group, x, 0.2, z, 0.23, "#b68c58", 0.7); b.cylinder(group, x, 0.355, z, 0.07, 0.02, "#3a2a1e"); for (let i = 0; i < 5; i++) b.sphere(group, x + Math.cos(i * 1.3) * 0.5, 0.08, z + Math.sin(i * 1.3) * 0.5, 0.045, "#c0a070", 0.6); }
      const ants = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 5), new THREE.MeshLambertMaterial({ color: "#3b2a26" }), ANT_HILLS.length * 9);
      ants.frustumCulled = false;
      group.add(ants);
      host.group.add(group);
      this.hills = { group, ants };
    }
    const m = new THREE.Matrix4();
    ANT_HILLS.forEach(({ x, z }, h) => {
      if (Math.abs(x - host.player.x) > 16 || Math.abs(z - host.player.z) > 16) return;
      for (let i = 0; i < 9; i++) {
        // Una fila que va y vuelve por el mismo caminito.
        const k = Math.abs(((this.time * 0.09 + i / 9) % 1) * 2 - 1);
        this.hills!.ants.setMatrixAt(h * 9 + i, m.makeTranslation(x + 0.4 + k * 1.5, 0.085, z + 0.25 + Math.sin(k * 5 + h) * 0.22 + (i % 2) * 0.07));
      }
    });
    this.hills.ants.instanceMatrix.needsUpdate = true;
  }

  private drawCured(dt: number) {
    const { cured } = this;
    if (!cured) return;
    cured.time += dt;
    const { mesh, time } = cured;
    mesh.position.x += Math.cos(time * 2.6) * dt * 1.1 + dt * 0.35;
    mesh.position.z += Math.sin(time * 2.6) * dt * 1.1;
    mesh.position.y += dt * (time < 2 ? 0.35 : 1.6);
    mesh.rotation.y = -time * 2.6;
    for (const wing of mesh.userData.wings as THREE.Object3D[]) wing.rotation.z = wing.userData.side * (0.35 + Math.sin(time * 28) * 0.6);
    if (time > 5) { mesh.removeFromParent(); this.cured = null; }
  }
}

/** Bichito mirando a +z. `hurt`: con su tirita y quieto. */
export function buildBug(b: Builder, kind: BugKind, hurt: boolean): THREE.Group {
  const root = new THREE.Group();
  const wings: THREE.Object3D[] = [];
  const hinge = (side: number, build: (g: THREE.Group) => void, lift = 0.3) => { const g = new THREE.Group(); g.position.set(side * 0.03, 0.1, 0); g.userData.side = side; g.rotation.z = side * lift; build(g); root.add(g); wings.push(g); };
  const { body, wing, spot, horns = 1 } = kind;
  if (kind.shape === "beetle") {
    const shell = b.sphere(root, 0, 0.09, -0.03, 0.12, wing, 0.62); shell.scale.z *= 1.35;
    b.box(root, 0, 0.165, -0.04, 0.008, 0.01, 0.25, spot);
    b.sphere(root, 0, 0.09, 0.14, 0.075, body, 0.8);
    for (const s of [-1, 1]) for (const z of [-0.1, 0.02]) b.sphere(root, s * 0.06, 0.135, z, 0.03, spot, 0.5);
    for (const s of [-1, 1]) { const horn = b.hoop(root, s * 0.055, 0.12, 0.19 + 0.04 * horns, 0.07, 0.014, body, Math.PI * 0.8); horn.scale.y *= horns; horn.rotation.set(Math.PI / 2, 0, s > 0 ? -0.6 : 0.6 + Math.PI * 0.2); hinge(s, (g) => { b.sphere(g, s * 0.13, 0.02, -0.05, 0.11, "#eef6f2", 0.12); }, 0); }
  } else if (kind.shape === "bee") {
    const tail = b.sphere(root, 0, 0.14, -0.08, 0.14, body, 0.92); tail.scale.z *= 1.3;
    for (const z of [-0.2, -0.1]) { const band = b.hoop(root, 0, 0.14, z, z < -0.15 ? 0.1 : 0.135, 0.018, spot); band.rotation.x = 0; }
    b.sphere(root, 0, 0.17, 0.05, 0.125, body);
    for (const s of [-1, 1]) { hinge(s, (g) => { for (const [z, r] of [[0.02, 0.15], [-0.08, 0.11]]) { const w = b.sphere(g, s * r, 0.12, z, r, wing, 0.09); w.scale.z *= 0.5; } }, 0.35); for (const z of [-0.08, 0.03]) b.sphere(root, s * 0.09, 0.05, z, 0.03, "#2b211c"); }
  } else {
    const long = kind.shape === "dragonfly";
    const trunk = b.sphere(root, 0, 0.1, long ? -0.12 : 0, long ? 0.042 : 0.05, body); trunk.scale.z *= long ? 4.4 : 2.6;
    if (long) for (let i = 0; i < 4; i++) b.sphere(root, 0, 0.1, -0.08 - i * 0.065, 0.043, i % 2 ? body : spot);
    for (const s of [-1, 1]) hinge(s, (g) => {
      for (const [z, r] of long ? [[0.05, 0.17], [-0.05, 0.16]] : [[0.07, 0.15], [-0.08, 0.12]]) { const w = b.sphere(g, s * r, 0.01, z, r, wing, 0.09); w.scale.z *= long ? 0.32 : 0.85; b.sphere(g, s * r * 1.25, 0.022, z, r * (long ? 0.12 : 0.27), spot, 0.2); }
    });
  }
  const z = kind.shape === "beetle" ? 0.2 : kind.shape === "bee" ? 0.17 : 0.13;
  b.sphere(root, 0, 0.13, z, 0.062, body);
  for (const s of [-1, 1]) {
    b.sphere(root, s * 0.034, 0.15, z + 0.042, 0.024, "#fffdf6"); b.sphere(root, s * 0.034, 0.152, z + 0.06, 0.013, "#231a17");
    const feeler = b.cylinder(root, s * 0.04, 0.22, z + 0.05, 0.006, 0.13, body); feeler.rotation.set(0.5, 0, -s * 0.4);
  }
  if (hurt) { const g = new THREE.Group(); g.position.set(0.1, 0.16, -0.02); g.rotation.z = -0.25; b.box(g, 0, 0, 0, 0.15, 0.022, 0.055, "#fffdf6"); b.box(g, 0, 0.012, 0, 0.05, 0.012, 0.055, "#e98a8a"); root.add(g); }
  root.scale.setScalar(1.25);
  root.userData.wings = wings;
  return root;
}

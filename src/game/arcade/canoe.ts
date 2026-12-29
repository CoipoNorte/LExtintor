import * as THREE from "three";
import { RiverWater } from "./liquid";
import { createHero, type HeroRig } from "../actors/hero";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import { WILD_LOOKS } from "../actors/rabbitCast";
import { lifeVest } from "../actors/critterShapes";
import { Arcade, clamp, pick, PETALS, plantTree, rand, type ArcadeHost } from "./stage";

/**
 * Carrera de canoas: el arroyo no para y hay que esquivar lo que baja. Los
 * rápidos lanzan, las rampas hacen volar y pasar rozando da aliento.
 */
export const CANOE = { length: 420, half: 3.1, cruise: 8.2, sprint: 11.6, rapid: 15.5, bump: 2.6, radius: 0.5, /** Segundos de vuelo tras una rampa. */ air: 0.95, /** Margen para que cuente como «rozar». */ graze: 0.55, /** Estela: a esta distancia por detrás, el rival tira de ti. */ wake: 6 };
export type Thing = "rock" | "trunk" | "ducks" | "lily" | "treat" | "rapid" | "ramp";
/** Lo que se busca, y no se esquiva. */
export const GOODIES: readonly Thing[] = ["treat", "rapid", "ramp"];
export interface Snag { kind: Thing; x: number; at: number; hit: boolean; drift: number }
/** Radio de choque de cada cosa; los nenúfares solo frenan y la golosina suma. */
export const REACH: Record<Thing, number> = { rock: 0.72, trunk: 1.15, ducks: 0.55, lily: 0.75, treat: 0.75, rapid: 0.7, ramp: 0.7 };

/** Recorrido: filas cada pocos metros, siempre con un hueco por el que pasar. */
export function layCourse(random = Math.random): Snag[] {
  const list: Snag[] = [];
  const lanes = [-2.2, 0, 2.2];
  let free = 1;
  for (let at = 34; at < CANOE.length - 22; at += 15 - Math.min(5.5, at / 70)) {
    // El hueco se mueve como mucho un carril por fila: siempre da tiempo.
    free = clamp(free + Math.floor(random() * 3) - 1, 0, 2);
    const hard = at > 150;
    lanes.forEach((x, lane) => {
      if (lane === free) {
        const luck = random();
        const kind = luck < 0.34 ? "treat" : luck < 0.56 ? "rapid" : luck < 0.7 && at > 60 ? "ramp" : null;
        if (kind) list.push({ kind, x, at: at + 3, hit: false, drift: 0 });
        return;
      }
      if (random() > (hard ? 0.72 : 0.56)) return;
      const dice = random();
      const kind: Thing = dice < 0.42 ? "rock" : dice < 0.62 ? "lily" : dice < 0.8 ? "ducks" : "trunk";
      list.push({ kind, x: x + (random() - 0.5) * 0.4, at: at + (random() - 0.5) * 2, hit: false, drift: kind === "ducks" ? (random() - 0.5) * 0.5 : 0 });
    });
  }
  return list;
}
interface Boat { root: THREE.Group; paddle: THREE.Object3D; crew: RabbitRig[]; hero: HeroRig | null; x: number; at: number; speed: number; name: string; pace: number; done: number; roll: number }

export class CanoeRace extends Arcade {
  readonly id = "canoe" as const;
  private course = layCourse();
  private things: Array<Snag & { mesh: THREE.Object3D }> = [];
  private banks: THREE.Group[] = [];
  private foam: THREE.InstancedMesh;
  private boats: Boat[] = [];
  private count = 3.4;
  private breath = 1;
  private treats = 0;
  private bumps = 0;
  private clock = 0;
  private rank = 0;
  private places = 0;
  private puff = 0;
  private winded = false;
  private rush = 0;
  private air = 0;
  private shake = 0;
  private grazes = 0;
  private river: RiverWater;
  private wake = false;
  private last = false;
  private grazed = new Set<Snag>();

  constructor(host: ArcadeHost) {
    super(host, "#c9e6ea", [34, 92]);
    this.frame = { v: 46, h: 44 };
    const { builder: b } = host;
    this.river = this.keep(new RiverWater("#6fb8c9", 4.25));
    const water = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(9.4, 560).rotateX(-Math.PI / 2)), this.river);
    water.position.set(0, 0, -230);
    this.scene.add(water);
    for (let k = 0; k < 4; k++) this.banks.push(this.bake((g) => {
      for (const s of [-1, 1]) {
        b.box(g, s * 14.4, -0.1, -20, 20, 0.9, 40.1, "#7a9650");
        b.box(g, s * 4.55, -0.02, -20, 0.7, 0.4, 40.1, "#b99f6e");
        for (let i = 0; i < 10; i++) { const z = -i * 4 - rand(0, 2); plantTree(b, g, s * rand(7.2, 9.4), 0.3, z, rand(1.1, 1.8), i + k); plantTree(b, g, s * rand(11, 15), 0.3, z - 2, rand(1.7, 2.4), i * 2 + k); }
        for (let i = 0; i < 18; i++) { const z = -rand(0, 40); const x = s * rand(4.9, 6.4); if (i % 3) { b.cylinder(g, x, 0.5, z, 0.025, 0.4, "#5f8f49"); b.sphere(g, x, 0.72, z, 0.12, PETALS[(i + k) % 6], 0.6); } else b.sphere(g, x, 0.35, z, rand(0.3, 0.6), i % 2 ? "#6f9a4c" : "#8bb060", 0.7); }
        for (let i = 0; i < 7; i++) { const z = -rand(0, 40); const x = s * rand(4.1, 4.5); b.taper(g, x, 0.4, z, 0.03, 0.02, 0.9, "#6f8f45", 5); b.cylinder(g, x, 0.86, z, 0.05, 0.22, "#8a5a38"); }
        for (let i = 0; i < 4; i++) b.sphere(g, s * rand(4.2, 4.8), 0.1, -rand(0, 40), rand(0.25, 0.5), i % 2 ? "#9b9c90" : "#868a82", 0.7);
      }
    }));
    this.foam = new THREE.InstancedMesh(this.keep(new THREE.PlaneGeometry(0.09, 1.5).rotateX(-Math.PI / 2)), this.keep(new THREE.MeshBasicMaterial({ color: "#d9f3f5", transparent: true, opacity: 0.22 })), 44);
    this.foam.frustumCulled = false;
    this.scene.add(this.foam);
    this.bake((g) => {
      for (const z of [-6, -CANOE.length]) {
        for (const s of [-1, 1]) { b.taper(g, s * 4.7, 1.9, z, 0.16, 0.12, 4, "#8a6242", 9); b.sphere(g, s * 4.7, 3.95, z, 0.22, "#f7cf6b"); }
        b.cylinder(g, 0, 3.9, z, 0.05, 9.4, "#8a6242").rotation.z = Math.PI / 2;
      }
    });
    // Los lienzos cuelgan de su palo: el de salida se enrolla al pasar, para no taparle la vista a la cámara.
    [this.start] = ([[-6, "#7ba352"], [-CANOE.length, "#e8743b"]] as const).map(([z, text]) => {
      const cloth = this.bake((g) => { b.soft(g, 0, -0.4, 0, 9.3, 0.8, 0.12, "#fff3da", 0.05); for (let i = 0; i < 12; i++) b.box(g, -4.2 + i * 0.76, -0.4 + (i % 2 ? 0.17 : -0.17), 0.07, 0.38, 0.34, 0.02, text, false); });
      cloth.position.set(0, 3.9, z);
      return cloth;
    });
    for (const snag of this.course) this.things.push(Object.assign(snag, { mesh: this.makeThing(snag) }));
    this.boats.push(this.makeBoat("Tú", "#c9574a", 0, null));
    this.boats.push(this.makeBoat("Risco y Brinca", "#4f8a92", -2.1, ["Risco", "Brinca"]), this.makeBoat("Presa y Dique", "#d9a24a", 2.1, ["Presa", "Dique"]));
    this.hint = "Muévete a los lados y mantén pulsado para remar. ¡Busca rápidos y rampas!";
    this.say(host.pal ? "Chaleco abrochado. Tú delante, yo remo. ¡Y a los patos, ni rozarlos!" : "");
  }

  private makeThing({ kind, x, at }: Snag) {
    const { builder: b } = this.host;
    const mesh = this.bake((g) => {
      if (kind === "rapid") for (let i = 0; i < 3; i++) for (const s of [-1, 1]) b.box(g, s * 0.3, 0.05, 0.9 - i * 0.75, 0.78, 0.03, 0.24, i % 2 ? "#ffffff" : "#d9f7ff", false).rotation.y = s * 0.62;
      else if (kind === "ramp") { for (let i = 0; i < 6; i++) b.cylinder(g, 0, 0.06 + i * 0.1, 0.85 - i * 0.34, 0.13, 1.5, i % 2 ? "#a9794c" : "#c0905e").rotation.z = Math.PI / 2; for (const s of [-1, 1]) { b.taper(g, s * 0.72, 0.5, -0.9, 0.06, 0.05, 1.1, "#8a6242", 7); b.sphere(g, s * 0.72, 1.08, -0.9, 0.12, "#e8743b"); } }
      else if (kind === "rock") { b.sphere(g, 0, 0.12, 0, 0.62, "#8d8f86", 0.75); b.sphere(g, 0.38, 0.05, 0.2, 0.36, "#a3a498", 0.7); b.sphere(g, -0.1, 0.5, 0, 0.3, "#7ba352", 0.35); }
      else if (kind === "trunk") { b.cylinder(g, 0, 0.12, 0, 0.27, 2.1, "#7d5a3b").rotation.z = Math.PI / 2; for (const s of [-1, 1]) { b.cylinder(g, s * 1.06, 0.12, 0, 0.23, 0.03, "#e0c08c").rotation.z = Math.PI / 2; } b.taper(g, 0.3, 0.5, 0, 0.07, 0.04, 0.5, "#7d5a3b", 6).rotation.z = 0.4; b.sphere(g, -0.4, 0.36, 0, 0.2, "#7ba352", 0.4); }
      else if (kind === "lily") { for (const [px, pz, r] of [[0, 0, 0.5], [0.55, 0.3, 0.32], [-0.5, 0.35, 0.36], [0.2, -0.5, 0.3]]) b.cylinder(g, px, 0.03, pz, r, 0.04, r > 0.4 ? "#6f9c4e" : "#87b05a"); for (let i = 0; i < 6; i++) { const p = b.sphere(g, Math.cos(i * 1.05) * 0.13, 0.14, Math.sin(i * 1.05) * 0.13, 0.1, "#f7c3d0", 0.8); p.rotation.y = -i; } b.sphere(g, 0, 0.18, 0, 0.08, "#f7cf6b"); }
      else if (kind === "ducks") { [[0, 0, 1], [-0.35, 0.75, 0.6], [0.05, 0.95, 0.6], [0.42, 0.7, 0.6]].forEach(([dx, dz, s], i) => { const c = i ? "#f7d766" : "#fff8ea"; const body = b.sphere(g, dx, 0.17 * s, dz, 0.28 * s, c, 0.7); body.scale.z = 0.72 * s; b.sphere(g, dx, 0.5 * s, dz - 0.24 * s, 0.17 * s, c); b.taper(g, dx, 0.47 * s, dz - 0.44 * s, 0.06 * s, 0.03 * s, 0.14 * s, "#f0933c", 6).rotation.x = -Math.PI / 2; for (const e of [-1, 1]) b.sphere(g, dx + e * 0.09 * s, 0.55 * s, dz - 0.36 * s, 0.03 * s, "#2b2222"); }); }
      else { b.sphere(g, 0, 0.62, 0, 0.3, "#f7d774", 0.96); b.sphere(g, 0, 0.62, 0, 0.17, "#e2543f", 1.2); b.sphere(g, 0.02, 0.86, 0, 0.09, "#6f9c4e", 0.4); }
    });
    mesh.position.set(x, 0, -at);
    return mesh;
  }

  private makeBoat(name: string, hull: string, x: number, crew: [string, string] | null): Boat {
    const { host } = this;
    const { builder: b } = host;
    const root = new THREE.Group();
    this.bake((g) => {
      const part = (y: number, w: number, h: number, d: number, c: string) => { b.sphere(g, 0, y, 0, 0.5, c).scale.set(w, h, d); };
      part(0.22, 1.02, 0.5, 3.5, hull); part(0.32, 1.05, 0.15, 3.53, "#fff3da"); part(0.42, 0.82, 0.12, 3.02, "#6b4730");
      for (const s of [-1, 1]) { const tip = b.taper(g, 0, 0.46, s * 1.62, 0.12, 0.04, 0.42, hull, 8); tip.rotation.x = s * 0.42; b.sphere(g, 0, 0.66, s * 1.72, 0.06, "#fff3da"); b.soft(g, 0, 0.5, s * 0.55, 0.74, 0.05, 0.22, "#d3a26c", 0.015); }
    }, root);
    const vest = (body: THREE.Object3D) => { body.add(new THREE.Mesh(this.keep(lifeVest()), this.keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })))); };
    const rigs: RabbitRig[] = [];
    let hero: HeroRig | null = null;
    const seat = (body: THREE.Object3D, z: number) => { body.position.set(0, 0.42, z); body.rotation.y = Math.PI; root.add(body); };
    if (crew) crew.forEach((who, i) => { const rig = createRabbit(host.mobile, { look: WILD_LOOKS[who] }); this.keep(rig); vest(rig.body); seat(rig.root, i ? 0.6 : -0.45); rigs.push(rig); });
    else {
      hero = createHero(host.mobile, host.heroId);
      this.keep(hero);
      hero.marker.visible = false;
      vest(hero.body);
      seat(hero.root, host.pal ? -0.45 : 0.1);
      if (host.pal) { const rig = createRabbit(host.mobile, { look: host.pal.look, costume: host.pal.costume }); this.keep(rig); vest(rig.body); seat(rig.root, 0.72); rigs.push(rig); }
    }
    const paddle = new THREE.Group();
    this.bake((g) => { b.cylinder(g, 0, 0, 0, 0.032, 1.5, "#c99a5e"); b.soft(g, 0, -0.85, 0, 0.24, 0.42, 0.045, "#fff3da", 0.02); }, paddle);
    root.add(paddle);
    root.position.set(x, 0, 0);
    this.scene.add(root);
    return { root, paddle, crew: rigs, hero, x, at: 0, speed: 0, name, pace: rand(0.93, 1.02), done: 0, roll: 0 };
  }
  private get mine() { return this.boats[0]; }

  protected play(dt: number) {
    const { input, host, mine } = this;
    if (this.count > 0) {
      const before = Math.ceil(this.count);
      this.count -= dt;
      const now = Math.ceil(this.count);
      if (now !== before) { host.sfx(now > 0 ? "thud" : "clear", 0.6); this.note(now > 0 ? String(Math.min(3, now)) : "¡A remar!", true, 0.8); }
    } else if (!mine.done) {
      this.clock += dt;
      const steer = clamp(input.move.x, -1, 1);
      const old = mine.x;
      mine.x = clamp(mine.x + steer * 5.6 * dt + input.drag.x * 9.5, -CANOE.half, CANOE.half);
      mine.roll += (clamp((mine.x - old) / Math.max(dt, 0.001) * 0.05, -0.3, 0.3) - mine.roll) * Math.min(1, dt * 7);
      // Remar fuerte gasta aliento; sin aliento, a recuperarlo.
      const push = input.held && !this.winded && mine.speed > CANOE.cruise * 0.6;
      const leader = this.boats.find((b) => b !== mine && b.at > mine.at + 1.5 && b.at < mine.at + CANOE.wake && Math.abs(b.x - mine.x) < 0.8);
      if (leader && !this.wake) this.note(`¡A la estela de ${leader.name}!`, true, 0.9);
      this.wake = !!leader;
      this.rush = Math.max(0, this.rush - dt);
      if (this.air > 0 && (this.air -= dt) <= 0) this.land();
      this.breath = clamp(this.breath + (push ? -0.3 : 0.2) * dt + (this.wake ? 0.3 * dt : 0), 0, 1);
      if (this.breath === 0) this.winded = true; else if (this.breath > 0.35) this.winded = false;
      const goal = this.rush > 0 ? CANOE.rapid : (push ? CANOE.sprint : CANOE.cruise) + (this.wake ? 1.2 : 0);
      mine.speed += (goal - mine.speed) * Math.min(1, dt * (this.rush > 0 ? 5 : mine.speed > goal ? 1.4 : 1.6));
      if (!this.last && mine.at > CANOE.length - 90) { this.last = true; this.breath = 1; this.winded = false; host.sfx("clear", 0.5); this.note("¡Recta final! ¡Todo lo que quede!", true, 1.8); }
      this.collide(old);
    } else mine.speed *= Math.exp(-1.1 * dt);
    for (const boat of this.boats) this.sail(boat, dt);
    this.scenery(dt);
    const z = -mine.at;
    if (z < -5 && this.start.scale.y > 0.13) this.start.scale.y = Math.max(0.13, this.start.scale.y - dt * 2.6);
    // A más velocidad, más bajo y más abierto; los golpes sacuden.
    this.river.run(dt, -1.6);
    const fast = clamp((mine.speed - CANOE.cruise) / (CANOE.rapid - CANOE.cruise), 0, 1);
    this.pace += (fast - this.pace) * Math.min(1, dt * 4);
    this.frame.v = 46 + this.pace * 13;
    this.frame.h = 44 + this.pace * 11;
    this.shake = Math.max(0, this.shake - dt * 2.6);
    const jolt = Math.sin(this.time * 55) * this.shake * 0.22;
    this.camera.position.set(mine.x * 0.42 + jolt, 5.3 - this.pace * 1.1, z + 8.6 - this.pace * 0.9);
    this.camera.lookAt(mine.x * 0.6 + jolt, 0.35, z - 4.8 - this.pace * 2);
    if (this.time > 9) this.hint = null;
    if (mine.done && !this.over && this.clock && this.time > mine.done + 0.9) this.end();
  }

  private pace = 0;
  private start: THREE.Group;
  /** De vuelta al agua, con todo el chapoteo. */
  private land() {
    const { mine, host } = this;
    this.shake = 0.7;
    host.sfx("splash", 1);
    host.buzz([20, 20, 30]);
    this.burst(mine.x, 0.3, -mine.at, ["#e9fbff", "#bfe8f2"], 30, 3.4, 0.11);
  }
  /** Pasar rozando algo sin tocarlo da aliento. */
  private graze(thing: Snag) {
    this.grazed.add(thing);
    this.grazes++;
    this.breath = Math.min(1, this.breath + 0.14);
    this.host.sfx("pickup", 0.4);
    this.note(this.grazes % 5 === 0 ? `¡${this.grazes} roces! Qué pulso.` : "¡Por los pelos!", true, 0.8);
  }

  private collide(old: number) {
    const { mine, host } = this;
    for (const thing of this.things) {
      if (thing.hit || Math.abs(thing.at - mine.at) > 1.6) continue;
      const wide = REACH[thing.kind] + CANOE.radius;
      const side = Math.abs(thing.x - mine.x);
      const good = GOODIES.includes(thing.kind);
      if (side > wide) {
        if (!good && this.air <= 0 && side < wide + CANOE.graze && thing.at < mine.at - 0.7 && !this.grazed.has(thing)) this.graze(thing);
        continue;
      }
      // Por el aire se pasa por encima de todo menos de la fruta.
      if (this.air > 0 && thing.kind !== "treat") continue;
      thing.hit = true;
      if (thing.kind === "rapid") {
        this.rush = 1.5;
        host.sfx("bow", 0.8);
        host.buzz(18);
        this.burst(mine.x, 0.4, -mine.at + 0.6, ["#ffffff", "#bfe8f2"], 16, 2.8, 0.09);
        this.note("¡Rápido!", true, 0.7);
        continue;
      }
      if (thing.kind === "ramp") {
        this.air = CANOE.air;
        mine.speed = Math.max(mine.speed, CANOE.sprint);
        host.nature("gust", 0.8);
        this.note(pick(["¡A volar!", "¡Yujuuu!", "¡Sin manos!"]), true, 0.9);
        continue;
      }
      if (thing.kind === "treat") {
        thing.mesh.visible = false;
        this.treats++;
        this.breath = Math.min(1, this.breath + 0.4);
        this.winded = false;
        host.sfx("cheese", 0.55);
        this.burst(thing.x, 0.8, -thing.at, ["#f7d774", "#fff3da"], 10, 2, 0.08);
        continue;
      }
      this.bumps++;
      this.rush = 0;
      this.shake = thing.kind === "lily" ? 0.3 : 1;
      mine.speed = thing.kind === "lily" ? Math.min(mine.speed, 5) : CANOE.bump;
      if (thing.kind !== "lily") mine.x = clamp(old + Math.sign(mine.x - thing.x || 1) * 0.35, -CANOE.half, CANOE.half);
      host.sfx(thing.kind === "lily" || thing.kind === "ducks" ? "splash" : "thud", 0.8);
      host.buzz(thing.kind === "lily" ? 15 : 40);
      this.burst(mine.x, 0.4, -mine.at - 1.4, ["#e9fbff", "#bfe8f2"], 18, 2.6, 0.09);
      if (thing.kind === "ducks") this.say(pick(["¡Perdón, familia pata!", "¡Cuac! Eso ha sido un «mira por dónde vas»."]));
      else if (this.bumps % 3 === 1) this.say(pick(["¡Esa piedra estaba ahí ayer!", "Casi. La próxima, por el hueco.", "Un beso al paisaje. Seguimos."]));
    }
  }

  private sail(boat: Boat, dt: number) {
    if (boat !== this.mine && this.count <= 0) {
      if (!boat.done) {
        // Los rivales miran unos metros por delante y buscan el hueco.
        const ahead = this.things.filter((t) => !GOODIES.includes(t.kind) && !t.hit && t.at > boat.at && t.at < boat.at + 9 && Math.abs(t.x - boat.x) < REACH[t.kind] + 0.9);
        for (const t of ahead) boat.x += Math.sign(boat.x - t.x || 1) * dt * 2.6 * (Math.abs(boat.x) > CANOE.half - 0.2 ? -0.4 : 1);
        boat.x = clamp(boat.x, -CANOE.half, CANOE.half);
        const gap = this.mine.at - boat.at;
        const goal = CANOE.cruise * boat.pace * 1.05 * (1 + clamp(gap * 0.012, -0.14, 0.3));
        boat.speed += (goal - boat.speed) * Math.min(1, dt * 1.2);
      } else boat.speed *= Math.exp(-0.9 * dt);
    }
    boat.at += boat.speed * dt;
    if (!boat.done && boat.at >= CANOE.length) {
      boat.done = this.time;
      this.places++;
      if (boat === this.mine) { this.rank = this.places; this.burst(boat.x, 1.4, -boat.at, PETALS, 34, 3, 0.1); }
    }
    const { root, paddle } = boat;
    const t = this.time + boat.pace * 9;
    const fly = boat === this.mine && this.air > 0 ? 1 - this.air / CANOE.air : 0;
    root.position.set(boat.x, Math.sin(t * 2.4) * 0.05 + Math.sin(fly * Math.PI) * 1.7, -boat.at);
    root.rotation.set(Math.sin(t * 1.9) * 0.03 - boat.speed * 0.004 + (fly ? Math.cos(fly * Math.PI) * 0.34 : 0), -boat.roll * 0.9, -boat.roll);
    const pace = boat.speed / CANOE.cruise;
    const stroke = this.time * (2 + pace * 4.4) + boat.pace * 20;
    const side = Math.sin(stroke / 2) > 0 ? 1 : -1;
    paddle.position.set(side * 0.42, 1.0, -0.72 + Math.cos(stroke) * 0.24);
    paddle.rotation.set(Math.sin(stroke) * 0.55, 0, side * 0.42);
    boat.hero?.animate({ speed: 0, spraying: true, heat: false, cheer: !!boat.done && this.rank === 1, blocked: false, dancing: false, sit: true }, this.time, dt);
    for (const rig of boat.crew) animateRabbit(rig, "walk", false, 0, t, dt, boat.done ? "cheer" : "sit");
    if (boat.speed > 3 && (this.puff -= dt) <= 0) {
      this.puff = 0.12;
      this.burst(boat.x + side * 0.6, 0.15, -boat.at + 0.6, ["#e9fbff"], 2, 0.9, 0.07);
      if (boat === this.mine && Math.random() < 0.18) this.host.sfx("splash", 0.12);
    }
  }

  private scenery(dt: number) {
    const near = this.mine.at;
    this.banks.forEach((g, k) => {
      const turn = Math.floor((near + 40 * (3 - k)) / 160);
      g.position.z = 12 - (k + turn * 4) * 40;
    });
    for (const t of this.things) {
      if (Math.abs(t.at - near) > 95) { t.mesh.visible = false; continue; }
      if (!(t.kind === "treat" && t.hit)) t.mesh.visible = true;
      t.x = clamp(t.x + t.drift * dt, -CANOE.half, CANOE.half);
      t.mesh.position.set(t.x, t.kind === "rapid" ? 0.02 : Math.sin(this.time * 2 + t.at) * 0.04, -t.at + (t.kind === "rapid" ? -(this.time * 1.6 % 0.75) : 0));
      if (t.kind === "treat") t.mesh.rotation.y += dt * 2;
    }
    const m = new THREE.Matrix4();
    for (let i = 0; i < 44; i++) {
      const x = Math.sin(i * 12.9) * 3.9;
      const z = -near + 9 - ((i * 7.37 + this.time * 1.4 + near) % 78) ;
      const s = 0.6 + (i % 4) * 0.3;
      this.foam.setMatrixAt(i, m.makeScale(1, 1, s).setPosition(x, 0.012, z));
    }
    this.foam.instanceMatrix.needsUpdate = true;
  }
  private get place() { return this.rank || 1 + this.boats.filter((b) => b !== this.mine && b.at > this.mine.at).length; }

  private end() {
    const seconds = Math.round(this.clock * 10) / 10;
    const record = this.host.keep("canoe", seconds, true);
    this.finish(`${this.rank}.º puesto en ${seconds.toLocaleString("es")} s.${record ? " ¡Tu mejor tiempo!" : ""}`, this.rank === 1 || record);
    this.say(this.rank === 1 ? "¡Primeros! Y sin despeinar a ningún pato. Bueno, casi." : "Qué gusto de arroyo. La próxima ganamos… o vamos más despacio, que era precioso.");
  }
  protected meter() { return { value: this.breath, from: 0, to: 0, label: "Aliento" }; }
  protected action() { return "Remar"; }
  protected stats() { return [{ label: "Puesto", value: `${this.place}.º` }, { label: "Fruta", value: String(this.treats) }, { label: "Roces", value: String(this.grazes) }, { label: "Meta", value: `${Math.max(0, Math.ceil(CANOE.length - this.mine.at))} m` }]; }
}

import * as THREE from "three";
import { audio } from "../audio/audio";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import { findSuit, wardrobe } from "../actors/wardrobe";
import { mergeSolid } from "../render/mergeSolid";
import type { Builder } from "../render/builder";
import { RAT_FINDS, RAT_LOOK, RAT_NAMES } from "../sites/dumpCast";
import { TOWERS } from "../sites/dumpWorld";
import { vibeNamed } from "../sites/vibe";
import { clamp, rand } from "./constants";
import { System } from "./system";

/** Limpiar el Basural no se termina: cada cosa recogida paga, y siempre cae otra. */
export const DUMP = { most: 16, first: 11, refill: [3.5, 7] as const, reach: 1.35, points: 4, token: 6, truck: 15, climb: 11, top: 5, down: 3.2 } as const;
const KEY = "patitas:basural:v1";
/** Lo que se gana de tanto volver. */
export const DUMP_PRIZES: ReadonlyArray<{ at: number; suit: string; say: string }> = [
  { at: 25, suit: "reciclaje", say: "Veinticinco cosas menos. Mechas te hizo un traje. Con lo que recogiste." },
  { at: 100, suit: "jote", say: "Cien. Don Jote se sacó el sombrero. No usa sombrero: fue a buscar uno." },
  { at: 300, suit: "lata", say: "Trescientas. La torre sigue igual. Tú no." },
];
export const FULL_TRUCK = ["Llegó otro camión.", "Otro camión. El chofer mira para otro lado.", "Camión nuevo. Trae lo de anoche.", "Llegó el de las seis. Mechas vuelve a empezar, sin decir nada."] as const;
export const TIDY = ["Una menos.", "Y queda el resto. Pero una menos.", "Alguien la usó cinco minutos.", "Esta venía envuelta en otra.", "Todavía tenía la etiqueta.", "No se nota. Se siente."] as const;
export const dumpCount = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } };

const HEAPS: ReadonlyArray<{ name: string; build: (b: Builder, g: THREE.Object3D) => void }> = [
  { name: "la bolsa", build: (b, g) => { b.sphere(g, 0, 0.24, 0, 0.29, "#2f3134", 0.84); b.taper(g, 0, 0.52, 0, 0.1, 0.05, 0.14, "#2f3134", 6); } },
  { name: "las botellas", build: (b, g) => { for (const [x, z, r, c] of [[-0.14, 0, 0.5, "#7fc4b4"], [0.1, 0.1, -0.7, "#a9c9d8"], [0.05, -0.16, 1.8, "#8fbf7a"]] as const) { const o = b.cylinder(g, x, 0.07, z, 0.065, 0.32, c); o.rotation.set(Math.PI / 2, 0, r); } } },
  { name: "la caja", build: (b, g) => { b.soft(g, 0, 0.17, 0, 0.48, 0.32, 0.4, "#94784f", 0.03).rotation.y = 0.4; b.box(g, 0, 0.34, 0, 0.1, 0.02, 0.4, "#c9b78a", false).rotation.y = 0.4; } },
  { name: "la rueda", build: (b, g) => { b.hoop(g, 0, 0.13, 0, 0.27, 0.11, "#26272a").rotation.x = Math.PI / 2; } },
  { name: "el juguete roto", build: (b, g) => { b.soft(g, 0, 0.16, 0, 0.26, 0.26, 0.18, "#b88a5e", 0.09); b.sphere(g, 0, 0.36, 0, 0.13, "#b88a5e"); b.sphere(g, -0.1, 0.47, 0, 0.05, "#b88a5e"); b.sphere(g, 0.05, 0.38, 0.11, 0.022, "#241b14"); } },
  { name: "la pantalla", build: (b, g) => { b.soft(g, 0, 0.2, 0, 0.48, 0.38, 0.3, "#4a4038", 0.04).rotation.x = -0.2; b.soft(g, 0, 0.22, 0.16, 0.36, 0.26, 0.02, "#6f8a86", 0.01).rotation.x = -0.2; } },
];
interface Scrap { id: number; what: number; mesh: THREE.Mesh; fall: number }
interface Climber { name: string; rig: RabbitRig; tower: number; phase: "climb" | "top" | "slide"; time: number; turn: number; cheese: THREE.Mesh; find: number }
interface Bug { x: number; z: number; a: number; speed: number; wait: number }

/** Lo que se mueve en el Basural: basura que no para, ratas que trepan, moscas y baratas. */
export class DumpLife extends System {
  private scraps: Scrap[] = [];
  private rats: Climber[] = [];
  private flies: THREE.InstancedMesh | null = null;
  private roaches: THREE.InstancedMesh | null = null;
  private bugs: Bug[] = [];
  private paint = new THREE.MeshLambertMaterial({ vertexColors: true });
  private shapes: THREE.BufferGeometry[] = [];
  private wait = 4;
  private next = 0;
  private visit = 0;
  private spin = 0;
  private pose = new THREE.Object3D();
  get tracker(): string | null { return this.shapes.length && this.visit ? `Recogido: ${this.visit} hoy, ${dumpCount()} en total. Queda el resto.` : null; }

  build() {
    this.clear();
    const { g } = this;
    if (g.scenarioId !== "basural" || g.place !== "site" || g.level.wing || g.demo) return;
    this.shapes = HEAPS.map(({ build }) => {
      const group = new THREE.Group(), parts: THREE.Mesh[] = [];
      build(g.builder, group); group.updateMatrixWorld(true);
      group.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
      return mergeSolid(parts)!;
    });
    for (let i = 0; i < DUMP.first; i++) this.drop(0);
    // Las ratas, cada una en su torre.
    for (let i = 0; i < (g.mobile ? 2 : 3); i++) {
      const rig = createRabbit(g.mobile, { look: { ...RAT_LOOK, headColor: ["#8a3f2f", "#4f6f7f", "#c9a03a"][i] } });
      const cheese = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 5, 1, false, 0, 4.6), new THREE.MeshLambertMaterial({ color: "#b5b24a" }));
      cheese.visible = false;
      g.actorsGroup.add(rig.root, cheese);
      this.rats.push({ name: RAT_NAMES[i], rig, tower: [0, 3, 2][i], phase: "climb", time: i * 3.6, turn: i * 2, cheese, find: i * 2 });
    }
    this.flies = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.035), new THREE.MeshBasicMaterial({ color: "#1c1a18" }), g.mobile ? 40 : 80);
    this.roaches = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 6, 4).scale(1, 0.4, 1.7), new THREE.MeshLambertMaterial({ color: "#4a2a1a" }), g.mobile ? 12 : 22);
    for (const mesh of [this.flies, this.roaches]) { mesh.frustumCulled = false; mesh.userData.dynamic = true; g.levelGroup.add(mesh); }
    for (let i = 0; i < this.roaches.count; i++) { const at = this.somewhere(); this.bugs.push({ x: at.x, z: at.z, a: rand(0, 6.28), speed: 0, wait: rand(0, 3) }); }
  }
  /** Un sitio donde pisar, repartido por los senderos. */
  private somewhere(): { x: number; z: number } {
    const { g } = this, paths = g.level.outside!.paths;
    for (let i = 0; i < 30; i++) {
      const path = paths[Math.floor(Math.random() * paths.length)], n = 1 + Math.floor(Math.random() * (path.length - 1)), k = Math.random(), [ax, az] = path[n - 1], [bx, bz] = path[n];
      const x = ax + (bx - ax) * k + rand(-2.6, 2.6), z = az + (bz - az) * k + rand(-2.6, 2.6);
      if (!g.blocked(x, z, 0.5) && this.scraps.every((s) => Math.hypot(s.mesh.position.x - x, s.mesh.position.z - z) > 2)) return { x, z };
    }
    return { x: g.level.playerStart.x, z: g.level.playerStart.z - 3 };
  }
  private drop(height: number) {
    const what = Math.floor(Math.random() * HEAPS.length), mesh = new THREE.Mesh(this.shapes[what], this.paint), at = this.somewhere();
    mesh.userData.dynamic = true; mesh.castShadow = !this.g.mobile;
    mesh.position.set(at.x, height, at.z); mesh.rotation.y = rand(0, 6.28);
    this.g.levelGroup.add(mesh);
    this.scraps.push({ id: this.next++, what, mesh, fall: height ? 0.1 : 0 });
  }
  update(dt: number) {
    if (!this.shapes.length) return;
    const { g } = this;
    this.spin += dt;
    if (!g.scenarioWaveActive && (this.wait -= dt) <= 0) { this.wait = rand(DUMP.refill[0], DUMP.refill[1]); if (this.scraps.length < DUMP.most) this.drop(rand(7, 10)); }
    for (const s of this.scraps) {
      if (!s.fall) continue;
      s.fall += 9.8 * dt; s.mesh.position.y -= s.fall * dt; s.mesh.rotation.x += dt * 3;
      if (s.mesh.position.y > 0) continue;
      s.mesh.position.y = 0; s.mesh.rotation.x = 0; s.fall = 0;
      const { x, z } = s.mesh.position, heard = g.hearing(x, z, 11);
      if (heard > 0) audio.sfx("thud", 0.4 * heard);
      for (let i = 0; i < 5; i++) g.puffs.spawn(x, 0.1, z, rand(-0.8, 0.8), 0.4, rand(-0.8, 0.8), 0.7, 0x8f8571, 0.12, 0.4, 0.5);
    }
    for (const rat of this.rats) this.climb(rat, dt);
    this.swarm(dt);
  }
  private climb(rat: Climber, dt: number) {
    const { g } = this, [label, x, z] = TOWERS[rat.tower], { w, h } = vibeNamed(label), { root } = rat.rig;
    rat.time += dt;
    const span = rat.phase === "climb" ? DUMP.climb : rat.phase === "top" ? DUMP.top : DUMP.down, k = clamp(rat.time / span, 0, 1);
    // Da la vuelta a la torre mientras sube, como por una escalera que solo ella ve.
    const up = rat.phase === "climb" ? k : rat.phase === "top" ? 1 : 1 - k, angle = rat.turn + (rat.phase === "slide" ? 9.4 : up * 9.4), r = (w / 2) * (1.04 - up * 0.62);
    root.position.set(x + Math.sin(angle) * r, up * (h - 0.5), z + Math.cos(angle) * r);
    root.rotation.y = rat.phase === "climb" ? angle + Math.PI / 2 : rat.phase === "top" ? Math.PI / 4 : angle;
    animateRabbit(rat.rig, "walk", false, rat.phase === "climb" ? 2.6 : 0, this.spin + rat.turn, dt, rat.phase === "top" && k > 0.3 ? "cheer" : rat.phase === "slide" ? "sit" : undefined);
    rat.cheese.visible = rat.phase === "top" && k > 0.3;
    rat.cheese.position.set(root.position.x, root.position.y + 1.35 + Math.sin(this.spin * 7) * 0.05, root.position.z);
    rat.cheese.rotation.y = this.spin * 1.5;
    if (k < 1) return;
    rat.time = 0;
    if (rat.phase === "climb") {
      rat.phase = "top";
      const find = RAT_FINDS[rat.find++ % RAT_FINDS.length], near = Math.hypot(g.player.x - x, g.player.z - z);
      (rat.cheese.material as THREE.MeshLambertMaterial).color.set(find.cheese.includes("verde") ? "#8fe05a" : find.cheese.includes("pelo") ? "#9fae9a" : "#c9b84a");
      if (near < 15) { g.marks.emitPopup(rat.name, root.position.x, h + 1, root.position.z, find.say, "info"); audio.sfx("cheese", 0.4); }
    } else if (rat.phase === "top") rat.phase = "slide";
    else { rat.phase = "climb"; rat.turn = rand(0, 6.28); }
  }
  /** Moscas sobre lo tirado y baratas que huyen de las patas. */
  private swarm(dt: number) {
    const { g, pose, flies, roaches } = this;
    if (!flies || !roaches) return;
    for (let i = 0; i < flies.count; i++) {
      const s = this.scraps[i % Math.max(1, this.scraps.length)], t = this.spin * (2 + i % 5 * 0.4) + i * 2.4, at = s?.mesh.position ?? g.player;
      pose.position.set(at.x + Math.sin(t) * 0.5 + Math.sin(t * 2.7) * 0.2, 0.55 + Math.sin(t * 1.9) * 0.3, at.z + Math.cos(t * 1.2) * 0.5);
      pose.rotation.set(t, t, 0); pose.updateMatrix(); flies.setMatrixAt(i, pose.matrix);
    }
    flies.instanceMatrix.needsUpdate = true;
    this.bugs.forEach((bug, i) => {
      const dx = bug.x - g.player.x, dz = bug.z - g.player.z;
      if (Math.hypot(dx, dz) < 2.2) { bug.a = Math.atan2(dx, dz) + rand(-0.5, 0.5); bug.speed = 3.4; bug.wait = 0.5; }
      else if ((bug.wait -= dt) <= 0) { bug.wait = rand(0.4, 2.2); bug.speed = Math.random() < 0.5 ? 0 : rand(0.6, 1.8); bug.a += rand(-1.2, 1.2); }
      const nx = bug.x + Math.sin(bug.a) * bug.speed * dt, nz = bug.z + Math.cos(bug.a) * bug.speed * dt;
      if (g.blocked(nx, nz, 0.08)) bug.a += 2.2; else { bug.x = nx; bug.z = nz; }
      pose.position.set(bug.x, 0.05, bug.z); pose.rotation.set(0, bug.a, 0); pose.updateMatrix(); roaches.setMatrixAt(i, pose.matrix);
    });
    roaches.instanceMatrix.needsUpdate = true;
  }
  options() {
    const { x, z } = this.g.player;
    return this.scraps.filter((s) => !s.fall && Math.hypot(s.mesh.position.x - x, s.mesh.position.z - z) < DUMP.reach)
      .map((s) => ({ id: `dump-${s.id}`, label: `Recoger ${HEAPS[s.what].name}`, name: "Recoger", x: s.mesh.position.x, z: s.mesh.position.z, run: () => this.pick(s) }));
  }
  private pick(s: Scrap) {
    const { g } = this, at = this.scraps.indexOf(s);
    if (at < 0) return;
    this.scraps.splice(at, 1);
    s.mesh.removeFromParent();
    const total = dumpCount() + 1, { x, z } = s.mesh.position;
    try { localStorage.setItem(KEY, String(total)); } catch { /* sin almacenamiento */ }
    this.visit++;
    g.scenarioPoints += DUMP.points; g.score += DUMP.points;
    audio.sfx("pickup", 0.6);
    g.marks.emitPopup(`+${DUMP.points}`, x, 1.3, z, TIDY[total % TIDY.length], "score");
    if (total % DUMP.token === 0) { g.shops.pay("lata", 1); }
    const prize = DUMP_PRIZES.find((p) => total === p.at), suit = prize && findSuit(prize.suit);
    if (prize && suit && !wardrobe.owned.has(suit.id)) { wardrobe.gain(suit.id); g.redress(); g.triumph.win({ title: `Traje nuevo: ${suit.label}`, say: prize.say }); }
    // Se avanza, se nota un segundo, y llega otro camión.
    if (this.visit % DUMP.truck === 0) { g.callbacks.onToast(FULL_TRUCK[this.visit / DUMP.truck % FULL_TRUCK.length], "info"); audio.sfx("honk", 0.3); for (let i = this.scraps.length; i < DUMP.most; i++) this.drop(rand(7, 14)); }
    if (g.gadgets.unbury()) g.callbacks.onToast("Algo hizo «pip» entre la basura. Y la basura no hace «pip».", "info");
    g.saves.saveScenarioProgress();
  }
  clear() {
    for (const s of this.scraps) s.mesh.removeFromParent();
    for (const { rig, cheese } of this.rats) { rig.root.removeFromParent(); rig.dispose(); cheese.removeFromParent(); cheese.geometry.dispose(); (cheese.material as THREE.Material).dispose(); }
    for (const mesh of [this.flies, this.roaches]) if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); mesh.dispose(); }
    for (const shape of this.shapes) shape.dispose();
    this.scraps = []; this.rats = []; this.bugs = []; this.shapes = [];
    this.flies = this.roaches = null; this.visit = 0; this.wait = 4;
  }
}

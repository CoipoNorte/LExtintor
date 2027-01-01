import * as THREE from "three";
import { TapWalk } from "../input/tapWalk";
import { audio } from "../audio/audio";
import { liftAt } from "../look/relief";
import { usableFurniture } from "../world/levelShape";
import { wayGoals } from "../sites/wayfinding";
import type { GameNpc } from "./types";
import { System } from "./system";

/** Tocar para ir: destino, vecino, foco o puerta elegidos con el dedo. */
export class TouchWalk extends System {
  // --------------------------------------------------- caminar tocando el suelo
  tapMode = false;
  /** Dedo apoyado: dónde empezó y dónde está. */
  tapDown: { id: number; x: number; y: number; cx: number; cy: number; at: number } | null = null;
  /** Vecino al que se va: si se mueve, se le sigue. */
  tapWho: GameNpc | null = null;
  /** A quien se venía a ver: aunque haya otro más cerca, contesta él. */
  private met: { who: GameNpc; until: number } | null = null;
  private meet() { if (this.tapWho) this.met = { who: this.tapWho, until: performance.now() + 1500 }; }
  hostWithin(range: number): GameNpc | null {
    const { met } = this;
    if (!met || performance.now() > met.until || !this.g.npcs.includes(met.who)) return this.met = null;
    return Math.hypot(met.who.x - this.g.player.x, met.who.z - this.g.player.z) < range ? met.who : null;
  }
  /** Foco al que se va: al llegar se le mira de frente. */
  private tapFire: { x: number; z: number } | null = null;
  private tapTries = 0;
  private tapMark: THREE.Mesh | null = null;
  private tapAgain = 0;
  readonly tap = new TapWalk<"act">((from, to) => { const wet = this.g.cares.bathing?.route(from, to, (a, b) => { const stop = this.g.nav?.nearestFree(b.x, b.z); return stop ? this.g.nav!.path(a, stop) : null; }); if (wet) return wet; const end = this.g.nav?.nearestFree(to.x, to.z); return end ? this.g.nav!.path(from, end) : null; });
  setTapMode(on: boolean) { this.tapMode = on; if (!on) this.tap.stop(); }
  get tapReady() { return this.tapMode && !this.g.paused && this.g.phase === "playing" && !this.g.talk.inDialogue && !this.g.arcade && !this.g.flight && !this.g.photos.snap && !this.g.reading && this.g.gestures.pinchPointers.size < 2; }
  private readonly tapRay = new THREE.Raycaster();
  /** El punto del suelo bajo el dedo, también en las laderas. */
  private groundAt(clientX: number, clientY: number) {
    const box = this.g.renderer.domElement.getBoundingClientRect();
    this.tapRay.setFromCamera(new THREE.Vector2(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2), this.g.camera);
    const { origin, direction } = this.tapRay.ray;
    if (direction.y > -0.05) return null;
    let y = 0, x = 0, z = 0;
    for (let i = 0; i < 8; i++) {
      const t = (y - origin.y) / direction.y;
      x = origin.x + direction.x * t; z = origin.z + direction.z * t;
      const next = this.g.floorAt(x, z) + (this.g.level.relief ? liftAt(x, z) : 0);
      if (Math.abs(next - y) < 0.02) break;
      y += (next - y) * 0.7;
    }
    return { x, z };
  }
  tapTo(clientX: number, clientY: number, held: boolean) {
    const at = this.groundAt(clientX, clientY);
    if (!at) return;
    if (!held) { this.tapWho = null; this.tapFire = null; this.tapTries = 0; }
    this.g.auto.stop(); this.g.auto.aimAt(held ? null : at);
    // Se elige por lo que se ve: tocar la cabeza de alguien es tocarle, aunque el suelo de detrás quede lejos.
    const box = this.g.renderer.domElement.getBoundingClientRect(), eye = new THREE.Vector3();
    const reach = (o: { x: number; z: number }, tall: number) => {
      let best = Infinity;
      for (const y of [0.1, tall / 2, tall]) {
        eye.set(o.x, y + this.g.floorAt(o.x, o.z) + (this.g.level.relief ? liftAt(o.x, o.z) : 0), o.z).project(this.g.camera);
        if (eye.z < 1) best = Math.min(best, Math.hypot((eye.x + 1) / 2 * box.width + box.left - clientX, (1 - eye.y) / 2 * box.height + box.top - clientY));
      }
      return best;
    };
    if (held) {
      if (Math.hypot(at.x - this.g.player.x, at.z - this.g.player.z) > 0.5) { this.tapWho = null; this.tapFire = null; if (!this.tap.go(this.g.player, at)) this.tap.stop(); } else this.tap.stop();
      return;
    }
    const pick = <T extends { x: number; z: number }>(list: readonly T[], tall: number, px: number) => list.map((o) => ({ o, d: Math.hypot(o.x - at.x, o.z - at.z) < 14 ? reach(o, tall) : Infinity })).filter((e) => e.d < px).sort((a, b) => a.d - b.d)[0]?.o;
    const fire = pick(this.g.fires.map((f) => f.spawn), 0.9, 48);
    if (fire) {
      // Un toque basta: va con el extintor que sirve, se planta a distancia y apaga.
      this.tapFire = { x: fire.x, z: fire.z };
      this.g.auto.douse(this.g.fires.find((f) => f.spawn === fire)!);
      return;
    }
    const who = pick(this.g.npcs, 1, 36);
    if (who) { this.tapWho = who; this.tapNear(who, 0.95); return; }
    if (this.g.auto.useHere(at)) { this.tap.stop(); return; }
    const gate = this.g.scenarioId && this.g.place === this.g.home && !this.g.level.wing ? wayGoals(this.g.scenarioId) : [];
    const way = pick([...gate, ...this.g.trips.passages()], 1.3, 44);
    if (way) { this.tapNear(way, 0.3); return; }
    // Un mueble: se va a su lado y, si ofrece algo, se usa.
    const thing = usableFurniture(this.g.level).find((f) => Math.abs(f.x - at.x) < f.w / 2 + 0.15 && Math.abs(f.z - at.z) < f.d / 2 + 0.15);
    if (thing) { this.tapNear(at, 0.2); return; }
    // Tocar una puerta o un extintor es ir hasta allí y usarlo.
    const things = [...(this.g.level.doors ?? []), ...this.g.level.extinguisherStations];
    const near = things.map((o) => ({ x: o.x, z: o.z, d: Math.hypot(o.x - at.x, o.z - at.z) })).filter((o) => o.d < 1.1).sort((a, b) => a.d - b.d)[0];
    if (near) { this.tapNear(near, 0.95); return; }
    if (!this.tap.go(this.g.player, at)) this.tapNo(at);
  }
  /** Por ahí no se llega: una nubecita gris lo dice sin parar el juego. */
  private tapNo(at: { x: number; z: number }) { this.g.puffs.spawn(at.x, 0.1, at.z, 0, 0.5, 0, 0.5, 0xa09a90, 0.24, 0.5, 0.45); audio.sfx("thud", 0.25); }
  /** Va hasta quedar a `gap` metros y, con `aim`, lo usa. */
  tapNear(to: { x: number; z: number }, gap: number, aim: "act" | null = "act") {
    const { player } = this.g, d = Math.hypot(player.x - to.x, player.z - to.z);
    if (aim && d < Math.max(gap, 0.5) + 0.25) { this.tap.stop(); player.facing = Math.atan2(to.x - player.x, to.z - player.z); this.meet(); this.g.interactQueued = true; return; }
    const k = d > 0.01 ? gap / d : 0;
    if (!this.tap.go(player, { x: to.x + (player.x - to.x) * k, z: to.z + (player.z - to.z) * k }, aim)) this.tapNo(to);
  }
  /** Rumbo de este instante: sigue al dedo apoyado y al vecino que se mueve, y busca otra ruta si algo estorba. */
  steerTap(dt: number) {
    const { tapDown: finger, tapWho: who } = this, { player } = this.g, now = performance.now();
    if (finger && !this.g.camera3d.chasing && this.tapReady && now - finger.at > 240 && now - this.tapAgain > 150) { this.tapAgain = now; this.tapTo(finger.cx, finger.cy, true); }
    if (!this.tap.active) return null;
    if (who && this.tap.goal && now - this.tapAgain > 400) {
      this.tapAgain = now;
      if (Math.hypot(who.x - this.tap.goal.x, who.z - this.tap.goal.z) > 1.7) { this.tapNear(who, 0.95); if (!this.tap.active) return null; }
    }
    const way = this.tap.steer(player, dt);
    if (way.arrived) {
      const face = this.tapFire ?? who;
      this.meet();
      if (face) player.facing = Math.atan2(face.x - player.x, face.z - player.z);
      if (!this.g.auto.busy && !this.g.auto.arrived() && way.arrived === "act") this.g.interactQueued = true;
      this.tapWho = null; this.tapFire = null;
    } else if (way.lost && this.tap.last && this.tapTries++ < 2) this.tap.go(player, this.tap.last.goal, this.tap.last.aim);
    return way;
  }
  /** Aro en el suelo que enseña a dónde se va. */
  updateTapMark() {
    const { goal } = this.tap, show = !!goal && this.g.phase === "playing" && !this.g.paused;
    if (!show) { if (this.tapMark) this.tapMark.visible = false; return; }
    this.tapMark ??= new THREE.Mesh(new THREE.RingGeometry(0.24, 0.34, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#fff4cf", transparent: true, opacity: 0.85, depthWrite: false }));
    if (this.tapMark.parent !== this.g.scene) this.g.scene.add(this.tapMark);
    this.tapMark.visible = true;
    this.tapMark.position.set(goal!.x, this.g.floorAt(goal!.x, goal!.z) + (this.g.level.relief ? liftAt(goal!.x, goal!.z) : 0) + 0.05, goal!.z);
    this.tapMark.scale.setScalar(1 + Math.sin(this.g.simTime * 7) * 0.14);
  }
}

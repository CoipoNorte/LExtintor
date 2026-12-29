import * as THREE from "three";
import { audio } from "../audio/audio";
import { mergeSolid } from "../render/mergeSolid";
import { shoreAt } from "../world/coast";
import { Stream } from "../world/waterways";
import { rand } from "./constants";
import { JUNK, type Junk } from "./roadside";
import { System } from "./system";

/**
 * Todos los ríos van al mar, y lo que cae en ellos también. Lo que se deja
 * pasar en una zona aparece, tal cual, en la arena de la Playa.
 */
export const RIVER = { every: [7, 15] as const, most: 4, speed: 0.75, reach: 2.4, points: 5, ashore: 14 } as const;
const KEY = "patitas:rio:v1";
const FLOATS: readonly Junk[] = ["bottle", "bag", "bottle", "can"];
const SAVED = ["Esta no llega al mar.", "Una menos allá abajo.", "Alguien en la Playa no tendrá que agacharse."] as const;
const FOUND = ["Esta la viste pasar.", "Bajó por tres ríos para llegar aquí.", "Salió de una ventana. Terminó en la arena.", "La tapa sigue puesta. Navegó bien."] as const;
/** Cuántas se dejaron pasar y siguen en la arena. */
export const ashore = () => { try { return Math.max(0, Math.min(RIVER.ashore, Math.floor(Number(localStorage.getItem(KEY)) || 0))); } catch { return 0; } };
const wash = (n: number) => { try { localStorage.setItem(KEY, String(Math.max(0, Math.min(RIVER.ashore, n)))); } catch { /* sin espacio */ } };

interface Float { id: number; kind: Junk; mesh: THREE.Mesh; /** Metros recorridos, o null si ya está en la arena. */ at: number | null; stream: Stream | null; phase: number }

export class RiverTrash extends System {
  private floats: Float[] = [];
  private streams: Stream[] = [];
  private paint = new THREE.MeshLambertMaterial({ vertexColors: true });
  private shapes = new Map<Junk, THREE.BufferGeometry>();
  private wait = 3;
  private next = 0;
  private time = 0;
  private line = 0;

  private shape(kind: Junk) {
    let made = this.shapes.get(kind);
    if (!made) {
      const g = new THREE.Group(), parts: THREE.Mesh[] = [];
      JUNK[kind].build(this.g.builder, g); g.updateMatrixWorld(true);
      g.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
      this.shapes.set(kind, made = mergeSolid(parts)!);
    }
    return made;
  }
  private put(kind: Junk, stream: Stream | null, at: number | null): Float {
    const mesh = new THREE.Mesh(this.shape(kind), this.paint);
    mesh.userData.dynamic = true; mesh.scale.setScalar(1.35);
    this.g.levelGroup.add(mesh);
    const float: Float = { id: this.next++, kind, mesh, at, stream, phase: rand(0, 6) };
    this.floats.push(float);
    return float;
  }
  build() {
    this.clear();
    const { g } = this, { outside, wing } = g.level;
    if (!g.scenarioId || g.demo || wing || !outside || g.place !== g.home) return;
    // El Basural es de donde sale; la Playa, a donde llega.
    this.streams = outside.streams?.map((s) => new Stream(s)) ?? [];
    for (const stream of this.streams) this.put(FLOATS[this.next % FLOATS.length], stream, rand(0.2, 0.7) * stream.length);
    if (!outside.sea) return;
    for (let i = 0; i < ashore(); i++) {
      const x = -30 + (i * 23.7) % 60, z = shoreAt(outside.sea, x) + 0.9 + (i % 3) * 0.7, spot = g.blocked(x, z, 0.3) ? g.nav?.nearestFree(x, z) : { x, z };
      if (spot) { const f = this.put(FLOATS[i % FLOATS.length], null, null); f.mesh.position.set(spot.x, 0.03, spot.z); f.mesh.rotation.y = i * 2.1; }
    }
  }
  update(dt: number) {
    if (!this.streams.length) return;
    this.time += dt;
    if ((this.wait -= dt) <= 0) {
      this.wait = rand(RIVER.every[0], RIVER.every[1]);
      if (this.floats.filter((f) => f.stream).length < RIVER.most) this.put(FLOATS[Math.floor(Math.random() * FLOATS.length)], this.streams[Math.floor(Math.random() * this.streams.length)], 0);
    }
    for (const f of [...this.floats]) {
      if (f.at === null || !f.stream) continue;
      f.at += RIVER.speed * dt;
      if (f.at >= f.stream.length - 0.2) { this.drop(f); wash(ashore() + 1); continue; }
      const p = f.stream.at(f.at), sway = Math.sin(this.time * 0.6 + f.phase) * p.width * 0.18;
      f.mesh.position.set(p.x + Math.cos(p.facing) * sway, 0.05 + Math.sin(this.time * 2 + f.phase) * 0.025, p.z - Math.sin(p.facing) * sway);
      f.mesh.rotation.set(0, p.facing + this.time * 0.25 + f.phase, Math.sin(this.time * 1.7 + f.phase) * 0.14);
    }
  }
  options() {
    const { x, z } = this.g.player, near = this.floats.map((f) => ({ f, d: Math.hypot(f.mesh.position.x - x, f.mesh.position.z - z) })).filter(({ d }) => d < RIVER.reach).sort((a, b) => a.d - b.d)[0]?.f;
    return near ? [{ id: `river-${near.id}`, label: `${near.at === null ? "Recoger" : "Pescar"} ${JUNK[near.kind].name}`, name: near.at === null ? "Recoger" : "Pescar", x: near.mesh.position.x, z: near.mesh.position.z, run: () => this.pick(near) }] : [];
  }
  private pick(f: Float) {
    if (!this.floats.includes(f)) return;
    const { g } = this, { x, z } = f.mesh.position, dry = f.at === null;
    this.drop(f);
    if (dry) wash(ashore() - 1); else audio.sfx("splash", 0.3);
    g.scenarioPoints += RIVER.points; g.score += RIVER.points;
    g.light.tollZone(-0.03, 1);
    audio.sfx("pickup", 0.6);
    const say = dry ? FOUND : SAVED;
    g.marks.emitPopup(`+${RIVER.points}`, x, 1.3, z, say[this.line++ % say.length], "score");
    g.saves.saveScenarioProgress();
  }
  private drop(f: Float) { this.floats.splice(this.floats.indexOf(f), 1); f.mesh.removeFromParent(); }
  clear() {
    for (const f of this.floats) f.mesh.removeFromParent();
    this.floats = []; this.streams = [];
    for (const shape of this.shapes.values()) shape.dispose();
    this.shapes.clear();
    this.wait = 3;
  }
}

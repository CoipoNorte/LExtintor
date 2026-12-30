import * as THREE from "three";
import type { Builder } from "../render/builder";
import { PAINTS, VEHICLES, vehicleGeometry, type VehicleKind } from "./vehicles";

/**
 * Tránsito: vehículos con carril, distancia de seguridad y paciencia. Ceden en
 * el paso de cebra, frenan si alguien cruza por donde no debe y, si ya no les
 * da tiempo, tocan la bocina: el susto lo pone quien juega.
 */
type P = { x: number; z: number };
export interface Zebra { x: number; z: number; /** Ancho del paso y largo de lado a lado de la calle. */ w: number; d: number }
export interface Route {
  id: string;
  points: ReadonlyArray<readonly [x: number, z: number]>;
  /** Peso al repartir vehículos, y cuáles pueden usarla. */
  share: number;
  kinds: readonly VehicleKind[];
  /** Paradas: dónde y cuántos segundos. */
  stops?: ReadonlyArray<{ x: number; z: number; time: readonly [number, number]; kind?: VehicleKind }>;
  /** Punto donde hay que esperar un hueco para incorporarse. */
  merge?: P;
  /** Solo en calma: con focos nadie entra a cargar. */
  calm?: boolean;
}
export interface TrafficPlan { routes: Route[]; zebras: Zebra[]; count: number; /** Franja de calzada: se sabe qué es cruzar mal. */ road: { z0: number; z1: number; /** Si no cruza el mapa entero, dónde acaba. */ x1?: number } }
export interface TrafficHost {
  builder: Builder; group: THREE.Group;
  player: P & { vx: number; vz: number };
  walkers: () => ReadonlyArray<P>;
  /** Sin focos ni oleada. */
  calm: () => boolean;
  /** ¿Puede llevarse ahora un susto? (no hablando, ni saltando, ni jugando). */
  ready: () => boolean;
  scare: (to: P, from: P) => void;
  thanks: () => void;
  honk: (near: number) => void;
  random?: () => number;
}
/** Lo que dice quien se lleva el susto, y quien cruza bien. */
export const SCARES = [
  "¡Uy, casi! Hay que tener más cuidado al cruzar: aquí no hay paso de cebra.",
  "¡El corazón me va a mil! Mirar a un lado, al otro y otra vez al primero. Siempre.",
  "¡Por poco! El paso de cebra está ahí mismo. Son cuatro pasos más y ningún susto.",
  "Quien conduce no siempre alcanza a frenar. Mejor cruzo por las rayas.",
] as const;
export const ZEBRA_THANKS = ["¡Gracias por parar! Aun así, cruzo mirando.", "Así da gusto: paso de cebra, contacto visual y a cruzar.", "Saludo con la pata a quien frena. La cortesía también es seguridad."] as const;
export const DRIVE = { gap: 1.1, brake: 7, ease: 3.2, gain: 2.4, zebra: 3.2, reach: 1.15, again: 3.5, patience: 3 } as const;

/** Recorrido suavizado con acceso por distancia. */
export class Track {
  readonly length: number;
  private curve: THREE.CurvePath<THREE.Vector3> | THREE.CatmullRomCurve3;
  constructor(readonly route: Route) {
    this.curve = new THREE.CatmullRomCurve3(route.points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
    this.curve.arcLengthDivisions = 400;
    this.length = this.curve.getLength();
  }
  at(s: number, out: THREE.Vector3) { return this.curve.getPointAt(Math.min(1, Math.max(0, s / this.length)), out); }
  way(s: number, out: THREE.Vector3) { return this.curve.getTangentAt(Math.min(1, Math.max(0, s / this.length)), out); }
  /** Distancia recorrida al pasar más cerca de un punto. */
  near(p: P): number {
    const v = new THREE.Vector3();
    let best = 0, gap = Infinity;
    for (let s = 0; s <= this.length; s += 0.25) { this.at(s, v); const d = Math.hypot(v.x - p.x, v.z - p.z); if (d < gap) { gap = d; best = s; } }
    return best;
  }
}
interface Stop { s: number; time: readonly [number, number]; done: boolean }
interface Vehicle {
  /** Media longitud. */
  half: number;
  kind: VehicleKind; track: Track; s: number; v: number; x: number; z: number; yaw: number;
  root: THREE.Group; body: THREE.Mesh; lights: THREE.Mesh; stops: Stop[]; merge: number; wait: number; stuck: number; honked: number; lean: number;
  zebras: Array<{ s: number; zebra: Zebra }>;
}

export class Traffic {
  readonly vehicles: Vehicle[] = [];
  private tracks: Track[];
  private material = new THREE.MeshLambertMaterial({ vertexColors: true });
  private red = new THREE.MeshBasicMaterial({ color: "#ff5a3c" });
  private lamp = new THREE.BoxGeometry(0.03, 0.12, 0.2);
  private shade = new THREE.MeshBasicMaterial({ color: "#1b1712", transparent: true, opacity: 0.26, depthWrite: false });
  private disc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  private nextIn = 0;
  private scared = 0;
  private thanked = 0;
  private random: () => number;
  private v = new THREE.Vector3();
  private w = new THREE.Vector3();
  /** Quien juega está dentro de un paso de cebra o a punto de pisarlo. */
  onZebra: Zebra | null = null;

  constructor(private host: TrafficHost, readonly plan: TrafficPlan) {
    this.random = host.random ?? Math.random;
    this.tracks = plan.routes.map((route) => new Track(route));
    // Al llegar, la calle ya está en marcha.
    for (let i = 0; i < plan.count - 1; i++) this.enter(true);
  }

  private crossing(p: P, pad = 0): Zebra | null {
    return this.plan.zebras.find((c) => Math.abs(p.x - c.x) < c.w / 2 + pad && Math.abs(p.z - c.z) < c.d / 2 + 0.75) ?? null;
  }

  private enter(scatter = false) {
    const open = this.tracks.filter((t) => !t.route.calm || this.host.calm() && !this.vehicles.some((o) => o.track === t && o.s < t.length * 0.86 && this.vehicles.filter((x) => x.track === t).length > 1));
    const total = open.reduce((sum, t) => sum + t.route.share, 0);
    let pick = this.random() * total;
    const track = open.find((t) => (pick -= t.route.share) <= 0) ?? open[0];
    if (!track) return;
    const kinds = track.route.kinds.filter((k) => k !== "micro" || !this.vehicles.some((o) => o.kind === "micro"));
    const kind = kinds[Math.floor(this.random() * kinds.length)] ?? "sedan";
    const { len } = VEHICLES[kind];
    const s = scatter ? len + this.random() * track.length * 0.8 : -len / 2;
    track.at(s, this.v);
    if (this.vehicles.some((o) => Math.hypot(o.x - this.v.x, o.z - this.v.z) < (len + VEHICLES[o.kind].len) / 2 + 2.5)) return;
    if (scatter && Math.hypot(this.host.player.x - this.v.x, this.host.player.z - this.v.z) < 7) return;
    const body = new THREE.Mesh(vehicleGeometry(this.host.builder, kind, PAINTS[Math.floor(this.random() * PAINTS.length)]), this.material);
    body.castShadow = !this.host.builder.mobile;
    const root = new THREE.Group();
    const shade = new THREE.Mesh(this.disc, this.shade);
    shade.scale.set(len * 1.02, 1, VEHICLES[kind].wide * 1.05); shade.position.y = 0.03; shade.renderOrder = 2;
    const lights = new THREE.Mesh(this.lamp, this.red);
    lights.scale.z = VEHICLES[kind].wide * 4.2; lights.position.set(-len / 2 - 0.012, kind === "micro" || kind === "truck" ? 0.72 : 0.6, 0); lights.visible = false;
    root.add(body, shade, lights);
    this.host.group.add(root);
    const stops = (track.route.stops ?? []).filter((p) => !p.kind || p.kind === kind).map((p) => ({ s: track.near(p) + len / 2, time: p.time, done: false }));
    const vehicle: Vehicle = {
      half: len / 2,
      kind, track, s, v: VEHICLES[kind].pace * 0.8, x: this.v.x, z: this.v.z, yaw: 0, root, body, lights, merge: track.route.merge ? track.near(track.route.merge) : -1, wait: 0, stuck: 0, honked: 0, lean: 0,
      stops: stops.map((p) => ({ ...p, done: p.s < s + len / 2 })),
      zebras: this.plan.zebras.map((zebra) => ({ s: track.near(zebra), zebra })).filter(({ s: at, zebra }) => { track.at(at, this.w); return Math.hypot(this.w.x - zebra.x, this.w.z - zebra.z) < zebra.d / 2; }),
    };
    this.vehicles.push(vehicle);
    this.settle(vehicle, 0);
  }

  private settle(o: Vehicle, dt: number) {
    const { len } = VEHICLES[o.kind];
    // Dos ejes: la zaga sigue al morro en las curvas.
    this.o2(o, len * 0.34, this.v); this.o2(o, -len * 0.34, this.w);
    o.x = (this.v.x + this.w.x) / 2; o.z = (this.v.z + this.w.z) / 2;
    o.yaw = Math.atan2(-(this.v.z - this.w.z), this.v.x - this.w.x);
    o.root.position.set(o.x, 0, o.z);
    o.root.rotation.y = o.yaw;
    // Entra y sale creciendo en el borde del mapa, donde nadie lo ve de cerca.
    o.root.scale.setScalar(Math.max(0.01, Math.min(1, (o.s + len / 2) / 1.6, (o.track.length + len / 2 - o.s) / 1.6)));
    if (dt) o.body.position.y = Math.abs(Math.sin(o.s * 2.6)) * 0.012 * Math.min(1, o.v / 3);
    o.body.rotation.z = o.lean;
  }
  /** Antes del principio y después del final, sigue recto. */
  private o2(o: Vehicle, off: number, out: THREE.Vector3) {
    const s = o.s + off, { length } = o.track;
    o.track.at(s, out);
    const extra = s < 0 ? s : s > length ? s - length : 0;
    if (extra) { const way = o.track.way(s, new THREE.Vector3()); out.addScaledVector(way, extra); }
  }

  /** Lo que hay delante, en metros desde el morro; negativo si ya se pasó. */
  private ahead(o: Vehicle, p: P, side: number): number | null {
    const { len } = VEHICLES[o.kind];
    const [c, s] = [Math.cos(o.yaw), -Math.sin(o.yaw)];
    const [dx, dz] = [p.x - o.x, p.z - o.z];
    const along = dx * c + dz * s, across = -dx * s + dz * c;
    return Math.abs(across) < side && along > -len / 2 && along < 12 ? along - len / 2 : null;
  }

  update(dt: number) {
    const { player } = this.host;
    this.scared = Math.max(0, this.scared - dt); this.thanked = Math.max(0, this.thanked - dt);
    this.onZebra = this.crossing(player);
    this.nextIn -= dt;
    if (this.nextIn <= 0) { this.nextIn = 1.4 + this.random() * 3; if (this.vehicles.length < this.plan.count) this.enter(); }
    const walkers = this.host.walkers();
    for (const o of this.vehicles) {
      const { len, wide, pace } = VEHICLES[o.kind];
      const nose = o.s + len / 2;
      // Velocidad de crucero, menor en curva.
      const bend = Math.abs(o.track.way(o.s + 2.4, this.v).clone().cross(o.track.way(o.s, this.w)).y);
      let limit = pace * (1 - Math.min(0.62, bend * 1.5)) * (o.track.route.calm && o.s > 6 && o.s < o.track.length - 8 ? 0.55 : 1);
      let room = Infinity;
      const hold = (gap: number) => { room = Math.min(room, gap); };
      let rushed = false;
      // El de delante, vaya o no por el mismo recorrido.
      for (const other of this.vehicles) {
        if (other === o) continue;
        const half = VEHICLES[other.kind].len / 2;
        const facing = Math.cos(other.yaw - o.yaw);
        if (facing < -0.5) continue;
        for (const k of [-1, -0.4, 0.4, 1]) {
          const gap = this.ahead(o, { x: other.x + Math.cos(other.yaw) * half * k, z: other.z - Math.sin(other.yaw) * half * k }, wide / 2 + 0.55);
          // Empate en un cruce: pasa primero quien lleva más camino hecho.
          if (gap !== null && gap > -0.4 && (facing > 0.6 || gap > 0.3 || other.s > o.s)) hold(gap - DRIVE.gap);
        }
      }
      // Paso de cebra: se llega despacio, y si hay alguien, se para antes de la raya.
      for (const { s, zebra } of o.zebras) {
        const line = s - zebra.w / 2 - 0.55 - nose;
        if (line < -0.6 || line > 9) continue;
        limit = Math.min(limit, DRIVE.zebra + Math.max(0, line - 1) * 0.5);
        const mine = this.onZebra === zebra;
        if (mine || walkers.some((p) => Math.abs(p.x - zebra.x) < zebra.w / 2 && Math.abs(p.z - zebra.z) < zebra.d / 2 + 0.2)) {
          hold(Math.max(0, line));
          if (mine && o.v < 0.4 && line < 2 && this.thanked <= 0) { this.thanked = 40; this.host.thanks(); }
        }
      }
      for (const stop of o.stops) {
        if (stop.done) continue;
        const gap = stop.s - nose;
        hold(Math.max(0, gap));
        if (gap < 0.12) { o.wait += dt; if (o.wait > stop.time[0] + (stop.time[1] - stop.time[0]) * ((o.track.length * 7.3 + len) % 1)) { stop.done = true; o.wait = 0; } }
      }
      // Incorporarse: hace falta un hueco en el carril.
      if (o.merge > 0 && nose < o.merge + 0.4) {
        this.v.copy(o.track.at(o.merge + 3, this.v));
        const [mx, mz] = [this.v.x, this.v.z];
        if (this.vehicles.some((other) => other !== o && other.track !== o.track && Math.abs(other.z - mz) < 1.3 && Math.abs(other.x - mx) < 8.5 + VEHICLES[other.kind].len / 2)) hold(Math.max(0, o.merge - nose));
      }
      // Personas en medio.
      for (const p of walkers) { const gap = this.ahead(o, p, wide / 2 + 0.42); if (gap !== null && gap > -0.2 && gap < 6 && o.stuck < DRIVE.patience) hold(gap - 0.7); }
      const near = this.ahead(o, player, wide / 2 + 0.4);
      if (near !== null && near > -0.3) {
        const stopping = o.v * o.v / (2 * DRIVE.brake) + 0.5;
        hold(near - 0.8);
        if (!this.onZebra && o.v > 1.2 && near < Math.max(DRIVE.reach, stopping) && this.scared <= 0 && this.host.ready()) { rushed = true; this.startle(o); }
      }
      // Frenada suave si hay sitio y fuerte si no.
      const target = room === Infinity ? limit : Math.min(limit, Math.sqrt(Math.max(0, room) * 2 * DRIVE.ease));
      const before = o.v;
      o.v = target > o.v ? Math.min(target, o.v + DRIVE.gain * dt) : Math.max(target, o.v - (room < 1.4 || rushed ? DRIVE.brake * 1.6 : DRIVE.brake) * dt);
      if (room <= 0.02) o.v = Math.max(0, o.v - DRIVE.brake * 2 * dt);
      const push = dt ? (o.v - before) / dt : 0;
      o.lean += (THREE.MathUtils.clamp(push * 0.0055, -0.045, 0.03) - o.lean) * Math.min(1, dt * 8);
      o.lights.visible = push < -0.8 || o.v < 0.15;
      o.stuck = o.v < 0.1 && near !== null || o.v < 0.1 && room < 0.4 && !o.wait ? o.stuck + dt : Math.max(0, o.stuck - dt * 0.4);
      o.honked -= dt;
      // Quien se planta en mitad de la calle oye la bocina.
      if (near !== null && near < 2.4 && o.v < 0.3 && !this.onZebra && o.stuck > 1.6 && o.honked <= 0) { o.honked = 5; this.host.honk(0.7); }
      o.s += o.v * dt;
      this.settle(o, dt);
    }
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const o = this.vehicles[i];
      if (o.s < o.track.length + VEHICLES[o.kind].len / 2) continue;
      o.root.removeFromParent();
      this.vehicles.splice(i, 1);
    }
    this.block(player);
  }

  /** Salto atrás: a la acera de donde venía, o a la línea central si estaba en el carril de más allá. */
  private startle(o: Vehicle) {
    const { player } = this.host;
    this.scared = DRIVE.again; o.honked = 4;
    this.host.honk(1);
    const [c, s] = [Math.cos(o.yaw), -Math.sin(o.yaw)];
    const across = -(player.x - o.x) * s + (player.z - o.z) * c;
    // Se vuelve por donde se venía; quieto, por el lado más corto.
    const moving = -player.vx * s + player.vz * c;
    const side = Math.abs(moving) > 0.5 ? -Math.sign(moving) : Math.sign(across) || 1;
    const jump = VEHICLES[o.kind].wide / 2 + 0.62 - across * side;
    this.host.scare({ x: player.x - s * side * jump + c * 0.25, z: player.z + c * side * jump + s * 0.25 }, { x: o.x + c * 1.4, z: o.z + s * 1.4 });
  }

  /** Nadie atraviesa la chapa: se empuja a quien juega fuera del vehículo. */
  private block(p: P) {
    for (const o of this.vehicles) {
      const { len, wide } = VEHICLES[o.kind];
      const [c, s] = [Math.cos(o.yaw), -Math.sin(o.yaw)];
      const [dx, dz] = [p.x - o.x, p.z - o.z];
      const along = dx * c + dz * s, across = -dx * s + dz * c;
      const [ox, oz] = [len / 2 + 0.28 - Math.abs(along), wide / 2 + 0.28 - Math.abs(across)];
      if (ox <= 0 || oz <= 0) continue;
      const [a, k] = ox < oz ? [Math.sign(along) * ox, 0] : [0, (Math.sign(across) || 1) * oz];
      p.x += a * c - k * s; p.z += a * s + k * c;
    }
  }

  dispose() {
    for (const o of this.vehicles) o.root.removeFromParent();
    this.vehicles.length = 0;
    for (const item of [this.material, this.red, this.lamp, this.shade, this.disc]) item.dispose();
  }
}

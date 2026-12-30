import * as THREE from "three";
import type { Builder } from "../render/builder";
import { buildFurniture } from "../furniture/furniture";
import type { LevelDef } from "../world/levelTypes";

/** Pelotas del campamento: se patean al pasar, botan, ruedan y rebotan. */
const RADIUS = 0.2;
interface Ball { mesh: THREE.Group; x: number; y: number; z: number; vx: number; vy: number; vz: number; rest: number }
interface Kicker { x: number; z: number; vx: number; vz: number }

export interface BallHost {
  level: LevelDef;
  world: THREE.Group;
  builder: Builder;
  blocked: (x: number, z: number, r: number) => boolean;
  /** Altura del suelo: los puentes y los troncos también cuentan. */
  ground: (x: number, z: number) => number;
  sound: (volume: number) => void;
}

export class Balls {
  readonly list: Ball[];
  private axis = new THREE.Vector3();
  private turn = new THREE.Quaternion();

  constructor(private host: BallHost) {
    this.list = host.level.furniture.filter((f) => f.kind === "ball").map((f) => {
      const mesh = new THREE.Group();
      buildFurniture(host.builder, mesh, { ...f, x: 0, z: 0, rot: 0, elevation: -RADIUS }, host.level.seed);
      mesh.position.set(f.x, RADIUS, f.z);
      host.world.add(mesh);
      return { mesh, x: f.x, y: 0, z: f.z, vx: 0, vy: 0, vz: 0, rest: 0 };
    });
  }

  update(dt: number, kickers: Kicker[]) {
    const { host } = this;
    for (const ball of this.list) {
      ball.rest = Math.max(0, ball.rest - dt);
      for (const who of kickers) {
        const dx = ball.x - who.x;
        const dz = ball.z - who.z;
        const gap = Math.hypot(dx, dz) || 0.01;
        const pace = Math.hypot(who.vx, who.vz);
        // Solo cuenta si se va hacia la pelota y está a la altura del pie.
        if (ball.rest > 0 || gap > 0.5 || pace < 0.6 || ball.y > 0.6 || (who.vx * dx + who.vz * dz) / (gap * pace) < 0.1) continue;
        const force = 3.4 + pace * 0.9;
        const nx = (who.vx / pace) * 0.7 + (dx / gap) * 0.45;
        const nz = (who.vz / pace) * 0.7 + (dz / gap) * 0.45;
        ball.vx = nx * force;
        ball.vz = nz * force;
        ball.vy = 1.5 + pace * 0.55;
        ball.rest = 0.28;
        host.sound(0.9);
      }
      const speed = Math.hypot(ball.vx, ball.vz);
      if (speed < 0.02 && ball.y === 0 && ball.vy === 0) continue;
      const nx = ball.x + ball.vx * dt;
      if (this.wall(nx, ball.z, ball.y)) { ball.vx *= -0.6; if (speed > 1) host.sound(0.3); } else ball.x = nx;
      const nz = ball.z + ball.vz * dt;
      if (this.wall(ball.x, nz, ball.y)) { ball.vz *= -0.6; if (speed > 1) host.sound(0.3); } else ball.z = nz;
      const floor = host.ground(ball.x, ball.z);
      ball.vy -= 11 * dt;
      ball.y += ball.vy * dt;
      if (ball.y <= floor) {
        ball.y = floor;
        if (ball.vy < -1.1) { host.sound(Math.min(0.4, -ball.vy * 0.08)); ball.vy *= -0.55; } else ball.vy = 0;
        const drag = Math.exp(-1.5 * dt);
        ball.vx *= drag;
        ball.vz *= drag;
        if (speed < 0.08) ball.vx = ball.vz = 0;
      }
      if (speed > 0.01) this.turn.setFromAxisAngle(this.axis.set(ball.vz / speed, 0, -ball.vx / speed), (speed * dt) / RADIUS);
      ball.mesh.quaternion.premultiply(this.turn);
      ball.mesh.position.set(ball.x, ball.y + RADIUS, ball.z);
      this.turn.identity();
    }
  }

  private wall(x: number, z: number, y: number) {
    const { width, depth } = this.host.level;
    return Math.abs(x) > width / 2 - 0.5 || Math.abs(z) > depth / 2 - 0.5 || y < 0.8 && this.host.blocked(x, z, RADIUS * 0.8);
  }
}

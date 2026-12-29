import * as THREE from "three";
import { City, type Sight } from "../world/city";
import { Arcade, clamp, type ArcadeHost } from "./stage";

/** Los cuatro lados del Edificio X. `subject` = piso × 4 + lado; en la azotea, +1000. */
export const SIDES = [{ name: "Norte", yaw: 0 }, { name: "Este", yaw: -Math.PI / 2 }, { name: "Sur", yaw: Math.PI }, { name: "Oeste", yaw: Math.PI / 2 }] as const;
export const ROOF = 1000;
export const heightOf = (floor: number) => 5 + floor * 1.35;
const LIMIT = { yaw: 0.95, up: 0.42, down: -0.72, zoom: 2.6 } as const;
/** Lo ya mirado en esta partida, desde cualquier ventana. */
const seen = new Set<string>();
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Asomarse a la ventana: sin reloj ni puntos, solo mirar. */
export class WindowView extends Arcade {
  readonly id = "vista" as const;
  private city: City;
  private yaw = 0;
  private pitch = 0;
  /** Inclinación de partida. */
  private tilt = 0;
  private zoom = 0;
  private near = false;
  private focus: Sight | null = null;
  private stay = 0;
  private readonly roof: boolean;
  private readonly floor: number;
  private readonly side: number;

  constructor(host: ArcadeHost) {
    super(host, "#d8e6e6", [130, 330]);
    this.frame = { v: 50, h: 58 };
    const code = host.subject ?? 40;
    this.roof = code >= ROOF;
    this.floor = this.roof ? 31 : Math.floor(code / 4);
    this.side = code % 4;
    this.camera.near = 0.06; this.camera.far = 620;
    const { builder: b } = host;
    this.city = this.keep(new City(host.mobile));
    this.scene.add(this.city.group);
    const base = heightOf(this.floor);
    const stand = this.bake((g) => {
      if (this.roof) {
        // Pretil de la azotea, macetas y una antena.
        b.box(g, 0, -1.9, 0, 9, 0.3, 9, "#b9b2a4");
        for (const [x, z, w, d] of [[0, -3.4, 7.1, 0.3], [0, 3.4, 7.1, 0.3], [-3.4, 0, 0.3, 7.1], [3.4, 0, 0.3, 7.1]] as const) { b.soft(g, x, -1.25, z, w, 1.1, d, "#d9cdb8", 0.06); b.soft(g, x, -0.68, z, w + 0.14, 0.12, d + 0.14, "#efe6d2", 0.04); }
        for (const [x, z] of [[-2.7, -2.7], [2.7, -2.7], [2.7, 2.7], [-2.7, 2.7]]) { b.taper(g, x, -1.4, z, 0.3, 0.38, 0.6, "#c9704a"); for (let i = 0; i < 8; i++) b.sphere(g, x + Math.cos(i * 0.8) * 0.24, -0.96 + (i % 3) * 0.12, z + Math.sin(i * 0.8) * 0.24, 0.26, i % 3 ? "#6d9a4e" : "#f2a6b8"); }
        return;
      }
      // Marco de madera, alféizar, cortinas y una taza que se enfría.
      const wall = "#efe3cd", wood = "#a8754c";
      for (const s of [-1, 1]) { b.box(g, s * 2.5, 0, -1.02, 2, 5, 0.1, wall); b.soft(g, s * 1.52, 0.12, -1.02, 0.11, 2.2, 0.2, wood, 0.03); for (let i = 0; i < 5; i++) b.taper(g, s * (1.42 + i * 0.09), 0.16, -0.84, 0.062, 0.05, 2.15, i % 2 ? "#e9b48f" : "#f3cba8", 8); b.soft(g, s * 1.6, -0.35, -0.8, 0.5, 0.07, 0.16, "#c9704a", 0.03); }
      b.box(g, 0, 2.2, -1.02, 7, 2, 0.1, wall); b.box(g, 0, -1.95, -1.02, 7, 2, 0.1, wall);
      b.soft(g, 0, 1.2, -1.02, 3.1, 0.12, 0.2, wood, 0.03); b.soft(g, 0, -0.93, -0.94, 3.4, 0.09, 0.44, "#c08a58", 0.03); b.cylinder(g, 0, 1.28, -0.82, 0.025, 3.7, "#7a5236").rotation.z = Math.PI / 2;
      b.taper(g, 0.92, -0.78, -0.9, 0.09, 0.12, 0.2, "#d9825a"); for (let i = 0; i < 7; i++) { const leaf = b.taper(g, 0.92 + Math.cos(i * 0.9) * 0.05, -0.6, -0.9 + Math.sin(i * 0.9) * 0.05, 0.035, 0.004, 0.24, i % 2 ? "#6d9a4e" : "#86b05e", 6); leaf.rotation.set(Math.sin(i * 0.9) * 0.5, 0, -Math.cos(i * 0.9) * 0.5); }
      b.taper(g, -0.86, -0.81, -0.88, 0.055, 0.07, 0.15, "#f6efe0"); b.cylinder(g, -0.86, -0.742, -0.88, 0.062, 0.01, "#6b4226"); b.hoop(g, -0.77, -0.81, -0.88, 0.04, 0.012, "#f6efe0");
    });
    const yaw = this.roof ? 0 : SIDES[this.side].yaw;
    // La ventana, a un paso: se ve el marco sin que estorbe.
    const step = this.roof ? 0 : 1.12;
    stand.position.set(-Math.sin(yaw) * step, base, -Math.cos(yaw) * step); stand.rotation.y = yaw;
    this.yaw = SIDES[this.side].yaw;
    // Cuanto más alto, más hay que mirar hacia abajo.
    this.pitch = this.tilt = -0.08 - this.floor * 0.007;
    this.hint = this.roof ? "Arrastra para mirar alrededor. Toca para usar el catalejo." : "Arrastra para mirar. Toca para acercar la vista.";
  }

  private get base() { return heightOf(this.floor); }
  /** Un toque, sin arrastrar, acerca o aleja. */
  tap() { this.near = !this.near; this.host.sfx("click", 0.4); }
  hud() { return { ...super.hud(), leave: "Apartarse" }; }
  protected action() { return this.near ? "Alejar" : "Acercar"; }
  private travel = 0;

  protected play(dt: number) {
    const { input } = this;
    const pace = 1 - this.zoom * 0.62;
    this.yaw += (-input.drag.x * 0.95 - (input.move.x + input.look.x) * dt * 0.9) * pace;
    this.pitch = clamp(this.pitch + (-input.drag.y * 0.95 + (input.move.y - input.look.y) * dt * 0.7) * pace, LIMIT.down, LIMIT.up);
    if (!this.roof) this.yaw = SIDES[this.side].yaw + clamp(turn(this.yaw - SIDES[this.side].yaw), -LIMIT.yaw, LIMIT.yaw);
    if (input.pressed) this.travel = 0;
    this.travel += Math.hypot(input.drag.x, input.drag.y);
    if (input.released && this.travel < 0.02) this.tap();
    this.zoom += ((this.near ? 1 : 0) - this.zoom) * (1 - Math.exp(-7 * dt));
    this.camera.zoom = 1 + this.zoom * (LIMIT.zoom - 1);
    this.camera.updateProjectionMatrix();
    // La cabeza se inclina un poco hacia donde mira.
    const lean = this.roof ? 0 : turn(this.yaw - SIDES[this.side].yaw);
    const [c, s] = [Math.cos(SIDES[this.side].yaw), Math.sin(SIDES[this.side].yaw)];
    // Al mirar hacia abajo se asoma por encima del alféizar.
    const out = Math.max(this.zoom * 0.4, THREE.MathUtils.smoothstep(this.tilt - this.pitch, -0.02, 0.3) * 0.98, this.floor > 14 ? 0.62 : 0);
    const [lx, lz] = [-lean * 0.34 * (1 - out), -0.12 - out * 2.35];
    if (this.roof) { const r = 2.1 + out * 1.6; this.camera.position.set(-Math.sin(this.yaw) * r, this.base + Math.sin(this.time * 1.3) * 0.006, -Math.cos(this.yaw) * r); }
    else this.camera.position.set(lx * c + lz * s, this.base + Math.sin(this.time * 1.3) * 0.006, -lx * s + lz * c);
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
    this.city.update(this.time, dt);
    this.look(dt);
    if (this.time > 9) this.hint = null;
  }

  /** Qué queda en el centro de la vista. */
  private look(dt: number) {
    let best: Sight | null = null, gap = 0.17 - this.zoom * 0.07;
    for (const s of this.city.sights) {
      const d = s.at.clone().sub(this.camera.position);
      const off = Math.hypot(turn(Math.atan2(-d.x, -d.z) - this.yaw), (Math.atan2(d.y, Math.hypot(d.x, d.z)) - this.pitch) * 0.6);
      if (off < gap) { gap = off; best = s; }
    }
    if (best !== this.focus) { this.focus = best; this.stay = 0; return; }
    if (!best) return;
    const before = this.stay;
    this.stay += dt;
    if (before < 0.45 && this.stay >= 0.45) {
      this.note(best.name, true, 2.2);
      if (seen.has(best.id)) return;
      seen.add(best.id);
      this.host.sfx("pickup", 0.4);
      this.tell(this.host.heroName, best.line);
    }
  }
  protected stats() {
    const way = SIDES[((Math.round(-this.yaw / (Math.PI / 2)) % 4) + 4) % 4].name;
    return [{ label: this.roof ? "Azotea" : "Piso", value: this.roof ? "X" : `${this.floor}` }, { label: "Miras al", value: way }, { label: "Lugares", value: `${seen.size}/${this.city.sights.length}` }];
  }
}

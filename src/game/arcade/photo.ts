import * as THREE from "three";
import { BIRD_KINDS, PHOTO_SCENE } from "../fieldLines";
import { birdOf, type buildBird } from "./critters";
import { Arcade, clamp, pick, PETALS, plantTree, rand, type ArcadeHost } from "./stage";

/** Foto de un ave: hay que centrarla en el visor y disparar cuando se posa. */
export const LENS = { /** Desvío máximo del centro, en radianes. */ reach: 0.085, yaw: 0.62, up: 0.34, down: -0.2 };
export const inFrame = (yaw: number, pitch: number, bird: { yaw: number; pitch: number }) => Math.hypot(yaw - bird.yaw, pitch - bird.pitch) < LENS.reach;
const PERCHES: Array<[number, number, number]> = [[-3.1, 2.9, -8], [-1.1, 1.35, -7], [1, 3.3, -8.4], [2.9, 2, -7.4], [0.1, 0.75, -6.2], [3.9, 3.6, -9]];

export class BirdPhoto extends Arcade {
  readonly id = "photo" as const;
  private bird: ReturnType<typeof buildBird>;
  private readonly species;
  private yaw = 0.3;
  private pitch = 0;
  private at = 1;
  private to = 1;
  private hop = 1;
  private rest = 2.4;
  private glare = 0;
  private shots = 0;
  private travel = 0;
  private queued = false;
  private white: THREE.MeshBasicMaterial;

  constructor(host: ArcadeHost) {
    super(host, "#cfe3d2", [11, 30]);
    this.frame = { v: 30, h: 27 };
    this.species = BIRD_KINDS[host.subject ?? 0];
    const { builder: b } = host;
    this.bake((g) => {
      b.box(g, 0, -0.5, -8, 50, 1, 40, "#9dbb66");
      for (let i = 0; i < 20; i++) plantTree(b, g, -15 + i * 1.6, 0, -13 - (i % 4) * 1.7, 1.5 + (i % 5) * 0.25, i);
      for (const [x, y, z] of PERCHES) {
        const low = y < 1;
        if (low) { b.cylinder(g, x, y / 2, z, 0.34, y, "#8a6240"); b.cylinder(g, x, y, z, 0.31, 0.03, "#dcb580"); continue; }
        // Cada rama sale de su propio tronco.
        const side = x < 0 ? -1 : 1;
        b.taper(g, x + side * 1.15, 3, z - 0.35, 0.22, 0.14, 6, "#7a5638", 9);
        const branch = b.taper(g, x + side * 0.3, y - 0.07, z - 0.1, 0.075, 0.035, 1.9, "#8a6240", 7); branch.rotation.z = side * (Math.PI / 2 - 0.1);
        for (let k = 0; k < 4; k++) b.sphere(g, x + side * (1.1 + Math.cos(k * 1.6) * 0.6), 5.7 + (k % 2) * 0.4, z - 0.7, 0.95, k % 2 ? "#7fa857" : "#6f9a4c", 0.86);
        b.sphere(g, x - side * 0.62, y + 0.1, z - 0.1, 0.13, "#8bb060", 0.6);
      }
      for (let i = 0; i < 40; i++) { const x = rand(-7, 7); const z = rand(-10, -4.6); const h = rand(0.2, 0.5); b.cylinder(g, x, h / 2, z, 0.015, h, "#5f8f3f"); b.sphere(g, x, h, z, 0.07, PETALS[i % 6], 0.6); }
    });
    this.bird = birdOf(b, this.species);
    this.bird.root.scale.setScalar(this.big);
    this.scene.add(this.bird.root, this.camera);
    // Esquinas del visor, pegadas a la cámara.
    const line = this.keep(new THREE.MeshBasicMaterial({ color: "#fffdf4", depthTest: false, transparent: true, opacity: 0.92 }));
    const bar = this.keep(new THREE.PlaneGeometry(1, 1));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const [w, h] of [[0.045, 0.006], [0.006, 0.045]]) {
      const m = new THREE.Mesh(bar, line); m.scale.set(w, h, 1); m.renderOrder = 20;
      m.position.set(sx * (0.15 - (w > h ? w / 2 : 0)), sy * (0.11 - (h > w ? h / 2 : 0)), -1); this.camera.add(m);
    }
    this.white = this.keep(new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthTest: false }));
    const veil = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(6, 6)), this.white); veil.position.z = -1; veil.renderOrder = 21; this.camera.add(veil);
    this.hint = "Arrastra para encuadrar. Toca para hacer la foto.";
    this.say(pick(PHOTO_SCENE), true);
  }

  /** Tamaño en la foto: las grandes no se comen el encuadre y las chicas se ven bien. */
  private get big() { return 1.25 + this.species.size * 0.3 - ((this.species.form?.neck ?? 0) + (this.species.form?.legs ?? 0)) * 0.3; }
  private get gaze() {
    const p = this.bird.root.position;
    const dx = p.x - this.camera.position.x;
    const dz = this.camera.position.z - p.z;
    return { yaw: Math.atan2(-dx, dz), pitch: Math.atan2(p.y + 0.05 + (this.species.form?.neck ?? 0) * 0.5 * this.big - this.camera.position.y, Math.hypot(dx, dz)) };
  }
  get settled() { return this.hop >= 1; }
  /** Botón: disparar; con la foto hecha, no hay otra partida. */
  tap() { if (!this.over) this.queued = true; }
  hud() { const hud = super.hud(); return this.over ? { ...hud, action: null, leave: "Guardar la foto" } : hud; }
  protected action() { return "Hacer la foto"; }
  protected aim() { return this.glare > 0 ? null : { x: 0.5, y: 0.5 }; }

  protected play(dt: number) {
    const { input } = this;
    this.camera.position.set(Math.sin(this.time * 0.8) * 0.02, 1.45 + Math.sin(this.time * 1.4) * 0.012, 0);
    if (!this.over) {
      this.yaw = clamp(this.yaw + input.drag.x * 0.5 - input.move.x * dt * 0.42, -LENS.yaw, LENS.yaw);
      this.pitch = clamp(this.pitch + input.drag.y * 0.5 + input.move.y * dt * 0.34, LENS.down, LENS.up);
      if (input.pressed) this.travel = 0;
      this.travel += Math.hypot(input.drag.x, input.drag.y);
      if (input.released && this.travel < 0.025 || this.queued) this.shoot();
    }
    this.queued = false;
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
    this.moveBird(dt);
    this.glare = Math.max(0, this.glare - dt * 2.6);
    this.white.opacity = this.glare * 0.9;
  }

  private moveBird(dt: number) {
    const { root, flap } = this.bird;
    if (this.hop < 1) this.hop = Math.min(1, this.hop + dt / 0.75);
    else if (!this.over && (this.rest -= dt) <= 0) {
      this.at = this.to;
      while (this.to === this.at) this.to = Math.floor(Math.random() * PERCHES.length);
      this.hop = 0;
      this.rest = rand(2.1, 3.6);
      this.host.nature("flutter", 0.4);
    }
    const [a, b] = [PERCHES[this.at], PERCHES[this.to]];
    const k = this.hop * this.hop * (3 - 2 * this.hop);
    const flying = this.hop < 1;
    root.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * 0.5 + this.bird.stand * this.big + (flying ? 0 : Math.abs(Math.sin(this.time * 2.2)) * 0.02), a[2] + (b[2] - a[2]) * k);
    // Mira hacia +x: posada, tres cuartos hacia la cámara.
    root.rotation.set(0, flying ? (b[0] > a[0] ? 0 : Math.PI) : -1 + Math.sin(this.time * 0.9) * 0.35, 0);
    flap(flying ? Math.sin(this.time * 34) * 0.95 : 0.12);
    if (!flying && Math.random() < dt * 0.25) this.host.nature("chirp", 0.35);
  }

  private shoot() {
    if (this.glare > 0.3) return;
    this.glare = 1;
    this.shots++;
    this.host.sfx("click", 0.9);
    this.host.buzz(14);
    if (!inFrame(this.yaw, this.pitch, this.gaze)) { this.note(pick(["Una rama preciosa.", "Un cielo muy bien enfocado.", "Casi: solo salió la cola."]), false, 1.4); return; }
    if (!this.settled) { this.note("Salió movida. Espera a que se pose.", false, 1.5); return; }
    this.hint = null;
    this.host.reward?.("photo", 1);
    this.finish(`${this.species.name}. ¡Foto para el álbum!`, true);
    this.say(this.species.fact, true);
    this.burst(this.bird.root.position.x, this.bird.root.position.y, this.bird.root.position.z, PETALS, 14, 1.3, 0.05, 2);
  }
  protected stats() { return [{ label: "Ave", value: this.species.name }, { label: "Disparos", value: String(this.shots) }]; }
}

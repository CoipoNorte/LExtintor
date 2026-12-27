import * as THREE from "three";

/** Medio campo del visor sin acercar, en radianes. */
const FIELD = 0.44;
export const ZOOM = { min: 1, max: 5 };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** La Polaroid de la mochila: mira desde los ojos de quien juega o, dada la vuelta, le hace un retrato. */
export class SnapCam {
  readonly eye = new THREE.PerspectiveCamera(50, 1, 0.08, 190);
  yaw: number;
  pitch = 0.04;
  zoom = 1;
  selfie = false;
  /** Lado del visor respecto al alto de la pantalla. */
  frame = 0.8;
  constructor(facing: number) { this.yaw = facing; }

  /** Arrastre en alturas de pantalla: la escena sigue al dedo. */
  look(dx: number, dy: number) {
    const k = (FIELD * 2) / this.frame / this.zoom;
    this.yaw += dx * k * (this.selfie ? -1.6 : 1);
    this.pitch = clamp(this.pitch + dy * k, this.selfie ? -0.2 : -1.1, this.selfie ? 0.9 : 1.2);
  }
  /** «Derecha» y «adelante» de la palanca, según a dónde apunta la cámara. */
  axes(right: THREE.Vector3, ahead: THREE.Vector3) {
    const way = this.selfie ? -1 : 1;
    ahead.set(Math.sin(this.yaw) * way, 0, Math.cos(this.yaw) * way);
    right.set(-ahead.z, 0, ahead.x);
  }
  zoomBy(factor: number) { this.zoom = clamp(this.zoom * factor, ZOOM.min, this.selfie ? 2 : ZOOM.max); }
  flip() { this.selfie = !this.selfie; this.zoom = 1; this.pitch = this.selfie ? 0.12 : 0.04; }

  place(player: { x: number; z: number }, height: number, solid: ((x: number, z: number) => boolean) | null) {
    const { eye, yaw, pitch } = this;
    eye.fov = (Math.atan(Math.tan(FIELD) / this.zoom / this.frame) * 360) / Math.PI;
    const [fx, fz, flat] = [Math.sin(yaw), Math.cos(yaw), Math.cos(pitch)];
    if (this.selfie) {
      // Da la vuelta alrededor del personaje, sin atravesar paredes.
      let far = 2.5;
      if (solid) for (let d = 0.5; d <= 2.5; d += 0.2) if (solid(player.x + fx * d, player.z + fz * d)) { far = Math.max(0.8, d - 0.3); break; }
      eye.position.set(player.x + fx * far * flat, height + 0.72 + Math.sin(pitch) * far, player.z + fz * far * flat);
      eye.lookAt(player.x, height + 0.66, player.z);
    } else {
      eye.position.set(player.x, height + 0.92, player.z);
      eye.lookAt(player.x + fx * flat, height + 0.92 + Math.sin(pitch), player.z + fz * flat);
    }
    eye.updateMatrixWorld();
  }
  /** Qué queda más al centro de la foto: sirve para ponerle nombre. */
  subject(things: ReadonlyArray<{ name: string; x: number; y: number; z: number }>): string | null {
    const v = new THREE.Vector3();
    let [best, score] = [null as string | null, 0.75];
    this.eye.updateProjectionMatrix();
    for (const { name, x, y, z } of things) {
      const far = v.set(x, y, z).distanceTo(this.eye.position);
      if (far > 7 + this.zoom * 5) continue;
      v.project(this.eye);
      const off = v.z < 1 ? Math.hypot(v.x * this.eye.aspect, v.y) / this.frame : 9;
      if (off < score) [best, score] = [name, off];
    }
    return best;
  }
}

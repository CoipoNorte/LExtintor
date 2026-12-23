import * as THREE from "three";

/** Desde dónde se ve la partida. La isométrica es la principal; las demás van en perspectiva. */
export type ViewMode = "iso" | "left" | "right" | "first" | "third";
export const VIEWS: Array<{ id: ViewMode; label: string }> = [
  { id: "iso", label: "Isométrica" }, { id: "left", label: "Hombro izquierdo" }, { id: "right", label: "Hombro derecho" },
  { id: "first", label: "1.ª persona" }, { id: "third", label: "3.ª persona" },
];
const VIEW_KEY = "raton-bombero:view:v1";
export function loadView(): ViewMode {
  try { return VIEWS.find((v) => v.id === localStorage.getItem(VIEW_KEY))?.id ?? "iso"; } catch { return "iso"; }
}
export function saveView(view: ViewMode) {
  try { localStorage.setItem(VIEW_KEY, view); } catch { /* sin almacenamiento */ }
}

/** Distancia por detrás, altura del punto de mira, desvío a la derecha e inclinación de partida. */
const RIGS: Record<Exclude<ViewMode, "iso">, { back: number; up: number; side: number; pitch: number; fov: number }> = {
  left: { back: 2.7, up: 1.35, side: -0.85, pitch: 0.16, fov: 58 },
  right: { back: 2.7, up: 1.35, side: 0.85, pitch: 0.16, fov: 58 },
  first: { back: 0, up: 1.02, side: 0, pitch: 0.06, fov: 68 },
  third: { back: 4.4, up: 1.15, side: 0, pitch: 0.36, fov: 55 },
};
/** Giro al andar de lado, en radianes por segundo. */
const TURN = 1.7;

/** Un cartel a menos de un metro y medio de la cámara se desvanece. */
export const signAlpha = (distance: number) => Math.max(0, Math.min(1, (distance - 0.9) / 0.6));

export class ViewCam {
  readonly eye = new THREE.PerspectiveCamera(58, 1, 0.06, 190);
  mode: ViewMode = "iso";
  yaw = 0;
  pitch = 0;
  private y = 0;

  /** Se coloca detrás del personaje. */
  reset(facing: number) {
    this.yaw = facing;
    this.pitch = this.mode === "iso" ? 0 : RIGS[this.mode].pitch;
  }
  /** Derecha y abajo, en radianes. */
  look(right: number, down: number) {
    this.yaw -= right;
    this.pitch = Math.max(-0.75, Math.min(this.mode === "first" ? 0.95 : 1.15, this.pitch + down));
  }
  /** Andar hacia un lado también gira la vista: se puede jugar solo con el joystick. */
  steer(x: number, dt: number) { if (Math.abs(x) > 0.05) this.yaw -= x * TURN * dt; }
  /** En primera persona y sobre el hombro, el personaje mira donde mira la cámara. */
  get aims() { return this.mode === "first" || this.mode === "left" || this.mode === "right"; }

  axes(right: THREE.Vector3, ahead: THREE.Vector3) {
    ahead.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    right.set(-ahead.z, 0, ahead.x);
  }
  place(player: { x: number; z: number }, height: number, zoom: number, dt: number) {
    if (this.mode === "iso") return;
    const rig = RIGS[this.mode];
    this.y += (height - this.y) * (dt ? Math.min(1, dt * 12) : 1);
    const [fx, fz] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    const back = rig.back * zoom;
    const flat = Math.cos(this.pitch);
    const { eye } = this;
    if (eye.fov !== rig.fov) { eye.fov = rig.fov; eye.updateProjectionMatrix(); }
    eye.position.set(
      player.x - fz * rig.side - fx * back * flat,
      Math.max(0.2, this.y + rig.up + Math.sin(this.pitch) * back),
      player.z + fx * rig.side - fz * back * flat,
    );
    eye.lookAt(eye.position.x + fx * flat, eye.position.y - Math.sin(this.pitch), eye.position.z + fz * flat);
    eye.updateMatrixWorld();
  }
}

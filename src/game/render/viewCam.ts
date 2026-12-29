import * as THREE from "three";

/** Desde dónde se ve la partida. La isométrica es la principal; las demás van en perspectiva. */
export type ViewMode = "iso" | "left" | "right" | "first" | "third" | "andes";
export const VIEWS: Array<{ id: ViewMode; label: string }> = [
  { id: "iso", label: "Isométrica" }, { id: "left", label: "Hombro izquierdo" }, { id: "right", label: "Hombro derecho" },
  { id: "first", label: "1.ª persona" }, { id: "third", label: "3.ª persona" }, { id: "andes", label: "A la cordillera" },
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
  left: { back: 3.1, up: 1.3, side: -0.6, pitch: 0.18, fov: 58 },
  right: { back: 3.1, up: 1.3, side: 0.6, pitch: 0.18, fov: 58 },
  first: { back: 0, up: 0.92, side: 0, pitch: 0.06, fov: 68 },
  third: { back: 4.4, up: 1.15, side: 0, pitch: 0.36, fov: 55 },
  andes: { back: 7.2, up: 1.15, side: 0, pitch: 0.24, fov: 50 },
};
/** Medio cuerpo con el extintor, y el aire que se deja hasta el borde. */
const BODY = 0.46;
/** Desvío que deja al personaje entero en pantalla: en un teléfono de pie cabe mucho menos. */
export function shoulderShift(side: number, back: number, fov: number, aspect: number): number {
  const half = Math.tan((fov * Math.PI) / 360) * aspect * back;
  return Math.sign(side) * Math.max(0, Math.min(Math.abs(side), half * 0.36, half - BODY));
}
/** La vista a la cordillera mira siempre al oriente (+z): se puede asomar a los lados, no darse la vuelta. */
const EAST = { yaw: 0.6, low: 0.1, high: 0.5 };
/** Giro al andar de lado, en radianes por segundo. */
const TURN = 1.7;

/** Un cartel a menos de un metro y medio de la cámara se desvanece. */
export const signAlpha = (distance: number) => Math.max(0, Math.min(1, (distance - 0.9) / 0.6));

export class ViewCam {
  readonly eye = new THREE.PerspectiveCamera(58, 1, 0.12, 240);
  mode: ViewMode = "iso";
  yaw = 0;
  pitch = 0;
  private y = 0;
  /** Parte de la distancia que queda libre de paredes. */
  private room = 1;
  /** Hay pared en ese punto: la cámara se queda del lado de dentro. */
  /** Alto máximo bajo techo, o null al aire libre. */
  top: ((x: number, z: number) => number) | null = null;
  solid: ((x: number, z: number) => boolean) | null = null;

  /** Se coloca detrás del personaje. */
  reset(facing: number) {
    this.yaw = this.mode === "andes" ? 0 : facing;
    this.pitch = this.mode === "iso" ? 0 : RIGS[this.mode].pitch;
  }
  /** Derecha y abajo, en radianes. */
  look(right: number, down: number) {
    this.yaw -= right;
    if (this.mode === "andes") {
      this.yaw = Math.max(-EAST.yaw, Math.min(EAST.yaw, this.yaw));
      this.pitch = Math.max(EAST.low, Math.min(EAST.high, this.pitch + down));
      return;
    }
    this.pitch = Math.max(-0.75, Math.min(this.mode === "first" ? 0.95 : 1.15, this.pitch + down));
  }
  /** Andar hacia un lado también gira la vista: se puede jugar solo con el joystick. */
  steer(x: number, dt: number) { if (this.mode !== "andes" && Math.abs(x) > 0.05) this.yaw -= x * TURN * dt; }
  /** En primera persona y sobre el hombro, el personaje mira donde mira la cámara. */
  get aims() { return this.mode === "first" || this.mode === "left" || this.mode === "right"; }

  axes(right: THREE.Vector3, ahead: THREE.Vector3) {
    ahead.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    right.set(-ahead.z, 0, ahead.x);
  }
  place(player: { x: number; z: number }, height: number, zoom: number, dt: number) {
    if (this.mode === "iso") return;
    const rig = RIGS[this.mode];
    // Una charla puede girar la vista hacia quien habla: esta vuelve siempre al oriente.
    if (this.mode === "andes") this.yaw = Math.max(-EAST.yaw, Math.min(EAST.yaw, this.yaw));
    this.y += (height - this.y) * (dt ? Math.min(1, dt * 12) : 1);
    const [fx, fz] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    const side = shoulderShift(rig.side, rig.back * zoom, rig.fov, this.eye.aspect);
    let free = 1;
    if (this.solid && rig.back) for (let i = 1; i <= 14; i++) {
      const d = (i / 14) * rig.back * zoom;
      if (this.solid(player.x - fz * side * (i / 14) - fx * d, player.z + fx * side * (i / 14) - fz * d)) { free = Math.max(0.16, (i - 1.4) / 14); break; }
    }
    // Se acerca de golpe para no ver el otro lado del muro y se aleja con calma.
    this.room = !dt || free < this.room ? free : this.room + (free - this.room) * Math.min(1, dt * 4);
    const back = rig.back * zoom * this.room;
    // Con la espalda contra una pared, la vista sube por encima de la cabeza.
    const squeeze = rig.back ? Math.max(0, 1 - back / 1.9) : 0;
    const pitch = Math.min(1.15, this.pitch + squeeze * 0.5);
    const flat = Math.cos(pitch);
    const { eye } = this;
    if (eye.fov !== rig.fov) { eye.fov = rig.fov; eye.updateProjectionMatrix(); }
    const ex = player.x - fz * side * this.room - fx * back * flat;
    eye.position.set(
      ex,
      Math.min(this.top ? this.top(ex, player.z + fx * side * this.room - fz * back * flat) : Infinity, Math.max(0.2, this.y + rig.up + squeeze * 1.15 + Math.sin(pitch) * back)),
      player.z + fx * side * this.room - fz * back * flat,
    );
    eye.lookAt(eye.position.x + fx * flat, eye.position.y - Math.sin(pitch), eye.position.z + fz * flat);
    eye.updateMatrixWorld();
  }
}

import * as THREE from "three";

/** Vuelta de más que da la noria para dejar abajo a quien quiere bajarse. */
const HURRY = 6;
export interface RidePoint { x: number; y: number; z: number; facing: number }

/**
 * Un paseo en algo que gira de verdad: quien se sube va en su asiento, a donde
 * lo lleve la atracción. El grupo giratorio lleva `userData.ride` y dentro cada
 * asiento es un punto con `userData.seat`, mirando hacia su +z.
 */
export class Ride {
  /** Quiere bajarse: la noria se apura hasta dejarlo en el suelo. */
  leaving = false;
  /** Radianes recorridos, para contar vueltas. */
  turned = 0;
  readonly seat: THREE.Object3D;
  private readonly swapped: Array<{ mesh: THREE.Mesh; material: THREE.Material | THREE.Material[] }> = [];
  private readonly spinning: THREE.Object3D[] = [];
  private readonly veil = new THREE.MeshLambertMaterial({ color: "#fff6e4", transparent: true, opacity: 0.16, depthWrite: false });
  private readonly spot = new THREE.Vector3();
  private readonly ahead = new THREE.Vector3();

  constructor(readonly group: THREE.Object3D, from: { x: number; z: number }) {
    group.updateWorldMatrix(true, true);
    const seats: Array<{ o: THREE.Object3D; cost: number }> = [];
    group.traverse((o) => {
      if (o.userData.spin) this.spinning.push(o);
      if (!o.userData.seat) return;
      const p = o.getWorldPosition(new THREE.Vector3());
      // A la noria se sube por abajo; al carrusel, por el lado en que se está.
      seats.push({ o, cost: this.tall ? p.y : Math.hypot(p.x - from.x, p.z - from.z) });
    });
    this.seat = seats.sort((a, b) => a.cost - b.cost)[0].o;
    // El techo se aclara: si no, desde arriba no se ve a quien va montado.
    group.traverse((o) => { if (o.userData.canopy) o.traverse((m) => { if (m instanceof THREE.Mesh) { this.swapped.push({ mesh: m, material: m.material }); m.material = this.veil; } }); });
  }

  get tall() { return this.group.userData.ride === "tall"; }
  get laps() { return Math.floor(this.turned / (Math.PI * 2)); }

  at(): RidePoint {
    this.seat.updateWorldMatrix(true, false);
    const { spot, ahead } = this;
    spot.setFromMatrixPosition(this.seat.matrixWorld); ahead.set(0, 0, 1).transformDirection(this.seat.matrixWorld);
    return { x: spot.x, y: spot.y, z: spot.z, facing: Math.atan2(ahead.x, ahead.z) };
  }

  /** Avanza el paseo. Verdadero cuando ya se puede poner pie en tierra. */
  update(dt: number): boolean {
    const spin = Math.abs(this.group.userData.spin as number), rush = this.leaving && this.tall ? HURRY : 1;
    if (rush > 1) for (const o of this.spinning) o.rotation.z += (o.userData.spin as number) * dt * (rush - 1);
    this.turned += spin * dt * rush;
    return this.leaving && (!this.tall || this.at().y < this.floor + 0.3);
  }
  /** Lo más bajo que llega un asiento de la noria. */
  private get floor() {
    const hub = this.group.getWorldPosition(this.ahead).y;
    return hub - (this.group.userData.reach as number);
  }

  end() { for (const { mesh, material } of this.swapped) mesh.material = material; this.swapped.length = 0; this.veil.dispose(); }
}

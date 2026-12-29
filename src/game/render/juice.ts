/**
 * Jugo: muelles y curvas con rebote para que nada empiece ni acabe en seco.
 */
/** Sale, se pasa un poco y vuelve. */
export const easeOutBack = (k: number, over = 1.70158) => { const p = Math.min(1, Math.max(0, k)) - 1; return 1 + (over + 1) * p * p * p + over * p * p; };

/** Muelle amortiguado: persigue su meta, se pasa y se asienta. */
export class Spring {
  value = 0; speed = 0;
  constructor(private stiff = 170, private damp = 14) {}
  step(goal: number, dt: number): number {
    // Pasos cortos: un tirón de imagen no debe hacerlo estallar.
    for (let left = Math.min(dt, 0.1); left > 1e-5; left -= 1 / 90) { const h = Math.min(left, 1 / 90); this.speed += ((goal - this.value) * this.stiff - this.speed * this.damp) * h; this.value += this.speed * h; }
    return this.value;
  }
  kick(speed: number) { this.speed += speed; }
}

interface Limbs { body: { rotation: { x: number }; scale: { x: number; y: number; z: number } }; head: { rotation: { x: number } }; earL: { rotation: { x: number } }; earR: { rotation: { x: number } } }
/**
 * Peso: al arrancar el cuerpo se queda atrás y se agacha (anticipación); al
 * frenar se vence hacia delante y rebota; orejas y cabeza llegan más tarde.
 */
export class Weight {
  private was = 0; private stopped = 0;
  private lean = new Spring(150, 11); private squash = new Spring(260, 13); private ears = new Spring(95, 7);
  /** `pace` de 0 a 1. */
  update(rig: Limbs, pace: number, dt: number) {
    if (dt <= 0) return;
    const rush = Math.max(-1, Math.min(1, (pace - this.was) / Math.max(dt, 1 / 120) / 8));
    if (this.was > 0.35 && pace < 0.12 && this.stopped <= 0) { this.squash.kick(-1.5); this.stopped = 0.4; }
    else if (this.was < 0.06 && pace >= 0.06 && this.stopped <= 0) { this.squash.kick(-1.1); this.stopped = 0.25; }
    this.stopped -= dt;
    this.was += (pace - this.was) * Math.min(1, dt * 14);
    const lean = this.lean.step(-rush * 0.2, dt), y = Math.max(-0.12, Math.min(0.12, this.squash.step(0, dt))), late = this.ears.step(-rush * 0.4 - lean, dt);
    rig.body.rotation.x += lean;
    // El volumen se conserva: lo que baja, ensancha.
    rig.body.scale.y *= 1 + y; rig.body.scale.x /= Math.sqrt(1 + y); rig.body.scale.z /= Math.sqrt(1 + y);
    rig.head.rotation.x -= lean * 0.6;
    rig.earL.rotation.x = late; rig.earR.rotation.x = late * 0.9;
  }
  /** Un respingo: caer de un salto, recibir algo, ponerse contento. */
  bump(much = 1) { this.squash.kick(-1.8 * much); this.ears.kick(3 * much); }
}

/** Mirada: la cabeza busca un punto y vuelve sola al frente. */
export class Gaze {
  yaw = 0; pitch = 0;
  update(head: { rotation: { x: number; y: number } }, facing: number, from: { x: number; z: number }, to: { x: number; z: number; y?: number } | null, dt: number, much = 1) {
    let yaw = 0, pitch = 0;
    if (to) {
      const turn = Math.atan2(to.x - from.x, to.z - from.z) - facing, near = Math.atan2(Math.sin(turn), Math.cos(turn));
      // Lo que queda a la espalda no se mira: nadie gira el cuello del todo.
      if (Math.abs(near) < 2) { yaw = Math.max(-0.85, Math.min(0.85, near)); pitch = Math.max(-0.35, Math.min(0.4, -(to.y ?? 0) * 0.35)); }
    }
    const k = Math.min(1, dt * 6);
    this.yaw += (yaw - this.yaw) * k; this.pitch += (pitch - this.pitch) * k;
    head.rotation.y = head.rotation.y * (1 - Math.min(1, Math.abs(this.yaw) * 2) * 0.8) + this.yaw * much;
    head.rotation.x += this.pitch * much;
  }
}

interface Stander extends Limbs { root: { rotation: { y: number } }; body: Limbs["body"] & { position: { x: number }; rotation: { x: number; y: number; z: number } }; head: { rotation: { x: number; y: number; z: number } }; footL: Foot; footR: Foot }
interface Foot { position: { x: number; y: number; z: number }; rotation: { x: number; y: number; z: number } }
/**
 * Porte: al girar corriendo el cuerpo se echa hacia dentro de la curva y la
 * cabeza llega antes; al girar parado da pasitos; y quieto descansa el peso en
 * una pierna y luego en la otra, sin mecerse como un péndulo.
 */
export class Poise {
  private yaw: number | null = null; private rate = 0; private steps = 0; private shuffle = 0; private rest = 0; private side = 1; private wait = 2 + Math.random() * 4;
  private hip = new Spring(38, 9);
  /** `calm`: de pie y sin nada entre manos. */
  update(rig: Stander, pace: number, calm: boolean, dt: number) {
    if (dt <= 0) return;
    const { y } = rig.root.rotation, turn = this.yaw === null ? 0 : Math.atan2(Math.sin(y - this.yaw), Math.cos(y - this.yaw));
    this.yaw = y;
    // Un cambio de escena no es un giro.
    const rate = Math.abs(turn) > 1.2 ? 0 : Math.max(-9, Math.min(9, turn / Math.max(dt, 1 / 120)));
    this.rate += (rate - this.rate) * Math.min(1, dt * 10);
    const lean = Math.max(-0.17, Math.min(0.17, this.rate * 0.034)) * pace;
    rig.body.rotation.z -= lean;
    rig.head.rotation.z += lean * 0.5;
    rig.head.rotation.y += Math.max(-0.3, Math.min(0.3, this.rate * 0.05));
    // Pasitos: cuanto más rápido gira, más seguidos.
    const spin = Math.abs(this.rate);
    this.shuffle += ((calm && pace < 0.15 && spin > 0.9 ? 1 : 0) - this.shuffle) * Math.min(1, dt * 12);
    if (this.shuffle > 0.02) {
      this.steps += dt * (9 + Math.min(6, spin));
      const s = Math.sin(this.steps);
      rig.footL.position.y += Math.max(0, s) * 0.05 * this.shuffle; rig.footR.position.y += Math.max(0, -s) * 0.05 * this.shuffle;
      rig.body.rotation.z += s * 0.035 * this.shuffle;
    }
    if ((this.wait -= dt) <= 0) { this.wait = 3.5 + Math.random() * 5; this.side = -this.side; }
    this.rest += ((calm && pace < 0.05 && this.shuffle < 0.2 ? 1 : 0) - this.rest) * Math.min(1, dt * 5);
    const hip = this.hip.step(this.side, dt) * this.rest;
    if (Math.abs(hip) < 1e-3) return;
    rig.body.position.x += hip * 0.02; rig.body.rotation.z += hip * 0.03; rig.head.rotation.z -= hip * 0.045;
    // La pierna libre se abre un poco y apoya solo la punta.
    const free = hip > 0 ? rig.footL : rig.footR, k = Math.abs(hip);
    free.position.x -= hip * 0.014; free.position.z += 0.018 * k; free.rotation.y -= Math.sign(hip) * 0.22 * k; free.rotation.x += 0.1 * k;
  }
}

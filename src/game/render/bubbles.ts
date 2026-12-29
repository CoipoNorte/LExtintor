import * as THREE from "three";

/** Pompas que suben flotando, se mecen y estallan. */
interface Bubble { mesh: THREE.Group; x: number; z: number; vy: number; size: number; age: number; life: number; seed: number }
const RAINBOW = [0xff9ac2, 0x9adfff, 0xffe28a, 0xb2f0a8, 0xd0b0ff];

export class Bubbles {
  private list: Bubble[] = [];
  private skin = new THREE.SphereGeometry(1, 18, 14);
  private glint = new THREE.SphereGeometry(0.2, 8, 6);
  private white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  private paints = new Map<number, THREE.MeshBasicMaterial>();

  constructor(private world: THREE.Object3D, private pop?: () => void) {}

  get count() { return this.list.length; }

  /** Con `colors`, cada pompa sale de un color; si no, son de agua. */
  emit(x: number, y: number, z: number, colors = false) {
    if (this.list.length >= 26) return;
    const color = colors ? RAINBOW[Math.floor(Math.random() * RAINBOW.length)] : 0xa9e4f7;
    let paint = this.paints.get(color);
    if (!paint) this.paints.set(color, paint = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false }));
    const mesh = new THREE.Group();
    const ball = new THREE.Mesh(this.skin, paint);
    ball.renderOrder = 6;
    const spark = new THREE.Mesh(this.glint, this.white);
    spark.position.set(0.1, 0.62, 0.62);
    const spark2 = new THREE.Mesh(this.glint, this.white);
    spark2.scale.setScalar(0.5);
    spark2.position.set(0.55, 0.3, 0.6);
    mesh.add(ball, spark, spark2);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(0.01);
    this.world.add(mesh);
    this.list.push({ mesh, x, z, vy: 0.35 + Math.random() * 0.4, size: 0.08 + Math.random() * 0.13, age: 0, life: 2.6 + Math.random() * 2.2, seed: Math.random() * 6.28 });
  }

  update(dt: number) {
    this.list = this.list.filter((b) => {
      b.age += dt;
      const { mesh } = b;
      const sway = Math.min(1, b.age) * 0.28;
      mesh.position.x = b.x + Math.sin(b.age * 1.7 + b.seed) * sway;
      mesh.position.z = b.z + Math.cos(b.age * 1.3 + b.seed) * sway;
      mesh.position.y += b.vy * dt;
      const wobble = Math.sin(b.age * 6 + b.seed) * 0.05;
      const grow = Math.min(1, b.age * 3) * (b.age > b.life ? 1 + (b.age - b.life) * 6 : 1);
      mesh.scale.set(b.size * grow * (1 + wobble), b.size * grow * (1 - wobble), b.size * grow);
      if (b.age < b.life + 0.07) return true;
      mesh.removeFromParent();
      this.pop?.();
      return false;
    });
  }

  dispose() {
    for (const { mesh } of this.list) mesh.removeFromParent();
    this.list = [];
    this.skin.dispose();
    this.glint.dispose();
    this.white.dispose();
    for (const paint of this.paints.values()) paint.dispose();
  }
}

import * as THREE from "three";

/** Segundos de agua en el mismo sitio para que broten, y lo que duran. */
export const BLOOM_WATER = 5;
export const BLOOM_LIFE = 60;
const FLY = 4;
const COLORS = ["#f7b6c8", "#fff1b8", "#c7b4ec", "#ffd08a", "#fffaf0", "#f29a8a"];

interface Flower { group: THREE.Group; x: number; z: number; delay: number; spin: number; way: number }
interface Patch { x: number; z: number; age: number; life: number; flowers: Flower[] }

/** Flores que nacen al regar el pasto y que al minuto se van volando. */
export class Bloom {
  readonly patches: Patch[] = [];
  private wet = 0;
  private spot = { x: 0, z: 0 };
  private stem = new THREE.CylinderGeometry(0.012, 0.018, 0.26, 5).translate(0, 0.13, 0);
  private petal = new THREE.SphereGeometry(0.052, 8, 6).scale(1, 0.45, 1);
  private heart = new THREE.SphereGeometry(0.036, 8, 6);
  private green = new THREE.MeshLambertMaterial({ color: "#5d8a45" });
  private gold = new THREE.MeshLambertMaterial({ color: "#f2b33d" });
  private paints = COLORS.map((color) => new THREE.MeshLambertMaterial({ color }));

  constructor(private world: THREE.Group, private sound: () => void) {}

  /** Agua cayendo en ese punto. Moverse vuelve a empezar la cuenta. */
  water(x: number, z: number, dt: number) {
    if (Math.hypot(x - this.spot.x, z - this.spot.z) > 0.45) {
      this.spot = { x, z };
      this.wet = 0;
    }
    this.wet += dt;
    if (this.wet < BLOOM_WATER) return;
    this.wet = 0;
    if (this.patches.length < 6 && !this.patches.some((p) => p.age < BLOOM_LIFE && Math.hypot(p.x - x, p.z - z) < 1)) this.grow(x, z);
  }

  dry() { this.wet = 0; }

  /** Una flor suelta que dura poco: la dejan unas botas con semillas. */
  sprout(x: number, z: number) {
    if (this.patches.length > 16) return;
    this.grow(x, z, 1);
    this.patches[this.patches.length - 1].age = 0;
    this.patches[this.patches.length - 1].life = 12;
  }
  private grow(x: number, z: number, count = 9) {
    const flowers = Array.from({ length: count }, (_, i): Flower => {
      const a = i * 2.4;
      const r = 0.16 + Math.sqrt(i / 9) * 0.72;
      const group = new THREE.Group();
      const paint = this.paints[(count > 1 ? i : Math.floor(Math.random() * 6)) % this.paints.length];
      group.add(new THREE.Mesh(this.stem, this.green));
      for (let k = 0; k < 5; k++) {
        const petal = new THREE.Mesh(this.petal, paint);
        petal.position.set(Math.cos(k * 1.257) * 0.055, 0.27, Math.sin(k * 1.257) * 0.055);
        group.add(petal);
      }
      const heart = new THREE.Mesh(this.heart, this.gold);
      heart.position.y = 0.285;
      group.add(heart);
      group.position.set(x + Math.cos(a) * r, 0, z + Math.sin(a) * r);
      group.scale.setScalar(0.001);
      this.world.add(group);
      return { group, x: group.position.x, z: group.position.z, delay: i * 0.13, spin: Math.random() * 6, way: a };
    });
    this.patches.push({ x, z, age: 0, life: BLOOM_LIFE, flowers });
    if (count > 1) this.sound();
  }

  update(dt: number) {
    for (let i = this.patches.length - 1; i >= 0; i--) {
      const patch = this.patches[i];
      patch.age += dt;
      for (const { group, x, z, delay, spin, way } of patch.flowers) {
        const grown = Math.min(1, Math.max(0, (patch.age - delay) / 0.7));
        const gone = Math.max(0, patch.age - patch.life - delay);
        // Brotan con un rebote, se mecen y al final suben girando con la brisa.
        const size = (grown + Math.sin(grown * Math.PI) * 0.25) * (1 - Math.min(1, gone / FLY)) * 1.35;
        group.scale.setScalar(Math.max(0.001, size));
        group.position.set(x + Math.sin(gone * 1.6 + way) * gone * 0.22 + gone * 0.5, gone * gone * 0.16 + gone * 0.2, z + Math.cos(gone * 1.6 + way) * gone * 0.22 - gone * 0.25);
        group.rotation.set(Math.sin(patch.age * 1.7 + spin) * 0.09, spin + gone * 2.4, Math.cos(patch.age * 1.3 + spin) * 0.09);
      }
      if (patch.age < patch.life + FLY + 1.4) continue;
      for (const { group } of patch.flowers) group.removeFromParent();
      this.patches.splice(i, 1);
    }
  }

  dispose() {
    for (const patch of this.patches) for (const { group } of patch.flowers) group.removeFromParent();
    this.patches.length = 0;
    for (const item of [this.stem, this.petal, this.heart, this.green, this.gold, ...this.paints]) item.dispose();
  }
}

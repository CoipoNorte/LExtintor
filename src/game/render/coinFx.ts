import * as THREE from "three";

const MAX = 48;
interface Coin { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; spin: number }

/** Monedas que saltan de un foco apagado y vuelan hasta quien lo apagó. */
export class CoinFx {
  private coins: Coin[] = [];
  private mesh: THREE.InstancedMesh;
  private dummy = new THREE.Object3D();

  constructor(world: THREE.Object3D, private onArrive: () => void) {
    this.mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 16), new THREE.MeshLambertMaterial({ color: "#ffcf4a", emissive: "#8a5a10", emissiveIntensity: 0.5 }), MAX);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
    world.add(this.mesh);
  }
  toss(x: number, y: number, z: number, count: number) {
    for (let i = 0; i < count && this.coins.length < MAX; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 0.8 + Math.random() * 1.1;
      this.coins.push({ x, y: y + 0.4, z, vx: Math.cos(a) * speed, vy: 3 + Math.random() * 1.4, vz: Math.sin(a) * speed, age: -i * 0.05, spin: Math.random() * 6 });
    }
  }
  clear() { this.coins = []; this.mesh.count = 0; this.mesh.visible = false; }
  update(dt: number, to: { x: number; z: number }) {
    if (!this.coins.length) { if (this.mesh.visible) this.clear(); return; }
    this.coins = this.coins.filter((c) => {
      c.age += dt;
      if (c.age < 0) return true;
      c.spin += dt * 9;
      if (c.age < 0.85) {
        c.vy -= 9.5 * dt;
        c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
        if (c.y < 0.12) { c.y = 0.12; c.vy = Math.abs(c.vy) * 0.45; c.vx *= 0.6; c.vz *= 0.6; }
        return true;
      }
      const pull = Math.min(1, dt * (5 + (c.age - 0.85) * 16));
      c.x += (to.x - c.x) * pull; c.y += (0.8 - c.y) * pull; c.z += (to.z - c.z) * pull;
      if (Math.hypot(to.x - c.x, to.z - c.z) > 0.3 && c.age < 3) return true;
      this.onArrive();
      return false;
    });
    this.coins.forEach((c, i) => {
      this.dummy.position.set(c.x, c.y, c.z);
      this.dummy.rotation.set(Math.PI / 2, 0, c.spin);
      this.dummy.scale.setScalar(c.age < 0 ? 0.001 : 1);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    });
    this.mesh.count = this.coins.length;
    this.mesh.visible = this.coins.length > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}

import * as THREE from "three";

/**
 * El techo del bosque viejo: tantas copas que el sol llega a monedas. Una capa
 * de sombra con huecos que se mecen, unos pocos rayos que sí pasan y el polen
 * que brilla al cruzarlos.
 */
const SPAN = 52, TILE = 13;
function dapple(): THREE.CanvasTexture {
  const size = 256, canvas = document.createElement("canvas"); canvas.width = canvas.height = size;
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.fillStyle = "rgba(14,34,24,0.62)"; pen.fillRect(0, 0, size, size);
    pen.globalCompositeOperation = "destination-out";
    const dice = (n: number) => { const v = Math.sin(n * 78.23 + 3.7) * 43758.5; return v - Math.floor(v); };
    for (let i = 0; i < 46; i++) {
      const x = dice(i) * size, y = dice(i + 60) * size, r = 5 + dice(i + 120) ** 2 * 22, power = 0.35 + dice(i + 180) * 0.5;
      // Se repite en los bordes para que la trama no se note.
      for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
        if (x + ox < -r || x + ox > size + r || y + oy < -r || y + oy > size + r) continue;
        const soft = pen.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        soft.addColorStop(0, `rgba(0,0,0,${power})`); soft.addColorStop(0.55, `rgba(0,0,0,${power * 0.6})`); soft.addColorStop(1, "rgba(0,0,0,0)");
        pen.fillStyle = soft; pen.beginPath(); pen.ellipse(x + ox, y + oy, r, r * (0.6 + dice(i + 240) * 0.4), dice(i) * 3, 0, 7); pen.fill();
      }
    }
  }
  const map = new THREE.CanvasTexture(canvas); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(SPAN / TILE, SPAN / TILE);
  return map;
}
function shaft(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas"); canvas.width = 32; canvas.height = 128;
  const pen = canvas.getContext("2d");
  if (pen) {
    const down = pen.createLinearGradient(0, 0, 0, 128); down.addColorStop(0, "rgba(255,244,200,0)"); down.addColorStop(0.35, "rgba(255,244,200,.7)"); down.addColorStop(1, "rgba(255,244,200,0)");
    pen.fillStyle = down; pen.fillRect(0, 0, 32, 128);
    pen.globalCompositeOperation = "destination-in";
    const wide = pen.createLinearGradient(0, 0, 32, 0); wide.addColorStop(0, "rgba(0,0,0,0)"); wide.addColorStop(0.5, "rgba(0,0,0,1)"); wide.addColorStop(1, "rgba(0,0,0,0)");
    pen.fillStyle = wide; pen.fillRect(0, 0, 32, 128);
  }
  return new THREE.CanvasTexture(canvas);
}
export class Canopy {
  readonly group = new THREE.Group();
  private shade: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private beams: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  constructor(parent: THREE.Object3D, mobile: boolean) {
    this.group.userData.dynamic = true;
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(SPAN, SPAN).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dapple(), transparent: true, depthWrite: false }));
    this.shade.position.y = 0.13; this.shade.renderOrder = 2; this.shade.frustumCulled = false;
    this.group.add(this.shade);
    const plane = new THREE.PlaneGeometry(1, 1), map = shaft();
    for (let i = 0; i < (mobile ? 5 : 8); i++) {
      const beam = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0, fog: false }));
      beam.renderOrder = 4; this.beams.push(beam); this.group.add(beam);
    }
    parent.add(this.group);
  }
  /** `day`: de 0 (noche) a 1; `eye`: hacia la cámara, para que los rayos no se vean de canto. */
  update(t: number, at: { x: number; z: number }, day: number, wind: number, eye: THREE.Vector3, glint: (x: number, y: number, z: number, size: number, alpha: number) => void) {
    const { map } = this.shade.material;
    // La trama está clavada al suelo; solo la mece el viento.
    const sway = Math.sin(t * 0.5) * (0.05 + wind * 0.12);
    this.shade.position.x = at.x; this.shade.position.z = at.z;
    map!.offset.set((at.x / TILE + sway) % 1, (-at.z / TILE + sway * 0.6) % 1);
    this.shade.material.opacity = 0.45 + day * 0.55;
    const CELL = 15, turn = Math.atan2(eye.x, eye.z);
    this.beams.forEach((beam, i) => {
      const hx = (i * 6.7) % CELL, hz = (i * 9.1) % CELL, x = hx + Math.round((at.x - hx) / CELL) * CELL, z = hz + Math.round((at.z - hz) / CELL) * CELL, away = Math.max(Math.abs(at.x - x), Math.abs(at.z - z));
      beam.position.set(x - 1.6, 3.4, z); beam.scale.set(1.1 + (i % 3) * 0.7, 9, 1); beam.rotation.set(0, turn, 0.42, "YXZ");
      beam.material.opacity = day * (0.2 + Math.sin(t * 0.33 + i * 2) * 0.09) * Math.max(0, Math.min(1, (CELL / 2 - away) / 2));
      if (day > 0.3 && beam.material.opacity > 0.04) for (let k = 0; k < 2; k++) { const lift = (t * 0.12 + k * 0.5 + i * 0.3) % 1; glint(x - 1.6 + Math.sin(t * 0.6 + i + k * 2) * 0.7, 0.4 + lift * 2.6, z + Math.cos(t * 0.5 + i * 2 + k) * 0.5, 0.09, 0.7 * Math.sin(lift * Math.PI)); }
    });
  }
  dispose() {
    this.group.removeFromParent(); this.shade.geometry.dispose(); this.shade.material.map?.dispose(); this.shade.material.dispose();
    this.beams[0]?.geometry.dispose(); this.beams[0]?.material.map?.dispose(); for (const b of this.beams) b.material.dispose();
  }
}

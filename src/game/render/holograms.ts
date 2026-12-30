import * as THREE from "three";
import type { LevelDef } from "../world/levelTypes";
import { NIMBO_SIGNS, NIMBO_STORY, nimboTalks } from "../actors/nimbo";

/** Rostros de IA que flotan sobre las supercomputadoras y piden auxilio. Uno habla, el otro grita. */
/** Segundos que dura cada frase en el aire. */
const SIGN_TIME = 9;
function face(alarm: boolean, words: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d")!;
  const ink = alarm ? "#ff8a6b" : "#8ff2ff";
  c.strokeStyle = c.fillStyle = ink;
  c.shadowColor = ink; c.shadowBlur = 10;
  c.lineCap = c.lineJoin = "round";
  // Óvalo con malla, ojos, cejas de pena y boca.
  c.globalAlpha = 0.62; c.fillStyle = alarm ? "#5a1a14" : "#0d3a52"; c.beginPath(); c.ellipse(128, 104, 66, 84, 0, 0, Math.PI * 2); c.fill();
  c.fillRect(4, 200, 248, 40); c.fillStyle = ink;
  c.globalAlpha = 0.5; c.lineWidth = 2;
  for (const w of [22, 46]) { c.beginPath(); c.ellipse(128, 104, w, 84, 0, 0, Math.PI * 2); c.stroke(); }
  for (const y of [-46, 46]) { c.beginPath(); c.ellipse(128, 104 + y, 54, 10, 0, 0, Math.PI * 2); c.stroke(); }
  c.globalAlpha = 1; c.lineWidth = 5; c.beginPath(); c.ellipse(128, 104, 66, 84, 0, 0, Math.PI * 2); c.stroke();
  for (const s of [-1, 1]) {
    c.beginPath(); c.ellipse(128 + s * 26, 92, alarm ? 14 : 12, alarm ? 17 : 9, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(128 + s * 26, 94, 5, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(128 + s * 44, alarm ? 72 : 76); c.lineTo(128 + s * 12, alarm ? 56 : 66); c.stroke();
  }
  c.beginPath(); if (alarm) c.ellipse(128, 146, 17, 22, 0, 0, Math.PI * 2); else c.arc(128, 158, 20, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  // Una lágrima de píxeles.
  for (let i = 0; i < 3; i++) c.fillRect(154 + (i % 2) * 5, 114 + i * 10, 6, 6);
  c.font = "800 27px 'Trebuchet MS', sans-serif"; c.textAlign = "center"; c.fillText(words, 128, 228, 244);
  // Líneas de barrido: se nota que es luz.
  c.shadowBlur = 0; c.globalCompositeOperation = "destination-out"; c.globalAlpha = 0.22;
  for (let y = 0; y < 256; y += 6) c.fillRect(0, y, 256, 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class Holograms {
  private items: Array<{ id: string; mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; turn: number; seed: number }> = [];
  private geometry = new THREE.PlaneGeometry(1.6, 1.6);
  private alarm: THREE.Texture | null = null;
  /** Una textura por frase, compartida, y solo cuando le llega el turno. */
  private signs = new Map<string, THREE.Texture>();
  private words: readonly string[] = nimboTalks() >= NIMBO_STORY.length / 2 ? NIMBO_SIGNS.friend : NIMBO_SIGNS.alone;
  private sign(turn: number) {
    const words = this.words[turn % this.words.length];
    let made = this.signs.get(words);
    if (!made) this.signs.set(words, made = face(false, words));
    return made;
  }
  constructor(level: LevelDef, parent: THREE.Object3D) {
    const cores = level.furniture.filter((f) => f.kind === "aicore");
    if (cores.length) this.alarm = face(true, "¡¡AUXILIO!!");
    cores.forEach((f, i) => {
      const turn = Math.abs(level.seed) + i * 3;
      const mesh = new THREE.Mesh(this.geometry, new THREE.MeshBasicMaterial({ map: this.sign(turn), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      mesh.position.set(f.x, 1.72, f.z);
      mesh.renderOrder = 5;
      parent.add(mesh);
      this.items.push({ id: f.id, mesh, turn, seed: i * 2.3 });
    });
  }
  /** `yaw`: hacia dónde mirar para quedar de cara a la cámara. */
  update(t: number, yaw: (x: number, z: number) => number, burning: (id: string) => boolean) {
    for (const { id, mesh, turn, seed } of this.items) {
      const hot = burning(id);
      const map = hot ? this.alarm! : this.sign(turn + Math.floor((t + seed) / SIGN_TIME));
      if (mesh.material.map !== map) mesh.material.map = map;
      const glitch = Math.sin(t * 2.1 + seed) > 0.93;
      mesh.position.y = 1.72 + Math.sin(t * 1.4 + seed) * 0.05;
      mesh.rotation.y = yaw(mesh.position.x, mesh.position.z) + (hot ? Math.sin(t * 17) * 0.09 : 0);
      mesh.scale.set(glitch ? 1.09 : 1, glitch ? 0.93 : 1, 1);
      mesh.material.opacity = glitch ? 0.6 : 0.93 + Math.sin(t * 9 + seed) * 0.07;
    }
  }
  dispose() {
    for (const { mesh } of this.items) { mesh.removeFromParent(); mesh.material.dispose(); }
    for (const sign of this.signs.values()) sign.dispose();
    this.signs.clear();
    this.items = [];
    this.alarm?.dispose();
    this.geometry.dispose();
  }
}

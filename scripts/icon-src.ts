import * as THREE from "three";
import { animateRat, createRat } from "../src/game/actors/rat";

/**
 * Renders Momo's actual in-game face and composes the app icons.
 * Used by scripts/render-icons.mjs (Playwright + Vite dev server).
 */
export function renderMomoFace(size: number, maskable: boolean): string {
  const renderSize = 1024;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(renderSize, renderSize, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff4df, 0x4a3527, 1.7));
  scene.add(new THREE.AmbientLight(0xffe9cd, 0.5));
  const key = new THREE.DirectionalLight(0xffe4bd, 2.4);
  key.position.set(2.2, 3.4, 2.6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc98a, 0.9);
  rim.position.set(-2.4, 1.6, -1.8);
  scene.add(rim);

  // Close-up on the head: ears and helmet must both fit inside the tile.
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
  camera.position.set(0.58, 1.02, 2.3);
  camera.lookAt(0, 0.89, 0.0);

  const rig = createRat(false, "cream");
  rig.marker.visible = false;
  rig.root.rotation.y = 0.24;
  animateRat(rig, { speed: 0, spraying: false, heat: false, cheer: false, blocked: false, dancing: false }, 0.8, 0.016);
  rig.head.rotation.x = -0.18;
  rig.head.rotation.y = 0.06;
  rig.head.rotation.z = 0.03;
  scene.add(rig.root);
  renderer.render(scene, camera);

  const source = renderer.domElement;
  const out = document.createElement("canvas");
  out.width = size;
  out.height = size;
  const ctx = out.getContext("2d")!;
  const r = size * (maskable ? 0 : 0.22);

  const bg = ctx.createRadialGradient(size / 2, size * 0.46, size * 0.08, size / 2, size * 0.5, size * 0.78);
  bg.addColorStop(0, "#ffd98a");
  bg.addColorStop(0.45, "#f58a45");
  bg.addColorStop(1, "#c23d2c");
  ctx.fillStyle = bg;
  if (r > 0) {
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.arcTo(size, 0, size, size, r);
    ctx.arcTo(size, size, 0, size, r);
    ctx.arcTo(0, size, 0, 0, r);
    ctx.arcTo(0, 0, size, 0, r);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath(); ctx.rect(0, 0, size, size); ctx.fill();
  }

  ctx.clip();
  // Rayos de sol y una loma verde: rescate y bosque en un vistazo.
  ctx.fillStyle = "rgba(255, 236, 170, 0.28)";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.13;
    ctx.beginPath(); ctx.moveTo(size / 2, size * 0.5); ctx.arc(size / 2, size * 0.5, size, a, a + Math.PI / 12); ctx.fill();
  }
  ctx.fillStyle = "#5f9a4c"; ctx.beginPath(); ctx.ellipse(size * 0.5, size * 1.08, size * 0.74, size * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#7fbf5e"; ctx.beginPath(); ctx.ellipse(size * 0.3, size * 1.1, size * 0.52, size * 0.26, 0, 0, Math.PI * 2); ctx.fill();

  const scale = maskable ? 0.76 : 1.06;
  const dw = size * scale;
  const dh = size * scale;
  const dx = (size - dw) / 2;
  const dy = (size - dh) / 2 + size * (maskable ? 0.01 : 0.02);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  // Contorno claro de pegatina: la cara se lee también en la pestaña.
  const line = document.createElement("canvas"); line.width = line.height = size;
  const lc = line.getContext("2d")!; lc.imageSmoothingQuality = "high"; lc.drawImage(source, dx, dy, dw, dh);
  lc.globalCompositeOperation = "source-in"; lc.fillStyle = "#fff6e4"; lc.fillRect(0, 0, size, size);
  const edge = size * (size < 64 ? 0.03 : 0.02);
  for (let i = 0; i < 32; i++) ctx.drawImage(line, Math.cos((i / 32) * Math.PI * 2) * edge, Math.sin((i / 32) * Math.PI * 2) * edge);
  ctx.drawImage(source, dx, dy, dw, dh);

  if (maskable) {
    // La loma tapa el corte del retrato.
    ctx.fillStyle = "#7fbf5e"; ctx.beginPath(); ctx.ellipse(size * 0.5, size * 1.14, size * 0.8, size * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  }
  rig.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  return out.toDataURL("image/png");
}

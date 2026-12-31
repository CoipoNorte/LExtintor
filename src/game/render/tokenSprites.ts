import * as THREE from "three";

/** Ficha con estrella, del color de quien la da. */
export function makeCoin(color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  const disc = (r: number, fill: string) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(48, 48, r, 0, Math.PI * 2); ctx.fill(); };
  disc(46, "#8a5a1c"); disc(42, "#ffd35c"); disc(33, color);
  ctx.fillStyle = "#fff6dc";
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 10 : 23; ctx.lineTo(48 + Math.cos(a) * r, 48 + Math.sin(a) * r); }
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
}

/** Aviso rojo sobre quien se asusta. */
export function makePanicSign() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#d74d39";
  ctx.beginPath();
  ctx.arc(32, 32, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fff5e2";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.font = "800 38px system-ui";
  ctx.fillStyle = "#fff5e2";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("!", 32, 35);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.setScalar(0.34);
  return sprite;
}

import * as THREE from "three";

/**
 * Piezas blandas que comparten los minijuegos: humo que se deshace, llamas con
 * degradado, estrellas y líquidos de borde redondo. Nada usa lienzo, así
 * también funcionan en las pruebas.
 */
type Keep = <T extends { dispose: () => void }>(thing: T) => T;

/** Mancha redonda que se apaga hacia el borde. */
function softDot() {
  const n = 48, data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const x = (i % n + 0.5) / n * 2 - 1, y = (Math.floor(i / n) + 0.5) / n * 2 - 1, k = Math.max(0, 1 - Math.hypot(x, y));
    data.set([255, 255, 255, Math.round(255 * k * k * (3 - 2 * k))], i * 4);
  }
  const map = new THREE.DataTexture(data, n, n);
  map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  return map;
}
/** Humo o vapor: cada bocanada nace pequeña, crece, gira y se borra. */
export class Wisps {
  private list: THREE.Sprite[];
  constructor(scene: THREE.Scene, keep: Keep, count: number) {
    const map = keep(softDot());
    this.list = Array.from({ length: count }, () => {
      const wisp = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false })));
      wisp.visible = false; wisp.renderOrder = 4; scene.add(wisp);
      return wisp;
    });
  }
  hide() { for (const wisp of this.list) wisp.visible = false; }
  /** `t` va de 0, recién salida, a 1, deshecha. */
  put(i: number, x: number, y: number, z: number, t: number, radius: number, color: string, much = 0.7) {
    const wisp = this.list[i];
    wisp.visible = true;
    wisp.position.set(x, y, z);
    wisp.scale.setScalar(radius * 3.4 * (0.55 + t * 0.75));
    wisp.material.color.set(color);
    wisp.material.opacity = much * Math.min(1, t * 6) * (1 - t) ** 1.2;
  }
}

/** Llama: panza abajo, punta arriba, y del corazón claro a la punta encendida. Mismo centro que un cono. */
export function flameShape(radius: number, height: number, colors: readonly [base: string, middle: string, tip: string] = ["#ffd45c", "#ff9a2e", "#ef4a1c"]) {
  const points = Array.from({ length: 11 }, (_, i) => { const k = i / 10; return new THREE.Vector2(Math.max(0.0001, radius * Math.sin(Math.PI * k ** 0.62) * (1 - k * 0.25) + (i === 0 ? radius * 0.3 : 0)), (k - 0.5) * height); });
  const shape = new THREE.LatheGeometry(points, 12), at = shape.attributes.position, paint = new Float32Array(at.count * 3), [low, mid, top] = colors.map((c) => new THREE.Color(c)), c = new THREE.Color();
  for (let i = 0; i < at.count; i++) {
    const k = at.getY(i) / height + 0.5;
    // La punta se tuerce un poco: ninguna llama es un cono.
    at.setX(i, at.getX(i) + Math.sin(k * 3.4) * k * radius * 0.34);
    if (k < 0.45) c.copy(low).lerp(mid, k / 0.45); else c.copy(mid).lerp(top, (k - 0.45) / 0.55);
    c.toArray(paint, i * 3);
  }
  shape.setAttribute("color", new THREE.BufferAttribute(paint, 3));
  return shape;
}

/** Estrella de cinco puntas romas, de radio uno y de cara a +z. */
export function starShape() {
  const shape = new THREE.Shape();
  for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.52 : 1.18; shape[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r); }
  return new THREE.ShapeGeometry(shape);
}

/** Mancha de grasa: abombada, con la gota estirada hacia abajo. Radio uno. */
export function dripShape() {
  const shape = new THREE.SphereGeometry(1, 16, 12), at = shape.attributes.position;
  for (let i = 0; i < at.count; i++) { const y = at.getY(i); if (y < 0) at.setXYZ(i, at.getX(i) * (1 + y * 0.45), y * 1.75, at.getZ(i)); }
  shape.computeVertexNormals();
  return shape;
}

/** Suelo con líquido y arena: lee una cuadrícula y la dibuja sin una sola esquina. */
export class Ooze {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private data: Uint8Array;
  private map: THREE.DataTexture;
  constructor(keep: Keep, private w: number, h: number, cell: number) {
    this.data = new Uint8Array(w * h * 4);
    this.map = keep(new THREE.DataTexture(this.data, w, h));
    this.map.magFilter = this.map.minFilter = THREE.LinearFilter;
    this.mesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(w * cell, h * cell)), keep(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uMap: { value: this.map }, uSize: { value: new THREE.Vector2(w, h) }, uTime: { value: 0 }, uSand: { value: new THREE.Color("#ecc985") }, uDark: { value: new THREE.Color("#332b3d") } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; uniform vec2 uSize; uniform float uTime; uniform vec3 uSand; uniform vec3 uDark; varying vec2 vUv;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
        // Media de nueve lecturas: las casillas se funden en una mancha.
        vec2 field(vec2 uv) { vec2 s = vec2(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { float k = (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0); s += texture2D(uMap, uv + vec2(x, y) * 0.42 / uSize).rg * k; } return s / 16.0; }
        void main() {
          vec2 cell = vUv * uSize, wob = (vec2(noise(cell * 1.7), noise(cell * 1.7 + 9.0)) - 0.5) * 0.5 / uSize;
          vec2 f = field(vUv + wob), e = vec2(0.22, 0.0);
          float oil = smoothstep(0.34, 0.4, f.x), sand = smoothstep(0.34, 0.42, f.y);
          // Luz desde arriba a la izquierda, sobre el relieve de la mancha.
          vec2 up = field(vUv + wob - e.xy / uSize) - field(vUv + wob + e.xy / uSize), side = field(vUv + wob + e.yx / uSize) - field(vUv + wob - e.yx / uSize);
          float swirl = noise(cell * 0.55 + vec2(uTime * 0.12, noise(cell * 0.8 - uTime * 0.1) * 2.0));
          vec3 sheen = 0.5 + 0.5 * cos(6.283 * (swirl * 1.6 + vec3(0.0, 0.33, 0.62)));
          vec3 wet = mix(uDark, sheen * vec3(0.3, 0.32, 0.42), 0.14 + 0.2 * swirl);
          wet += smoothstep(0.02, 0.16, (side.x - up.x) * 0.5) * 0.35;
          vec3 dry = uSand * (0.86 + 0.2 * noise(cell * 14.0)) * (1.0 + clamp((side.y - up.y) * 0.55, -0.3, 0.25));
          vec3 color = mix(wet, dry, sand);
          float shade = smoothstep(0.12, 0.36, f.y) * (1.0 - sand) * (1.0 - oil) * 0.28;
          gl_FragColor = vec4(mix(vec3(0.05), color, max(oil, sand)), max(max(oil * 0.95, sand), shade));
          #include <colorspace_fragment>
        }`,
    })));
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.renderOrder = 2;
  }
  /** Fila cero, la de más arriba en pantalla. */
  paint(cells: ArrayLike<number>) {
    const { w, data } = this, h = cells.length / w;
    for (let i = 0; i < cells.length; i++) { const at = ((h - 1 - Math.floor(i / w)) * w + i % w) * 4; data[at] = cells[i] === 1 ? 255 : 0; data[at + 1] = cells[i] === 2 ? 255 : 0; data[at + 3] = 255; }
    this.map.needsUpdate = true;
  }
  tick(time: number) { this.mesh.material.uniforms.uTime.value = time; }
}

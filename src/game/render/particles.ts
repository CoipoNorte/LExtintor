import * as THREE from "three";
import { RELIEF_GLSL } from "../look/relief";

/**
 * GPU-friendly particle pool. One draw call per pool, no per-frame allocations.
 * Particle sizes are expressed in world units: the engine feeds `setScale` with
 * the pixels-per-unit of the orthographic camera, so dots keep their size
 * regardless of zoom level or device pixel ratio.
 */
export interface PoolOptions {
  max: number;
  gravity: number;
  drag: number;
  /** 0 = crisp droplet with highlight, 1 = soft puff. */
  soft: number;
  additive?: boolean;
  /** Kill particles that cross this height while falling and record the hit. */
  floorY?: number;
  fadeIn?: boolean;
  renderOrder?: number;
}

const VERT = /* glsl */ `${RELIEF_GLSL}
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;
  uniform float uScale;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vec4 world = modelMatrix * vec4(position, 1.0);
    world.y += reliefAt(world.xz);
    vec4 mv = viewMatrix * world;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uScale;
  }
`;

const FRAG = /* glsl */ `
  uniform float uSoft;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float d = dot(p, p);
    if (d > 1.0 || vAlpha < 0.004) discard;
    float crisp = 1.0 - smoothstep(0.6, 1.0, d);
    float puff = pow(1.0 - d, 1.6);
    float a = mix(crisp, puff, uSoft) * vAlpha;
    vec3 c = vColor;
    float hl = smoothstep(0.42, 0.0, length(p - vec2(-0.32, -0.34)));
    c += (1.0 - uSoft) * hl * 0.45;
    gl_FragColor = vec4(c, a);
  }
`;

export class ParticlePool {
  readonly points: THREE.Points;
  readonly hits: Array<{ x: number; z: number }> = [];
  private geometry: THREE.BufferGeometry;
  private material: THREE.ShaderMaterial;
  private positions: Float32Array;
  private colors: Float32Array;
  private sizes: Float32Array;
  private alphas: Float32Array;
  private velocities: Float32Array;
  private life: Float32Array;
  private maxLife: Float32Array;
  private size0: Float32Array;
  private size1: Float32Array;
  private alpha0: Float32Array;
  private cursor = 0;
  private alive = 0;
  private opts: PoolOptions;

  constructor(opts: PoolOptions) {
    this.opts = opts;
    const n = opts.max;
    this.positions = new Float32Array(n * 3);
    this.colors = new Float32Array(n * 3);
    this.sizes = new Float32Array(n);
    this.alphas = new Float32Array(n);
    this.velocities = new Float32Array(n * 3);
    this.life = new Float32Array(n);
    this.maxLife = new Float32Array(n);
    this.size0 = new Float32Array(n);
    this.size1 = new Float32Array(n);
    this.alpha0 = new Float32Array(n);
    for (let i = 0; i < n; i++) this.positions[i * 3 + 1] = -50;

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute("position", new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute("aColor", new THREE.BufferAttribute(this.colors, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute("aSize", new THREE.BufferAttribute(this.sizes, 1).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute("aAlpha", new THREE.BufferAttribute(this.alphas, 1).setUsage(THREE.DynamicDrawUsage));

    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { uScale: { value: 60 }, uSoft: { value: opts.soft } },
      transparent: true,
      depthWrite: false,
      blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = opts.renderOrder ?? 2;
  }

  setScale(pxPerUnit: number) {
    this.material.uniforms.uScale.value = pxPerUnit;
  }

  /** color is a 0xRRGGBB value interpreted as display (sRGB) colour. */
  spawn(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    color: number,
    size0: number,
    size1: number,
    alpha = 1
  ) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.opts.max;
    const i3 = i * 3;
    if (this.life[i] <= 0) this.alive++;
    this.positions[i3] = x;
    this.positions[i3 + 1] = y;
    this.positions[i3 + 2] = z;
    this.velocities[i3] = vx;
    this.velocities[i3 + 1] = vy;
    this.velocities[i3 + 2] = vz;
    this.colors[i3] = ((color >> 16) & 255) / 255;
    this.colors[i3 + 1] = ((color >> 8) & 255) / 255;
    this.colors[i3 + 2] = (color & 255) / 255;
    this.life[i] = life;
    this.maxLife[i] = life;
    this.size0[i] = size0;
    this.size1[i] = size1;
    this.alpha0[i] = alpha;
    this.sizes[i] = this.opts.fadeIn ? size0 * 0.5 : size0;
    this.alphas[i] = this.opts.fadeIn ? 0 : alpha;
  }

  update(dt: number) {
    this.hits.length = 0;
    if (this.alive <= 0) return;
    const { gravity, drag, floorY, fadeIn } = this.opts;
    const dragFactor = Math.max(0, 1 - drag * dt);
    let alive = 0;
    for (let i = 0; i < this.opts.max; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const i3 = i * 3;
      if (this.life[i] <= 0) {
        this.kill(i);
        continue;
      }
      this.velocities[i3 + 1] += gravity * dt;
      this.velocities[i3] *= dragFactor;
      this.velocities[i3 + 1] *= dragFactor;
      this.velocities[i3 + 2] *= dragFactor;
      this.positions[i3] += this.velocities[i3] * dt;
      this.positions[i3 + 1] += this.velocities[i3 + 1] * dt;
      this.positions[i3 + 2] += this.velocities[i3 + 2] * dt;
      if (floorY !== undefined && this.positions[i3 + 1] < floorY && this.velocities[i3 + 1] < 0) {
        if (this.hits.length < 10) this.hits.push({ x: this.positions[i3], z: this.positions[i3 + 2] });
        this.kill(i);
        continue;
      }
      const ratio = this.life[i] / this.maxLife[i];
      this.sizes[i] = this.size1[i] + (this.size0[i] - this.size1[i]) * ratio;
      let a = this.alpha0[i] * Math.min(1, ratio * 2.6);
      if (fadeIn) a *= Math.min(1, (1 - ratio) * 7);
      this.alphas[i] = a;
      alive++;
    }
    this.alive = alive;
    const attrs = this.geometry.attributes;
    attrs.position.needsUpdate = true;
    attrs.aSize.needsUpdate = true;
    attrs.aAlpha.needsUpdate = true;
    attrs.aColor.needsUpdate = true;
  }

  private kill(i: number) {
    this.life[i] = 0;
    this.alphas[i] = 0;
    this.sizes[i] = 0;
    this.positions[i * 3 + 1] = -50;
  }

  clear() {
    for (let i = 0; i < this.opts.max; i++) this.kill(i);
    this.alive = 0;
    const attrs = this.geometry.attributes;
    attrs.position.needsUpdate = true;
    attrs.aAlpha.needsUpdate = true;
    attrs.aSize.needsUpdate = true;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}

import * as THREE from "three";
import { RELIEF_GLSL } from "../look/relief";

/**
 * Instanced effects layer: flames, glows and floor decals (scorch, puddles,
 * ripples, danger rings). Everything here costs exactly three draw calls no
 * matter how many fires are burning.
 */

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
    return v;
  }
`;

const FLAME_VERT = /* glsl */ `${RELIEF_GLSL}
  attribute float aSeed;
  attribute float aHeat;
  varying vec2 vUv;
  varying float vSeed;
  varying float vHeat;
  void main() {
    vUv = uv;
    vSeed = aSeed;
    vHeat = aHeat;
    mat4 at = modelMatrix * instanceMatrix;
    vec4 world = at * vec4(position, 1.0);
    world.y += reliefAt(at[3].xz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const FLAME_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vSeed;
  varying float vHeat;
  ${NOISE}
  void main() {
    float t = uTime * (1.0 + vSeed * 0.35) + vSeed * 31.0;
    float y = vUv.y;
    float n1 = fbm(vec2(vUv.x * 2.4 + vSeed * 7.0, y * 2.0 - t * 2.3));
    float n2 = fbm(vec2(vUv.x * 5.2 - vSeed * 3.0, y * 4.6 - t * 3.8));
    float x = (vUv.x - 0.5) * 2.0;
    x += (n1 - 0.5) * 1.05 * y * y + sin(t * 1.7 + y * 3.0) * 0.06 * y;
    float base = 1.0 - pow(1.0 - min(y * 3.2, 1.0), 2.0) * 0.5;
    float profile = pow(max(0.0, 1.0 - y), 0.75) * base;
    float w = profile * (0.6 + 0.55 * n2);
    float body = 1.0 - smoothstep(w * 0.55, w, abs(x));
    body *= 1.0 - smoothstep(0.5, 0.98, y + (n2 - 0.5) * 0.6);
    body *= smoothstep(0.0, 0.07, y);
    // detached licks of flame near the tip
    float lick = smoothstep(0.62, 0.78, fbm(vec2(x * 2.0 + vSeed, y * 3.0 - t * 4.2))) * smoothstep(0.35, 0.7, y) * (1.0 - smoothstep(0.85, 1.0, y));
    lick *= 1.0 - smoothstep(0.25, 0.55, abs(x));
    body = max(body, lick * 0.9);
    float inner = 1.0 - smoothstep(w * 0.12, w * 0.5, abs(x));
    inner *= 1.0 - smoothstep(0.2, 0.75, y + (n1 - 0.5) * 0.45);
    vec3 deep = vec3(0.72, 0.13, 0.05);
    vec3 red = vec3(0.92, 0.27, 0.07);
    vec3 orange = vec3(1.0, 0.55, 0.12);
    vec3 yellow = vec3(1.0, 0.84, 0.36);
    vec3 white = vec3(1.0, 0.97, 0.84);
    vec3 col = mix(deep, red, smoothstep(0.0, 0.35, body));
    col = mix(col, orange, smoothstep(0.35, 0.85, body) * (0.55 + 0.45 * vHeat));
    col = mix(col, yellow, inner * (0.35 + 0.65 * vHeat));
    col = mix(col, white, inner * inner * smoothstep(0.55, 1.0, vHeat) * 0.75);
    float a = smoothstep(0.04, 0.32, body);
    if (a < 0.01) discard;
    gl_FragColor = vec4(col, a);
  }
`;

const GLOW_VERT = /* glsl */ `${RELIEF_GLSL}
  attribute float aAlpha;
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    vUv = uv;
    vAlpha = aAlpha;
    mat4 at = modelMatrix * instanceMatrix;
    vec4 world = at * vec4(position, 1.0);
    world.y += reliefAt(at[3].xz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const GLOW_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    float d = length(vUv * 2.0 - 1.0);
    float a = pow(max(0.0, 1.0 - d), 2.2) * vAlpha;
    if (a < 0.004) discard;
    vec3 col = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.78, 0.4), pow(max(0.0, 1.0 - d), 3.0));
    gl_FragColor = vec4(col, a);
  }
`;

const DECAL_VERT = /* glsl */ `${RELIEF_GLSL}
  attribute float aAlpha;
  attribute float aMode;
  attribute float aSeed;
  attribute vec3 aColor;
  varying vec2 vUv;
  varying float vAlpha;
  varying float vMode;
  varying float vSeed;
  varying vec3 vColor;
  void main() {
    vUv = uv;
    vAlpha = aAlpha;
    vMode = aMode;
    vSeed = aSeed;
    vColor = aColor;
    mat4 at = modelMatrix * instanceMatrix;
    vec4 world = at * vec4(position, 1.0);
    world.y += reliefAt(at[3].xz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const DECAL_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vAlpha;
  varying float vMode;
  varying float vSeed;
  varying vec3 vColor;
  ${NOISE}
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float d = length(p);
    float a = 0.0;
    vec3 col = vColor;
    if (vMode < 0.5) {
      // scorch mark
      float n = fbm(p * 2.6 + vSeed * 13.0);
      a = (1.0 - smoothstep(0.25 + n * 0.45, 1.0, d)) * (0.55 + 0.25 * n);
    } else if (vMode < 1.5) {
      // water puddle
      float n = fbm(p * 2.2 + vSeed * 9.0);
      float edge = 0.6 + n * 0.4;
      a = (1.0 - smoothstep(edge - 0.1, edge, d)) * 0.6;
      float rim = smoothstep(edge - 0.2, edge - 0.04, d) * (1.0 - smoothstep(edge - 0.04, edge, d));
      float hl = smoothstep(0.32, 0.0, length(p - vec2(-0.28, 0.3)));
      float shimmer = 0.5 + 0.5 * sin(d * 16.0 - uTime * 2.6 + vSeed * 6.0);
      col = mix(col, vec3(0.96, 1.0, 1.0), hl * 0.65 + rim * 0.5 + shimmer * 0.06);
    } else if (vMode < 2.5) {
      // ripple ring
      a = smoothstep(0.74, 0.88, d) * (1.0 - smoothstep(0.9, 1.0, d));
    } else {
      // danger ring with marching dashes and a hot inner haze
      float ring = smoothstep(0.86, 0.91, d) * (1.0 - smoothstep(0.96, 1.0, d));
      float ang = atan(p.y, p.x);
      float dash = step(0.42, fract(ang / 6.28318 * 26.0 + uTime * 0.45));
      float haze = (1.0 - smoothstep(0.0, 0.92, d)) * 0.1 + smoothstep(0.55, 0.9, d) * (1.0 - step(0.9, d)) * 0.12;
      a = ring * mix(0.3, 1.0, dash) + haze;
    }
    a *= vAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, a);
  }
`;

export const DECAL_SCORCH = 0;
export const DECAL_PUDDLE = 1;
export const DECAL_RIPPLE = 2;
export const DECAL_RING = 3;

const tmpMatrix = new THREE.Matrix4();
const tmpPos = new THREE.Vector3();
const tmpScale = new THREE.Vector3();
const flatQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));

export class FxLayer {
  readonly flames: THREE.InstancedMesh;
  readonly glows: THREE.InstancedMesh;
  readonly decals: THREE.InstancedMesh;
  private flameMat: THREE.ShaderMaterial;
  private glowMat: THREE.ShaderMaterial;
  private decalMat: THREE.ShaderMaterial;
  private flameSeed: Float32Array;
  private flameHeat: Float32Array;
  private glowAlpha: Float32Array;
  private decalAlpha: Float32Array;
  private decalMode: Float32Array;
  private decalSeed: Float32Array;
  private decalColor: Float32Array;
  private nFlame = 0;
  private nGlow = 0;
  private nDecal = 0;
  private billboard = new THREE.Quaternion();
  private geometries: THREE.BufferGeometry[] = [];

  constructor(maxFlames = 48, maxGlows = 40, maxDecals = 110) {
    const flameGeo = new THREE.PlaneGeometry(1, 1);
    flameGeo.translate(0, 0.5, 0);
    this.flameSeed = new Float32Array(maxFlames);
    this.flameHeat = new Float32Array(maxFlames);
    flameGeo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(this.flameSeed, 1).setUsage(THREE.DynamicDrawUsage));
    flameGeo.setAttribute("aHeat", new THREE.InstancedBufferAttribute(this.flameHeat, 1).setUsage(THREE.DynamicDrawUsage));
    this.flameMat = new THREE.ShaderMaterial({
      vertexShader: FLAME_VERT,
      fragmentShader: FLAME_FRAG,
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
    });
    this.flames = new THREE.InstancedMesh(flameGeo, this.flameMat, maxFlames);
    this.flames.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.flames.frustumCulled = false;
    this.flames.renderOrder = 4;
    this.flames.count = 0;

    const glowGeo = new THREE.PlaneGeometry(1, 1);
    this.glowAlpha = new Float32Array(maxGlows);
    glowGeo.setAttribute("aAlpha", new THREE.InstancedBufferAttribute(this.glowAlpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.glowMat = new THREE.ShaderMaterial({
      vertexShader: GLOW_VERT,
      fragmentShader: GLOW_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.glows = new THREE.InstancedMesh(glowGeo, this.glowMat, maxGlows);
    this.glows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.glows.frustumCulled = false;
    this.glows.renderOrder = 5;
    this.glows.count = 0;

    const decalGeo = new THREE.PlaneGeometry(1, 1);
    this.decalAlpha = new Float32Array(maxDecals);
    this.decalMode = new Float32Array(maxDecals);
    this.decalSeed = new Float32Array(maxDecals);
    this.decalColor = new Float32Array(maxDecals * 3);
    decalGeo.setAttribute("aAlpha", new THREE.InstancedBufferAttribute(this.decalAlpha, 1).setUsage(THREE.DynamicDrawUsage));
    decalGeo.setAttribute("aMode", new THREE.InstancedBufferAttribute(this.decalMode, 1).setUsage(THREE.DynamicDrawUsage));
    decalGeo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(this.decalSeed, 1).setUsage(THREE.DynamicDrawUsage));
    decalGeo.setAttribute("aColor", new THREE.InstancedBufferAttribute(this.decalColor, 3).setUsage(THREE.DynamicDrawUsage));
    this.decalMat = new THREE.ShaderMaterial({
      vertexShader: DECAL_VERT,
      fragmentShader: DECAL_FRAG,
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.decals = new THREE.InstancedMesh(decalGeo, this.decalMat, maxDecals);
    this.decals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.decals.frustumCulled = false;
    this.decals.renderOrder = 1;
    this.decals.count = 0;

    this.geometries.push(flameGeo, glowGeo, decalGeo);
  }

  addTo(scene: THREE.Object3D) {
    scene.add(this.decals, this.flames, this.glows);
  }

  setBillboard(q: THREE.Quaternion) {
    this.billboard.copy(q);
  }

  begin(time: number) {
    this.flameMat.uniforms.uTime.value = time;
    this.decalMat.uniforms.uTime.value = time;
    this.nFlame = 0;
    this.nGlow = 0;
    this.nDecal = 0;
  }

  flame(x: number, y: number, z: number, w: number, h: number, seed: number, heat: number) {
    if (this.nFlame >= this.flameSeed.length) return;
    const i = this.nFlame++;
    tmpPos.set(x, y, z);
    tmpScale.set(w, h, 1);
    tmpMatrix.compose(tmpPos, this.billboard, tmpScale);
    this.flames.setMatrixAt(i, tmpMatrix);
    this.flameSeed[i] = seed;
    this.flameHeat[i] = heat;
  }

  glow(x: number, y: number, z: number, size: number, alpha: number, flat = false) {
    if (this.nGlow >= this.glowAlpha.length) return;
    const i = this.nGlow++;
    tmpPos.set(x, y, z);
    tmpScale.set(size, size, 1);
    tmpMatrix.compose(tmpPos, flat ? flatQuat : this.billboard, tmpScale);
    this.glows.setMatrixAt(i, tmpMatrix);
    this.glowAlpha[i] = alpha;
  }

  decal(mode: number, x: number, y: number, z: number, size: number, alpha: number, color: number, seed = 0) {
    if (this.nDecal >= this.decalAlpha.length) return;
    const i = this.nDecal++;
    tmpPos.set(x, y, z);
    tmpScale.set(size, size, 1);
    tmpMatrix.compose(tmpPos, flatQuat, tmpScale);
    this.decals.setMatrixAt(i, tmpMatrix);
    this.decalAlpha[i] = alpha;
    this.decalMode[i] = mode;
    this.decalSeed[i] = seed;
    this.decalColor[i * 3] = ((color >> 16) & 255) / 255;
    this.decalColor[i * 3 + 1] = ((color >> 8) & 255) / 255;
    this.decalColor[i * 3 + 2] = (color & 255) / 255;
  }

  end() {
    this.flames.count = this.nFlame;
    this.glows.count = this.nGlow;
    this.decals.count = this.nDecal;
    const mark = (mesh: THREE.InstancedMesh, names: string[]) => {
      mesh.instanceMatrix.needsUpdate = true;
      for (const name of names) {
        (mesh.geometry.getAttribute(name) as THREE.InstancedBufferAttribute).needsUpdate = true;
      }
    };
    if (this.nFlame) mark(this.flames, ["aSeed", "aHeat"]);
    if (this.nGlow) mark(this.glows, ["aAlpha"]);
    if (this.nDecal) mark(this.decals, ["aAlpha", "aMode", "aSeed", "aColor"]);
  }

  dispose() {
    for (const geometry of this.geometries) geometry.dispose();
    this.flameMat.dispose();
    this.glowMat.dispose();
    this.decalMat.dispose();
  }
}

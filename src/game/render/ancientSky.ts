import * as THREE from "three";
import type { FxLayer } from "./fx";
import { CLIMATES, climateAt, type ClimateInfo } from "../dialogue/natureLines";
import type { ParticlePool } from "./particles";

/** Luz de cada momento: cielo, suelo, ambiente, sol y fuerza de los rayos. */
interface Mood { sky: number; soil: number; hemi: number; amb: number; ambient: number; sun: number; beam: number; rays: number; wind: number }
const MOODS: Record<ClimateInfo["id"], Mood> = {
  neblina: { sky: 0xdfe9e6, soil: 0x55604e, hemi: 1.35, amb: 0xdce8ea, ambient: 0.5, sun: 0xeef2e6, beam: 0.9, rays: 0.55, wind: 0.05 },
  llovizna: { sky: 0xb9cfd6, soil: 0x3d4a40, hemi: 1.2, amb: 0xb4cbd6, ambient: 0.45, sun: 0xd3e2e6, beam: 0.85, rays: 0.4, wind: 0.25 },
  viento: { sky: 0xe3efd2, soil: 0x40502f, hemi: 1.15, amb: 0xe6efc9, ambient: 0.32, sun: 0xfff0c4, beam: 1.7, rays: 0.9, wind: 1 },
  atardecer: { sky: 0xffd9b0, soil: 0x5a4640, hemi: 1.15, amb: 0xffc09a, ambient: 0.42, sun: 0xffb06a, beam: 1.75, rays: 0.95, wind: 0.12 },
  luciernagas: { sky: 0x8fa6e6, soil: 0x2c3a52, hemi: 1.35, amb: 0x90a4e0, ambient: 0.75, sun: 0xb4c6ff, beam: 0.85, rays: 0.3, wind: 0.04 },
  primavera: { sky: 0xf2f7da, soil: 0x4c5f36, hemi: 1.3, amb: 0xfff1cf, ambient: 0.36, sun: 0xffeebd, beam: 1.75, rays: 1, wind: 0.1 },
};
const PETALS = [0xf8c6d0, 0xfff6f2, 0xf3b1c0];
const LEAVES = [0x8fae5a, 0xd9a24a, 0xb5743c, 0x6f9a4c];
/** Rayo sin bordes: se apaga donde la superficie se ve de canto y en las dos puntas. */
const RAY = {
  vertexShader: `
    varying vec3 vNormal; varying vec3 vView; varying float vHigh;
    void main() {
      vec4 p = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalMatrix * normal;
      vView = isOrthographic ? vec3(0.0, 0.0, 1.0) : -p.xyz;
      vHigh = uv.y;
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: `
    uniform vec3 tint; uniform float power;
    varying vec3 vNormal; varying vec3 vView; varying float vHigh;
    void main() {
      float soft = pow(abs(dot(normalize(vNormal), normalize(vView))) * 1.15, 2.6);
      float ends = smoothstep(0.0, 0.14, vHigh) * (1.0 - smoothstep(0.35, 1.0, vHigh));
      gl_FragColor = vec4(tint * power * soft * ends, 1.0);
    }`,
};
/** Repite el bosque en casillas de 16 metros alrededor de `center`. */
const near = (at: number, center: number) => center + ((((at - center) % 16) + 16) % 16) - 8;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export interface SkyLights { hemi: THREE.HemisphereLight; ambient: THREE.AmbientLight; sun: THREE.DirectionalLight }
interface Tools { fx: FxLayer; puffs: ParticlePool; confetti: ParticlePool; ripple: (x: number, z: number, size: number) => void }

/** El tiempo del bosque antiguo: seis momentos por hora, con sus rayos de luz. */
export class AncientSky {
  /** Minuto del reloj. Las pruebas lo cambian. */
  clock = () => { const now = new Date(); return now.getMinutes() + now.getSeconds() / 60; };
  index: number;
  private rays: Array<{ mesh: THREE.Mesh; mat: THREE.ShaderMaterial; seed: number }> = [];
  private trash: Array<{ dispose: () => void }> = [];
  private rain = 0;
  private drift = 0;

  constructor(private world: THREE.Object3D, private lights: SkyLights, private tools: Tools) {
    this.index = climateAt(this.clock());
    const geometry = new THREE.CylinderGeometry(0.55, 1.25, 13, 12, 1, true).translate(0, 6.3, 0);
    this.trash.push(geometry);
    // Rayos que se cuelan entre las copas, todos con la misma inclinación.
    for (const [i, [x, z, s]] of ([[2.4, -1.6, 1.3], [-2.8, 1.2, 1], [0.4, 2.6, 0.8], [-8, -4.6, 1.1], [8.6, -3, 0.9], [5.8, 8, 1.2], [-6.6, 8.4, 1], [0.8, -11.4, 1.2], [-12.6, 2, 0.9], [12.4, 2.6, 1]] as const).entries()) {
      const mat = new THREE.ShaderMaterial({ ...RAY, uniforms: { tint: { value: new THREE.Color() }, power: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.position.set(x, 0, z);
      mesh.scale.set(s, 1, s);
      mesh.rotation.set(-0.16, 0, -0.3);
      mesh.renderOrder = 5;
      mesh.userData.dynamic = true;
      world.add(mesh);
      this.trash.push(mat);
      this.rays.push({ mesh, mat, seed: i * 1.9 });
    }
    this.light();
  }

  get climate() { return CLIMATES[this.index]; }
  get wind() { return MOODS[this.climate.id].wind; }
  get night() { return this.climate.id === "luciernagas"; }

  light() {
    const mood = MOODS[this.climate.id];
    const { hemi, ambient, sun } = this.lights;
    hemi.color.set(mood.sky);
    hemi.groundColor.set(mood.soil);
    hemi.intensity = mood.hemi;
    ambient.color.set(mood.amb);
    ambient.intensity = mood.ambient;
    sun.color.set(mood.sun);
    sun.intensity = mood.beam;
    for (const { mat } of this.rays) (mat.uniforms.tint.value as THREE.Color).set(mood.sun);
  }

  /** Avanza el momento. Devuelve true justo cuando cambia. */
  update(dt: number, t: number, player: { x: number; z: number }): boolean {
    const now = climateAt(this.clock());
    const changed = now !== this.index;
    if (changed) {
      this.index = now;
      this.light();
    }
    const { id } = this.climate;
    const mood = MOODS[id];
    for (const { mat, seed } of this.rays) mat.uniforms.power.value = mood.rays * (0.62 + Math.sin(t * 0.35 + seed) * 0.16);
    const { puffs, confetti, fx, ripple } = this.tools;
    if (id === "neblina") {
      this.drift += dt * 11;
      while (this.drift > 1) {
        this.drift--;
        puffs.spawn(player.x + rand(-9, 7), rand(0.15, 0.7), player.z + rand(-8, 8), rand(0.15, 0.45), rand(-0.12, 0.02), rand(-0.15, 0.15), rand(5, 7), 0xe9f1ef, 1.3, rand(2.8, 4.2), 0.3);
      }
    } else if (id === "llovizna") {
      this.rain += dt * 60;
      while (this.rain > 1) {
        this.rain--;
        const x = player.x + rand(-7, 6);
        const z = player.z + rand(-7, 6);
        confetti.spawn(x, rand(3.4, 4.6), z, -0.35, -3.4, -0.1, 0.8, 0xcfe6f2, 0.045, 0.04, 0.6);
        if (Math.random() < 0.13) ripple(x, z, rand(0.25, 0.45));
      }
    } else if (id === "viento" || id === "primavera") {
      const windy = id === "viento";
      this.drift += dt * (windy ? 11 : 4);
      while (this.drift > 1) {
        this.drift--;
        const colors = windy ? LEAVES : PETALS;
        puffs.spawn(player.x + rand(-8, 3), rand(1, 3.6), player.z + rand(-6, 6), windy ? rand(2.4, 4) : rand(0.2, 0.6), windy ? rand(-0.9, 0.2) : rand(-0.95, -0.6), rand(-0.4, 0.4), rand(2, 3.2), colors[Math.floor(Math.random() * colors.length)], 0.1, 0.08, 0.95);
      }
    } else if (id === "luciernagas") {
      for (let i = 0; i < 44; i++) {
        // Cada una da vueltas en su rincón; siempre hay alguna cerca de quien mira.
        const x = near(i * 7.31 + Math.sin(t * 0.6 + i) * 0.6, player.x);
        const z = near(i * 4.57 + Math.cos(t * 0.5 + i * 1.7) * 0.6, player.z);
        const y = 0.7 + (i % 5) * 0.28 + Math.sin(t * 0.8 + i * 1.3) * 0.3;
        const blink = Math.max(0, Math.sin(t * 1.3 + i * 2.1));
        fx.glow(x, y, z, 0.62, 0.35 + blink * 0.65);
        fx.glow(x, y, z, 0.24, 0.5 + blink * 0.5);
        if (i % 3 === 0) fx.glow(x, 0.07, z, 2.4, blink * 0.3, true);
      }
      fx.glow(player.x, 0.06, player.z, 3.4, 0.2, true);
    } else if (Math.random() < dt * 2) puffs.spawn(player.x + rand(-5, 5), rand(0.5, 2), player.z + rand(-5, 5), 0.1, 0.05, 0, 3, 0xffd9a0, 0.05, 0.04, 0.8);
    return changed;
  }

  dispose() {
    for (const { mesh } of this.rays) this.world.remove(mesh);
    for (const item of this.trash) item.dispose();
    this.trash = [];
    this.rays = [];
  }
}

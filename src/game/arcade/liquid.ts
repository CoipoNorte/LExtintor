import * as THREE from "three";

/**
 * Líquido que se comporta como tal. Cada punto del hilo es agua que salió del
 * pico hace un rato: por eso cae en curva, se afina al acelerar, llega con un
 * frente y, al dejar de servir, se corta arriba y termina de caer. Donde toca,
 * hace ondas y saltan gotas.
 */
const G = 7, RINGS = 22, SIDES = 10, DROPS = 14, WAVES = 3;
export interface LiquidLook { color: string; /** 1 es opaco: leche, chocolate, metal. */ opacity?: number; /** Metal fundido: luz propia. */ hot?: boolean }
/** Brillo húmedo y borde claro: lo que distingue el agua del plástico. */
export function wet({ color, opacity = 1, hot }: LiquidLook): THREE.MeshPhongMaterial {
  const m = new THREE.MeshPhongMaterial({ color, specular: hot ? "#fff2b0" : "#ffffff", shininess: 110, transparent: opacity < 1, opacity });
  if (hot) { m.emissive.set(color); m.emissiveIntensity = 0.85; }
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.2);
      outgoingLight += rim * ${hot ? "vec3(.5,.32,.08)" : "vec3(.26)"};
      diffuseColor.a = mix(diffuseColor.a, 1.0, rim * .6);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `wet${hot ? 1 : 0}`;
  return m;
}
/** Segundos que tarda en caer `h`, saliendo a `v`. */
export const fallTime = (h: number, v: number) => h <= 0 ? 0 : (Math.sqrt(v * v + 2 * G * h) - v) / G;
/** Cuánto se afina: el mismo caudal, más rápido, ocupa menos. */
export const thinning = (t: number, v: number) => Math.sqrt(v / (v + G * t));

const spot = new THREE.Vector3();
/** Lo que queda dentro de un recipiente inclinado: su cara siempre está a nivel, aunque la olla no. */
export function levelIn(face: THREE.Object3D, vessel: THREE.Object3D, radius: number, bottom: number, rim: number, height: number) {
  const lean = Math.min(1.3, Math.abs(vessel.rotation.z)), wall = Math.min(rim, height + radius * Math.tan(lean)), s = Math.sin(lean);
  const long = Math.min(2 * radius / Math.cos(lean), s > 0.01 ? (wall - bottom) / s : Infinity);
  spot.set(radius, wall, 0).applyEuler(vessel.rotation).add(vessel.position);
  face.position.set(spot.x - long / 2, spot.y, spot.z); face.scale.set(long / 2, 1, radius * Math.min(1, 0.72 + 0.28 * long * Math.cos(lean) / (2 * radius)));
}

const DOWN = 0.75;
export class Liquid {
  readonly group = new THREE.Group();
  /** Hay líquido tocando la superficie. */
  landing = false;
  private jet: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhongMaterial>;
  private drops: THREE.InstancedMesh;
  private waves: THREE.Mesh[] = [];
  private bits = Array.from({ length: DROPS }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, size: 0 }));
  private from = new THREE.Vector3();
  private push = new THREE.Vector2();
  private surface = 0;
  private wide = 0.05;
  private flow = 0;
  /** Hace cuánto salió la primera gota del hilo y, si se cortó, la última. */
  private head = 0;
  private tail = 0;
  private live = false;
  private time = 0;
  private cue = 0;
  private wave = 0;
  private m = new THREE.Matrix4();

  constructor(look: LiquidLook) {
    const geometry = new THREE.BufferGeometry(), n = (RINGS + 1) * SIDES;
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const index: number[] = [];
    for (let r = 0; r < RINGS; r++) for (let s = 0; s < SIDES; s++) { const a = r * SIDES + s, b = r * SIDES + (s + 1) % SIDES; index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES); }
    geometry.setIndex(index);
    this.jet = new THREE.Mesh(geometry, wet(look));
    this.jet.frustumCulled = false; this.jet.renderOrder = 2; this.jet.visible = false;
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), this.jet.material, DROPS);
    this.drops.frustumCulled = false; this.drops.renderOrder = 2; this.drops.visible = false;
    this.group.add(this.jet, this.drops);
    for (let i = 0; i < WAVES; i++) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: look.hot ? "#fff0a0" : "#ffffff", transparent: true, opacity: 0, depthWrite: false }));
      ring.renderOrder = 3; ring.visible = false; ring.userData.age = 9; this.waves.push(ring); this.group.add(ring);
    }
  }
  set color(value: string) { this.jet.material.color.set(value); }
  get flowing() { return this.live; }

  /** Sale del pico `from` hacia `push`, con caudal `flow`, y cae hasta `surface`. */
  run(dt: number, from: THREE.Vector3, push: { x: number; z: number }, surface: number, flow: number, wide: number) {
    if (flow > 0.06) {
      if (!this.live || this.tail > 0) { this.head = this.live && this.tail < 0.06 ? this.head : 0; this.tail = 0; this.live = true; }
      this.from.copy(from); this.push.set(push.x, push.z); this.flow = flow; this.wide = wide;
    } else if (this.live && this.tail === 0) this.tail = 1e-4;
    this.surface = surface;
    this.tick(dt);
  }
  /** Sin servir: se corta y lo que quedaba en el aire termina de caer. */
  update(dt: number) { if (this.live && this.tail === 0) this.tail = 1e-4; this.tick(dt); }
  private tick(dt: number) {
    this.time += dt;
    if (this.live && this.flow > 0 && this.tail > 0) this.tail += dt;
    const total = fallTime(this.from.y - this.surface, DOWN);
    if (this.live) { this.head += dt; if (this.tail >= total || total <= 0) this.live = false; }
    this.landing = this.live && this.head >= total;
    this.jet.visible = this.live;
    if (this.live) this.shape(Math.min(this.tail, total), Math.min(this.head, total));
    if (this.landing) this.splash(dt, total);
    this.settle(dt);
  }

  private point(t: number) { return { x: this.from.x + this.push.x * t, y: this.from.y - DOWN * t - G * t * t / 2, z: this.from.z + this.push.y * t }; }
  private shape(t0: number, t1: number) {
    const { position, normal } = this.jet.geometry.attributes, { time } = this;
    for (let r = 0; r <= RINGS; r++) {
      const k = r / RINGS, t = t0 + (t1 - t0) * k, p = this.point(t), fade = Math.min(1, t / 0.25);
      // Ondas que bajan con el agua: su fase va con el momento en que salió cada punto.
      const born = time - t, ripple = 1 + (Math.sin(born * 31) * 0.1 + Math.sin(born * 53 + 1) * 0.07) * fade;
      const sway = fade * this.wide * 0.35, sx = Math.sin(born * 13) * sway, sz = Math.cos(born * 11) * sway;
      // Puntas redondeadas: la del frente y la de la cola, cuando se ha cortado.
      const lead = this.landing ? 1 : Math.sqrt(Math.max(0, 1 - Math.max(0, (k - 0.86) / 0.14) ** 2)), trail = this.tail > 0.001 ? Math.sqrt(Math.min(1, k / 0.16)) : Math.sqrt(Math.min(1, (k + 0.015) / 0.09));
      // Al llegar se abre un poco sobre la superficie.
      const foot = this.landing ? 1 + Math.max(0, (k - 0.93) / 0.07) ** 2 * 0.9 : 1;
      const radius = this.wide * 1.45 * (0.55 + this.flow * 0.45) * thinning(t, DOWN) * ripple * lead * trail * foot;
      for (let s = 0; s < SIDES; s++) {
        const a = s / SIDES * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), i = r * SIDES + s;
        // Recién salido es una lengua ancha; en el aire se vuelve redondo.
        const flat = 1 + (1 - fade) * 0.45;
        position.setXYZ(i, p.x + sx + c * radius, p.y, p.z + sz + d * radius * flat);
        normal.setXYZ(i, c, 0.12, d);
      }
    }
    position.needsUpdate = normal.needsUpdate = true;
  }
  private splash(dt: number, total: number) {
    const at = this.point(total), power = 0.5 + this.flow * 0.5;
    if ((this.cue -= dt) <= 0) {
      this.cue = 0.05 / power;
      const b = this.bits.find((d) => d.size <= 0);
      if (b) { const a = Math.random() * 6.28, v = 0.25 + Math.random() * 0.4; Object.assign(b, { x: at.x, y: this.surface + 0.01, z: at.z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 0.75 + Math.random() * 0.75, size: this.wide * (0.16 + Math.random() * 0.22) }); }
    }
    if ((this.wave -= dt) <= 0) {
      this.wave = 0.24;
      const ring = this.waves.reduce((a, b) => (a.userData.age > b.userData.age ? a : b));
      ring.userData.age = 0; ring.position.set(at.x, this.surface + 0.012, at.z);
    }
  }
  private settle(dt: number) {
    let any = false;
    this.bits.forEach((b, i) => {
      if (b.size > 0) { b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < this.surface) b.size = 0; else any = true; }
      // La gota se estira en el sentido en que va.
      const s = Math.max(0, b.size); this.drops.setMatrixAt(i, this.m.makeScale(s, s * (1 + Math.min(1, Math.abs(b.vy) * 0.5)), s).setPosition(b.x, b.y, b.z));
    });
    this.drops.visible = any; this.drops.instanceMatrix.needsUpdate = true;
    for (const ring of this.waves) {
      const age = ring.userData.age += dt, k = age / 0.75;
      ring.visible = k < 1;
      if (ring.visible) { ring.position.y = this.surface + 0.012; ring.scale.setScalar(this.wide * (1.2 + k * 5)); (ring.material as THREE.MeshBasicMaterial).opacity = (1 - k) ** 2 * 0.42; }
    }
  }
  dispose() {
    this.group.removeFromParent();
    this.jet.geometry.dispose(); this.jet.material.dispose(); this.drops.geometry.dispose(); this.drops.dispose();
    for (const w of this.waves) { w.geometry.dispose(); (w.material as THREE.Material).dispose(); }
  }
}

/**
 * Un río visto desde arriba: ondas que bajan con la corriente, vetas de luz y
 * espuma que lame la orilla. `run` avanza el agua; `half` es media anchura.
 */
export class RiverWater extends THREE.MeshLambertMaterial {
  private shift = { value: 0 };
  private clock = { value: 0 };
  constructor(color: THREE.ColorRepresentation, half: number) {
    super({ color });
    this.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uShift: this.shift, uClock: this.clock, uHalf: { value: half } });
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vRiver;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRiver = (modelMatrix * vec4(position, 1.0)).xz;");
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
        varying vec2 vRiver; uniform float uShift, uClock, uHalf;
        float hash2(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.3); return fract(p.x * p.y); }
        float lump(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y); }`)
        .replace("#include <color_fragment>", `#include <color_fragment>
        vec2 q = vec2(vRiver.x, vRiver.y - uShift);
        float edge = abs(vRiver.x) / uHalf, bend = lump(q * vec2(0.5, 0.35)) * 2.0;
        float a = lump(vec2(q.x * 1.7 + bend, q.y * 0.75)), b2 = lump(vec2(q.x * 3.1 - bend, q.y * 1.3 + uClock * 0.35));
        // Más hondo al centro, más claro donde la onda da la luz.
        diffuseColor.rgb *= mix(0.86, 1.1, smoothstep(0.1, 0.95, edge)) * (0.92 + a * 0.16);
        float glint = smoothstep(0.045, 0.0, abs(a - b2)) * smoothstep(0.35, 0.7, lump(q * 0.8 + 7.0));
        float lap = smoothstep(0.93, 0.97, edge + (b2 - 0.5) * 0.09 + sin(uClock * 1.3 + q.y) * 0.008);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.99, 0.98), clamp(glint * 0.42 + lap * 0.6, 0.0, 0.8));`);
    };
    this.customProgramCacheKey = () => "river";
  }
  /** Se reinicia de tanto en tanto para no perder precisión en el celular. */
  run(dt: number, flow: number) { this.shift.value = (this.shift.value + dt * flow) % 4096; this.clock.value = (this.clock.value + dt) % 4096; }
}

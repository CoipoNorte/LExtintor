import * as THREE from "three";

/**
 * Relieve: el juego camina siempre en un plano y aquí se le da altura a todo lo
 * que se dibuja (suelo, casas, gente, agua y sombras) con una misma función, en
 * la tarjeta gráfica y en el código. Las alturas se cuentan desde quien juega:
 * así ninguna cámara necesita saber que hay cerros.
 */
export interface Relief {
  /** Perfil a lo largo del mapa: [z, altura], de norte a sur. Entre dos puntos, la cuesta es suave. */
  knots: ReadonlyArray<readonly [z: number, height: number]>;
  /** Escalón de roca (o presa). Al poniente de `ramp[0]` se vuelve una cuesta que se puede subir. */
  cliff?: { z: number; rise: number; ramp: readonly [from: number, to: number]; slope: number };
  /** Cuánto ondulan las curvas de nivel. */
  wave: number;
}
const KNOTS = 8;
const uniforms = {
  /** Altura de quien juega, encendido, onda y largo de la cuesta. */
  uRelief: { value: new THREE.Vector4() },
  uKnots: { value: Array.from({ length: KNOTS }, () => new THREE.Vector2()) },
  /** Escalón: z, subida y dónde deja de ser cuesta. */
  uCliff: { value: new THREE.Vector4() },
};
export const reliefUniforms = uniforms;
let now: Relief | null = null, base = 0, high = 0;

const smooth = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Medio ancho del escalón en esa x: angosto en la roca, largo en la cuesta. */
const half = (r: Relief, x: number) => { const c = r.cliff!; return c.slope + (0.7 - c.slope) * smooth(c.ramp[0], c.ramp[1], x); };
export function heightOf(r: Relief, x: number, z: number): number {
  const at = z + Math.sin(x * 0.07) * r.wave;
  let h = r.knots[0][1];
  for (let i = 1; i < r.knots.length; i++) h += (r.knots[i][1] - r.knots[i - 1][1]) * smooth(r.knots[i - 1][0], r.knots[i][0], at);
  if (r.cliff) { const w = half(r, x); h += r.cliff.rise * (1 - smooth(r.cliff.z - w, r.cliff.z + w, z)); }
  return h;
}
/** Diferencia de altura entre ese punto y quien juega. */
export const liftAt = (x: number, z: number) => (now ? heightOf(now, x, z) - base : 0);
/** Va en la receta de los sombreadores: donde todo es llano, el relieve ni se compila. */
export const reliefMark = () => (now ? "h" : "");

/** Los materiales de sombra los crea el motor por dentro: se apuntan al nacer para poder rehacerlos. */
const shades = new Set<THREE.Material>();
export const noteShade = (material: THREE.Material) => { if (material instanceof THREE.MeshDepthMaterial) shades.add(material); };

export function setRelief(relief: Relief | null | undefined) {
  if (!!relief !== !!now) for (const m of shades) m.needsUpdate = true;
  now = relief ?? null; base = 0; high = 0;
  if (!now) { uniforms.uRelief.value.set(0, 0, 0, 1); return; }
  uniforms.uKnots.value.forEach((v, i) => {
    const last = now!.knots.length - 1, k = now!.knots[Math.min(i, last)];
    v.set(k[0] + Math.max(0, i - last), k[1]);
  });
  const c = now.cliff;
  if (c) uniforms.uCliff.value.set(c.z, c.rise, c.ramp[0], c.ramp[1]); else uniforms.uCliff.value.set(0, 0, 0, 1);
  uniforms.uRelief.value.set(0, 0, now.wave, c?.slope ?? 1);
  high = Math.max(...now.knots.map(([, h]) => h)) + (c?.rise ?? 0);
}
/** Cada cuadro: dónde está quien juega. */
export function standAt(x: number, z: number) { if (now) base = uniforms.uRelief.value.x = heightOf(now, x, z); }
/** Solo el mapa tiene relieve: los minijuegos y los retratos, no. */
export function withRelief(on: boolean, paint: () => void) {
  uniforms.uRelief.value.y = on && now ? 1 : 0;
  try { paint(); } finally { uniforms.uRelief.value.y = 0; }
}

/** Función `reliefAt( xz )` para cualquier sombreador. */
export const RELIEF_GLSL = /* glsl */ `
#ifndef RELIEF
float reliefAt( vec2 p ) { return 0.; }
#else
uniform vec4 uRelief; uniform vec2 uKnots[${KNOTS}]; uniform vec4 uCliff;
float reliefAt( vec2 p ) {
  if ( uRelief.y < .5 ) return 0.;
  float at = p.y + sin( p.x * .07 ) * uRelief.z, h = uKnots[0].y;
  for ( int i = 1; i < ${KNOTS}; i ++ ) h += ( uKnots[i].y - uKnots[i - 1].y ) * smoothstep( uKnots[i - 1].x, uKnots[i].x, at );
  float w = mix( uRelief.w, .7, smoothstep( uCliff.z, uCliff.w, p.x ) );
  return h + uCliff.y * ( 1. - smoothstep( uCliff.x - w, uCliff.x + w, p.y ) ) - uRelief.x;
}
#endif`;
const RAISE = /* glsl */ `#include <project_vertex>
  float reliefUp = 0.;
  if ( uRelief.y > .5 ) {
    vec4 reliefPos = vec4( transformed, 1. );
    #ifdef USE_INSTANCING
      reliefPos = instanceMatrix * reliefPos;
    #endif
    reliefUp = reliefAt( ( modelMatrix * reliefPos ).xz );
    mvPosition.xyz += ( viewMatrix * vec4( 0., reliefUp, 0., 0. ) ).xyz;
    gl_Position = projectionMatrix * mvPosition;
  }`;
const SHADE = /* glsl */ `#include <worldpos_vertex>
  #if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
    worldPosition.y += reliefUp;
  #endif`;
// Un cartel que mira a cámara se levanta entero, desde su centro.
const SPRITE = "vec4 mvPosition = modelViewMatrix[ 3 ];";
export function raise(shader: { vertexShader: string; uniforms: Record<string, unknown> }) {
  if (!now) return;
  Object.assign(shader.uniforms, uniforms);
  let code = shader.vertexShader = `#define RELIEF\n${shader.vertexShader}`;
  if (code.includes(SPRITE)) code = code.replace(SPRITE, `${SPRITE}\n  mvPosition.xyz += ( viewMatrix * vec4( 0., reliefAt( modelMatrix[ 3 ].xz ), 0., 0. ) ).xyz;`);
  else if (code.includes("#include <project_vertex>")) code = code.replace("#include <project_vertex>", RAISE).replace("#include <worldpos_vertex>", SHADE);
  else return; // Los sombreadores propios ya llaman a `reliefAt`.
  shader.vertexShader = code.replace("#include <common>", `#include <common>\n${RELIEF_GLSL}`);
}

// Lo que se levanta también cambia de sitio para decidir si entra en cuadro.
const inside = THREE.Frustum.prototype.intersectsSphere;
const moved = new THREE.Sphere();
THREE.Frustum.prototype.intersectsSphere = function (sphere) {
  if (!now || uniforms.uRelief.value.y < 0.5) return inside.call(this, sphere);
  moved.copy(sphere);
  moved.center.y += liftAt(sphere.center.x, sphere.center.z);
  // Una pieza grande cruza varias alturas; una pequeña, apenas.
  moved.radius += Math.min(high, sphere.radius * 0.8);
  return inside.call(this, moved);
};

const ROCK = new THREE.Color("#a3917a"), HILL = new THREE.Color("#7f9a58"), DRY = new THREE.Color("#b3a765"), LOW = new THREE.Color("#74935a");
/** Suelo del mapa en malla fina, teñido según la altura y lo empinado. */
export function terrain(relief: Relief, half: number, north: number, south: number): THREE.Mesh {
  const [nx, nz] = [Math.ceil(half * 2 / 2.4), Math.ceil((south - north) / 0.9)];
  const position: number[] = [], normal: number[] = [], color: number[] = [], index: number[] = [], tint = new THREE.Color(), n = new THREE.Vector3();
  const top = Math.max(1, ...relief.knots.map(([, h]) => h)) + (relief.cliff?.rise ?? 0);
  for (let k = 0; k <= nz; k++) for (let i = 0; i <= nx; i++) {
    const x = -half + (i / nx) * half * 2, z = north + (k / nz) * (south - north), h = heightOf(relief, x, z);
    const [sx, sz] = [(heightOf(relief, x + 0.3, z) - h) / 0.3, (heightOf(relief, x, z + 0.3) - h) / 0.3];
    n.set(-sx, 1, -sz).normalize();
    position.push(x, 0.004, z); normal.push(n.x, n.y, n.z);
    const patch = Math.sin(x * 0.13 + z * 0.21) + Math.sin(x * 0.31 - z * 0.17);
    tint.copy(LOW).lerp(HILL, Math.min(1, h / top)).lerp(DRY, Math.max(0, patch - 0.7) * 0.3).lerp(ROCK, smooth(0.75, 1.5, Math.hypot(sx, sz)));
    color.push(tint.r, tint.g, tint.b);
    if (i < nx && k < nz) { const a = k * (nx + 1) + i, b = a + nx + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.userData.dynamic = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  return mesh;
}

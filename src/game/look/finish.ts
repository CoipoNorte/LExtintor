import * as THREE from "three";
import type { Ambience, ToneId } from "./prefs";
import { hookSurfaces, setSurfaces, surface, surfaceRecipe } from "./surface";

/**
 * Acabado de la imagen. Sin efectos de pantalla se dibuja directo, igual de
 * rápido que siempre. Con ellos: escena → oclusión y niebla a media resolución
 * → resplandor a un cuarto → mezcla con tinta y mapeo tonal.
 */
const TONE: Record<ToneId, [THREE.ToneMapping, number]> = {
  cine: [THREE.ACESFilmicToneMapping, 1.08], soft: [THREE.AgXToneMapping, 1.5], vivid: [THREE.NeutralToneMapping, 0.95], flat: [THREE.LinearToneMapping, 0.8],
};
const VERT = "varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4( position.xy, 0., 1. ); }";
const SPACE = /* glsl */ `
varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 uProjInv; uniform vec2 uPixel; uniform float uOrtho;
vec3 viewAt( vec2 uv ) { vec4 p = uProjInv * vec4( vec3( uv, texture2D( tDepth, uv ).x ) * 2. - 1., 1. ); return p.xyz / p.w; }`;
const AIR = /* glsl */ `
${SPACE}
uniform float uAo, uFog, uScale, uTime; uniform mat4 uWorld; uniform vec3 uFocus; uniform vec4 uHull; uniform sampler2D tNoise;
void main() {
  float depth = texture2D( tDepth, vUv ).x;
  vec2 result = vec2( 1., 0. );
  if ( depth < 1. || ( uFog > 0. && uOrtho < .5 ) ) {
    vec3 P = viewAt( vUv );
    float grain = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) );
    if ( uAo > 0. && depth < 1. ) {
      // Normal con el vecino más cercano en profundidad: no se rompe en los bordes.
      vec3 r = viewAt( vUv + vec2( uPixel.x, 0. ) ) - P, l = P - viewAt( vUv - vec2( uPixel.x, 0. ) );
      vec3 u = viewAt( vUv + vec2( 0., uPixel.y ) ) - P, d = P - viewAt( vUv - vec2( 0., uPixel.y ) );
      vec3 N = normalize( cross( abs( r.z ) < abs( l.z ) ? r : l, abs( u.z ) < abs( d.z ) ? u : d ) );
      const float R = .6;
      float reach = min( R * uScale / ( uOrtho > .5 ? 1. : max( .3, - P.z ) ), .11 ), sum = 0.;
      for ( int i = 0; i < 10; i ++ ) {
        float a = ( float( i ) + grain ) * 2.399963, k = sqrt( ( float( i ) + .5 ) / 10. );
        vec3 v = viewAt( vUv + vec2( cos( a ) * uPixel.x / uPixel.y, sin( a ) ) * k * reach ) - P;
        float far = length( v );
        sum += max( 0., dot( N, v ) / max( far, 1e-4 ) - .12 ) * smoothstep( R * 1.3, R * .2, far );
      }
      result.x = clamp( 1. - sum * .2, .35, 1. );
    }
    if ( uFog > 0. ) {
      vec3 W = ( uWorld * vec4( P, 1. ) ).xyz;
      vec3 eye = ( uWorld * vec4( uOrtho > .5 ? vec3( P.xy, 0. ) : vec3( 0. ), 1. ) ).xyz;
      vec3 ray = W - eye; float len = min( length( ray ), 60. ); ray = normalize( ray );
      const float TOP = 2.;
      // Solo se recorre el tramo que pasa por dentro de la capa de bruma.
      float from = eye.y > TOP ? ( ray.y < 0. ? ( TOP - eye.y ) / ray.y : len ) : 0.;
      float span = min( len - from, 26. );
      if ( span > 0. ) {
        float dens = 0.;
        for ( int i = 0; i < 6; i ++ ) {
          vec3 p = eye + ray * ( from + span * ( float( i ) + grain ) / 6. );
          float puff = texture2D( tNoise, p.xz * .014 + p.y * .03 + uTime * vec2( .0075, .004 ) ).g * .7 + texture2D( tNoise, p.xz * .045 - uTime * .01 + p.y * .05 ).g * .3;
          dens += smoothstep( .42, .78, puff ) * exp( - max( p.y, 0. ) * 1.2 ) * smoothstep( 1.6, 6.5, distance( p.xz, uFocus.xz ) )
            * smoothstep( 0., 1.5, max( abs( p.x - uHull.x ) - uHull.z, abs( p.z - uHull.y ) - uHull.w ) );
        }
        result.y = ( 1. - exp( - dens / 6. * span * .42 ) ) * uFog;
      }
    }
  }
  gl_FragColor = vec4( result, 0., 1. );
}`;
const BRIGHT = /* glsl */ `
varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uStep;
void main() {
  vec3 c = vec3( 0. );
  for ( int x = 0; x < 2; x ++ ) for ( int y = 0; y < 2; y ++ ) c += min( texture2D( tMap, vUv + ( vec2( x, y ) - .5 ) * uStep ).rgb, vec3( 6. ) ) * .25;
  float light = dot( c, vec3( .3, .55, .15 ) );
  // Lo muy claro, y lo cálido y encendido: así brilla el fuego y no el papel.
  float k = smoothstep( 1.25, 2.2, light ) + smoothstep( .55, 1.1, c.r - c.b * 1.4 ) * smoothstep( .55, 1., light );
  gl_FragColor = vec4( c * min( k, 1. ), 1. );
}`;
const BLUR = /* glsl */ `
varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uStep;
void main() {
  vec3 c = texture2D( tMap, vUv ).rgb * .16;
  for ( int i = 1; i < 6; i ++ ) { float w = exp( - float( i * i ) * .085 ) * .147; vec2 o = uStep * ( float( i ) * 1.6 ); c += ( texture2D( tMap, vUv + o ).rgb + texture2D( tMap, vUv - o ).rgb ) * w; }
  gl_FragColor = vec4( c, 1. );
}`;
const MIX = /* glsl */ `
${SPACE}
uniform sampler2D tMap, tAir, tBloom; uniform float uAir, uBloom, uInk; uniform vec2 uAirPixel; uniform vec3 uFogColor;
void main() {
  vec4 color = texture2D( tMap, vUv );
  if ( uAir > 0. ) {
    vec2 air = vec2( 0. );
    for ( int x = 0; x < 2; x ++ ) for ( int y = 0; y < 2; y ++ ) air += texture2D( tAir, vUv + ( vec2( x, y ) * 2. - 1. ) * uAirPixel ).xy * .25;
    color.rgb *= mix( vec3( .3, .2, .24 ), vec3( 1. ), air.x );
    color.rgb = mix( color.rgb, uFogColor * color.a, air.y );
  }
  if ( uInk > 0. ) {
    float z = viewAt( vUv ).z;
    vec2 px = uPixel * uInk;
    float e = abs( viewAt( vUv + vec2( px.x, 0. ) ).z + viewAt( vUv - vec2( px.x, 0. ) ).z - 2. * z ) + abs( viewAt( vUv + vec2( 0., px.y ) ).z + viewAt( vUv - vec2( 0., px.y ) ).z - 2. * z );
    float edge = uOrtho > .5 ? .14 : max( .05, - z * .03 );
    float ink = smoothstep( edge, edge * 2.4, e ) * ( uOrtho > .5 ? 1. : smoothstep( 45., 14., - z ) );
    color.rgb = mix( color.rgb, color.rgb * .18 + vec3( .018, .01, .008 ), ink * .8 * color.a );
  }
  if ( uBloom > 0. ) { vec3 glow = texture2D( tBloom, vUv ).rgb * uBloom; color.rgb += glow; color.a = min( 1., color.a + dot( glow, vec3( .33 ) ) ); }
  gl_FragColor = color;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export interface ShotInfo { /** El mapa, con sus ríos y su aire libre. */ smooth?: boolean; world: boolean; outdoors: boolean; /** Naturaleza sin pintar: lleva grano y relieve. */ earth?: boolean; water: boolean; focus: { x: number; y: number; z: number }; fog: THREE.Color; time: number; /** El edificio: dentro no entra la bruma. */ hull?: { x: number; z: number; w: number; d: number } }
export class Finish {
  private prefs: Ambience | null = null;
  private stage: THREE.WebGLRenderTarget | null = null;
  private air: THREE.WebGLRenderTarget | null = null;
  private glow: THREE.WebGLRenderTarget[] = [];
  private mirror: THREE.WebGLRenderTarget | null = null;
  private quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)));
  private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private screen = new THREE.Scene();
  private mats: Record<"air" | "bright" | "blur" | "mix", THREE.ShaderMaterial>;
  private twins = new Map<string, THREE.OrthographicCamera | THREE.PerspectiveCamera>();
  private size = new THREE.Vector2();
  private lit: THREE.Scene | null = null;
  private worn = new WeakMap<THREE.Scene, string>();

  constructor(private renderer: THREE.WebGLRenderer, private mobile: boolean) {
    hookSurfaces();
    const make = (fragmentShader: string, own: Record<string, unknown>) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: Object.fromEntries(Object.entries(own).map(([k, value]) => [k, { value }])) });
    const space = () => ({ tDepth: null, uProjInv: new THREE.Matrix4(), uPixel: new THREE.Vector2(), uOrtho: 1 });
    this.mats = {
      air: make(AIR, { ...space(), tNoise: surface.uNoise.value, uAo: 0, uFog: 0, uScale: 1, uTime: 0, uWorld: new THREE.Matrix4(), uFocus: new THREE.Vector3(), uHull: new THREE.Vector4() }),
      bright: make(BRIGHT, { tMap: null, uStep: new THREE.Vector2() }), blur: make(BLUR, { tMap: null, uStep: new THREE.Vector2() }),
      mix: make(MIX, { ...space(), tMap: null, tAir: null, tBloom: null, uAir: 0, uBloom: 0, uInk: 0, uAirPixel: new THREE.Vector2(), uFogColor: new THREE.Color() }),
    };
    this.quad.frustumCulled = false;
    this.screen.add(this.quad);
  }
  set(prefs: Ambience) {
    this.prefs = prefs; this.lit = null;
    setSurfaces(prefs);
    const [tone, exposure] = TONE[prefs.tone];
    this.renderer.toneMapping = tone; this.renderer.toneMappingExposure = exposure;
    if (!prefs.mirror) { this.mirror?.dispose(); this.mirror = null; }
    if (!this.heavy(true)) this.free();
  }
  private heavy(outdoors: boolean) { const p = this.prefs; return !!p && (p.ao || p.bloom || p.ink || p.fog && outdoors); }

  /** Compila aparte lo que pedirá el primer cuadro de esta escena, con el mismo destino que tendrá al dibujarla. */
  warm(scene: THREE.Scene, camera: THREE.Camera, outdoors: boolean): Promise<unknown> {
    const { renderer } = this;
    renderer.getDrawingBufferSize(this.size);
    renderer.setRenderTarget(this.prefs && this.heavy(outdoors) ? this.fit() : null);
    try { return renderer.compileAsync(scene, camera); } finally { renderer.setRenderTarget(null); }
  }
  render(scene: THREE.Scene, camera: THREE.Camera, info: ShotInfo) {
    const { renderer, prefs } = this;
    const view = camera as THREE.OrthographicCamera | THREE.PerspectiveCamera;
    surface.uTime.value = info.time % 1000;
    surface.uEarth.value = info.world && info.earth ? 1 : 0;
    surface.uGround.value = info.world && !info.smooth ? 1 : 0;
    if (this.worn.get(scene) !== surfaceRecipe()) {
      // Cambió la receta: los materiales de esta escena se vuelven a preparar.
      if (this.worn.has(scene)) scene.traverse((o) => { const worn = (o as THREE.Mesh).material; if (worn) for (const m of [worn].flat()) m.needsUpdate = true; });
      this.worn.set(scene, surfaceRecipe());
    }
    if (!prefs) { renderer.render(scene, camera); return; }
    if (this.lit !== scene) {
      this.lit = scene;
      scene.traverse((o) => { if (o instanceof THREE.DirectionalLight && o.castShadow) { o.shadow.radius = prefs.shadows ? 4.5 : 1; } });
    }
    renderer.getDrawingBufferSize(this.size);
    surface.uMirror.value = 0;
    if (prefs.mirror && info.world && info.water) this.reflect(scene, view);
    if (!this.heavy(info.world && info.outdoors)) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
    const stage = this.fit();
    renderer.setRenderTarget(stage); renderer.render(scene, camera);

    const ortho = view instanceof THREE.OrthographicCamera;
    const { air, bright, blur, mix } = this.mats;
    const pixel = new THREE.Vector2(1 / stage.width, 1 / stage.height);
    for (const { uniforms: u } of [air, mix]) { u.tDepth.value = stage.depthTexture; u.uProjInv.value.copy(view.projectionMatrixInverse); u.uPixel.value.copy(pixel); u.uOrtho.value = ortho ? 1 : 0; }
    const fog = prefs.fog && info.world && info.outdoors;
    if (prefs.ao || fog) {
      const u = air.uniforms;
      u.uAo.value = prefs.ao ? 1 : 0; u.uFog.value = fog ? 0.85 : 0; u.uTime.value = info.time % 1000;
      u.uScale.value = view.projectionMatrix.elements[5] / 2; u.uWorld.value.copy(view.matrixWorld); u.uFocus.value.set(info.focus.x, info.focus.y, info.focus.z);
      const { hull } = info; if (hull) u.uHull.value.set(hull.x, hull.z, hull.w / 2, hull.d / 2); else u.uHull.value.set(0, 0, -900, -900);
      this.pass(air, this.air!);
    }
    if (prefs.bloom) {
      const [a, b] = this.glow;
      bright.uniforms.tMap.value = stage.texture; bright.uniforms.uStep.value.copy(pixel).multiplyScalar(2); this.pass(bright, a);
      for (const wide of [1, 2.2]) {
        blur.uniforms.tMap.value = a.texture; blur.uniforms.uStep.value.set(wide / a.width, 0); this.pass(blur, b);
        blur.uniforms.tMap.value = b.texture; blur.uniforms.uStep.value.set(0, wide / a.height); this.pass(blur, a);
      }
    }
    const u = mix.uniforms;
    u.tMap.value = stage.texture; u.tAir.value = this.air!.texture; u.tBloom.value = this.glow[0].texture;
    u.uAir.value = prefs.ao || fog ? 1 : 0; u.uBloom.value = prefs.bloom ? 0.75 : 0; u.uInk.value = prefs.ink ? Math.max(1, stage.height / 900) : 0;
    u.uAirPixel.value.copy(pixel).multiplyScalar(1.5); u.uFogColor.value.copy(info.fog);
    this.pass(mix, null);
  }
  private pass(material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.screen, this.flat);
  }
  /** Segunda vista, reflejada en el plano del agua, a media resolución. */
  private reflect(scene: THREE.Scene, view: THREE.OrthographicCamera | THREE.PerspectiveCamera) {
    const { renderer } = this;
    const [w, h] = [Math.max(1, this.size.x >> 1), Math.max(1, this.size.y >> 1)];
    this.mirror ??= new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
    if (this.mirror.width !== w || this.mirror.height !== h) this.mirror.setSize(w, h);
    let twin = this.twins.get(view.type);
    if (!twin) this.twins.set(view.type, twin = view.clone());
    const LEVEL = 0.098;
    view.updateMatrixWorld();
    const at = new THREE.Vector3().setFromMatrixPosition(view.matrixWorld);
    const dir = new THREE.Vector3(); view.getWorldDirection(dir);
    const up = new THREE.Vector3(0, 1, 0).transformDirection(view.matrixWorld);
    at.y = 2 * LEVEL - at.y; dir.y *= -1; up.y *= -1;
    twin.up.copy(up); twin.position.copy(at); twin.lookAt(at.clone().add(dir));
    twin.updateMatrixWorld();
    twin.projectionMatrix.copy(view.projectionMatrix); twin.projectionMatrixInverse.copy(view.projectionMatrixInverse);
    surface.uMirrorMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(twin.projectionMatrix).multiply(twin.matrixWorldInverse);
    const shadows = renderer.shadowMap.autoUpdate;
    surface.uMirrorMap.value = null; surface.uFloor.value = LEVEL + 0.03;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(this.mirror); renderer.render(scene, twin);
    renderer.shadowMap.autoUpdate = shadows;
    surface.uFloor.value = -1000; surface.uMirrorMap.value = this.mirror.texture; surface.uMirror.value = 1;
  }
  private fit() {
    const { x: w, y: h } = this.size;
    if (!this.stage) {
      this.stage = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.mobile ? 0 : 4, depthTexture: new THREE.DepthTexture(w, h) });
      this.air = new THREE.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false });
      this.glow = [0, 1].map(() => new THREE.WebGLRenderTarget(w >> 2, h >> 2, { type: THREE.HalfFloatType, depthBuffer: false }));
    } else if (this.stage.width !== w || this.stage.height !== h) {
      this.stage.setSize(w, h); this.air!.setSize(w >> 1, h >> 1); for (const g of this.glow) g.setSize(w >> 2, h >> 2);
    }
    return this.stage;
  }
  private free() { this.stage?.depthTexture?.dispose(); this.stage?.dispose(); this.air?.dispose(); for (const g of this.glow) g.dispose(); this.stage = this.air = null; this.glow = []; }
  dispose() { this.free(); this.mirror?.dispose(); this.mirror = null; surface.uMirror.value = 0; surface.uMirrorMap.value = null; this.quad.geometry.dispose(); for (const m of Object.values(this.mats)) m.dispose(); }
}

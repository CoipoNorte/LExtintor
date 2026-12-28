import * as THREE from "three";
import { noteShade, raise, reliefMark } from "./relief";
import type { Ambience } from "./prefs";

/**
 * Acabado común de todas las superficies: relieve esculpido, ruido, luz de
 * borde, dispersión interna y reflejo del agua. Se engancha una sola vez a los
 * materiales de three; encender o apagar algo solo cambia un número, sin
 * recompilar nada.
 */
export const surface = {
  uNoise: { value: null as THREE.Texture | null },
  uMirror: { value: 0 }, uMirrorMap: { value: null as THREE.Texture | null }, uMirrorMat: { value: new THREE.Matrix4() },
  /** Al dibujar el reflejo no se pinta nada por debajo del agua. */
  uFloor: { value: -1000 }, uTime: { value: 0 },
  /** 1 en plena naturaleza y en los lugares elegantes, con su veta; 0 donde paredes y muebles van pintados y lisos. */
  uEarth: { value: 0 },
  /** Lo que se pisa lleva siempre el grano y las manchas del Forestal, aunque alrededor todo sea liso. */
  uGround: { value: 0 },
};
/** Ruido en mosaico, hecho una vez: grano en rojo y relieve, más ancho, en verde. */
function noiseTexture(n = 128) {
  const layer = (cells: number) => {
    const grid = Array.from({ length: cells * cells }, () => Math.random());
    const at = (x: number, y: number) => grid[((y + cells) % cells) * cells + ((x + cells) % cells)];
    const ease = (t: number) => t * t * (3 - 2 * t);
    return (px: number, py: number) => {
      const [x, y] = [px / n * cells, py / n * cells]; const [i, j] = [Math.floor(x), Math.floor(y)]; const [u, v] = [ease(x - i), ease(y - j)];
      return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
    };
  };
  const [a, b, c, d] = [layer(8), layer(32), layer(12), layer(24)];
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) data.set([(a(x, y) * 0.6 + b(x, y) * 0.4) * 255, (c(x, y) * 0.7 + d(x, y) * 0.3) * 255, 0, 255], (y * n + x) * 4);
  const texture = new THREE.DataTexture(data, n, n);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true; texture.needsUpdate = true;
  return texture;
}
const VARY = "varying vec3 vAmb; varying vec3 vAmbLocal; varying float vLook;";
const PLACE = /* glsl */ `
  vec4 ambAt = vec4( transformed, 1. );
  #ifdef USE_INSTANCING
    ambAt = instanceMatrix * ambAt;
  #endif
  vAmb = ( modelMatrix * ambAt ).xyz; if ( vAmb.y > 500. ) vAmb.y -= 1000.; vAmbLocal = position; vLook = aLook;`;
// Los personajes llevan el ruido pegado al cuerpo; el mapa, al mundo.
const HEAD = /* glsl */ `
${VARY}
uniform float uMirror, uFloor, uTime, uEarth, uGround; uniform mat4 uMirrorMat; uniform sampler2D uNoise;
#ifdef MIRROR
  uniform sampler2D uMirrorMap;
#endif
#ifdef TOON
  #define AMB_ROUGH 1.
  #define AMB_UV ( vAmbLocal.xy * .9 + vAmbLocal.z * vec2( .53, .71 ) )
#else
  // Suelo: bajo y mirando al cielo. Paredes, muebles y techos se quedan fuera.
  float ambGround() {
    vec3 up = normalize( cross( dFdx( vAmb ), dFdy( vAmb ) ) );
    return uGround * smoothstep( .9, .98, abs( up.y ) ) * ( 1. - smoothstep( .1, .16, abs( vAmb.y ) ) );
  }
  #define AMB_ROUGH max( uEarth, ambGround() )
  #define AMB_UV ( vAmb.xz * .2 + vAmb.y * vec2( .11, .17 ) )
#endif`;
const CLIP = "if ( vAmb.y < uFloor ) discard;";
const GRAIN = /* glsl */ `diffuseColor.rgb *= 1. + ( texture2D( uNoise, AMB_UV ).r - .5 ) * .26 * AMB_ROUGH * vec3( 1.05, 1., .82 );
#ifndef TOON
  {
    // Manchas anchas de borde irregular, como la tierra pisada del bosque.
    float ambWide = texture2D( uNoise, vAmb.xz * .034 ).g * .72 + texture2D( uNoise, vAmb.xz * .11 + .3 ).r * .28;
    float ambBlot = smoothstep( .5, .56, ambWide ) - smoothstep( .44, .38, ambWide );
    diffuseColor.rgb *= 1. + ambBlot * .05 * ambGround() * vec3( .9, 1., 1.25 );
  }
#endif`;
/**
 * Materiales con dibujo, solo donde toca: corteza en los troncos, sillares en
 * las murallas de piedra y vetas en el mármol. Lo demás sigue liso.
 */
const LOOK = /* glsl */ `
#ifndef TOON
  if ( vLook > .5 ) {
    vec3 lookN = abs( normalize( cross( dFdx( vAmb ), dFdy( vAmb ) ) ) );
    float lookFar = 1. - smoothstep( .012, .05, length( fwidth( vAmb ) ) );
    if ( vLook < 3.5 ) {
      vec3 lookAxis = vLook < 1.5 ? vec3( 1., 0., 0. ) : vLook < 2.5 ? vec3( 0., 1., 0. ) : vec3( 0., 0., 1. );
      float lookAlong = dot( vAmb, lookAxis ), lookAcross = dot( vAmb * ( 1. - lookAxis ), vec3( 1., .83, 1.13 ) );
      float lookBend = texture2D( uNoise, vec2( lookAlong * .35, lookAcross * .5 ) ).g - .5;
      float lookFib = texture2D( uNoise, vec2( lookAcross * 2.1 + lookBend * .16, lookAlong * .22 ) ).r;
      float lookCut = 1. - smoothstep( .75, .9, dot( lookN, lookAxis ) );
      float lookGap = smoothstep( .43, .34, lookFib ), lookTop = smoothstep( .56, .68, lookFib );
      diffuseColor.rgb *= 1. + lookCut * ( lookTop * .16 - lookGap * .3 ) * mix( .45, 1., lookFar );
    } else if ( vLook < 4.5 ) {
      vec2 lookUv = lookN.y > .7 ? vAmb.xz : lookN.x > lookN.z ? vAmb.zy : vAmb.xy;
      float lookRow = floor( lookUv.y / .24 );
      float lookX = lookUv.x / .46 + fract( lookRow * .5 ) + ( fract( sin( lookRow * 12.99 ) * 43.7 ) - .5 ) * .3;
      vec2 lookIn = abs( vec2( fract( lookX ), fract( lookUv.y / .24 ) ) - .5 );
      float lookRub = ( texture2D( uNoise, lookUv * 1.4 ).g - .5 ) * .07;
      float lookJoint = max( smoothstep( .44, .475, lookIn.x + lookRub ), smoothstep( .4, .46, lookIn.y + lookRub ) );
      float lookTone = fract( sin( dot( vec2( floor( lookX ), lookRow ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - .5;
      float lookGrit = texture2D( uNoise, lookUv * .9 ).r - .5;
      diffuseColor.rgb *= ( 1. + lookTone * .2 + lookGrit * .24 ) * mix( 1., .66, lookJoint * mix( .4, 1., lookFar ) );
    } else {
      vec2 lookUv = lookN.y > .7 ? vAmb.xz : vec2( vAmb.x + vAmb.z, vAmb.y );
      float lookWarp = texture2D( uNoise, lookUv * .16 ).g * 2.6 + texture2D( uNoise, lookUv * .5 ).r * .8;
      float lookVein = 1. - abs( sin( ( lookUv.x * .8 + lookUv.y * 1.3 ) * 1.5 + lookWarp * 3.4 ) );
      float lookThin = pow( lookVein, 9. ), lookSoft = pow( lookVein, 2.5 );
      diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( .62, .58, .6 ), lookThin * .75 + lookSoft * .14 );
    }
  }
#endif`;
const SCULPT = /* glsl */ `
  {
    float ambH = texture2D( uNoise, AMB_UV * 1.3 + .4 ).g;
    vec3 ambSx = dFdx( - vViewPosition ), ambSy = dFdy( - vViewPosition );
    vec3 ambR1 = cross( ambSy, normal ), ambR2 = cross( normal, ambSx );
    float ambDet = dot( ambSx, ambR1 ) * faceDirection;
    vec3 ambG = sign( ambDet ) * ( dFdx( ambH ) * ambR1 + dFdy( ambH ) * ambR2 );
    #ifdef TOON
      ambG *= .012;
    #else
      ambG *= .085 * AMB_ROUGH;
    #endif
    normal = normalize( abs( ambDet ) * normal - ambG );
  }`;
const LIGHT = /* glsl */ `
  vec3 ambV = isOrthographic ? vec3( 0., 0., 1. ) : normalize( vViewPosition );
  float ambFace = pow( 1. - saturate( dot( normal, ambV ) ), 3. );
  #if NUM_DIR_LIGHTS > 0
    vec3 ambC = directionalLights[ 0 ].color * RECIPROCAL_PI, ambL = directionalLights[ 0 ].direction;
    float ambUp = .5 + .5 * dot( normal, ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz );
    #ifdef TOON
      float ambWho = 1., ambLeaf = 0.;
    #else
      float ambLeaf = smoothstep( .015, .12, diffuseColor.g - max( diffuseColor.r, diffuseColor.b ) ), ambWho = .28;
    #endif
    #ifdef AMB_RIM
    outgoingLight += ambFace * ambUp * ambWho * ambC * mix( diffuseColor.rgb, vec3( 1., .94, .82 ), .55 );
    #endif
    #ifdef AMB_SSS
    {
      float ambDot = dot( normal, ambL );
      float ambWrap = saturate( ( ambDot + .55 ) / 1.55 ) - saturate( ambDot );
      float ambBack = pow( saturate( dot( ambV, - ambL ) ), 4. ) * .4;
      vec3 ambTint = mix( vec3( 1., .5, .36 ), vec3( .8, 1., .3 ), ambLeaf );
      outgoingLight += diffuseColor.rgb * ambTint * ambC * ( ambWrap + ambBack ) * max( ambWho, ambLeaf ) * .8;
    }
    #endif
  #endif
  #ifdef MIRROR
    if ( uMirror > 0. ) {
      vec4 ambM = uMirrorMat * vec4( vAmb, 1. );
      vec2 ambW = vec2( texture2D( uNoise, vAmb.xz * .3 + uTime * .035 ).g, texture2D( uNoise, vAmb.zx * .3 - uTime * .03 ).g ) - .5;
      vec4 ambR = texture2D( uMirrorMap, ambM.xy / ambM.w + ambW * .014 );
      outgoingLight = mix( outgoingLight, ambR.rgb, min( ambR.a, 1. ) * uMirror * mix( .42, .85, ambFace ) );
    }
  #endif`;

let hooked = false;
/** Lo encendido, en una palabra: lo apagado ni siquiera entra en el sombreador. */
let recipe = "";
export const surfaceRecipe = () => recipe + reliefMark();
export function hookSurfaces() {
  if (hooked) return;
  hooked = true;
  surface.uNoise.value = noiseTexture();
  THREE.Material.prototype.customProgramCacheKey = surfaceRecipe;
  THREE.Material.prototype.onBeforeCompile = function (shader) {
    noteShade(this);
    raise(shader);
    if (!recipe || !/#define (LAMBERT|TOON)\b/.test(shader.fragmentShader)) return;
    const has = (letter: string) => recipe.includes(letter);
    Object.assign(shader.uniforms, surface);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\nattribute float aLook;\n${VARY}`).replace("#include <project_vertex>", `#include <project_vertex>\n${PLACE}`);
    let code = shader.fragmentShader.replace("#include <common>", `${has("r") ? "#define AMB_RIM\n" : ""}${has("s") ? "#define AMB_SSS\n" : ""}#include <common>\n${HEAD}`);
    code = code.replace("#include <color_fragment>", `#include <color_fragment>\n${has("m") ? CLIP : ""}\n${LOOK}\n${has("g") ? GRAIN : ""}`);
    if (has("c")) code = code.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${SCULPT}`);
    if (has("r") || has("s") || has("m")) code = code.replace("#include <opaque_fragment>", `${LIGHT}\n#include <opaque_fragment>`);
    shader.fragmentShader = code;
  };
}
// Si el juego se aligera solo, el suelo conserva su grano: es barato y es su seña de identidad.
export function setSurfaces(a: Ambience) {
  // La "t" va siempre: los materiales con dibujo no dependen de los efectos.
  recipe = `t${a.sculpt ? "c" : ""}${a.grain || a.auto ? "g" : ""}${a.rim ? "r" : ""}${a.sss ? "s" : ""}${a.mirror ? "m" : ""}`;
  if (!a.mirror) surface.uMirror.value = 0;
}

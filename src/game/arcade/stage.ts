import * as THREE from "three";
import { buildGlove, gripAt, type GloveKind } from "./glove";
import type { ScenarioId } from "../world/scenarios";
import type { ActivityHud } from "../rules/campSpots";
import type { ActionSfx } from "../audio/audio";
import type { Builder } from "../render/builder";
import type { CoinBag } from "../rules/casino";
import { MODE_HINT, type GameMode } from "../input/gameControls";
import type { HeroId, HeroKind } from "../actors/hero";
import { mergeSolid } from "../render/mergeSolid";
import type { RabbitCostume } from "../actors/npc";
import type { RabbitLook } from "../actors/rabbitCast";
import { Tasting } from "./tasting";
import { Epilogue, EPILOGUE, EPILOGUES } from "./epilogue";
import type { FlatId } from "./flat";
import { cupLine, palLine, type CupNotes, TASTING, type Dish, type Taste } from "./tastingLines";

/**
 * Escenario propio para los minijuegos del sendero: cada uno trae su paisaje,
 * su cámara y sus reglas. El motor solo le pasa los mandos y lo dibuja.
 */
export type ArcadeId = FlatId | "hide" | "dive" | "kayak" | "crossing" | "olympic" | "piano" | "cocoa" | "herbal" | "metro" | "vista" | "dress" | "cast" | "crane" | "powder" | "stars" | "sort" | "stream" | "wires" | "breakers" | "air" | "thermal" | "forge" | "maze" | "frenzy" | "kart" | "pans" | "rush" | "hood" | "pizza" | "tray" | "fuel" | "spill" | "unload" | "wash" | "tires" | "bow" | "canoe" | "snails" | "birds" | "bees" | "carrots" | "ants" | "photo" | "grapes" | "chop" | "stack" | "skip" | "kite" | "coffee" | "retro" | "roulette" | "slots" | "water" | "matcha" | "tennis" | "pingpong" | "falcon";
export interface ArcadeHost {
  mobile: boolean;
  builder: Builder;
  heroId: HeroId;
  heroKind: HeroKind;
  heroName: string;
  pal: { name: string; look: RabbitLook; costume?: RabbitCostume } | null;
  best: Readonly<Record<string, number>>;
  /** Apunta una marca y dice si es la mejor. */
  keep: (id: string, value: number, low?: boolean) => boolean;
  sfx: (name: "click" | "pickup" | "thud" | "hit" | "bow" | "splash" | "cheese" | "clear" | "boom" | "rescue", volume?: number) => void;
  nature: (name: "chirp" | "flutter" | "plop" | "gust", volume?: number) => void;
  bell: () => void;
  buzz: (pattern: number | number[]) => void;
  speak: (ch: string) => void;
  /** Sonidos de acción: disparos, chorros y explosiones. */
  fx?: (name: ActionSfx, volume?: number) => void;
  /** Control elegido para este juego. */
  mode?: GameMode;
  /** Estaciones donde el Metro aún no para. */
  shut?: readonly string[];
  /** Quien manda en los fogones cuando se cocina en el restaurante y no en el campamento. */
  cook?: string;
  /** Bucear por gusto, en el mar o en un lago: nada se cuenta ni se paga. */
  calm?: "sea" | "lake";
  /** MiPudu abierto desde la mochila: sin prisa ni medallas. */
  pocket?: boolean;
  /** Qué se fotografía. */
  subject?: number;
  /** Captura el centro de la escena; `half` es medio lado, en medias alturas de pantalla. */
  shot?: (scene: THREE.Scene, camera: THREE.Camera, half: number, species: number) => void;
  /** Lo que se gana jugando y se lleva al mundo. */
  reward?: (id: ArcadeId, count: number) => void;
  /** El Metro llegó: se sale en otro mapa. */
  travel?: (station: string) => void;
  /** Dónde se está: cada lugar tiene su canción y su paisaje. */
  zone?: ScenarioId | null;
  /** Quienes andan cerca y pueden sumarse. */
  /** Flora está de verdad junto a quien juega. */
  flora?: boolean;
  crowd?: ReadonlyArray<{ name: string; look: RabbitLook }>;
  /** Piano y voces. */
  music?: { key: (midi: number, seconds: number, loud: number, pan?: number) => void; sing: (midi: number, seconds: number, who: number, loud: number) => void; hush: (on: boolean) => void; warm?: (midis: Iterable<number>) => void };
  /** Monedas del casino. */
  coins?: CoinBag;
}
/** Adónde se vuelve al terminar. */
const LEAVE: Partial<Record<ArcadeId, string>> = { hide: "Volver con los demás", dive: "Volver a la superficie", kayak: "Volver a la orilla", crossing: "Volver a la orilla", olympic: "Salir de la piscina", dress: "Volver a la Fundidora", cast: "Volver a la Fundidora", crane: "Volver a la Fundidora", powder: "Volver a la Fundidora", stars: "Volver al observatorio", sort: "Volver a las huertas", stream: "Volver al arroyo", wires: "Volver al centro de datos", breakers: "Volver al centro de datos", air: "Volver al centro de datos", thermal: "Volver al centro de datos", forge: "Volver a la Fundidora", maze: "Volver al centro de datos", frenzy: "Volver al comedor", kart: "Volver a la gasolinera", pans: "Volver a la cocina", rush: "Volver a la cocina", hood: "Volver a la cocina", pizza: "Volver a la cocina", tray: "Volver al comedor", fuel: "Volver al surtidor", spill: "Volver a la gasolinera", unload: "Volver a la descarga", wash: "Salir del lavado", tires: "Volver al taller", chop: "Volver a la cocina", stack: "Volver a la cocina", skip: "Volver al arroyo", kite: "Volver al prado", coffee: "Volver a la oficina", retro: "Apagar el computador", water: "Volver al campamento", matcha: "Volver con Flora", tennis: "Dejar la cancha", pingpong: "Volver a la bodega", falcon: "Aterrizar" };
export interface ArcadeStat { label: string; value: string }

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const PETALS = ["#f4a6b8", "#fff3ea", "#f7cf6b", "#c9a7e4", "#f08a8a", "#8fc0e0"];

interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; total: number; size: number; color: THREE.Color; fall: number }

/** Lo que pide la segunda persona: flechas y Entrar, o un segundo mando. */
export interface MateInput { move: { x: number; y: number }; pressed: boolean; use: boolean }
export abstract class Arcade {
  abstract readonly id: ArcadeId;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(42, 1, 0.1, 190);
  readonly input = { held: false, pressed: false, released: false, /** Botón de saltar, si va aparte. */ jump: false, drag: { x: 0, y: 0 }, move: { x: 0, y: 0 }, /** Palanca derecha del mando. */ look: { x: 0, y: 0 },
    /** Dedo o ratón, en alturas de pantalla desde el centro; null sin él. */
    at: null as { x: number; y: number } | null };
  /** Con dos jugando, las flechas y el segundo mando son suyos. */
  mate: MateInput | null = null;
  time = 0;
  over = false;
  /** Pide otra partida desde cero. */
  again = false;
  protected result: ActivityHud["result"] = null;
  /** Media pantalla para mirar y media para tensar. */
  protected split = false;
  protected hint: string | null = null;
  protected overAt = 0;
  private flash = 0;
  private trash: Array<{ dispose: () => void }> = [];
  private bits: Bit[] = [];
  private bitMesh: THREE.InstancedMesh;
  private voice: { name: string; text: string; revealed: number; acc: number; hold: number } | null = null;
  /** Una palanca para moverse y otra para apuntar, cada una por su lado. */
  readonly twin: boolean = false;
  /** Teclas y botones del mando propios de este juego: qué elige cada uno. */
  readonly keys: Readonly<Record<string, string>> = {};
  readonly padKeys: Readonly<Partial<Record<"y" | "lb", string>>> = {};
  /** Con ratón, basta con moverlo: no hace falta mantener pulsado. */
  readonly hover: boolean = false;
  private readonly sun: THREE.DirectionalLight;
  private shaded = false;
  /** Encuadre: ángulo vertical deseado y horizontal mínimo, en grados. */
  protected frame = { v: 42, h: 52 };

  constructor(protected host: ArcadeHost, sky: string, fog: [number, number]) {
    this.scene.background = new THREE.Color(sky);
    this.scene.fog = new THREE.Fog(sky, fog[0], fog[1]);
    this.scene.add(new THREE.HemisphereLight(0xfff6e4, 0xb5b394, 1.9), new THREE.AmbientLight(0xffeed8, 0.4));
    const sun = this.sun = new THREE.DirectionalLight(0xffe6c2, 2);
    sun.position.set(6, 11, 8);
    this.scene.add(sun);
    const geometry = this.keep(new THREE.IcosahedronGeometry(1, 0));
    const material = this.keep(new THREE.MeshBasicMaterial());
    this.bitMesh = new THREE.InstancedMesh(geometry, material, 90);
    this.bitMesh.frustumCulled = false;
    this.bitMesh.count = 0;
    this.scene.add(this.bitMesh);
  }

  /** Sombras de verdad alrededor de un punto. Hay que pedirlas antes de montar la escena. */
  protected shadeAt(x: number, z: number, reach: number) {
    if (this.host.mobile) return;
    const { sun } = this;
    this.shaded = sun.castShadow = true;
    sun.position.set(x + reach * 0.45, reach * 1.7 + 2, z + reach * 0.7);
    sun.target.position.set(x, 0, z);
    this.scene.add(sun.target);
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: reach * 5 + 8 });
    sun.shadow.mapSize.set(1536, 1536);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    this.keep(sun.shadow);
  }

  protected abstract play(dt: number): void;
  protected abstract stats(): ArcadeStat[];
  protected action(): string | null { return null; }
  protected meter(): ActivityHud["meter"] { return null; }
  protected aim(): ActivityHud["aim"] { return null; }

  update(dt: number) {
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt);
    if (this.flash === 0 && !this.over) this.result = null;
    this.play(dt);
    this.updateTasting(dt);
    this.updateEpilogue(dt);
    this.updatePoppers(dt);
    this.updateBits(dt);
    this.updateVoice(dt);
    const { input } = this;
    input.pressed = input.released = false;
    if (this.gone) { this.gone = false; if (!input.held) input.at = null; }
    input.drag.x = input.drag.y = 0;
  }

  press(down: boolean) {
    if (down && !this.input.held) this.input.pressed = true;
    if (!down && this.input.held) this.input.released = true;
    this.input.held = down;
  }
  /** Se levanta el dedo. Un toque más corto que un fotograma conserva su sitio hasta que el juego lo lea. */
  letGo() { if (this.input.pressed) this.gone = true; else this.input.at = null; }
  private gone = false;
  /** De 0 a 1: lo que falta para poder repetir la acción. */
  get actRest() { return 0; }
  /** Botón de elección de la pantalla. */
  choose(_id: string) { /* la mayoría no elige nada */ }
  drop() { this.input.jump = this.input.held = this.input.pressed = this.input.released = false; if (this.mate) this.mate.pressed = this.mate.use = false; }
  /** Botón principal: al acabar, otra partida. */
  tap() {
    if (this.over && this.time > this.overAt + 0.5) this.again = true;
    else if (!this.over) this.input.pressed = true;
  }
  /** Botón de salir. Con true, el juego se encarga de la salida. */
  exit(): boolean { return false; }
  /** Botón principal en pantalla: un toque cuenta como toque y mantenerlo, como mantener. */
  mainButton(down: boolean) {
    if (!down) { this.input.held = false; return; }
    const { over } = this;
    this.tap();
    if (!over) this.input.held = true;
  }

  resize(aspect: number) {
    const v = (this.frame.v * Math.PI) / 360;
    const h = (this.frame.h * Math.PI) / 360;
    this.camera.fov = (Math.max(v, Math.atan(Math.tan(h) / aspect)) * 360) / Math.PI;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  hud(): ActivityHud {
    const { voice } = this;
    return {
      kind: "arcade", active: true, view: "bow",
      hint: this.over ? null : (this.time < 4.5 && MODE_HINT[this.host.mode ?? "drag"]) || this.hint,
      action: this.over ? "Otra vez" : this.action(),
      leave: this.over ? this.id === "carrots" ? "Volver a la huerta" : this.id === "grapes" ? "Volver al viñedo" : this.id === "ants" ? "Levantarse" : (this.id === "coffee" && this.host.cook ? "Volver al comedor" : LEAVE[this.id]) ?? "Volver al sendero" : "Dejarlo",
      result: this.result, arrows: null, aim: this.over ? null : this.aim(),
      caption: voice ? { name: voice.name, text: voice.text, revealed: voice.revealed } : null,
      stats: this.stats(), meter: this.over ? null : this.meter(), split: this.split && !this.over, twin: this.twin && !this.over, hover: this.hover && !this.over,
    };
  }

  /** Un peldaño de medalla: confeti delante de la cámara y su aviso. */
  praise(text: string, level: number) {
    if (this.over) return;
    this.note(text, true, 1.6);
    const ahead = new THREE.Vector3(0, 0.1, -1).applyQuaternion(this.camera.quaternion).multiplyScalar(5).add(this.camera.position);
    this.burst(ahead.x, ahead.y, ahead.z, [["#d08a4e", "#fff3ea"], ["#d5dde4", "#ffffff"], ["#ffd24a", "#fff3c4", "#f08a8a"]][level - 1], 10 + level * 12, 1.6, 0.05, 3);
    this.host.bell(); this.host.sfx("pickup", 0.5); this.host.buzz(level === 3 ? [12, 40, 24] : 14);
  }
  /** Aviso corto que se quita solo. */
  protected note(text: string, good = true, seconds = 1.3) {
    this.result = { text, tone: good ? "good" : "soft" };
    this.flash = seconds;
  }
  protected finish(text: string, good: boolean) {
    this.over = true;
    this.overAt = this.time;
    this.won = good;
    this.result = { text, tone: good ? "good" : "soft" };
    this.host.sfx(good ? "clear" : "rescue", 0.7);
    if (good) this.poppers = 5;
  }

  private won = false;
  private epilogue: Epilogue | null = null;
  private leftAt = 0;
  /** Los juegos que se quedarían quietos acaban con quien jugó y su objeto. Lo que se cocina ya tiene su escena. */
  private updateEpilogue(dt: number) {
    if (!this.over || this.meal || !EPILOGUES[this.id] || (this.leftAt += dt) < EPILOGUE.wait) return;
    const { host } = this;
    this.epilogue ??= this.keep(new Epilogue({ mobile: host.mobile, builder: host.builder, heroId: host.heroId, bake: (build, parent) => this.bake(build, parent), burst: (...args) => this.burst(...args), sfx: (name, volume) => host.sfx(name, volume) }, this.scene, this.id, this.won));
    if (this.epilogue.shown && this.camera.zoom !== 1) this.camera.zoom = 1;
    // El arco, la mira y lo demás que va con la vista ya no pinta nada aquí.
    if (this.epilogue.shown) for (const held of this.camera.children) held.visible = false;
    this.epilogue.update(dt, this.camera);
    if (this.epilogue.shown) { this.frame = { v: 32, h: 34 }; this.resize(this.camera.aspect); }
  }

  /** Descargas de papelitos que faltan: al ganar salen por turnos, de un lado y del otro de la pantalla. */
  private poppers = 0;
  private popperWait = 0;
  private updatePoppers(dt: number) {
    if (this.poppers <= 0 || (this.popperWait -= dt) > 0) return;
    this.popperWait = 0.28;
    const side = this.poppers-- % 2 ? 1 : -1, tall = Math.tan((this.camera.fov * Math.PI) / 360) * 5, at = new THREE.Vector3(side * Math.min(tall * this.camera.aspect * 0.72, 3), tall * 0.35, -5).applyQuaternion(this.camera.quaternion).add(this.camera.position);
    this.burst(at.x, at.y, at.z, PETALS, 14, 1.7, 0.05, 2.4);
  }
  private meal: { dish: Dish; taste: Taste; layers: readonly string[]; wait: number; scene: Tasting | null; told: boolean; cup?: CupNotes & { art?: THREE.Texture }; reply: number } | null = null;
  /** Al acabar una receta, quien juega la prueba en primer plano y opina según cómo quedó. */
  protected taste(dish: Dish, taste: Taste, layers: readonly string[] = [], made?: CupNotes & { art?: THREE.Texture; wait: number }) {
    this.meal = { dish, taste, layers: [...layers], wait: made?.wait ?? 1.5, scene: null, told: false, cup: made, reply: 6.5 };
  }
  private updateTasting(dt: number) {
    const { meal, host } = this;
    if (!meal || (meal.wait -= dt) > 0) return;
    if (!meal.scene) {
      const drink = meal.dish !== "sandwich";
      meal.scene = new Tasting({
        mobile: host.mobile, builder: host.builder, heroId: host.heroId, bake: (build, parent) => this.bake(build, parent),
        burst: (...args) => this.burst(...args), sound: () => (drink ? host.nature("plop", 0.3) : host.sfx("cheese", 0.35)),
        art: meal.cup?.art, pal: meal.cup ? host.pal?.look : null,
      }, this.scene, meal.dish, meal.taste, meal.layers);
      this.keep(meal.scene);
      this.frame = { v: 32, h: 30 };
      this.resize(this.camera.aspect);
    }
    meal.scene.update(dt, this.camera);
    if (meal.told && meal.cup && host.pal && meal.reply > 0 && (meal.reply -= dt) <= 0) { meal.scene.chat = 3; this.tell(host.pal.name, palLine(meal.cup)); }
    if (meal.told || !meal.scene.tasted) return;
    meal.told = true;
    host.sfx(meal.taste >= 2 ? "rescue" : meal.taste ? "pickup" : "thud", 0.5);
    this.tell(host.heroName, meal.cup ? cupLine(meal.dish, meal.taste, meal.cup) : pick(TASTING[meal.dish][meal.taste]));
  }

  /** Comenta quien acompaña; a solas, silencio o el propio personaje. */
  protected say(text: string, alone = false) {
    const name = this.host.pal?.name ?? (alone ? this.host.heroName : null);
    if (name && text) this.tell(name, text);
  }
  /** Habla alguien concreto. */
  protected tell(name: string, text: string, sung = false) {
    // Lo cantado se lee entero: ya suena la voz.
    this.voice = { name, text, revealed: sung ? text.length : 0, acc: 0, hold: 1.8 + text.length * 0.025 };
  }
  skipCaption() { this.voice = null; }
  private updateVoice(dt: number) {
    const { voice } = this;
    if (!voice) return;
    voice.acc += dt;
    while (voice.revealed < voice.text.length && voice.acc >= 0.034) {
      voice.acc -= 0.034;
      const ch = voice.text[voice.revealed++];
      if (ch !== " ") this.host.speak(ch);
    }
    if (voice.revealed >= voice.text.length && (voice.hold -= dt) <= 0) this.voice = null;
  }

  protected keep<T extends { dispose: () => void }>(item: T): T { this.trash.push(item); return item; }

  /** Une un grupo quieto en una sola malla con sus colores. */
  /** Un guante que sujeta algo de `parent`: nada se mueve solo. */
  protected glove(parent: THREE.Object3D, kind: GloveKind, at: readonly [number, number, number], arm: readonly [number, number, number], size: number, side: 1 | -1 = 1): THREE.Group {
    const glove = this.bake((g) => buildGlove(this.host.builder, g, kind, side), parent);
    gripAt(glove, at, arm, size);
    return glove;
  }
  protected bake(build: (g: THREE.Group) => void, parent: THREE.Object3D = this.scene): THREE.Group {
    const holder = new THREE.Group();
    const group = new THREE.Group();
    build(group);
    group.updateMatrixWorld(true);
    const parts: THREE.Mesh[] = [];
    group.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
    const geometry = mergeSolid(parts);
    if (geometry) {
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(this.keep(geometry), this.keep(new THREE.MeshLambertMaterial({ vertexColors: true })));
      mesh.castShadow = mesh.receiveShadow = this.shaded;
      holder.add(mesh);
    }
    parent.add(holder);
    return holder;
  }

  protected burst(x: number, y: number, z: number, colors: readonly string[], count: number, speed = 2, size = 0.07, fall = 6) {
    for (let i = 0; i < count && this.bits.length < 90; i++) {
      const life = rand(0.45, 0.95);
      this.bits.push({ x, y, z, vx: rand(-speed, speed), vy: rand(0.2, 1.2) * speed, vz: rand(-speed, speed), life, total: life, size: size * rand(0.7, 1.3), color: new THREE.Color(pick(colors)), fall });
    }
  }
  private updateBits(dt: number) {
    const m = new THREE.Matrix4();
    this.bits = this.bits.filter((b) => (b.life -= dt) > 0);
    this.bits.forEach((b, i) => {
      b.vy -= b.fall * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const s = b.size * Math.min(1, b.life / b.total * 1.8);
      this.bitMesh.setMatrixAt(i, m.makeScale(s, s, s).setPosition(b.x, b.y, b.z));
      this.bitMesh.setColorAt(i, b.color);
    });
    this.bitMesh.count = this.bits.length;
    this.bitMesh.instanceMatrix.needsUpdate = true;
    if (this.bitMesh.instanceColor) this.bitMesh.instanceColor.needsUpdate = true;
  }

  dispose() {
    this.bitMesh.dispose();
    for (const item of this.trash) item.dispose();
    this.trash = [];
  }
}

/** Árboles, arbustos y flores de fondo: la misma paleta que el sendero. */
export function plantTree(b: Builder, g: THREE.Object3D, x: number, y: number, z: number, s: number, i: number) {
  const pine = i % 3 === 0;
  b.taper(g, x, y + 0.55 * s, z, 0.14 * s, 0.1 * s, 1.1 * s, "#7a5638", 7);
  if (pine) for (let k = 0; k < 3; k++) b.taper(g, x, y + (1.2 + k * 0.62) * s, z, (0.85 - k * 0.2) * s, 0.03, 0.95 * s, ["#3f6845", "#4b7850", "#5a8a58"][k], 8);
  else {
    const [dark, light] = [["#6f9a4c", "#8bb060"], ["#7ba352", "#a3bf6a"], ["#5f8a45", "#7fa857"]][i % 3];
    b.sphere(g, x, y + 1.75 * s, z, 0.78 * s, dark, 0.92);
    b.sphere(g, x + 0.42 * s, y + 1.5 * s, z + 0.25 * s, 0.5 * s, light, 0.9);
    b.sphere(g, x - 0.42 * s, y + 1.42 * s, z + 0.2 * s, 0.46 * s, light, 0.9);
  }
}

import { freeSeats, isFree } from "../actors/seating";
import { inMeadow } from "../world/campLands";
import { CANOE } from "../dialogue/interactText";
import * as THREE from "three";
import { biteHold, carry, grasp, type Holder } from "../actors/grip";
import type { ArcadeId } from "../arcade";
import { home, HOME_MAIN } from "./home";
import { lodgeName } from "../world/lodgeLevel";
import { bowMeter } from "../arcade/archery";
import { spyRays, type Spy } from "../render/seeThrough";
import { kilos } from "./catch";
import { LAND_GUESTS } from "../dialogue/landLines";
import { buildFurniture, TOWER_PLATFORM_Y } from "../furniture/furniture";
import type { FurnitureDef } from "../world/levelTypes";
import type { NavPoint } from "../world/navgrid";
import { RIVER_LENGTH, riverAt, riverNear } from "../world/river";
import { CAMP_NIGHT_ASK, OLMO_SIGHT, SIGHTS, WATCH_LINES } from "../dialogue/campLines";
import { SCENE_NAMES } from "../dialogue/moreLines";
import { actPlaces, AltarLook, CloudWatch, Picnic, type Act, type ActKit } from "./trailActs";
import { GUEST_NAMES } from "../dialogue/trailLines";
import { ARROWS, CampBow } from "./campBow";
import { CampCore, clamp, pick, rand, turnTo } from "./campCore";
import { CampFishing, DERBY_SECONDS } from "./campFishing";
import { CampRoast, TREAT } from "./campRoast";
import { type CampSpotKind, type ActivityHud, type Body, type CampHost, type CampSpot, type CampPose, campSpots } from "./campSpots";

/**
 * Ratos libres del Forestal: asar en la fogata, pescar, tirar con arco,
 * sentarse, subir a los miradores, navegar en canoa y acampar.
 * Este módulo lleva la lógica y sus objetos; el motor le presta el mundo.
 */
/** Un asiento: dónde se sienta, a qué altura y por dónde se sube y se baja. */
interface Seat { x: number; z: number; y: number; facing: number; foot: NavPoint; up?: boolean }
interface Walker { body: Body; path: NavPoint[]; facing: number; stride: number; stuck: number }
/** Segundos que arde una fogata sin que nadie la use. */
export const FIRE_LASTS = 60;

/** Lo que bajan en la canoa al pasar bajo un puente. */
export const DUCK = 0.5;

export class CampLife extends CampCore {
  readonly roasting = new CampRoast(this);
  readonly fishing = new CampFishing(this);
  readonly archery = new CampBow(this);
  readonly spots: CampSpot[];
  /** Fogatas encendidas y lo que les queda si nadie las atiende. */
  private lit = new Map<string, number>();
  /** A quién le toca andar o saltar al asiento, y qué viene después. */
  private walkers: Walker[] = [];
  private after: (() => void) | null = null;
  private seats: { me: Seat; pal: Seat; all: Seat[] } | null = null;
  /** El mando tiene que volver al centro antes de pedir otro movimiento. */
  private steady = false;
  private glide: { x: number; z: number; y: number } | null = null;
  // Mirador.
  private yaw = 0;
  private pitch = 0;
  private zoom = false;
  private seen = "";
  private gaze = { id: "", time: 0 };
  // Canoa.
  private boat: THREE.Group | null = null;
  private paddle: THREE.Mesh | null = null;
  private route = { from: 0, to: 0 };
  /** Cuánto se agachan al pasar bajo un puente, de 0 a 1. */
  private duck = 0;
  private sailTime = 1;


  constructor(host: CampHost) {
    super(host);
    this.spots = campSpots(host.level);
  }

  get active() { return this.phase !== null; }
  get firstPerson() { return this.phase === "bow" || this.phase === "watch" || this.phase === "act" && !!this.act?.firstPerson; }
  private act: Act | null = null;
  /** Mientras se charla en la torre, el diálogo manda. */
  get perched() { return this.phase === "perch"; }
  /** Ya en el asiento, o corriéndose al de al lado. */
  get seated() { return this.phase === "sit" || this.phase === "slide"; }
  private get ranger() { return SCENE_NAMES[this.spot?.item.id ?? ""] ?? "Guardabosques"; }

  /** Con el cuerpo ya animado: lo asado, a la boca entre las dos patas. */
  grip(rig: Holder) {
    if (this.phase === "act") { this.act?.grip?.(rig); return; }
    if (this.phase !== "taste" || !this.roasting.food?.visible || this.time < 0.15) return;
    const hold = biteHold(0.11, 0.07, 0.02);
    carry(rig, this.roasting.food, hold, 0.86 + Math.sin(this.time * 9) * 0.06, 0.35); grasp(rig, this.roasting.food, hold);
  }
  pose(): CampPose {
    if (this.phase === "act" && this.act) return { eating: false, cheer: false, sit: false, hidden: this.firstPerson, walk: 0, hold: false, ...this.act.pose() };
    return {
      eating: this.phase === "taste" && this.time < 1.3 || this.nibble > 0,
      cheer: this.joy > 0 && !(this.phase === "taste" && this.time < 1.3),
      hold: this.phase === "roast" || this.phase === "fish" && this.fishing.cast !== "rest",
      sit: this.phase === "sit" || this.phase === "slide" || this.phase === "sail",
      walk: this.phase === "walk" && this.walkers[0]?.path.length ? 0.72 : this.phase === "climb" || this.phase === "descend" ? 0.6 : 0,
      hidden: this.firstPerson,
    };
  }

  /** Cuánto se acerca la cámara: lo que se hace con las manos se mira más de cerca. */
  get closeness(): number {
    if (!this.phase) return 0;
    if (this.phase === "act") return this.act?.closeness ?? 0;
    return ["fire", "grill", "fishing"].includes(this.spot?.kind ?? "") ? 0.46 : this.spot?.kind === "canoe" ? 0.16 : 0.3;
  }

  /** Centro de la escena: entre quien juega y lo que tiene entre manos. */
  get focus(): NavPoint | null {
    if (this.phase === "act") return this.act?.focus ?? null;
    if (!this.phase || !this.spot || !["fire", "grill", "fishing", "sit"].includes(this.spot.kind)) return null;
    const { player } = this.host;
    const f = this.spot.kind === "fishing" ? this.fishing.forward() : { x: 0, z: 0 };
    return { x: (player.x + this.spot.x) / 2 + f.x * 0.7, z: (player.z + this.spot.z) / 2 + f.z * 0.7 };
  }

  /** Paso de quien acompaña mientras va a su sitio, de 0 a 1. */
  get palStride() { return this.phase === "walk" && this.walkers[1]?.path.length ? 0.72 : 0; }

  /** Lo que hace quien acompaña mientras tanto. */
  palPose(): "sit" | "cheer" | "dance" | "talk" | "work" | undefined {
    if (!this.phase) return undefined;
    if (this.phase === "act" && this.act) return this.act.palPose();
    // Sentado sigue sentado aunque hable.
    if (this.phase === "sit" || this.phase === "slide") return this.seats?.pal.y ? "sit" : undefined;
    if (this.caption && this.caption.name === this.host.pal()?.name && this.caption.revealed < this.caption.text.length) return "talk";
    if (this.joy > 0 && this.phase !== "sail") return "cheer";
    return this.phase === "sail" ? "sit" : undefined;
  }

  /** Sitios al alcance en los que se puede hacer algo, del más cercano al más lejano. */
  near(x: number, z: number): Array<{ spot: CampSpot; label: string }> {
    return this.spots.map((spot) => ({ spot, d: Math.hypot(spot.x - x, spot.z - z) / spot.reach }))
      .filter(({ d }) => d < 1).sort((a, b) => a.d - b.d).slice(0, 3)
      .map(({ spot }) => ({ spot, label: this.label(spot) }));
  }

  private label(spot: CampSpot): string {
    switch (spot.kind) {
      case "fire": return this.lit.has(spot.item.id) ? `Asar ${TREAT[this.host.heroKind()].roast}` : "Encender fogata";
      case "grill": return `Asar ${TREAT[this.host.heroKind()].roast}`;
      case "archery": return "Tirar con arco";
      case "fishing": return "Pescar";
      case "sit": return "Sentarse";
      case "tower": return "Subir a la torre";
      case "canoe": return inMeadow(spot.z) ? CANOE.race : CANOE.sail;
      case "tent": return spot.item.kind === "lodge" && spot.item.variant === HOME_MAIN ? home.fixed ? "Entrar a tu cabaña" : "Cabaña abandonada" : spot.item.kind === "lodge" ? `Entrar a la ${lodgeName(spot.item.variant).replace(/^./, (c) => c.toLowerCase())}` : spot.item.variant === 5 ? "Carpa de Flora" : "Carpa";
      case "gallery": return "Galería de arco";
      case "race": return "Carrera de caracoles";
      case "birds": return "Vuelo de pájaros";
      case "bees": return "Salto de abejas";
      case "picnic": return "Hacer un pícnic";
      case "paddles": return "Jugar al tenis";
      case "clouds": return "Mirar las nubes";
      case "altar": return "Ver las tallas";
      case "arcade": return "Jugar";
    }
  }

  // ------------------------------------------------------------------ entrada
  press(down: boolean) {
    if (down && !this.held) this.pressed = true;
    if (!down && this.held) this.released = true;
    this.held = down;
  }

  /** Suelta los controles sin que cuente como jugada (pausa, cambio de ventana). */
  drop() {
    this.held = this.pressed = this.released = false;
  }

  /** Arrastre en fracciones de la altura de la pantalla. */
  look(dx: number, dy: number) {
    this.drag.x += dx;
    this.drag.y += dy;
  }

  /** Se está mirando con los ojos del personaje y se puede girar la vista. */
  get gazing() { return this.firstPerson && (this.phase !== "act" || !!this.act?.gaze); }
  /** Qué se mira, para saber su control. */
  get gazeId(): "archery" | "tower" | "clouds" { return this.phase === "bow" ? "archery" : this.phase === "watch" ? "tower" : "clouds"; }
  /** Giro de la mirada en radianes (derecha y arriba): lo manda el giroscopio. */
  turnGaze(yaw: number, pitch: number) {
    if (!this.gazing) return;
    if (this.phase === "bow") return this.look(yaw / 2.1, -pitch / 2.1);
    const turn = this.phase === "act" ? this.act!.gaze! : (this.eye.fov * Math.PI) / 180;
    this.look(yaw / turn, -pitch / turn);
  }

  // ------------------------------------------------------------------ empezar
  start(spot: CampSpot) {
    const { host } = this;
    if (spot.kind === "fire" && !this.lit.has(spot.item.id)) {
      this.lit.set(spot.item.id, FIRE_LASTS);
      host.audio.sfx("spread", 0.3);
      for (let i = 0; i < 12; i++) host.embers.spawn(spot.x + rand(-0.2, 0.2), 0.3, spot.z + rand(-0.2, 0.2), rand(-0.6, 0.6), rand(0.8, 2), rand(-0.6, 0.6), 0.9, 0xffb347, 0.09, 0.02, 1);
      this.care("fire");
      return;
    }
    const game = ({ gallery: "bow", race: "snails", birds: "birds", bees: "bees", paddles: "tennis", canoe: inMeadow(spot.z) ? "canoe" : undefined } as Partial<Record<CampSpotKind, ArcadeId>>)[spot.kind];
    if (game) { host.arcade?.(game); return; }
    if (spot.kind === "tent" && (spot.item.kind === "lodge" || spot.item.variant === 5)) { host.enterTent(spot.item); return; }
    if ((inMeadow(spot.z) ? ["fishing", "picnic"] : ["picnic"]).includes(spot.kind)) {
      this.spot = spot;
      const pal = host.pal()?.name;
      // Fuera del Forestal no están los amigos de siempre: se invita a quien ande cerca.
      const folk = host.people(), friends = (inMeadow(spot.z) ? GUEST_NAMES : LAND_GUESTS).map((name) => folk.find((p) => p.name === name)).filter((p) => !!p);
      const guest = (friends.length ? friends : folk).sort((a, b) => Math.hypot(a.x - spot.x, a.z - spot.z) - Math.hypot(b.x - spot.x, b.z - spot.z))[0]?.name;
      this.guest = guest ?? null;
      if (spot.kind === "fishing") {
        host.ask("El agua está clarísima. ¿Con calma, o a ver quién saca más?", [{ id: "act-solo", label: "Pescar con calma" }, { id: "act-derby", label: `Competir con ${pal ?? guest}` }, { id: "close", label: "Ahora no" }]);
        return;
      }
      if (!pal) {
        host.ask("Mantel puesto y tetera caliente. ¿A solas o en compañía?", [{ id: "act-solo", label: "Un ratito a solas" }, ...(guest ? [{ id: "act-guest", label: `Invitar a ${guest}` }] : []), { id: "close", label: "Ahora no" }]);
        return;
      }
    }
    if (spot.kind === "tent") {
      this.spot = spot;
      host.ask(host.isNight() ? CAMP_NIGHT_ASK.night : CAMP_NIGHT_ASK.day, [{ id: "tent-enter", label: "Entrar a la carpa" }, { id: "camp-sleep", label: "Sí, acampar" }, { id: "close", label: "Ahora no" }]);
      return;
    }
    this.spot = spot;
    this.launch();
  }
  private guest: string | null = null;

  /** Empieza de verdad, ya elegido con quién. */
  private launch() {
    const { player } = this.host;
    const spot = this.spot!;
    this.begin();
    if (["picnic", "clouds", "altar"].includes(spot.kind)) { this.startAct(spot); return; }
    if (spot.kind === "fire" || spot.kind === "grill") this.roasting.startRoast();
    else if (spot.kind === "archery") this.archery.startBow();
    else if (spot.kind === "fishing") this.fishing.startFishing();
    else if (spot.kind === "sit") this.startSit();
    else if (spot.kind === "canoe") this.startCanoe();
    else {
      this.set("climb");
      player.x = spot.item.x;
      player.z = spot.item.z + spot.item.d / 2 + 0.42;
      player.facing = Math.PI;
    }
  }

  private begin() {
    const { player, pal } = this.host;
    this.back = { x: player.x, z: player.z, facing: player.facing };
    const friend = pal();
    this.palBack = friend ? { x: friend.x, z: friend.z, facing: friend.facing } : null;
    this.result = null;
    this.caption = null;
    this.joy = 0;
    this.held = this.pressed = this.released = false;
    this.drag.x = this.drag.y = 0;
  }

  /** Respuestas de las conversaciones propias. Devuelve true si la atendió. */
  choose(id: string): boolean {
    const { host } = this;
    if (id === "act-solo" || id === "act-guest" || id === "act-derby") {
      host.closeTalk();
      if (id !== "act-solo" && !host.pal()) host.invite?.(this.guest);
      this.fishing.derby = id === "act-derby" ? { left: DERBY_SECONDS, me: 0, them: 0, next: 5, over: false } : null;
      this.launch();
      return true;
    }
    if (id === "tent-enter" || id === "camp-sleep") {
      const { item } = this.spot!;
      this.spot = null;
      host.closeTalk();
      host.enterTent(item, id === "camp-sleep");
    } else if (id === "tower-watch") {
      host.closeTalk();
      this.startWatch();
    } else if (id === "tower-talk") {
      host.talkRanger(this.spot!.item.id, host.rangerLine(this.spot!.item.id), [{ id: "tower-talk", label: "Cuéntame más" }, { id: "tower-watch", label: "Binoculares" }, { id: "tower-down", label: "Bajar" }]);
    } else if (id === "tower-down") {
      host.closeTalk();
      host.fade();
      this.set("descend");
    } else return false;
    return true;
  }

  private rangerMenu(first: boolean) {
    this.host.talkRanger(this.spot!.item.id, first
      ? "¡Bienvenido al mirador! Desde aquí se ve antes el humo que el fuego. ¿Quieres echar un vistazo?"
      : pick(WATCH_LINES.after), [{ id: "tower-watch", label: "Binoculares" }, { id: "tower-talk", label: "Hablar" }, { id: "tower-down", label: "Bajar" }]);
  }

  /** Deja la actividad. En la torre, soltar los binoculares vuelve a la charla. */
  leave() {
    if (this.phase === "act") this.finish();
    else if (this.phase === "watch") {
      this.host.fade();
      this.standOnTower();
      this.set("perch");
      this.rangerMenu(false);
    } else if (this.phase === "sail") this.time = this.sailTime;
    else if (this.phase && ["walk", "sit"].includes(this.phase) && this.seats) this.standUp();
    else if (this.phase && ["roast", "taste", "bow", "fish", "walk"].includes(this.phase)) {
      const fire = (this.phase === "roast" || this.phase === "taste") && this.spot?.kind === "fire" ? this.spot : null;
      this.finish();
      if (fire) this.putOut(fire);
    }
  }

  /** Vuelve al suelo y a la vida normal. */
  finish(at?: { x: number; z: number }) {
    const { player, pal } = this.host;
    if (this.act?.pose().lie) { const { item } = this.spot!; at = this.beside(item.x, item.z, 1.7, 0); player.facing = 0; }
    this.act = null;
    this.fishing.derby = null;
    if (this.firstPerson) this.host.fade();
    // Lo que se hace a pie termina donde se está; solo se vuelve si no hay hueco.
    const stay = !at && !this.firstPerson && this.lift === 0 && !this.host.blocked(player.x, player.z, 0.3);
    const home = at ?? (stay ? null : this.back);
    if (home) { player.x = home.x; player.z = home.z; }
    if (this.back && !at && !stay) player.facing = this.back.facing;
    const friend = pal();
    if (friend) {
      const settled = stay && !this.host.blocked(friend.x, friend.z, 0.3);
      const spot = settled ? null : at ? this.beside(at.x, at.z, 0.9) : this.palBack;
      if (spot) { friend.x = spot.x; friend.z = spot.z; }
      friend.y = 0;
    }
    this.lift = 0;
    this.host.vests(false);
    this.phase = null;
    this.spot = null;
    this.back = this.palBack = null;
    this.walkers = [];
    this.after = null;
    this.seats = null;
    this.result = null;
    this.caption = null;
    this.joy = 0;
    this.nibble = 0;
    this.clearProps();
    this.host.invite?.(null);
  }

  /** Tocar el comentario lo completa; otro toque lo quita. Nunca cuenta como jugada. */
  skipCaption() {
    if (!this.caption) return;
    if (this.caption.revealed < this.caption.text.length) this.caption.revealed = this.caption.text.length;
    else this.caption = null;
  }

  /** Lo que se oye arder desde donde está el jugador, de 0 a 1. */
  get crackle(): number {
    const { player } = this.host;
    let level = this.spot?.kind === "grill" && this.phase === "roast" ? 0.4 : 0;
    for (const spot of this.spots) {
      if (!this.lit.has(spot.item.id)) continue;
      const near = Math.hypot(player.x - spot.x, player.z - spot.z);
      if (near < 4) level = Math.max(level, (1 - near / 4) ** 1.2 * 0.8);
    }
    return level;
  }

  /** Al irse, la fogata se apaga con agua: nunca se deja sola. */
  private putOut(spot: CampSpot) {
    const { host } = this;
    if (!this.lit.delete(spot.item.id)) return;
    host.audio.sfx("splash", 0.6);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      host.water.spawn(spot.x + Math.cos(a) * 0.35, 0.7, spot.z + Math.sin(a) * 0.35, Math.cos(a) * -0.5, 0.6, Math.sin(a) * -0.5, 0.5, 0xbfe8f5, 0.12, 0.05, 6);
      host.puffs.spawn(spot.x, 0.3, spot.z, rand(-0.4, 0.4), rand(0.7, 1.6), rand(-0.4, 0.4), rand(0.9, 1.5), 0xf3efe6, 0.24, 0.8, 0.4);
    }
    this.care("douse");
  }

  isLit(spot: CampSpot) { return spot.kind === "fire" && this.lit.has(spot.item.id); }
  /** Fogata encendida a la que llega el chorro. */
  litNear(x: number, z: number, facing: number): CampSpot | null {
    return this.spots.find((s) => {
      const d = Math.hypot(s.x - x, s.z - z);
      return this.isLit(s) && d < 3.1 && (d < 0.9 || ((s.x - x) * Math.sin(facing) + (s.z - z) * Math.cos(facing)) / d > 0.55);
    }) ?? null;
  }
  private damp = 0;
  /** Agua sobre la fogata: chisporrotea, echa vapor y se apaga. */
  wet(spot: CampSpot, dt: number) {
    if (!this.isLit(spot)) return;
    this.damp += dt;
    this.host.puffs.spawn(spot.x + rand(-0.2, 0.2), 0.35, spot.z + rand(-0.2, 0.2), rand(-0.3, 0.3), rand(0.8, 1.6), rand(-0.3, 0.3), rand(0.8, 1.4), 0xf3efe6, 0.2, 0.7, 0.4);
    if (this.damp < 0.9) return;
    this.damp = 0;
    this.putOut(spot);
  }

  /** Apaga las fogatas: antes de una oleada no queda ni una brasa. */
  douse() {
    this.lit.clear();
  }

  dispose() {
    this.clearProps();
    this.props.removeFromParent();
  }

  private clearProps() {
    this.props.clear();
    this.eye.clear();
    this.eye.removeFromParent();
    for (const item of this.trash) item.dispose();
    this.trash = [];
    this.roasting.clear(); this.fishing.clear(); this.archery.clear();
    this.boat = null;
    this.paddle = null;
  }

  // ------------------------------------------------------------------ bucle
  /** Lo que sigue vivo aunque no se esté haciendo nada: fogatas y comentarios. */
  ambient(dt: number, time: number) {
    const { host } = this;
    for (const spot of this.spots) {
      const left = this.lit.get(spot.item.id);
      if (left === undefined) continue;
      // Sin nadie que la atienda, la leña se consume en un minuto.
      const tended = this.phase !== null && this.spot === spot;
      const rest = tended ? FIRE_LASTS : left - dt;
      this.lit.set(spot.item.id, rest);
      if (rest <= 0) {
        this.lit.delete(spot.item.id);
        for (let i = 0; i < 9; i++) host.puffs.spawn(spot.x + rand(-0.15, 0.15), 0.3, spot.z + rand(-0.15, 0.15), rand(-0.15, 0.15), rand(0.5, 1), rand(-0.15, 0.15), rand(1, 1.8), 0xb9b2a6, 0.16, 0.6, 0.4);
        continue;
      }
      const s = (0.3 + 0.7 * Math.min(1, rest / 14)) * 0.62 + Math.sin(time * 5 + spot.x) * 0.04;
      host.fx.flame(spot.x, 0.16, spot.z, 0.8 * s, 1.25 * s, 0.31, 0.8);
      host.fx.flame(spot.x + 0.13, 0.12, spot.z - 0.13, 0.5 * s, 0.8 * s, 0.77, 0.7);
      host.fx.glow(spot.x, 0.06, spot.z, host.isNight() ? 6.4 : 3.2, 0.36 + Math.sin(time * 9) * 0.04, true);
      if (Math.random() < dt * 5) host.embers.spawn(spot.x + rand(-0.2, 0.2), 0.4, spot.z + rand(-0.2, 0.2), rand(-0.3, 0.3), rand(0.7, 1.5), rand(-0.3, 0.3), rand(0.6, 1.2), 0xffa347, 0.07, 0.02, 1);
    }
    if (this.spot?.kind === "grill" && this.phase === "roast") host.fx.glow(this.spot.x, 0.95, this.spot.z, 1.5, 0.42 + Math.sin(time * 8) * 0.06);
    const c = this.caption;
    if (!c) return;
    c.acc += dt;
    while (c.revealed < c.text.length && c.acc >= 0.034) {
      c.acc -= 0.034;
      const ch = c.text[c.revealed++];
      if (ch !== " ") host.speak(ch, c.voice);
      if (/[.,!?;:]/.test(ch)) c.acc -= 0.1;
    }
    if (c.revealed >= c.text.length && (c.hold -= dt) <= 0) this.caption = null;
  }

  update(dt: number, move: { x: number; y: number }) {
    if (!this.phase) return;
    this.time += dt;
    this.step = dt;
    this.joy = Math.max(0, this.joy - dt);
    this.nibble = Math.max(0, this.nibble - dt);
    if (this.phase !== "watch") this.actionTap = false;
    switch (this.phase) {
      case "climb": this.climb(1); break;
      case "descend": this.climb(-1); break;
      case "roast": case "taste": this.roasting.roast(dt); break;
      case "bow": this.archery.shoot(dt, move); break;
      case "fish": this.fishing.fish(dt); break;
      case "sit":
        if (Math.hypot(move.x, move.y) < 0.25) this.steady = true;
        if (this.time > 0.6 && this.pressed) {
          const mate = this.host.neighbour?.();
          // El toque que abre la charla no debe quedar pulsado al volver.
          if (mate) { this.held = this.pressed = false; mate.talk(); } else this.standUp();
          break;
        }
        if (this.time > 0.25 && this.steady && Math.hypot(move.x, move.y) > 0.45) { this.steer(move); break; }
        if (this.time > 3 && Math.floor(this.time / 11) !== Math.floor((this.time - dt) / 11)) { if (Math.random() < 0.45) this.nibble = 1.4; else this.say("sit"); }
        break;
      case "walk":
        if (this.time > 0.35 && !this.seats?.me.up && Math.hypot(move.x, move.y) > 0.6) { this.finish(); break; }
        this.walk(dt);
        break;
      case "slide": this.slide(); break;
      case "hop": this.hop(dt); break;
      case "act": this.act?.update(dt, { pressed: this.pressed, held: this.held, drag: this.drag, move }); if (this.act) this.lift = this.act.lift; break;
      case "watch": this.watch(dt, move); break;
      case "sail": this.sail(dt); break;
    }
    this.pressed = this.released = false;
    this.drag.x = this.drag.y = 0;
  }

  // ------------------------------------------------------------------ recreo
  private startAct(spot: CampSpot) {
    const { host } = this;
    // En una mesa se come sentado en el banco: cada quien en su lado.
    const seats = spot.item.kind === "picnic" ? this.seatsOf(spot.item) : [];
    const far = (seat: Seat) => Math.hypot(seat.foot.x - host.player.x, seat.foot.z - host.player.z);
    const mine = [...seats].sort((a, b) => far(a) - far(b))[0];
    const theirs = mine && [...seats].sort((a, b) => Math.hypot(b.x - mine.x, b.z - mine.z) - Math.hypot(a.x - mine.x, a.z - mine.z))[0];
    const { me, pal } = mine ? { me: { ...mine.foot, facing: mine.facing }, pal: { ...theirs.foot, facing: theirs.facing } } : actPlaces(spot.item);
    const kit: ActKit = {
      host, eye: this.eye, props: this.props,
      mesh: (parent, geometry, color, basic) => this.mesh(parent, geometry, color, basic),
      pal: (text) => { const friend = host.pal(); if (friend) this.comment(friend.name, text); },
      me: (text) => this.comment(host.heroName(), text),
      talking: () => !!this.caption,
      cheer: (text) => { this.result = { text, tone: "good" }; host.audio.sfx("cheese"); },
      note: (text, good = true) => { this.result = text ? { text, tone: good ? "good" : "soft" } : null; },
      close: () => { this.finish(); this.joy = 2; },
    };
    this.walkTo(me, pal, () => {
      const Scene = { picnic: Picnic, clouds: CloudWatch, altar: AltarLook }[spot.kind as "picnic"];
      if (this.firstPerson || spot.kind === "altar") host.fade();
      this.act = new Scene(kit, spot.item);
      this.lift = this.act.lift;
      const friend = host.pal();
      if (friend) friend.y = this.act.lift;
      if (mine) {
        host.fade();
        Object.assign(host.player, { x: mine.x, z: mine.z, facing: mine.facing });
        if (friend) Object.assign(friend, { x: theirs.x, z: theirs.z, facing: theirs.facing });
      }
      this.set("act");
    });
  }

  // ------------------------------------------------------------------ torre
  private standOnTower() {
    const { item } = this.spot!;
    this.lift = TOWER_PLATFORM_Y;
    this.host.player.x = item.x - 0.5;
    this.host.player.z = item.z + 0.45;
  }

  private climb(dir: 1 | -1) {
    const { player, audio, blocked } = this.host;
    const { item } = this.spot!;
    const total = 1.5;
    const k = clamp(this.time / total, 0, 1);
    const up = dir > 0 ? k : 1 - k;
    this.lift = TOWER_PLATFORM_Y * Math.min(1, up * 1.12);
    player.facing = Math.PI;
    player.x = item.x;
    player.z = item.z + item.d / 2 + 0.42 - (up > 0.9 ? (up - 0.9) * 6 : 0);
    if (Math.floor(k * 7) !== Math.floor(((this.time - this.step) / total) * 7)) audio.footstep("wood", 0.8);
    if (k < 1) return;
    if (dir > 0) {
      this.standOnTower();
      this.set("perch");
      this.rangerMenu(true);
    } else {
      const foot = { x: item.x, z: item.z + item.d / 2 + 0.62 };
      this.finish(blocked(foot.x, foot.z, 0.3) ? this.beside(item.x, item.z, 1.9, 0) : foot);
    }
  }

  private startWatch() {
    const { item } = this.spot!;
    this.host.fade();
    this.set("watch");
    this.yaw = Math.atan2(-item.x, -item.z);
    this.pitch = -0.16;
    this.zoom = false;
    this.seen = "";
    this.gaze = { id: "", time: 0 };
    this.result = null;
    this.comment(this.ranger, pick(WATCH_LINES.start), 0.92);
  }

  private watch(dt: number, move: { x: number; y: number }) {
    const { item } = this.spot!;
    const fov = this.zoom ? 15 : 30;
    this.eye.fov += (fov - this.eye.fov) * Math.min(1, dt * 8);
    const turn = (this.eye.fov * Math.PI) / 180;
    if (this.actionTap) this.zoom = !this.zoom;
    this.actionTap = false;
    this.yaw += -this.drag.x * turn - move.x * dt * turn * 0.9;
    this.pitch = clamp(this.pitch - this.drag.y * turn + move.y * dt * turn * 0.7, -0.62, 0.3);
    const eye = new THREE.Vector3(item.x, TOWER_PLATFORM_Y + 1.12, item.z);
    const dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    this.eye.position.copy(eye).addScaledVector(dir, 1.35);
    this.eye.lookAt(eye.addScaledVector(dir, 20));
    // Qué hay en el centro de la vista: el guardabosques lo reconoce.
    let best = { id: "", angle: this.zoom ? 0.05 : 0.075, text: "" };
    const consider = (id: string, x: number, y: number, z: number, text: () => string) => {
      const to = new THREE.Vector3(x, y, z).sub(this.eye.position);
      if (to.length() < 3) return;
      const angle = to.normalize().angleTo(dir);
      if (angle < best.angle) best = { id, angle, text: text() };
    };
    if (item.id === "forest-tower") consider("ventana", -4.4, 1.05, -6.4, () => this.next("olmo", OLMO_SIGHT));
    for (const [id, x, y, z, text] of SIGHTS) consider(id, x, y, z, () => text);
    for (const who of this.host.people()) consider(who.name, who.x, 0.6, who.z, () => `Mira, es ${who.name}. ${this.next("who", WATCH_LINES.people)}`);
    this.gaze = best.id === this.gaze.id ? { id: best.id, time: this.gaze.time + dt } : { id: best.id, time: 0 };
    const talking = this.caption && this.caption.revealed < this.caption.text.length;
    if (best.id && this.gaze.time > 0.35 && best.id !== this.seen && !talking) {
      this.seen = best.id;
      this.comment(this.ranger, best.text, 0.92);
    }
  }
  /** Mesa o mantel del pícnic en marcha: no se aclara, que es donde se come. */
  get table() { return this.phase !== null && this.spot?.kind === "picnic" ? this.spot.item : null; }
  /** Con los binoculares puestos: los árboles cercanos que tapen lo que se mira no se dibujan. */
  get spy(): Spy | null {
    if (this.phase !== "watch") return null;
    const { x, y, z } = this.eye.position;
    return { from: { x, y, z }, rays: spyRays(this.yaw, this.pitch, (this.eye.fov * Math.PI) / 360), reach: this.zoom ? 34 : 24 };
  }
  private actionTap = false;
  /** Botón de acción explícito (no un simple arrastre). */
  tapAction() {
    this.actionTap = true;
    this.pressed = true;
  }

  /** Alegría que dura un poco más que la actividad. */
  takeJoy(): number {
    const joy = this.phase ? 0 : this.joy;
    if (joy) this.joy = 0;
    return joy;
  }

  // ------------------------------------------------------------------ sentarse
  /** Todos los asientos de un banco o un tronco, cada uno con su sitio en el suelo. */
  private seatsOf(item: FurnitureDef): Seat[] {
    const { host } = this;
    const front = Math.atan2(host.cameraDir.x, host.cameraDir.z);
    const ax = Math.cos(item.rot);
    const az = -Math.sin(item.rot);
    const seats: Seat[] = [];
    if (item.kind === "log") {
      // Se mira hacia el lado que da a la cámara: así se ve la cara.
      const facing = Math.cos(item.rot - front) >= 0 ? item.rot : item.rot + Math.PI;
      const count = Math.max(2, Math.floor(item.w / 0.75));
      const gap = (item.w - 0.7) / (count - 1);
      for (let i = 0; i < count; i++) {
        const along = (i - (count - 1) / 2) * gap;
        const at = (out: number) => ({ x: item.x + ax * along + Math.sin(facing) * out, z: item.z + az * along + Math.cos(facing) * out });
        seats.push({ ...at(0.04), y: item.d * 0.985 + 0.02, facing, foot: at(item.d / 2 + 0.42) });
      }
    } else {
      const nx = Math.sin(item.rot);
      const nz = Math.cos(item.rot);
      for (const bench of [1, -1]) for (const along of [-0.62, 0, 0.62]) {
        const at = (out: number) => ({ x: item.x + ax * along + nx * bench * out, z: item.z + az * along + nz * bench * out });
        seats.push({ ...at(item.d * 0.39), y: 0.48, facing: Math.atan2(-nx * bench, -nz * bench), foot: at(item.d / 2 + 0.42) });
      }
    }
    for (const seat of seats) if (host.blocked(seat.foot.x, seat.foot.z, 0.28)) seat.foot = this.beside(seat.x, seat.z, 0.95, seat.facing);
    return seats;
  }

  private startSit() {
    const { player } = this.host;
    const all = freeSeats(this.seatsOf(this.spot!.item), this.host.bodies?.() ?? []);
    if (!all.length) { this.finish(); this.host.tell(this.host.heroName(), "Está completo. Busco otro asiento."); return; }
    const far = (seat: Seat, x: number, z: number) => Math.hypot(seat.x - x, seat.z - z);
    // Siempre en el sitio más cercano; quien acompaña, al lado o enfrente.
    const me = [...all].sort((a, b) => far(a, player.x, player.z) - far(b, player.x, player.z))[0];
    const free = all.filter((seat) => far(seat, me.x, me.z) > 0.55).sort((a, b) => far(a, me.x, me.z) - far(b, me.x, me.z));
    // Sin más asientos, la compañía se queda de pie al lado; nunca encima.
    const side = this.beside(me.foot.x, me.foot.z, 0.9);
    const pal = free[Math.random() < 0.6 ? 0 : free.length - 1] ?? { ...side, y: 0, facing: me.facing, foot: side };
    this.seats = { me, pal, all };
    this.steady = false;
    this.walkTo({ ...me.foot, facing: me.facing }, { ...pal.foot, facing: pal.facing }, () => { me.up = true; this.set("hop"); });
  }

  /** Mover el mando sentado: correrse al asiento de ese lado o, si no lo hay, levantarse. */
  private steer(move: { x: number; y: number }) {
    const { cameraDir, player, pal, blocked } = this.host;
    this.steady = false;
    const size = Math.hypot(cameraDir.x, cameraDir.z);
    const dx = (cameraDir.z * move.x - cameraDir.x * move.y) / size;
    const dz = (-cameraDir.x * move.x - cameraDir.z * move.y) / size;
    const push = Math.hypot(dx, dz);
    const { me, pal: buddy, all } = this.seats!, others = this.host.bodies?.() ?? [];
    const next = all.find((seat) => {
      const gap = Math.hypot(seat.x - me.x, seat.z - me.z);
      if (seat === me || gap > 1 || !isFree(seat, others) || pal() && Math.hypot(seat.x - buddy.x, seat.z - buddy.z) < 0.4) return false;
      return ((seat.x - me.x) * dx + (seat.z - me.z) * dz) / (gap * push) > 0.72 && Math.abs(Math.cos(seat.facing - me.facing)) > 0.9 && seat.facing === me.facing;
    });
    if (next) {
      this.glide = { x: player.x, z: player.z, y: this.lift };
      next.up = true;
      this.seats!.me = next;
      this.set("slide");
      return;
    }
    const foot = { x: me.x + (dx / push) * 0.95, z: me.z + (dz / push) * 0.95 };
    if (!blocked(foot.x, foot.z, 0.3)) me.foot = foot;
    this.standUp();
  }

  private slide() {
    const from = this.glide!;
    const { me } = this.seats!;
    const { player } = this.host;
    const k = clamp(this.time / 0.3, 0, 1);
    player.x = from.x + (me.x - from.x) * k;
    player.z = from.z + (me.z - from.z) * k;
    player.facing = me.facing;
    this.lift = from.y + (me.y - from.y) * k + Math.sin(k * Math.PI) * 0.08;
    if (k < 1) return;
    this.host.audio.sfx("thud", 0.25);
    this.set("sit");
  }

  /** Bajan del asiento por donde están y se quedan allí. */
  private standUp() {
    if (this.phase === "walk") { this.finish(); return; }
    if (!this.seats) return;
    this.seats.me.up = false;
    this.set("hop");
  }

  /** Saltito al asiento o de vuelta al suelo. */
  private hop(dt: number) {
    const { me, pal } = this.seats!;
    const total = 0.36;
    const k = clamp(this.time / total, 0, 1);
    const u = me.up ? k : 1 - k;
    const place = (body: Body, seat: Seat) => {
      body.x = seat.foot.x + (seat.x - seat.foot.x) * u;
      body.z = seat.foot.z + (seat.z - seat.foot.z) * u;
      body.facing = me.up ? seat.facing : Math.atan2(seat.foot.x - seat.x || Math.sin(seat.facing), seat.foot.z - seat.z || Math.cos(seat.facing));
      return seat.y * u + Math.sin(k * Math.PI) * 0.24;
    };
    this.lift = place(this.host.player, me);
    const friend = this.host.pal();
    if (friend) friend.y = place(friend, pal);
    if (k < 1) return;
    if (this.time - dt < total) this.host.audio.sfx("thud", 0.35);
    if (me.up) {
      this.lift = me.y;
      if (friend) friend.y = pal.y;
      this.set("sit");
      this.say("sit");
    } else {
      this.lift = 0;
      this.finish();
    }
  }

  // ------------------------------------------------------------------ andar
  /** Cada uno va por su camino hasta su sitio; al llegar los dos, sigue la escena. */
  walkTo(me: Body, pal: Body, then: () => void) {
    const { host } = this;
    const friend = host.pal();
    const walker = (body: Body, goal: Body): Walker => {
      const path = Math.hypot(goal.x - body.x, goal.z - body.z) < 0.06 ? [] : [...(host.route(body, goal)?.slice(0, -1) ?? []), { x: goal.x, z: goal.z }];
      return { body, path, facing: goal.facing, stride: 0, stuck: 0 };
    };
    this.walkers = [walker(host.player, me)];
    if (friend) {
      friend.y = 0;
      this.walkers.push(walker(friend, pal));
    }
    this.after = then;
    this.set("walk");
  }

  private walk(dt: number) {
    let busy = false;
    this.walkers.forEach((w, i) => {
      const { body } = w;
      let left = dt * 2.9;
      while (w.path.length && left > 0) {
        const to = w.path[0];
        const gap = Math.hypot(to.x - body.x, to.z - body.z);
        if (gap > 0.02) body.facing = turnTo(body.facing, Math.atan2(to.x - body.x, to.z - body.z), dt * 12);
        const step = Math.min(gap, left);
        if (gap > 0) { body.x += (to.x - body.x) * step / gap; body.z += (to.z - body.z) * step / gap; }
        left -= Math.max(step, 0.0001);
        w.stride += step;
        if (gap - step < 0.02) w.path.shift();
      }
      if (i === 0 && w.stride > 0.62) { w.stride = 0; this.host.footstep(body.x, body.z, 0.8); }
      if (!w.path.length) body.facing = turnTo(body.facing, w.facing, dt * 12);
      const turn = Math.abs(Math.atan2(Math.sin(w.facing - body.facing), Math.cos(w.facing - body.facing)));
      busy ||= w.path.length > 0 || turn > 0.12;
    });
    // Nadie espera para siempre: pasados unos segundos, cada uno a su sitio.
    if (busy && this.time < 6) return;
    for (const w of this.walkers) {
      const end = w.path.at(-1);
      if (end) { w.body.x = end.x; w.body.z = end.z; }
      w.body.facing = w.facing;
    }
    const then = this.after;
    this.walkers = [];
    this.after = null;
    then?.();
  }

  // ------------------------------------------------------------------ canoa
  private startCanoe() {
    const { host } = this;
    const { item } = this.spot!;
    // Siempre a favor de la corriente: del sur al norte por el este, y del
    // norte al sur por el oeste. Entre las dos salidas se da la vuelta entera.
    const start = riverNear(item.x, item.z);
    const dock = host.level.furniture.filter((f) => f.kind === "canoe" && !inMeadow(f.z) && f.z > 15 !== item.z > 15).sort((a, b) => a.x - b.x)[0];
    let end = riverNear(dock.x, dock.z);
    while (end <= start + 8) end += RIVER_LENGTH;
    this.route = { from: start, to: end };
    this.sailTime = (end - start) / 5.2 + 0.8;
    this.duck = 0;
    this.boat = new THREE.Group();
    this.props.add(this.boat);
    buildFurniture(host.builder, this.boat, { ...item, id: item.id, x: 0, z: 0, rot: 0 }, host.level.seed);
    this.paddle = this.mesh(this.boat, new THREE.CylinderGeometry(0.022, 0.022, 1.25, 7), "#c99a5e");
    const blade = this.mesh(this.paddle, new THREE.BoxGeometry(0.16, 0.3, 0.03), "#fff3da");
    blade.position.y = -0.7;
    host.fade();
    host.audio.sfx("splash", 0.7);
    this.set("sail");
    host.vests(true);
    this.care("sail");
  }

  private sail(dt: number) {
    const { host } = this;
    const k = clamp(this.time / this.sailTime, 0, 1);
    // Sale con calma, sigue de un tirón bajo los puentes y frena al llegar.
    const edge = Math.min(0.12, 2.4 / this.sailTime);
    const e = k < edge ? (k * k) / (2 * edge) : k > 1 - edge ? 1 - edge - ((1 - k) ** 2) / (2 * edge) : k - edge / 2;
    const p = riverAt(this.route.from + (this.route.to - this.route.from) * (e / (1 - edge)));
    const { x, z, facing } = p;
    const fx = Math.sin(facing);
    const fz = Math.cos(facing);
    const boat = this.boat!;
    boat.position.set(x, 0.02 + Math.sin(this.time * 2.2) * 0.025, z);
    boat.rotation.set(Math.sin(this.time * 1.9) * 0.04, facing - Math.PI / 2, 0, "YXZ");
    const stroke = this.time * 3;
    this.paddle!.position.set(-0.1, 0.72, 0.42);
    this.paddle!.rotation.set(-0.45, 0, Math.sin(stroke) * 0.55);
    const { player } = host;
    player.x = x - fx * 0.5;
    player.z = z - fz * 0.5;
    player.facing = facing;
    // Bajo cada puente, todos cabeza abajo dentro del casco.
    const near = Math.min(...host.level.furniture.filter((f) => f.kind === "bridge").map((f) => Math.hypot(f.x - x, f.z - z) - f.w / 2));
    const goal = near < 1.5 ? 1 : 0;
    if (goal && this.duck < 0.05) this.result = { text: "¡Cabezas abajo!", tone: "good" };
    this.duck += (goal - this.duck) * Math.min(1, dt * 6);
    if (!goal && this.duck < 0.3) this.result = null;
    this.lift = 0.24 + boat.position.y - this.duck * DUCK;
    this.placePal(x + fx * 0.55, z + fz * 0.55, facing, this.lift);
    if (Math.floor(stroke / Math.PI) !== Math.floor((stroke - dt * 3) / Math.PI)) {
      host.audio.sfx("splash", 0.22);
      this.fishing.splash(x + fz * 0.5, z - fx * 0.5, 5);
      host.ripple(x - fx * 1.3, z - fz * 1.3, 0.9);
    }
    if (k < 1) return;
    host.fade();
    host.audio.sfx("splash", 0.4);
    const shore = z > 0 ? { x: x - 1.8, z: 20.1 } : { x: x + 2, z: -10 };
    this.finish(host.blocked(shore.x, shore.z, 0.3) ? this.beside(shore.x, shore.z, 0.8) : shore);
    this.say("arrive");
  }

  // ------------------------------------------------------------------ interfaz
  hud(): ActivityHud | null {
    const caption = this.caption ? { name: this.caption.name, text: this.caption.text, revealed: this.caption.revealed } : null;
    const base: ActivityHud = { kind: this.spot?.kind ?? "sit", active: this.phase !== null, view: "world", hint: null, action: null, leave: null, result: this.result, caption, arrows: null, aim: null };
    switch (this.phase) {
      case null: return caption ? base : null;
      case "roast":
        return { ...base, hint: this.roasting.heat > 0.2 ? "Suelta en cuanto el humo haga ¡bum!" : "Mantén pulsado para ponerlo al fuego.", leave: "Dejarlo" };
      case "taste": return { ...base, hint: this.time > 1.2 ? "Toca para asar otra vez." : null, leave: "Dejarlo" };
      case "act": return { ...base, ...this.act?.hud() };
      case "fish":
        return { ...base, ...(this.fishing.derby ? { stats: [{ label: "Tiempo", value: `${Math.ceil(this.fishing.derby.left)} s` }, { label: "Tú", value: kilos(this.fishing.derby.me) }, { label: this.host.pal()?.name ?? "Rival", value: kilos(this.fishing.derby.them) }] } : {}), hint: this.fishing.derby?.over ? "Toca para volver." : this.fishing.cast === "wait" ? "Espera… y toca justo al chapotear." : this.fishing.cast === "bite" ? "¡AHORA!" : this.fishing.cast === "reel" ? "¡Tira, tira, tira!" : null, meter: this.fishing.cast === "reel" && this.fishing.hooked ? { value: 1 - this.fishing.tugs / this.fishing.hooked.prize.tugs!, from: 0, to: 0, label: "Sedal" } : null, leave: "Recoger" };
      case "bow": {
        const point = this.archery.aimPoint?.clone().project(this.eye);
        const done = this.archery.arrowsLeft === 0 && !this.archery.flight;
        return {
          ...base, view: "bow", split: !done, leave: "Dejarlo",
          hint: done ? "Toca para volver." : this.archery.draw > 0.45 ? "Apunta y suelta en lo verde." : "Izquierda: mirar. Derecha: tensar y apuntar.",
          meter: this.archery.draw > 0.02 ? { ...bowMeter(this.archery.draw, this.archery.full), label: "Tensión" } : null,
          arrows: { left: this.archery.arrowsLeft, total: ARROWS, score: this.archery.score },
          aim: point && !done ? { x: (point.x + 1) / 2, y: (1 - point.y) / 2 } : null,
          result: this.archery.flight || this.archery.draw > 0.1 ? null : this.result,
        };
      }
      case "watch": return { ...base, view: "binoculars", hint: this.time < 5 ? "Arrastra para mirar." : null, action: this.zoom ? "Alejar" : "Acercar", leave: "Soltar" };
      case "sit": case "slide": { const mate = this.phase === "sit" ? this.host.neighbour?.() : null; return { ...base, hint: null, action: mate ? `Hablar con ${mate.name}` : null, leave: "Levantarse" }; }
      case "sail": return { ...base, leave: this.time > 2 ? "Desembarcar" : null };
      case "walk": return { ...base, leave: this.seats?.me.up ? null : "Dejarlo" };
      default: return base;
    }
  }
}

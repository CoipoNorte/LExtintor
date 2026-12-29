import * as THREE from "three";
import type { Gag } from "../rules/gags";
import type { HeroId } from "../actors/hero";
import { Ending, castMarks, chaptersOf } from "../sites/ending";
import { GAGS, GagShow } from "../rules/gags";
import { MOMENTS, MOMENT_EVERY } from "../sites/moments";
import { TALES } from "../sites/corners";
import { audio } from "../audio/audio";
import { blooperAt } from "../sites/bloopers";
import { rand } from "./constants";
import type { GameNpc } from "./types";
import { System } from "./system";

/** Escenas: cuentos, momentos, gags y finales de capítulo. */
export class Shows extends System {
  /** Charla entre dos que comparten plazuela: se oye al pasar y sigue donde quedó. */
  tale: { a: GameNpc; b: GameNpc; lines: readonly string[]; at: number; left: number } | null = null;
  private taleWait = 6;
  /** Qué conversación le toca a cada quien. */
  private taleNext = new Map<string, number>();
  updateTale(dt: number) {
    const { tale } = this;
    if (tale) {
      const near = Math.hypot(tale.a.x - this.g.player.x, tale.a.z - this.g.player.z) < 10;
      if (!near || this.g.talk.inDialogue || this.g.scenarioWaveActive || this.g.fires.length || !this.g.npcs.includes(tale.a) || !this.g.npcs.includes(tale.b)) { this.tale = null; this.taleWait = 8; return; }
      for (const [one, other] of [[tale.a, tale.b], [tale.b, tale.a]]) one.facing = this.g.angleLerp(one.facing, Math.atan2(other.x - one.x, other.z - one.z), dt * 5);
      if ((tale.left -= dt) > 0) return;
      const text = tale.lines[tale.at];
      if (!text) { tale.b.habit?.play("laugh"); this.taleNext.set(tale.a.name, (this.taleNext.get(tale.a.name) ?? 0) + 1); this.tale = null; this.taleWait = 16 + Math.random() * 14; return; }
      const [talks, hears] = tale.at % 2 ? [tale.b, tale.a] : [tale.a, tale.b], span = 1.5 + text.length * 0.05;
      this.g.people.murmur(talks, text, true, span + 0.3);
      talks.habit?.play("chat"); hears.habit?.play("nod");
      tale.at++; tale.left = span;
      return;
    }
    if (this.g.talk.inDialogue || this.g.scenarioWaveActive || this.g.fires.length || (this.taleWait -= dt) > 0) return;
    this.taleWait = 2;
    for (const a of this.g.npcs) {
      const set = TALES.get(a.name);
      if (!set || Math.hypot(a.x - this.g.player.x, a.z - this.g.player.z) > 7) continue;
      const b = this.g.npcs.find((n) => n.name === set.pal);
      if (!b || Math.hypot(a.x - b.x, a.z - b.z) > 5) continue;
      this.tale = { a, b, lines: set.tales[(this.taleNext.get(a.name) ?? 0) % set.tales.length], at: 0, left: 0.4 };
      return;
    }
  }
  /** La jornada de la zona: cada tanto suena algo y todo el mundo cambia de ánimo. */
  private momentAt = 0;
  private momentWait = 50;
  updateMoment(dt: number) {
    const day = MOMENTS[this.g.scenarioId!];
    if (!day || this.g.cares.spilled || this.g.demo || this.g.level.wing || this.g.scenarioWaveActive || this.g.trips.drill || this.g.duel || this.g.talk.inDialogue || this.g.flight || this.tale || this.g.fires.length || (this.momentWait -= dt) > 0) return;
    this.momentWait = rand(MOMENT_EVERY[0], MOMENT_EVERY[1]);
    const now = day[this.momentAt++ % day.length];
    this.g.callbacks.onToast(now.call, "info");
    audio.office("bowl", 0.5);
    const crowd = this.g.npcs.filter((n) => n !== this.g.talk.dialogueNpc && !n.busy).map((n) => ({ n, d: Math.hypot(n.x - this.g.player.x, n.z - this.g.player.z) })).filter(({ d }) => d < 16).sort((a, b) => a.d - b.d);
    crowd.forEach(({ n }) => { n.habit?.play(now.gesture); });
    crowd.slice(0, now.lines.length).forEach(({ n }, i) => this.g.people.murmur(n, now.lines[i], true, 2.4 + now.lines[i].length * 0.05));
  }
  /** Gag mudo al fondo. Nadie lo pidió. */
  gag: GagShow | null = null;
  gagWait = 45;
  private gagDeck: number[] = [];
  gagSigns: Array<HTMLElement | null> = [];
  /** Signo mudo sobre la cabeza de alguien. */
  private gagSign(i: number, text: string | null, sx: number, sy: number, sz: number) {
    let el = this.gagSigns[i];
    if (!text) { el?.remove(); this.gagSigns[i] = null; return; }
    if (!el) { el = document.createElement("div"); el.className = "npc-emote is-surprise"; el.setAttribute("aria-hidden", "true"); el.append(document.createElement("b")); this.g.overlay.appendChild(el); this.gagSigns[i] = el; }
    if (el.firstElementChild!.textContent !== text) el.firstElementChild!.textContent = text;
    const p = this.g.marks.project(sx, sy, sz);
    el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
  }
  updateGag(dt: number) {
    if (this.gag) {
      if (this.g.scenarioWaveActive || !this.gag.update(dt, this.g.simTime)) { this.gag.dispose(); this.gag = null; this.gagWait = 70 + Math.random() * 60; }
      return;
    }
    if (this.g.demo || this.g.cares.shut || this.g.level.wing || this.g.scenarioWaveActive || this.g.trips.drill || this.g.duel || this.g.talk.inDialogue || this.g.flight || this.g.fires.length || (this.gagWait -= dt) > 0) return;
    this.gagWait = 6;
    this.startGag();
  }
  /** Busca una franja despejada detrás de quien juega, a lo ancho de la pantalla. */
  private startGag(id?: string): boolean {
    const back = Math.atan2(this.g.cameraDir.x, this.g.cameraDir.z), { x: px, z: pz } = this.g.player;
    for (const far of [2.1, 2.5, 1.7, -1.9, 2.9]) for (const slip of [0, 1.5, -1.5, 3, -3]) {
      const x = px - Math.sin(back) * far + Math.cos(back) * slip, z = pz - Math.cos(back) * far - Math.sin(back) * slip, angle = back + Math.PI / 2;
      let clear = true;
      for (let s = -5; s <= 5.4 && clear; s += 0.9) {
        const [sx, sz] = [x + Math.sin(angle) * s, z + Math.cos(angle) * s];
        clear = !this.g.blocked(sx, sz, 0.5) && !this.g.npcs.some((n) => Math.hypot(n.x - sx, n.z - sz) < 0.8);
      }
      if (!clear) continue;
      if (!this.gagDeck.length) this.gagDeck = GAGS.map((_, i) => i).sort(() => Math.random() - 0.5);
      const gag = GAGS.find((g) => g.id === id) ?? GAGS[this.gagDeck.pop()!];
      this.playGag(gag, { x, z, angle }, back);
      return true;
    }
    return false;
  }
  private playGag(gag: Gag, at: { x: number; z: number; angle: number }, back: number) {
    this.gag?.dispose();
    this.gag = new GagShow({
      group: this.g.actorsGroup, builder: this.g.builder, mobile: this.g.mobile,
      sign: (i, text, sx, sy, sz) => this.gagSign(i, text, sx, sy, sz),
      sound: (name, sx, sz) => { const heard = this.g.hearing(sx, sz, 12); if (heard > 0) audio.sfx(name, 0.55 * heard); },
      puff: (sx, sz) => { for (let i = 0; i < 8; i++) this.g.puffs.spawn(sx, 0.2, sz, rand(-1.4, 1.4), rand(0.4, 1.2), rand(-1.4, 1.4), 0.6, 0xe8dcc6, 0.12, 0.4, 0.55); },
    }, gag, at, back);
  }
  /** La escena final: un paseo por lo cuidado y todo el mundo a la plaza. */
  startEnding() {
    const out = this.g.siteDef?.out;
    if (!out || this.g.level.wing || this.g.cast) return;
    const was = new Map(this.g.npcs.map((n) => [n, { x: n.x, z: n.z, facing: n.facing, y: n.y }] as const));
    this.g.cast = { marks: new Map(), was, hero: { x: this.g.player.x, z: this.g.player.z, facing: this.g.player.facing }, night: this.g.night, prize: out.finale.hero as HeroId };
    this.g.player.vx = this.g.player.vz = 0;
    for (const npc of this.g.npcs) { npc.vx = npc.vz = 0; npc.habit?.stop(); }
    this.g.flight = new Ending(chaptersOf(out, this.g.level.furniture));
    this.stageChapter();
  }
  /** Coloca al reparto del capítulo y devuelve a los del anterior. */
  private stageChapter() {
    const { cast, flight } = this.g;
    if (!cast || !(flight instanceof Ending)) return;
    const { chapter } = flight;
    this.endBloopers();
    for (const npc of cast.marks.keys()) Object.assign(npc, cast.was.get(npc));
    cast.marks.clear();
    const lead = this.g.npcs.find((n) => n.name === chapter.who);
    const group = chapter.crowd ? [lead, ...this.g.npcs.filter((n) => n !== lead)] : [lead];
    const [hero, ...marks] = castMarks(chapter, group.length + 1, (x, z) => this.g.nav?.nearestFree(x, z) ?? null);
    if (hero) Object.assign(this.g.player, hero);
    group.forEach((npc, i) => { const mark = marks[i]; if (npc && mark) { cast.marks.set(npc, mark); Object.assign(npc, mark, { y: 0 }); } });
    this.g.runFade(true);
    if (chapter.crowd) { this.dimEnding(true); audio.sfx("rescue"); } else audio.sfx("clear", 0.5);
    this.g.report.emitHud();
  }
  private dimEnding(night: boolean) {
    if (this.g.night === night) return;
    this.g.night = night;
    this.g.light.applyLight();
    // El cielo de fondo se rehace con la luz nueva.
    this.g.light.setHorizon(false);
  }
  /** Todo el mundo de pie y sin signos: la toma falsa se acabó. */
  private endBloopers() {
    this.gag?.dispose(); this.gag = null;
    this.gagSign(0, null, 0, 0, 0); this.gagSign(1, null, 0, 0, 0);
    this.g.rig.root.rotation.x = 0;
    for (const npc of this.g.cast?.marks.keys() ?? []) npc.rig.root.rotation.x = 0;
  }
  /** Lo que sale mal mientras se celebra: a quien juega (0) o a quien lo pidió (1). */
  bloop(who: 0 | 1) {
    const { flight } = this.g;
    if (!(flight instanceof Ending) || !this.g.cast || flight.chapter.crowd) return null;
    return blooperAt(flight.step)[who ? "giver" : "hero"](flight.time);
  }
  poseBlooper(who: 0 | 1, rig: { root: THREE.Object3D; body: THREE.Object3D }, facing: number) {
    const act = this.bloop(who), { root } = rig;
    if (!act) return;
    root.rotation.order = "YXZ";
    root.rotation.x = -act.flat * 1.45;
    // Valores absolutos: el giro y la altura de siempre van con retraso y los arrastrarían.
    root.rotation.y = facing + act.spin;
    root.position.y = this.g.floorAt(root.position.x, root.position.z) + act.hop + act.flat * 0.16;
    rig.body.rotation.x += act.lean;
    this.gagSign(who, act.sign, root.position.x, root.position.y + 1.55 - act.flat * 0.9, root.position.z);
  }
  /** Un toque pasa al capítulo siguiente. */
  nextScene() {
    if (!(this.g.flight instanceof Ending) || this.g.flight.time < 0.5) return;
    this.g.flight.next();
    if (this.g.flight.done) this.g.skipFlight(); else this.stageChapter();
  }
  updateEnding(ending: Ending, dt: number) {
    const { step, time } = ending;
    ending.update(dt);
    if (ending.done) { this.g.skipFlight(); return; }
    if (ending.step !== step) { this.stageChapter(); return; }
    const { chapter } = ending;
    // Primero se mira; luego se celebra.
    const at = (s: number) => time < s && ending.time >= s;
    // En plena foto de grupo, alguien cruza por delante con lo suyo.
    if (chapter.crowd && at(0.6)) {
      const { x, z } = chapter.at, lane = [2.3, 1.9, 2.8].map((d) => z + d).find((lz) => [-4, -2, 0, 2, 4].every((s) => !this.g.blocked(x + s, lz, 0.4)));
      const brief = GAGS.filter((g) => g.span <= 10);
      if (lane !== undefined) this.playGag(brief[Math.floor(Math.random() * brief.length)], { x, z: lane, angle: Math.PI / 2 }, 0);
    }
    if (this.gag && !this.gag.update(dt, this.g.simTime)) { this.gag.dispose(); this.gag = null; }
    if (ending.time > 1.3 && !this.bloop(0)?.still) this.g.cheer = Math.max(this.g.cheer, 0.2);
    if (at(1.3)) this.g.burstConfetti(chapter.at.x, 0.6, chapter.at.z, chapter.crowd ? 40 : 14);
    if (chapter.crowd) for (const [s, side] of [[3, -3], [4.6, 3], [6.4, 0]] as const) if (at(s)) this.g.burstConfetti(chapter.at.x + side, 1.6, chapter.at.z - 1.5, 34);
  }
  /** Todo vuelve a su sitio, y se entrega el premio también si se saltó. */
  closeEnding() {
    const { cast } = this.g;
    if (!cast) return;
    this.endBloopers();
    this.g.cast = null;
    for (const [npc, was] of cast.was) { Object.assign(npc, was); npc.vx = npc.vz = 0; }
    Object.assign(this.g.player, cast.hero);
    this.g.player.vx = this.g.player.vz = 0;
    this.dimEnding(cast.night);
    this.g.actionCooldown = 0.6;
    this.g.callbacks.onUnlock(cast.prize);
  }
}

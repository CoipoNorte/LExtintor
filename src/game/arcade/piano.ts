import * as THREE from "three";
import type { ActivityHud } from "../rules/campActivities";
import { createHero, type HeroRig } from "../actors/hero";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import type { ScenarioId } from "../world/scenarios";
import { arrange, pulse, songbook, verseAt, type Sheet, type Song, type Tone } from "../audio/songs";
import { Arcade, clamp, pick, plantTree, PETALS, type ArcadeHost } from "./stage";

/**
 * Un piano en cualquier parte. Cada toque hace sonar la nota que viene y la
 * canción espera a quien toca: no hay fallos. A solas se toca el repertorio;
 * con compañía, el arreglo es a cuatro patas; y quien pasa cerca se queda a
 * cantar, verso a verso.
 */
type Mood = { sky: string; floor: string; ring: string; trim: string; trees: "wood" | "palm" | "lamp" };
const MOODS: Record<ScenarioId, Mood> = {
  forest: { sky: "#f3d9b0", floor: "#8fae5c", ring: "#a3bf6a", trim: "#7a5638", trees: "wood" }, gasolinera: { sky: "#f2c9a4", floor: "#d9b988", ring: "#e6caa0", trim: "#c0563f", trees: "lamp" },
  cocina: { sky: "#f4d7a8", floor: "#c98f5e", ring: "#d9a878", trim: "#7fa04e", trees: "lamp" }, servidores: { sky: "#bccbe8", floor: "#8f9cc0", ring: "#a4b0d0", trim: "#5a48c0", trees: "lamp" },
  fundidora: { sky: "#f0c0a0", floor: "#a88470", ring: "#ba9884", trim: "#8a4a2e", trees: "lamp" }, centro: { sky: "#d8e2ea", floor: "#d8cdb8", ring: "#e4dbc8", trim: "#d0432f", trees: "wood" },
  laboratorio: { sky: "#cfe6da", floor: "#8fbf94", ring: "#a5cda8", trim: "#4f7f5e", trees: "wood" }, reserva: { sky: "#d4e2dc", floor: "#7f9f62", ring: "#97b478", trim: "#5a4a38", trees: "wood" }, basural: { sky: "#c4c2a0", floor: "#7d725c", ring: "#948a6e", trim: "#5f6a3a", trees: "wood" }, represa: { sky: "#cfe3f0", floor: "#a9b878", ring: "#c4cf92", trim: "#5f8f5a", trees: "wood" }, playa: { sky: "#bfe3e6", floor: "#f0cf8e", ring: "#f7dfae", trim: "#d9604a", trees: "palm" },
};
/** De do central a do agudo: ahí caben todas las melodías. */
const LOW = 60, HIGH = 84;
const WHITES = [0, 2, 4, 5, 7, 9, 11];
const isWhite = (midi: number) => WHITES.includes(midi % 12);
/** Cuántas blancas hay antes de una tecla. */
const slot = (midi: number) => Math.floor((midi - LOW) / 12) * 7 + WHITES.filter((n) => n < midi % 12).length;
const KEY_W = 0.4;
export const keyX = (midi: number) => (slot(midi) - 7 + (isWhite(midi) ? 0 : -0.5)) * KEY_W;
/** Lo pronto que se puede adelantar una nota, en pulsos. */
const EARLY = 0.85;
const SEAT = { x: -0.55, y: 0.36, z: -0.62 };

export class PianoRecital extends Arcade {
  readonly id = "piano" as const;
  readonly padKeys = { y: "listen", lb: "next" } as const;
  readonly keys = { KeyQ: "next", KeyF: "listen" };
  private songs: Song[];
  private index = 0;
  private song: Song | null = null;
  private sheet: Sheet = { tones: [], beats: 0, beat: 1 };
  private pos = 0;
  private next = 0;
  /** Notas de la melodía que tocó quien juega. */
  private mine = 0; private tunes = 0;
  private alone = 0; private queued = false; private auto = false; private side = 0; private wait = 0;
  private hero: HeroRig;
  private pal: RabbitRig | null = null;
  private singers: Array<{ rig: RabbitRig; name: string; in: number; hop: number }> = [];
  private keysMesh = new Map<number, { mesh: THREE.Mesh; base: THREE.Color; press: number; glow: string }>();
  private drops: THREE.Mesh[] = [];
  private verse = "";
  private sway = 0; private bounce = 0;

  constructor(host: ArcadeHost) {
    const mood = MOODS[host.zone ?? "centro"];
    super(host, mood.sky, [15, 40]);
    this.frame = { v: 38, h: 50 };
    this.shadeAt(0, 0, 7);
    this.songs = songbook(host.zone);
    host.music?.hush(true);
    const { builder: b } = host;
    this.bake((g) => {
      b.cylinder(g, 0, -0.5, -3, 26, 1, mood.floor); b.cylinder(g, 0, 0.005, -0.4, 5.6, 0.02, mood.ring); b.cylinder(g, 0, 0.012, -0.4, 3.5, 0.02, mood.floor);
      for (let i = 0; i < 26; i++) { const a = i * 0.2417; b.sphere(g, Math.cos(a) * 5.6, 0.06, -0.4 + Math.sin(a) * 5.6, 0.17, PETALS[i % PETALS.length], 0.6); }
      for (let i = 0; i < 9; i++) {
        const x = -10 + i * 2.5, z = -6.5 - (i % 3) * 1.4;
        if (mood.trees === "wood") plantTree(b, g, x, 0, z, 1.25 + (i % 3) * 0.3, i);
        else if (mood.trees === "palm") { b.tube(g, [[x, 0, z], [x + 0.2, 1.4, z], [x + 0.6, 2.9, z]], 0.13, "#a9713f"); for (let k = 0; k < 7; k++) { const a = k * 0.9; b.tube(g, [[x + 0.6, 2.9, z], [x + 0.6 + Math.cos(a) * 0.8, 3.2, z + Math.sin(a) * 0.8], [x + 0.6 + Math.cos(a) * 1.5, 2.6, z + Math.sin(a) * 1.5]], 0.11, k % 2 ? "#6fae4a" : "#86c05a"); } }
        else { b.soft(g, x, 1.2 + (i % 3) * 0.3, z, 2.3, 2.6 + (i % 3) * 0.6, 1.2, ["#e8c39a", "#d9a58c", "#b9c4a0"][i % 3], 0.08); b.soft(g, x, 2.55 + (i % 3) * 0.6, z, 2.5, 0.16, 1.4, mood.trim, 0.05); for (const s of [-0.55, 0.55]) b.box(g, x + s, 1.5, z + 0.61, 0.5, 0.6, 0.02, "#ffe6a6"); }
      }
      // Guirnalda de luces: una fiesta pequeña.
      for (let i = 0; i < 25; i++) { const t = i / 24, x = -7 + t * 14, y = 3.9 - Math.sin((t * 3 % 1) * Math.PI) * 0.55; b.sphere(g, x, y, -3.4, 0.09, ["#ffd27a", "#f4a6b8", "#8fc0e0", "#fff3dc"][i % 4]); if (i) { const p = (i - 1) / 24; b.tube(g, [[-7 + p * 14, 3.98 - Math.sin((p * 3 % 1) * Math.PI) * 0.55, -3.4], [x, y + 0.08, -3.4]], 0.014, "#5a4636"); } }
      for (const x of [-7, 7]) b.taper(g, x, 1.95, -3.4, 0.08, 0.06, 3.9, mood.trim);
      // Piano de cola visto de frente: se ve la cara de quien toca.
      b.soft(g, 0, 0.78, 0.35, 2.5, 0.3, 1.1, mood.trim, 0.06); b.soft(g, 0.25, 0.78, 0.95, 1.9, 0.3, 0.7, mood.trim, 0.2); b.box(g, 0, 0.935, 0.45, 2.3, 0.012, 0.95, "#e0b45c");
      b.soft(g, 0, 0.72, -0.3, 2.45, 0.08, 0.32, mood.trim, 0.03); b.box(g, 0, 0.77, -0.32, 2.25, 0.03, 0.22, "#fffaf0"); for (let i = 0; i < 24; i++) if (![2, 6, 9, 13, 16, 20].includes(i)) b.box(g, -1.06 + i * 0.094, 0.79, -0.27, 0.045, 0.02, 0.13, "#2a2622");
      for (const [x, z] of [[-1, 0], [1, 0], [0.3, 1]]) { b.taper(g, x, 0.36, z, 0.05, 0.08, 0.66, mood.trim); b.sphere(g, x, 0.05, z, 0.06, "#e0b45c"); }
      b.soft(g, -0.02, 0.34, SEAT.z - 0.12, 2, 0.1, 0.5, "#c0563f", 0.04); for (const x of [-0.85, 0.82]) b.taper(g, x, 0.15, SEAT.z - 0.12, 0.05, 0.05, 0.3, mood.trim);
      b.lathe(g, 0.95, 0.94, 0.85, [[0.08, 0], [0.13, 0.1], [0.07, 0.22], [0.09, 0.25]], "#fff6e4"); PETALS.slice(0, 5).forEach((c, i) => b.sphere(g, 0.95 + Math.cos(i * 1.26) * 0.1, 1.27 + (i % 2) * 0.06, 0.85 + Math.sin(i * 1.26) * 0.1, 0.07, c));
    });
    // Teclado grande al frente, con una luz por nota.
    this.bake((g) => { b.soft(g, 0, 0.34, 4.55, 6.5, 0.3, 1.36, mood.trim, 0.08); });
    for (let midi = LOW; midi <= HIGH; midi++) {
      const white = isWhite(midi), base = new THREE.Color(white ? "#fff8ea" : "#33302e");
      const mesh = new THREE.Mesh(this.keep(new THREE.BoxGeometry(white ? KEY_W * 0.93 : KEY_W * 0.55, 0.12, white ? 1.1 : 0.62)), this.keep(new THREE.MeshLambertMaterial({ color: base })));
      mesh.position.set(keyX(midi), white ? 0.52 : 0.6, white ? 4.6 : 4.37);
      this.scene.add(mesh);
      this.keysMesh.set(midi, { mesh, base, press: 0, glow: PETALS[midi % PETALS.length] });
    }
    const drop = this.keep(new THREE.SphereGeometry(0.15, 14, 10));
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(drop, this.keep(new THREE.MeshBasicMaterial({ transparent: true }))); m.scale.z = 0.35; m.visible = false; this.scene.add(m); this.drops.push(m); }

    this.hero = this.keep(createHero(host.mobile, host.heroId));
    this.hero.gear(false); this.hero.marker.visible = false;
    this.hero.root.position.set(host.pal ? SEAT.x : 0, SEAT.y, SEAT.z); this.hero.root.scale.setScalar(1.35);
    this.scene.add(this.hero.root);
    if (host.pal) { this.pal = this.keep(createRabbit(host.mobile, { look: host.pal.look, costume: host.pal.costume })); this.pal.root.position.set(-SEAT.x, SEAT.y, SEAT.z); this.pal.root.scale.setScalar(1.35); this.scene.add(this.pal.root); }
    (host.crowd ?? []).filter((c) => c.name !== host.pal?.name).slice(0, 3).forEach((who, i) => {
      const rig = this.keep(createRabbit(host.mobile, { look: who.look }));
      rig.root.scale.setScalar(1.35); rig.root.position.set([6.8, -6.8, 7.4][i], 0, 0.3); this.scene.add(rig.root);
      this.singers.push({ rig, name: who.name, in: 0, hop: 0 });
    });
    this.camera.position.set(0, 3.5, 9.6); this.camera.lookAt(0, 0.3, 0);
    this.hint = "Elige una canción de la lista.";
    if (host.pal) this.say(pick(["¿A cuatro patas? Yo me encargo de los graves.", "Hazme un huequito en la banqueta.", "Tú la melodía, yo los adornos."]));
  }

  choose(id: string) {
    if (id === "listen") { this.auto = !this.auto; return; }
    if (this.song) return;
    if (id === "next") { this.index = (this.index + 1) % this.songs.length; return; }
    const n = this.songs.findIndex((s) => s.id === id);
    if (n >= 0) { this.index = n; this.begin(); }
  }
  private begin() {
    const song = this.song = this.songs[this.index];
    this.sheet = arrange(song, !!this.pal);
    this.host.music?.warm?.(new Set(this.sheet.tones.map((t) => t.midi)));
    this.pos = -song.bar; this.next = this.mine = 0; this.alone = 0;
    this.tunes = this.sheet.tones.filter((t) => t.hand === "tune").length;
    this.hint = "Un toque por nota, sin apuro. Si mantienes pulsado, suena sola.";
    this.note(`«${song.title}», de ${song.by}. ${song.mood}`, true, 4);
  }
  protected action() { return this.song ? "Tocar" : `Tocar «${this.songs[this.index].title}»`; }
  tap() { if (this.over) super.tap(); else this.queued = true; }
  hud(): ActivityHud {
    const base = super.hud();
    if (this.over) return base;
    if (this.song) return { ...base, extras: [{ id: "listen", label: this.auto ? "Tocar yo" : "Solo escuchar" }] };
    return { ...base, choices: [{ label: "Canción", items: this.songs.map((s, i) => ({ id: s.id, label: s.title, on: i === this.index, group: s.zone ? "De este lugar" : s.shelf ?? "Clásicos", note: s.zone || s.shelf ? s.mood : s.by })) }] };
  }
  protected meter(): ActivityHud["meter"] { return this.song ? { value: clamp(this.pos / this.sheet.beats, 0, 1), from: 0, to: 0, label: this.song.title } : null; }

  protected play(dt: number) {
    const press = this.input.pressed || this.queued;
    this.queued = false;
    if (!this.song) {
      const { x, y } = this.input.move, way = Math.abs(x) > 0.5 ? Math.sign(x) : Math.abs(y) > 0.5 ? -Math.sign(y) : 0;
      if (way && way !== this.side) { this.index = (this.index + way + this.songs.length) % this.songs.length; this.host.sfx("click", 0.3); }
      this.side = way;
      if (press && this.time > 0.6) this.begin();
    } else if (!this.over) this.perform(dt, press);
    this.stage(dt);
  }
  private perform(dt: number, press: boolean) {
    const { tones, beats, beat } = this.sheet;
    this.wait = this.input.held ? this.wait + dt : 0;
    const flowing = this.auto || this.wait > 0.45;
    const tune = tones.slice(this.next).find((t) => t.hand === "tune");
    let goal = this.pos + dt / beat * pulse(this.song!, this.pos);
    if (tune) {
      if (press && tune.at - this.pos <= EARLY) { goal = Math.max(goal, tune.at); this.mine++; this.alone = 0; this.sound(goal, tune); }
      else if (goal >= tune.at && !flowing) {
        // La canción se queda esperando; si nadie toca en un buen rato, sigue sola una nota.
        this.alone += dt;
        if (this.alone < 5) goal = tune.at - 0.001; else this.alone = 3.6;
      } else if (press) this.sparkle();
    }
    this.sound(goal);
    this.pos = goal;
    const line = this.pos >= 0 ? verseAt(this.song!, this.pos) ?? "La, la, la…" : "";
    const lead = this.singers.find((s) => s.in >= 1);
    if (lead && line && line !== this.verse) { const inside = this.singers.filter((s) => s.in >= 1); this.tell(inside.length > 1 ? "A coro" : lead.name, `♪ ${line}`, true); }
    this.verse = line;
    if (this.pos >= beats + 1.5) this.bow();
  }
  /** Suena todo lo escrito hasta ese pulso. */
  private sound(until: number, upTo?: Tone) {
    const { tones, beat } = this.sheet, choir = this.singers.filter((s) => s.in >= 1);
    while (this.next < tones.length && tones[this.next].at <= until) {
      const t = tones[this.next++];
      this.host.music?.key(t.midi, t.length * beat, t.loud * (t.hand === "tune" ? 0.95 : 0.8), t.hand === "second" ? 0.25 : -0.1);
      if (t.hand === "tune") {
        this.strike(t.midi); this.bounce = 1;
        choir.forEach((s, i) => { this.host.music?.sing(t.midi - (i === 1 ? 12 : 0), t.length * beat, i, i ? 0.6 : 0.8); s.hop = Math.max(s.hop, Math.min(1, t.length * beat * 2)); });
      } else if (t.midi >= LOW && t.midi <= HIGH) this.strike(t.midi, 0.5);
      if (t === upTo) break;
    }
  }
  private strike(midi: number, much = 1) {
    const key = this.keysMesh.get(midi);
    if (!key) return;
    key.press = Math.max(key.press, much);
    if (much === 1) this.burst(key.mesh.position.x, 0.7, 4.4, [key.glow, "#fff6e4"], 4, 0.7, 0.05, 1.5);
  }
  /** Un toque entre notas también es música: un adorno del acorde. */
  private sparkle() {
    const near = this.sheet.tones.slice(Math.max(0, this.next - 6), this.next).filter((t) => t.hand !== "tune");
    if (near.length) { const midi = pick(near).midi, high = midi + Math.ceil((72 - midi) / 12) * 12; this.host.music?.key(high, 0.4, 0.22); this.strike(high, 0.4); }
  }
  private bow() {
    const song = this.song!, share = this.tunes ? this.mine / this.tunes : 0;
    if (song.zone) this.host.keep(`song-${song.id}`, 1);
    this.host.keep(this.id, Math.round(share * 100));
    const crowd = this.singers.filter((s) => s.in >= 1).map((s) => s.name);
    this.finish(crowd.length ? `¡Bravo! ${crowd.join(" y ")} ${crowd.length > 1 ? "cantaron" : "cantó"} «${song.title}» contigo.` : this.pal ? `«${song.title}», a cuatro patas. Sonó a amistad.` : `«${song.title}». Un silencio bonito después de la última nota.`, true);
    this.auto = false;
    for (let i = 0; i < 5; i++) this.burst(-4 + i * 2, 3, 1, PETALS, 14, 2, 0.08, 2.5);
    this.say(pick(["¡Otra, otra!", "Se me pusieron las orejas de punta. De gusto.", "Esa última nota… me la llevo puesta."]));
  }
  private stage(dt: number) {
    const { pos, song } = this;
    this.bounce *= Math.exp(-6 * dt); this.sway += dt;
    for (const [midi, key] of this.keysMesh) {
      key.press = Math.max(0, key.press - dt * 3.2);
      key.mesh.position.y = (isWhite(midi) ? 0.52 : 0.6) - Math.min(1, key.press * 2) * 0.05;
      (key.mesh.material as THREE.MeshLambertMaterial).color.copy(key.base).lerp(new THREE.Color(key.glow), Math.min(1, key.press * 1.3));
    }
    // Las notas que vienen bajan como pétalos hasta su tecla.
    const soon = song && !this.over ? this.sheet.tones.slice(this.next).filter((t) => t.hand === "tune" && t.at - pos < 4).slice(0, this.drops.length) : [];
    this.drops.forEach((m, i) => {
      const t = soon[i]; m.visible = !!t;
      if (!t) return;
      const left = Math.max(0, t.at - pos), first = i === 0 && left < 0.05;
      m.position.set(keyX(t.midi), 0.78 + left * 0.72, 4.35 - left * 0.25); m.scale.set(1, 1, 0.35).multiplyScalar((first ? 1.15 + Math.sin(this.time * 6) * 0.15 : 1) * (0.8 + Math.min(1, t.length / 2) * 0.4));
      const look = m.material as THREE.MeshBasicMaterial; look.color.set(this.keysMesh.get(t.midi)?.glow ?? "#ffffff"); look.opacity = clamp((4 - left) / 1.2, 0, 1);
    });
    const playing = !!song && !this.over && pos > -0.5;
    this.hero.animate({ speed: 0, spraying: false, heat: false, cheer: this.over, blocked: false, dancing: false, eating: false, sit: !this.over }, this.time, dt);
    const lean = Math.sin(this.sway * 1.7) * 0.07;
    if (!this.over) { this.hero.body.rotation.z += lean; this.hero.arm.rotation.x = -1.15 - (playing ? Math.sin(this.time * 9) * 0.1 * this.bounce : 0); this.hero.armL.rotation.x = -1.15 - (playing ? Math.cos(this.time * 7) * 0.12 : 0); }
    if (this.pal) { animateRabbit(this.pal, "walk", false, 0, this.time + 0.7, dt, this.over ? "cheer" : "sit", 0); if (!this.over) { this.pal.body.rotation.z += -lean; this.pal.armL.rotation.x = -1.15 - Math.sin(this.time * 8) * 0.14 * (playing ? 1 : 0); this.pal.armR.rotation.x = -1.15 - Math.cos(this.time * 8) * 0.14 * (playing ? 1 : 0); } }
    // Quien oye se acerca: uno en cada par de versos.
    this.singers.forEach((s, i) => {
      const called = !!song && pos > song.bar * (2 + i * 4), home = [6.8, -6.8, 7.4][i], spot = [2.45, -2.45, 3.6][i], { root } = s.rig;
      const goal = called || this.over && s.in > 0 ? spot : home, gap = goal - root.position.x, moving = Math.abs(gap) > 0.06;
      root.position.x += clamp(gap, -dt * 2.2, dt * 2.2); root.position.z = 0.55 - i * 0.12;
      if (called && !moving) s.in = 1;
      s.hop = Math.max(0, s.hop - dt * 1.6);
      root.rotation.y = moving ? Math.sign(gap) * 1.35 : -Math.sign(spot) * 0.3;
      animateRabbit(s.rig, "walk", false, moving ? 2.2 : 0, this.time + i, dt, this.over && s.in ? "cheer" : s.in && s.hop > 0.05 ? "talk" : undefined, Math.min(1, s.hop * 1.6));
      if (!moving && s.in) s.rig.body.rotation.z += Math.sin(this.sway * 1.7 + i) * 0.08;
    });
    this.camera.position.x = Math.sin(this.time * 0.18) * 0.35; this.camera.lookAt(0, 0.3, 0);
  }
  protected stats() {
    const known = Object.keys(this.host.best).filter((k) => k.startsWith("song-")).length;
    return [{ label: "Suena", value: this.song?.title ?? "—" }, { label: "Canciones del mundo", value: `${known} de 10` }];
  }
  dispose() { this.host.music?.hush(false); super.dispose(); }
}

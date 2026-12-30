import { bar, box, CREAM, type Cue, dot, Flat, type FlatInput, H, INK, lines, near, type Pen, text, W, within } from "./base";
import { ART, BERRY, BIRD, BREAD, CANDY, HEART, ICONS, LOG, POOP, portrait, SKULL, SPARK, stamp, WARES, ZED } from "./petArt";
import { BerryRain, LogRun, type PetGame } from "./petGames";
import { ALBUM, type FormId, FORMS, GOODS, type GoodId, HEARTS, hearts, type Life, LIFE, PACE, readPet } from "./petLife";

/**
 * MiPudu: una mascota virtual de las de antes. Vive en un huevo de plástico
 * con diez iconos y tres botones; come, juega, duerme, ensucia, se enferma,
 * hace berrinches, crece según cómo la cuidas y sigue viva aunque nadie mire.
 */
/** Iconos que se pueden elegir; el último, la llamada, solo avisa. */
const CARES = ICONS.length - 1;
const LCD = { x: 120, y: 78, s: 5, w: 48, h: 25 } as const, DARK = "#2f3b2c";
const BUTTONS: ReadonlyArray<readonly [number, number, string]> = [[186, 268, "A"], [240, 277, "B"], [294, 268, "C"]];
type Mode = "home" | "menu" | "lamp" | "stats" | "eat" | "games" | "shop" | "book" | "guess" | "show" | "run" | "result" | "wash" | "cure" | "scold" | "no" | "grow" | "leave";
/** En un mostrador, visita de tres minutos; en la mochila no hay prisa. El pudú sigue su vida después. */
const VISIT = 180;
/** Los menús que se pasan de lado: con los costados, o con A. */
const TURNING: readonly Mode[] = ["games", "shop", "book"];
const GAMES = [{ name: "¿Qué lado?", note: "Adivina cinco veces", art: ["..#..#..", ".##..##.", "###..###", ".##..##.", "..#..#.."] }, { name: "Salta troncos", note: "Toca para saltar", art: LOG }, { name: "Lluvia de bayas", note: "Corre a los lados", art: BERRY }] as const;
const SPAN = { menu: 9, turning: 20 } as const;
const at5 = (n: number): readonly [number, number] => [134 + (n % 5) * 53, n < 5 ? 56 : 225];
/** Quien se asoma a la pantalla: una chispa que pisar o un picaflor con bayas. */
interface Guest { kind: "spark" | "bird"; x: number; left: number }

export class Pet extends Flat {
  readonly help = "Toca los iconos para cuidarlo y al pudú para darle cariño. A elige, B acepta y C vuelve.";
  points = true;
  readonly life: Life;
  left: number;
  mode: Mode = "home";
  icon = -1;
  /** Partida de «¿para qué lado mira?»: cinco rondas. */
  game = { round: 0, wins: 0, look: 1, guess: 1 };
  /** El juego movido que está en pantalla. */
  run: PetGame | null = null;
  guest: Guest | null = null;
  private guestIn = 14; private word: { text: string; until: number } | null = null; private outcome = { won: false, text: "", berries: 0 };
  private t = 0; private at = 0; private row = 0; private page = 0; private dish: "bread" | "candy" | GoodId = "bread"; private savedAt = 0; private nag = 0; private walk = { x: 17, dir: 1, wait: 0 };
  private from: FormId = "egg"; private told = false; private pressed = -1; private pressAt = 0;
  constructor(random?: () => number, private pocket = false) { super(random); this.life = readPet(this.random); this.left = pocket ? Infinity : VISIT; }
  override get facts() { const { pet } = this; return this.pocket ? !this.narrow ? [] : [{ label: "Bayas", value: String(pet.berries) }, { label: "Edad", value: `${pet.age} ${pet.age === 1 ? "año" : "años"}` }] : null; }
  override close() { this.life.store(); }
  get pet() { return this.life.save; }
  private go(mode: Mode) { this.mode = mode; this.at = 0; this.row = 0; }
  private gain(n: number): Cue { this.score += n; return "good"; }
  private store() { this.life.store(); }
  private tell(value: string) { this.word = { text: value, until: this.t + 1.3 }; }
  private art() { return portrait(this.pet.form, this.pet.hat); }
  private berries(n: number) { this.pet.berries += n; }

  step(dt: number, i: FlatInput): Cue {
    this.t += dt; this.at += dt; this.left -= dt;
    let cue: Cue = null;
    if (!this.told) { this.told = true; cue = "tick"; }
    const { life } = this;
    // En los menús el reloj espera: elegir no cuesta hambre.
    if (this.mode === "home") {
      const before = this.pet.form, news = life.pass(dt * (this.pet.asleep && this.pet.dark ? PACE.night : PACE.day));
      if (news.includes("leave")) { this.go("leave"); cue = "bad"; }
      else if (news.includes("hatch") || news.includes("grow")) { this.from = before; this.go("grow"); cue = this.gain(8); }
      else if (news.includes("call")) { cue = "bad"; this.nag = 6; }
      else if (news.length) cue = "tick";
      if (life.calling && (this.nag -= dt) <= 0) { this.nag = 7; cue ??= "tick"; }
      this.wander(dt); this.visit(dt);
    } else if (this.mode === "run") return this.running(dt, i);
    else {
      cue = this.scene() ?? cue;
      // Un menú olvidado se cierra solo.
      if ((this.mode === "menu" || this.mode === "lamp" || this.mode === "stats" || this.mode === "guess") && this.at > SPAN.menu || TURNING.includes(this.mode) && this.at > SPAN.turning) this.go("home");
    }
    if ((this.savedAt += dt) > 5) { this.savedAt = 0; this.store(); }
    if (this.left <= 0 && this.mode === "home") {
      this.store(); this.over = true; const { name } = FORMS[this.pet.form];
      this.ending = this.pet.form === "egg" ? "El huevo se queda tibio. Vuelve pronto." : `${name}, ${this.pet.age} ${this.pet.age === 1 ? "año" : "años"}, generación ${this.pet.generation}. Te espera aquí.`;
      return "good";
    }
    return (i.tap ? this.touch(i.px, i.py) : null) ?? cue;
  }
  /** De vez en cuando se asoma alguien: tocarlo tiene premio, y si no, se va. */
  private visit(dt: number) {
    const { pet } = this;
    if (pet.form === "egg" || pet.asleep || pet.sick) { this.guest = null; return; }
    if (this.guest) { this.guest.left -= dt; if (this.guest.kind === "bird") this.guest.x -= dt * 7; if (this.guest.left <= 0) this.guest = null; return; }
    if ((this.guestIn -= dt) > 0) return;
    this.guestIn = 22 + this.random() * 24;
    const bird = this.random() < 0.5; this.guest = { kind: bird ? "bird" : "spark", x: bird ? 48 : pet.poops > 2 ? 2 : 41, left: bird ? 7.6 : 8 };
  }
  private greet(x: number, y: number): Cue {
    const { guest, pet } = this;
    if (guest && Math.abs(x - guest.x - 3) < 7 && (guest.kind === "bird") === (y < 11)) {
      this.guest = null; const n = guest.kind === "bird" ? 3 : 2; this.berries(n); this.tell(guest.kind === "bird" ? `¡Trajo ${n} bayas!` : `¡Apagada! +${n}`); return this.gain(2);
    }
    if (Math.abs(x - (pet.form === "egg" ? 24 : this.walk.x + 6)) > 10) return null;
    if (!this.life.pat()) return "tick";
    this.tell("♥"); return "tick";
  }
  private running(dt: number, i: FlatInput): Cue {
    const game = this.run!;
    const dir = Math.abs(i.x) > 0.25 ? Math.sign(i.x) : i.held && i.px ? i.px < W / 2 ? -1 : 1 : 0, cue = game.step(dt, i.tap, dir);
    if (!game.done) return cue;
    const won = game.count >= game.goal;
    this.run = null; this.life.played(won); this.finish(won, `${game.count} de ${game.goal}`, Math.ceil(game.count / 2) + (won ? 3 : 0));
    return won ? this.gain(6) : cue ?? "tick";
  }
  private finish(won: boolean, value: string, berries: number) { this.berries(berries); this.outcome = { won, text: value, berries }; this.go("result"); this.store(); }
  private wander(dt: number) {
    const { walk, pet } = this;
    if (pet.asleep || pet.sick || pet.form === "egg") return;
    if ((walk.wait -= dt) > 0) return;
    walk.wait = pet.tantrum ? 0.16 : 0.45; walk.x += walk.dir * 2;
    // No pisa lo que dejó en el suelo.
    const end = pet.poops > 1 ? 14 : pet.poops ? 23 : 32;
    if (walk.x < 3 || walk.x >= end || this.random() < 0.14) walk.dir = walk.x < 3 ? 1 : walk.x >= end ? -1 : -walk.dir;
    walk.x = Math.max(2, Math.min(end, walk.x));
  }
  /** Las escenas cortas que se cuentan solas. */
  private scene(): Cue {
    const { game, life, at } = this;
    if (this.mode === "eat" && at > 2) this.go("home");
    if (this.mode === "wash" && at > 1.5) { life.wash(); this.go("home"); return this.gain(4); }
    if (this.mode === "cure" && at > 1.6) { this.go("home"); return "good"; }
    if ((this.mode === "scold" || this.mode === "no") && at > 1.3) this.go("home");
    if (this.mode === "grow" && at > 3) this.go("home");
    if (this.mode === "leave" && at > 5) { life.heir(); this.store(); this.go("home"); return "good"; }
    if (this.mode === "show" && at > 1.4) {
      const won = game.guess === game.look; if (won) game.wins++;
      if (++game.round >= 5) { life.played(game.wins >= 3); this.finish(game.wins >= 3, `${game.wins} de 5`, game.wins + (game.wins >= 3 ? 2 : 0)); return game.wins >= 3 ? this.gain(6) : "bad"; }
      this.go("guess"); return won ? this.gain(1) : "tick";
    }
    if (this.mode === "result" && at > 2.4) { this.go("games"); this.page = this.lastGame; }
    return null;
  }
  private lastGame = 0;
  private touch(x: number, y: number): Cue {
    const icon = ICONS.findIndex((_, n) => { const [ix, iy] = at5(n); return near(x, y, ix, iy, 26); }), turning = TURNING.includes(this.mode);
    if (icon >= 0 && icon < CARES) { if (this.mode !== "home" && this.mode !== "menu" && this.mode !== "lamp" && this.mode !== "stats" && !turning) return null; this.icon = icon; this.go("home"); return this.open(); }
    const inside = within(x, y, LCD.x, LCD.y, LCD.w * LCD.s, LCD.h * LCD.s);
    // Dentro de la pantalla se toca lo que se quiere; fuera, los tres botones.
    if (inside && (this.mode === "menu" || this.mode === "lamp")) { this.row = y < LCD.y + LCD.h * LCD.s / 2 ? 0 : 1; return this.accept(); }
    if (inside && this.mode === "guess") return this.answer(x < LCD.x + LCD.w * LCD.s / 2 ? -1 : 1);
    if (inside && this.mode === "stats") return this.turn();
    if (inside && turning) { const k = (x - LCD.x) / (LCD.w * LCD.s); return k < 0.26 ? this.flip(-1) : k > 0.74 ? this.flip(1) : this.take(); }
    if (inside && this.mode === "home") return this.greet((x - LCD.x) / LCD.s, (y - LCD.y) / LCD.s);
    const key = BUTTONS.findIndex(([bx, by]) => near(x, y, bx, by, 26));
    if (key < 0) return null;
    this.pressed = key; this.pressAt = this.t;
    if (this.mode === "guess") return key === 0 ? this.answer(-1) : key === 1 ? this.answer(1) : (this.go("home"), "tick");
    if (turning && key < 2) return key === 0 ? this.flip(1) : this.take();
    if (key === 2) { this.icon = -1; if (turning || this.mode === "menu" || this.mode === "lamp" || this.mode === "stats") this.go("home"); return "tick"; }
    if (key === 0) { if (this.mode === "home") this.icon = (this.icon + 1) % CARES; else if (this.mode === "stats") return this.turn(); else this.row = 1 - this.row; return "tick"; }
    return this.mode === "home" ? this.icon >= 0 ? this.open() : "tick" : this.mode === "stats" ? this.turn() : this.mode === "menu" || this.mode === "lamp" ? this.accept() : null;
  }
  private turn(): Cue { if (++this.page > 3) { this.page = 0; this.go("home"); } return "tick"; }
  private flip(by: number): Cue { const n = this.mode === "games" ? GAMES.length : this.mode === "shop" ? GOODS.length : ALBUM.length; this.page = (this.page + by + n) % n; this.at = 0; return "tick"; }
  /** Aceptar en un menú de lado: jugar o comprar. */
  private take(): Cue {
    if (this.mode === "book") return this.flip(1);
    if (this.mode === "games") {
      this.lastGame = this.page;
      if (this.page === 0) { this.game = { round: 0, wins: 0, look: 1, guess: 1 }; this.go("guess"); }
      else { this.run = this.page === 1 ? new LogRun(this.random) : new BerryRain(this.random); this.go("run"); }
      return "tick";
    }
    const good = GOODS[this.page], done = this.life.buy(good.id); this.at = 0;
    this.tell({ bought: "¡Tuyo!", worn: "¡Qué porte!", off: "Guardado", owned: "Ya lo tienes", poor: "Faltan bayas", no: "Ahora no" }[done]);
    if (done === "bought" || done === "worn") { this.store(); if (good.kind === "food") { this.dish = good.id; this.go("eat"); } return "good"; }
    return done === "off" || done === "owned" ? "tick" : "bad";
  }
  private answer(side: number): Cue { this.game.guess = side; this.game.look = this.random() < 0.5 ? -1 : 1; this.go("show"); return "tick"; }
  private open(): Cue {
    const { id } = ICONS[this.icon], { pet, life } = this;
    if (id === "stats") { this.page = 0; this.go("stats"); return "tick"; }
    if (id === "shop" || id === "book") { this.page = 0; this.go(id); return "tick"; }
    if (pet.form === "egg") return "bad";
    if (id === "light") { this.go("lamp"); return "tick"; }
    if (pet.asleep) return "bad";
    if (id === "food") { this.go("menu"); return "tick"; }
    if (id === "play") { if (pet.sick || pet.tantrum) { this.go("no"); return "bad"; } this.page = this.lastGame; this.go("games"); return "tick"; }
    if (id === "cure") { if (!life.cure()) { this.go("no"); return "bad"; } this.go("cure"); return this.gain(5); }
    if (id === "wash") { if (!pet.poops) { this.go("no"); return "bad"; } this.go("wash"); return "tick"; }
    const right = life.scold(); this.go("scold"); return right ? this.gain(6) : "bad";
  }
  private accept(): Cue {
    const { life, row } = this;
    if (this.mode === "lamp") { const right = life.light(row === 1); this.go("home"); return right ? this.gain(5) : "tick"; }
    this.dish = row === 1 ? "candy" : "bread";
    const hungry = row === 0 && hearts(this.pet.food) < HEARTS, right = row === 0 ? life.meal() : life.sweet();
    if (!right && row === 0 || this.pet.sick || this.pet.tantrum) { this.go("no"); return "bad"; }
    this.go("eat"); return right ? this.gain(hungry ? 2 : 1) : "tick";
  }

  // ---------------------------------------------------------------- pantalla
  draw(c: Pen) {
    const { pet, t } = this, day = !(pet.asleep || pet.clock >= LIFE.sleep || pet.clock < LIFE.wake);
    box(c, 0, 0, W, H, day ? "#f6dcae" : "#8f86b5", 0);
    for (let k = 0; k < 9; k++) dot(c, (k * 67 + 20) % W, (k * 53 + 30) % H, 9 + (k % 3) * 5, day ? "#f9e6c2" : "#9c94c0");
    // El huevo, con brillo y cadenita.
    for (let k = 0; k < 5; k++) dot(c, 240 + Math.sin(k) * 5, 3 + k * 4, 5, k % 2 ? "#d9a62f" : "#f2c14e");
    dot(c, 246, 164, 176, "rgba(70,50,40,.22)", 0.84); dot(c, 240, 158, 174, "#3f8f72", 0.84); dot(c, 240, 154, 166, "#55ab8a", 0.83);
    for (const [x, y, r] of [[92, 150, 7], [388, 150, 7], [108, 92, 5], [372, 92, 5], [118, 224, 5], [362, 224, 5]]) dot(c, x, y, r, "#7cc6a6");
    box(c, 106, 34, 268, 212, "#f2c14e", 30); box(c, 111, 39, 258, 202, CREAM, 26);
    const calling = this.life.calling;
    ICONS.forEach(({ id, art }, n) => {
      const [x, y] = at5(n), on = id === "call" ? calling && Math.sin(t * 9) > -0.3 : n === this.icon;
      if (on) dot(c, x, y, 19, id === "call" ? "#f6b8a4" : "#f6d98a", 0.86);
      stamp(c, art, x - 13.5, y - 11, 3, id === "call" ? on ? "#d9402f" : "#dccfb4" : on ? INK : "#a8977c");
    });
    box(c, LCD.x - 5, LCD.y - 5, LCD.w * LCD.s + 10, LCD.h * LCD.s + 10, "#8a7a5c", 8);
    const dark = pet.dark && this.mode === "home"; box(c, LCD.x, LCD.y, LCD.w * LCD.s, LCD.h * LCD.s, dark ? "#46543f" : "#c3d3a4", 4);
    c.save(); c.beginPath(); c.rect(LCD.x, LCD.y, LCD.w * LCD.s, LCD.h * LCD.s); c.clip(); this.lcd(c, dark ? "#a9bd8c" : DARK); c.restore();
    BUTTONS.forEach(([x, y, name], k) => { const down = k === this.pressed && t - this.pressAt < 0.14 ? 3 : 0; dot(c, x, y + 4, 19, "#b98a2f"); dot(c, x, y + down, 18, "#f2c14e"); dot(c, x - 5, y - 6 + down, 5, "#ffe49a"); text(c, name, x, y + 1 + down, 15); });
    if (!this.narrow) this.side(c);
  }
  /** Alrededor del huevo: el álbum y qué le pasa. */
  private side(c: Pen) {
    const { pet } = this, ink = pet.asleep ? CREAM : INK, hour = `${String(Math.floor(pet.clock / 60)).padStart(2, "0")}:${String(Math.floor(pet.clock % 60)).padStart(2, "0")}`;
    text(c, "Álbum", 36, 18, 14, ink);
    ALBUM.forEach((form, k) => { const x = 8 + (k % 2) * 30, y = 30 + Math.floor(k / 2) * 34, got = pet.album.includes(form); box(c, x, y, 27, 30, got ? CREAM : "rgba(90,70,60,.22)", 6); if (got) { const art = ART[form]; stamp(c, art, x + 13.5 - art[0].length * 0.8, y + 15 - art.length * 0.8, 1.6, INK); } else text(c, "?", x + 13.5, y + 16, 14, "rgba(255,248,232,.8)"); });
    text(c, hour, 440, 18, 17, ink); text(c, `Gen. ${pet.generation}`, 440, 38, 13, ink);
    if (!this.pocket) { bar(c, 412, 284, 58, 7, this.left / VISIT, "#e8745a"); text(c, "visita", 441, 272, 12, ink); }
    text(c, `${pet.berries} bayas`, 440, 56, 13, ink);
    const chosen = this.icon >= 0 ? ICONS[this.icon].name : ""; if (chosen) text(c, chosen, 436, 250, 14, ink);
  }
  private lcd(c: Pen, ink: string) {
    const { pet, mode, at, t } = this, beat = Math.floor(t * 2.4) % 2;
    const put = (art: readonly string[], x: number, y: number, flip = false) => stamp(c, art, LCD.x + x * LCD.s, LCD.y + y * LCD.s, LCD.s, ink, flip);
    const say = (value: string, x: number, y: number, size = 17, align: CanvasTextAlign = "center") => text(c, value, LCD.x + x * LCD.s, LCD.y + y * LCD.s, size, ink, align);
    const art = this.art(), floor = 24 - art.length;
    if (mode === "run") { this.run!.draw(put, art, beat); say(`${this.run!.count}/${this.run!.goal}`, 43, 3, 13); return; }
    if (mode === "games" || mode === "shop" || mode === "book") {
      say("◀", 3, 13, 20); say("▶", 45, 13, 20);
      const middle = (thing: readonly string[], y: number) => put(thing, Math.round(24 - thing[0].length / 2), y - Math.floor(thing.length / 2));
      if (mode === "games") { const game = GAMES[this.page]; say(game.name, 24, 4, 17); middle(game.art, 12); say(game.note, 24, 21, 14); return; }
      if (mode === "book") {
        const form = ALBUM[this.page], got = pet.album.includes(form);
        if (got) { say(FORMS[form].name, 24, 3, 15); middle(ART[form], 16); } else { say("?", 24, 9, 34); lines(c, FORMS[form].hint, LCD.x + LCD.w * LCD.s / 2, LCD.y + 19 * LCD.s, 178, 12, ink); }
        return;
      }
      const good = GOODS[this.page], mine = pet.goods.includes(good.id), said = this.word && t < this.word.until ? this.word.text : null;
      say(good.name, 24, 3, 15); middle(WARES[good.id], 10); say(said ?? good.note, 24, 16.5, 13);
      say(mine ? good.kind === "hat" ? pet.hat === good.id ? "Quitar" : "Poner" : "Tuyo" : `${good.price} de ${pet.berries} bayas`, 24, 21.5, 14); return;
    }
    if (mode === "menu" || mode === "lamp") {
      const rows = mode === "menu" ? ["Pan amasado", "Dulce"] : ["Encender", "Apagar"];
      rows.forEach((label, k) => { say(label, 15, 7 + k * 11, 18, "left"); if (k === this.row && beat) say("▶", 11, 7 + k * 11, 15); if (mode === "menu") put(k ? CANDY : BREAD, 1, 4 + k * 11); }); return;
    }
    if (mode === "stats") {
      if (this.page === 0) { say(FORMS[pet.form].name, 24, 5, 17); say(`${pet.age} ${pet.age === 1 ? "año" : "años"}`, 24, 13, 18); say(`${pet.weight} hg`, 24, 20, 18); }
      else if (this.page === 1) { say("Modales", 24, 6, 18); for (let k = 0; k < 4; k++) { c.fillStyle = ink; const x = LCD.x + (6 + k * 9) * LCD.s, y = LCD.y + 13 * LCD.s; if (pet.discipline >= (k + 1) * 0.25) c.fillRect(x, y, 40, 25); else { c.fillRect(x, y, 40, 3); c.fillRect(x, y + 22, 40, 3); c.fillRect(x, y, 3, 25); c.fillRect(x + 37, y, 3, 25); } } }
      else { say(this.page === 2 ? "Hambre" : "Ánimo", 24, 6, 18); const full = hearts(this.page === 2 ? pet.food : pet.fun); for (let k = 0; k < HEARTS; k++) { c.globalAlpha = k < full ? 1 : 0.18; put(HEART, 9 + k * 8, 13); } c.globalAlpha = 1; }
      return;
    }
    if (mode === "guess" || mode === "show") {
      put(art, 24 - art[0].length / 2, floor, mode === "show" ? at < 0.7 ? !!(Math.floor(at * 10) % 2) : this.game.look < 0 : !!beat);
      if (mode === "guess") { say("◀", 6, 12, 26); say("▶", 42, 12, 26); say(`${this.game.round + 1}/5`, 6, 3, 13); }
      else if (at > 0.7) say(this.game.guess === this.game.look ? "¡Sí!" : "No…", this.game.look < 0 ? 38 : 9, 8, 18);
      return;
    }
    if (mode === "result") { const { won, text: value, berries } = this.outcome; say(value, 13, 5, 18); say(`+${berries}`, 9, 13, 18); put(BERRY, 14, 11); if (won) put(HEART, 6, 18 - beat); put(art, 26, floor - (won ? beat * 2 : 0)); return; }
    if (mode === "grow") { const flick = at < 2 && Math.floor(at * (4 + at * 6)) % 2 === 0, form = ART[flick ? this.from : pet.form]; put(form, 24 - form[0].length / 2, 24 - form.length); if (at > 2) { say("¡Creció!", 24, 4, 18); } return; }
    if (mode === "leave") { const up = Math.min(30, at * 6); put(art, 24 - art[0].length / 2 + up * 0.6, floor - up * 0.35); say(at < 2.6 ? "Vuelve al bosque…" : "…y te deja un huevo.", 24, at < 2.6 ? 4 : 5, 15); if (at > 2.6) put(ART.egg, 5, 12); return; }
    if (mode === "eat") { const bite = Math.floor(at * 2), food = (this.dish === "bread" ? BREAD : this.dish === "candy" ? CANDY : WARES[this.dish]).slice(Math.min(5, bite * 2)); put(art, 22, floor, true); put(food, 9, 22 - food.length); return; }
    const slide = mode === "wash" ? at * 34 : 0, x = Math.round(this.walk.x + slide);
    // Las cacas se apilan a la derecha y sueltan vapor.
    for (let k = 0; k < pet.poops; k++) { const px = 38 - (k % 2) * 9 + slide, py = k < 2 ? 18 : 11; put(POOP, px, py); if (beat) put(["#", ".", "#"], px + 2, py - 4); }
    if (mode === "wash") for (let k = 0; k < 6; k++) put(["#.", ".#", "#.", ".#"], at * 34 - 4 + (k % 2), k * 4);
    if (pet.asleep) { put(art, 17, floor + (pet.dark ? 1 : 0)); put(ZED, 34, 7 - beat * 2); put(ZED, 40, 3 + beat); return; }
    if (mode === "no") { put(art, 18, floor, Math.floor(at * 7) % 2 === 0); say("No", 40, 6, 18); return; }
    if (mode === "scold") { put(art, 18, floor + 1); say("¡Eso no!", 24, 4, 17); return; }
    if (mode === "cure") { put(art, 18, floor - (at > 0.8 ? beat * 2 : 0)); put(["..#..", "..#..", "#####", "..#..", "..#.."], 6, 8 + Math.floor(at * 5)); return; }
    const { guest } = this;
    if (guest) put(guest.kind === "bird" ? BIRD : beat ? SPARK : SPARK.map((row) => [...row].reverse().join("")), Math.round(guest.x), guest.kind === "bird" ? 2 + beat : 19);
    if (this.word && t < this.word.until) say(this.word.text, 24, 3, this.word.text === "♥" ? 24 : 14);
    const hop = pet.form === "egg" ? 0 : pet.tantrum ? Math.floor(t * 8) % 2 * 2 : beat;
    put(art, pet.form === "egg" ? 18 + (Math.sin(t * (3 + pet.lived)) > 0.6 ? 1 : 0) : x, floor - hop, this.walk.dir > 0);
    if (pet.sick) put(SKULL, x > 24 ? x - 8 : x + 15, 3); if (pet.tantrum) say("¡!", x > 24 ? x - 4 : x + 18, 5, 20);
  }
}

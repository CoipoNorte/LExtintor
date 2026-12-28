import { bar, box, CREAM, type Cue, dot, Flat, type FlatInput, H, INK, near, type Pen, text, W, within } from "./base";

/**
 * «Pudú de bolsillo»: una mascota virtual de las de antes. Vive en un huevo de
 * plástico con ocho iconos y tres botones; come, juega, duerme, ensucia, se
 * enferma, hace berrinches, crece según cómo la cuidas y sigue viva aunque
 * nadie mire. Todo el tiempo va en minutos del pudú.
 */
export const PET_KEY = "raton-bombero:pet:v1";
export type Stage = "egg" | "baby" | "child" | "teen" | "adult";
export type FormId = "egg" | "pelusa" | "motita" | "astita" | "rebelde" | "guarda" | "bailarin" | "sabio" | "dormilon" | "gloton" | "punki" | "huemul";
export const FORMS: Record<FormId, { name: string; stage: Stage; hint: string }> = {
  egg: { name: "Huevo", stage: "egg", hint: "Un huevo de musgo. No preguntes." },
  pelusa: { name: "Pelusa", stage: "baby", hint: "Recién nacida." },
  motita: { name: "Motita", stage: "child", hint: "Con pecas de cervatillo." },
  astita: { name: "Astita", stage: "teen", hint: "Bien cuidada de chica." },
  rebelde: { name: "Rebelde", stage: "teen", hint: "Le faltó atención." },
  guarda: { name: "Guardabosques", stage: "adult", hint: "Ni un descuido y muy educada." },
  bailarin: { name: "Bailarín", stage: "adult", hint: "Bien cuidada y algo consentida." },
  sabio: { name: "Sabio", stage: "adult", hint: "Pocos descuidos y buenos modales." },
  dormilon: { name: "Dormilón", stage: "adult", hint: "Pocos descuidos y malos modales." },
  gloton: { name: "Glotón", stage: "adult", hint: "Demasiados dulces." },
  punki: { name: "Punkudú", stage: "adult", hint: "Creció a su aire." },
  huemul: { name: "Huemul de plata", stage: "adult", hint: "El secreto: una Guardabosques sin faltas que llega a los diez años." },
};
export const ALBUM: readonly FormId[] = ["pelusa", "motita", "astita", "rebelde", "guarda", "bailarin", "sabio", "dormilon", "gloton", "punki", "huemul"];

/** `food`, `fun`, `clean`, `rest`, `age` y `seen` son los de siempre: así una mascota antigua sigue siendo la misma. */
export interface PetSave {
  food: number; fun: number; clean: number; rest: number; age: number; seen: number;
  /** Minutos vividos y hora de su reloj. */
  lived: number; clock: number;
  form: FormId; generation: number; weight: number; discipline: number;
  /** Descuidos: llamadas que nadie atendió. */
  slips: number; poops: number; sick: number; asleep: boolean; dark: boolean;
  /** Llama sin motivo: toca enseñarle modales. */
  tantrum: number;
  album: FormId[];
}
export const DAY = 1440, HEARTS = 4;
/** Ritmos, en minutos del pudú. */
export const LIFE = { hatch: 12, baby: 75, child: 2 * DAY, teen: 5 * DAY, silver: 10 * DAY, farewell: 16 * DAY, hunger: 62, fun: 74, poop: 170, call: 45, sleep: 20 * 60, wake: 8 * 60, away: 0.45 } as const;
/** Minutos que pasan por segundo con el juego en la mano; dormida y a oscuras, la noche vuela. */
export const PACE = { day: 3, night: 45 } as const;

const fresh = (generation = 1, album: FormId[] = []): PetSave => ({
  food: 0.5, fun: 0.5, clean: 1, rest: 1, age: 0, seen: Date.now(), lived: 0, clock: 9 * 60, form: "egg", generation, weight: 5, discipline: 0, slips: 0, poops: 0, sick: 0, asleep: false, dark: false, tantrum: 0, album,
});
const hearts = (k: number) => Math.round(k * HEARTS);

/** La vida, sin pantalla: se le da tiempo y cuidados. */
export class Life {
  save: PetSave;
  /** Cuánto lleva pidiendo algo sin que nadie acuda. */
  private waiting = 0;
  private bowel = LIFE.poop * 0.6;
  constructor(save: PetSave | null, private random: () => number = Math.random) { this.save = save ?? fresh(); }
  get stage(): Stage { return FORMS[this.save.form].stage; }
  /** Lo que de verdad le falta ahora. */
  get need(): "food" | "fun" | "sick" | "light" | "clean" | null {
    const s = this.save;
    if (s.form === "egg") return null;
    if (s.asleep) return s.dark ? null : "light";
    if (s.sick) return "sick";
    if (hearts(s.food) === 0) return "food";
    if (hearts(s.fun) === 0) return "fun";
    return s.poops > 1 ? "clean" : null;
  }
  get calling() { return !!this.need || this.save.tantrum > 0; }
  /** Pasan minutos. `away`: nadie mira, así que va más lento y nunca se marcha. Devuelve lo que ocurrió. */
  pass(minutes: number, away = false): Array<"hatch" | "grow" | "leave" | "call" | "poop" | "sleep" | "wake"> {
    const out: ReturnType<Life["pass"]> = [];
    for (let left = minutes; left > 0; left -= 1) {
      const dt = Math.min(1, left), s = this.save, k = away ? LIFE.away : 1, called = this.calling;
      s.lived += dt; s.clock = (s.clock + dt) % DAY; s.age = Math.floor(s.lived / DAY);
      if (s.form !== "egg") {
        const night = this.stage !== "baby" && (s.clock >= LIFE.sleep || s.clock < LIFE.wake);
        if (night !== s.asleep) { s.asleep = night; if (night) s.tantrum = 0; else { s.dark = false; s.rest = 1; } out.push(night ? "sleep" : "wake"); }
        if (away && s.asleep) s.dark = true;
        if (!s.asleep) {
          const small = this.stage === "baby" ? 1.7 : 1;
          s.food = Math.max(0, s.food - dt * k * small / LIFE.hunger / HEARTS); s.fun = Math.max(0, s.fun - dt * k * small / LIFE.fun / HEARTS);
          s.rest = Math.max(0, s.rest - dt / (LIFE.sleep - LIFE.wake));
          if ((this.bowel -= dt * k * small) <= 0) { this.bowel = LIFE.poop * (0.8 + this.random() * 0.4); if (s.poops < 4) { s.poops++; out.push("poop"); } }
          s.clean = 1 - s.poops / 4;
          // Enferma por suciedad, por dulces o porque sí.
          if (!s.sick && this.random() < dt * k * (s.poops > 2 ? 0.012 : s.weight > 30 ? 0.004 : 0.0005)) s.sick = 1;
          if (!s.tantrum && !this.need && this.stage !== "baby" && s.discipline < 1 && this.random() < dt * k * 0.006) s.tantrum = 40;
          if (s.tantrum && (s.tantrum = Math.max(0, s.tantrum - dt)) === 0) s.discipline = Math.max(0, s.discipline - 0.05);
        }
        if (this.need) { if ((this.waiting += dt * k) > LIFE.call * (s.asleep ? 3 : 1)) { this.waiting = 0; s.slips++; if (s.sick) s.sick = Math.min(4, s.sick + 1); } } else this.waiting = 0;
      }
      const next = this.grown();
      if (next) { s.form = next; if (!s.album.includes(next)) s.album.push(next); s.weight = Math.max(s.weight, { egg: 5, baby: 5, child: 10, teen: 18, adult: 24 }[FORMS[next].stage]); out.push(next === "pelusa" ? "hatch" : "grow"); }
      if (!away && (s.lived > LIFE.farewell || s.sick >= 4)) { out.push("leave"); return out; }
      if (!called && this.calling) out.push("call");
    }
    return out;
  }
  /** En qué se convierte, si ya le toca. */
  private grown(): FormId | null {
    const { form, lived, slips, discipline, weight } = this.save;
    if (form === "egg") return lived >= LIFE.hatch ? "pelusa" : null;
    if (form === "pelusa") return lived >= LIFE.baby ? "motita" : null;
    if (form === "motita") return lived >= LIFE.child ? slips <= 4 ? "astita" : "rebelde" : null;
    if (form === "guarda") return lived >= LIFE.silver && slips === 0 ? "huemul" : null;
    if (this.stage !== "teen" || lived < LIFE.teen) return null;
    if (weight > 45) return "gloton";
    if (form === "rebelde") return slips > 12 ? "punki" : discipline >= 0.5 ? "sabio" : "dormilon";
    if (slips <= 3) return discipline >= 0.75 ? "guarda" : "bailarin";
    return discipline >= 0.5 ? "sabio" : "dormilon";
  }
  /** Cuidados: devuelven si le hacía falta. */
  meal() { const s = this.save; if (s.food >= 0.95 || s.sick || s.tantrum) return false; s.food = Math.min(1, s.food + 1 / HEARTS); s.weight++; return true; }
  sweet() { const s = this.save; if (s.sick || s.tantrum) return false; const wanted = s.fun < 0.95; s.fun = Math.min(1, s.fun + 1 / HEARTS); s.weight += 2; return wanted; }
  played(won: boolean) { const s = this.save; s.weight = Math.max(5, s.weight - 1); if (won) s.fun = Math.min(1, s.fun + 1.5 / HEARTS); }
  cure() { const s = this.save; if (!s.sick) return false; if (this.random() < 0.35 && s.sick > 1) { s.sick = 1; return true; } s.sick = 0; return true; }
  wash() { const s = this.save; if (!s.poops) return false; s.poops = 0; s.clean = 1; return true; }
  light(dark: boolean) { const s = this.save, right = s.asleep && dark && !s.dark; s.dark = dark; return right; }
  scold() { const s = this.save; if (!s.tantrum) { s.fun = Math.max(0, s.fun - 1 / HEARTS); return false; } s.tantrum = 0; s.discipline = Math.min(1, s.discipline + 0.25); return true; }
  /** Vuelve al bosque y deja un huevo: la cría hereda el álbum. */
  heir() { this.save = fresh(this.save.generation + 1, this.save.album); this.waiting = 0; }
}

/** Lee lo guardado, sea de ahora o de la primera versión, y le cuenta el tiempo que pasó sola. */
export function readPet(random?: () => number): Life {
  let save: PetSave | null = null;
  try {
    const raw = JSON.parse(localStorage.getItem(PET_KEY) ?? "null") as Partial<PetSave> | null;
    if (raw && typeof raw === "object") {
      const base = fresh(), bits: Record<string, unknown> = base as unknown as Record<string, unknown>;
      for (const k of Object.keys(base)) { const v = (raw as Record<string, unknown>)[k]; if (typeof v === typeof bits[k] && (typeof v !== "number" || Number.isFinite(v)) && k !== "form" && k !== "album") bits[k] = v; }
      for (const k of ["food", "fun", "clean", "rest"] as const) base[k] = Math.max(0, Math.min(1, base[k]));
      if (Array.isArray(raw.album)) base.album = ALBUM.filter((f) => raw.album!.includes(f));
      if (raw.form && raw.form in FORMS) base.form = raw.form;
      // De la primera versión: solo tenía barras y días. Conserva los días y la edad que le toca.
      else if (base.age > 0) { base.lived = Math.min(base.age, 9) * DAY; base.form = base.age >= 5 ? "sabio" : base.age >= 2 ? "astita" : "motita"; base.album = ALBUM.filter((f) => f === "pelusa" || f === "motita" || f === base.form); base.weight = 20; base.poops = 0; }
      save = base;
    }
  } catch { /* sin almacenamiento o ilegible: empieza de nuevo */ }
  const life = new Life(save, random);
  if (save) life.pass(Math.max(0, Math.min(3 * DAY, (Date.now() - save.seen) / 60000)), true);
  return life;
}

// ------------------------------------------------------------------ dibujos de puntos
const ART: Record<FormId, readonly string[]> = {
  egg: ["....####....", "...#....#...", "..#..##..#..", ".#..####..#.", ".#...##...#.", "#..........#", "#.##....##.#", "#.##....##.#", "#....##....#", ".#...##...#.", "..#......#..", "...######..."],
  pelusa: ["..#....#..", ".#.#..#.#.", ".########.", "#........#", "#.#....#.#", "#...##...#", "#........#", ".########.", "..#....#.."],
  motita: [".##......##.", "#..#....#..#", ".#.######.#.", "..#......#..", "..#.#..#.#..", "..#..##..#..", "...######...", "..#.#..#.#..", ".#..#.#...#.", ".#.#..#.#.#.", "..########..", "..#.#..#.#.."],
  astita: ["...#....#...", ".#.#....#.#.", "#.########.#", ".##......##.", "..#.#..#.#..", "..#......#..", "...##..##...", "....#..#....", "..########..", ".#........#.", ".#.######.#.", "..#.#..#.#..", "..#.#..#.#.."],
  rebelde: ["..#.#..#.#..", "..###..###..", "#.########.#", ".##......##.", "..###..###..", "..#......#..", "..#.####.#..", "...######...", "..#......#..", ".##.#..#.##.", "..#......#..", "..########..", "..##....##.."],
  guarda: [".....####.....", "...########...", ".############.", ".##.#....#.##.", "#..#......#..#", ".###.#..#.###.", "...#..##..#...", "....######....", "...#.####.#...", "..#..#..#..#..", "..#.##..##.#..", "...########...", "...##....##...", "...##....##..."],
  bailarin: ["..#.#....#.#..", "..###....###..", "...########...", "###......####.", "#..#.#..#.#..#", "...#..##..#...", "...#.#..#.#...", "....######...#", "#..#......#.#.", ".##........#..", "...#......#...", "....##..##....", "....#....#....", "...##.....##.."],
  sabio: ["..#.#....#.#..", "..###....###..", ".############.", "##..........##", "..###.##.###..", "..#.###.#.##..", "..###.##.###..", "...#......#...", "...########...", "....######....", "...#.####.#...", "..#...##...#..", "..##########..", "...##....##..."],
  dormilon: ["..............", "..##......##..", ".#..######..#.", "..##......##..", "..#.##..##.#..", "..#...##...#..", "...#......#...", "..##########..", ".#..........#.", "#............#", "#.##......##.#", ".############."],
  gloton: ["...#......#...", ".#.#.####.#.#.", "..##......##..", "..#.#.##.#.#..", "..#..####..#..", ".##........##.", "#..........#.#", "#............#", "#...######...#", "#..........#.#", ".#..........#.", "..##########..", "...##....##..."],
  punki: ["....#.##.#....", "...#.####.#...", "..#########...", ".###......###.", "..#.##..##.#..", "..#..#..#..#..", "..#........#..", "...#.####.#...", "....######....", "..##.#..#.##..", ".#.#......#.#.", "...########...", "...##....##..."],
  huemul: [".#.#......#.#.", "..##......##..", "...##....##...", ".##########.##", "#..#......#..#", "...#.#..#.#...", "...#......#...", "....#.##.#....", ".....####.....", "...########...", "..#..#..#..#..", "..#.#.##.#.#..", "...########...", "...#.#..#.#...", "...#.#..#.#..."],
};
const ICONS: ReadonlyArray<{ id: string; name: string; art: readonly string[] }> = [
  { id: "food", name: "Comer", art: ["#.#.#..##", "#.#.#.###", "#.#.#.###", ".###..###", "..#....#.", "..#....#.", "..#....#.", "..#....#."] },
  { id: "light", name: "Luz", art: ["...###...", "..#...#..", ".#.....#.", ".#.#.#.#.", "..#.#.#..", "...###...", "...###...", "....#...."] },
  { id: "play", name: "Jugar", art: [".......##", "......##.", "..#..##..", ".##.##...", "######...", "#####....", ".####....", "..##....."] },
  { id: "cure", name: "Curar", art: ["..#####..", ".#.....#.", ".#..#..#.", ".#.###.#.", ".#..#..#.", ".#.....#.", "..#####..", "........."] },
  { id: "wash", name: "Limpiar", art: ["....#....", "...#.#...", "..#...#..", ".#.....#.", ".#...#.#.", ".#..#..#.", "..#...#..", "...###..."] },
  { id: "stats", name: "Estado", art: [".#######.", "#.......#", "#.#.#.#.#", "#...#...#", "#..###..#", "#.......#", ".#######.", "........."] },
  { id: "scold", name: "Modales", art: ["####...#.", "#..#..#..", "#..#.#..#", "####....#", "..#....#.", ".#..###..", "#........", "........."] },
  { id: "call", name: "Llamada", art: ["..##.##..", ".#######.", ".#######.", ".#######.", "..#####..", "...###...", "....#....", "........."] },
];
const HEART = [".#.#.", "#####", "#####", ".###.", "..#.."], POOP = ["...#....", "....#...", "..###...", ".#####..", ".######.", "########"], SKULL = [".####.", "#.##.#", "######", ".####.", ".#..#."];
const BREAD = ["..####..", ".######.", "########", "#..##..#", "########", ".######."], CANDY = ["#......#", "##.##.##", ".######.", ".######.", "##.##.##", "#......#"], ZED = ["####", "..#.", ".#..", "####"];

const LCD = { x: 120, y: 78, s: 5, w: 48, h: 25 } as const, DARK = "#2f3b2c";
const BUTTONS: ReadonlyArray<readonly [number, number, string]> = [[186, 268, "A"], [240, 277, "B"], [294, 268, "C"]];
type Mode = "home" | "menu" | "lamp" | "stats" | "eat" | "guess" | "show" | "result" | "wash" | "cure" | "scold" | "no" | "grow" | "leave";
/** Visita de tres minutos; el pudú sigue su vida después. */
const VISIT = 180;

export class Pet extends Flat {
  readonly help = "Atiende sus llamadas. A elige, B acepta y C vuelve; o toca los iconos.";
  points = true;
  readonly life: Life;
  left = VISIT;
  mode: Mode = "home";
  icon = -1;
  /** Partida de «¿para qué lado mira?»: cinco rondas. */
  game = { round: 0, wins: 0, look: 1, guess: 1 };
  private t = 0; private at = 0; private row = 0; private page = 0; private snack = false; private savedAt = 0; private nag = 0; private walk = { x: 17, dir: 1, wait: 0 };
  private from: FormId = "egg"; private told = false; private pressed = -1; private pressAt = 0;
  constructor(random?: () => number) { super(random); this.life = readPet(this.random); }
  get pet() { return this.life.save; }
  private go(mode: Mode) { this.mode = mode; this.at = 0; this.row = 0; }
  private gain(n: number): Cue { this.score += n; return "good"; }
  private store() { this.pet.seen = Date.now(); try { localStorage.setItem(PET_KEY, JSON.stringify(this.pet)); } catch { /* sin almacenamiento */ } }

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
      this.wander(dt);
    } else {
      cue = this.scene() ?? cue;
      // Un menú olvidado se cierra solo.
      if ((this.mode === "menu" || this.mode === "lamp" || this.mode === "stats" || this.mode === "guess") && this.at > 9) this.go("home");
    }
    if ((this.savedAt += dt) > 5) { this.savedAt = 0; this.store(); }
    if (this.left <= 0 && this.mode === "home") {
      this.store(); this.over = true; const { name } = FORMS[this.pet.form];
      this.ending = this.pet.form === "egg" ? "El huevo se queda tibio. Vuelve pronto." : `${name}, ${this.pet.age} ${this.pet.age === 1 ? "año" : "años"}, generación ${this.pet.generation}. Te espera aquí.`;
      return "good";
    }
    return (i.tap ? this.touch(i.px, i.py) : null) ?? cue;
  }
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
      if (++game.round >= 5) { this.go("result"); life.played(game.wins >= 3); return game.wins >= 3 ? this.gain(6) : "bad"; }
      this.go("guess"); return won ? this.gain(1) : "tick";
    }
    if (this.mode === "result" && at > 2.2) this.go("home");
    return null;
  }
  private touch(x: number, y: number): Cue {
    const icon = ICONS.findIndex((_, n) => near(x, y, 141 + (n % 4) * 66, n < 4 ? 56 : 225, 23));
    if (icon >= 0 && icon < 7) { if (this.mode !== "home" && this.mode !== "menu" && this.mode !== "lamp" && this.mode !== "stats") return null; this.icon = icon; this.go("home"); return this.open(); }
    const inside = within(x, y, LCD.x, LCD.y, LCD.w * LCD.s, LCD.h * LCD.s);
    // Dentro de la pantalla se toca lo que se quiere; fuera, los tres botones.
    if (inside && (this.mode === "menu" || this.mode === "lamp")) { this.row = y < LCD.y + LCD.h * LCD.s / 2 ? 0 : 1; return this.accept(); }
    if (inside && this.mode === "guess") return this.answer(x < LCD.x + LCD.w * LCD.s / 2 ? -1 : 1);
    if (inside && this.mode === "stats") return this.turn();
    const key = BUTTONS.findIndex(([bx, by]) => near(x, y, bx, by, 26));
    if (key < 0) return null;
    this.pressed = key; this.pressAt = this.t;
    if (this.mode === "guess") return key === 0 ? this.answer(-1) : key === 1 ? this.answer(1) : (this.go("home"), "tick");
    if (key === 2) { this.icon = -1; if (this.mode === "menu" || this.mode === "lamp" || this.mode === "stats") this.go("home"); return "tick"; }
    if (key === 0) { if (this.mode === "home") this.icon = (this.icon + 1) % 7; else if (this.mode === "stats") return this.turn(); else this.row = 1 - this.row; return "tick"; }
    return this.mode === "home" ? this.icon >= 0 ? this.open() : "tick" : this.mode === "stats" ? this.turn() : this.mode === "menu" || this.mode === "lamp" ? this.accept() : null;
  }
  private turn(): Cue { if (++this.page > 3) { this.page = 0; this.go("home"); } return "tick"; }
  private answer(side: number): Cue { this.game.guess = side; this.game.look = this.random() < 0.5 ? -1 : 1; this.go("show"); return "tick"; }
  private open(): Cue {
    const { id } = ICONS[this.icon], { pet, life } = this;
    if (id === "stats") { this.page = 0; this.go("stats"); return "tick"; }
    if (pet.form === "egg") return "bad";
    if (id === "light") { this.go("lamp"); return "tick"; }
    if (pet.asleep) return "bad";
    if (id === "food") { this.go("menu"); return "tick"; }
    if (id === "play") { if (pet.sick || pet.tantrum) { this.go("no"); return "bad"; } this.game = { round: 0, wins: 0, look: 1, guess: 1 }; this.go("guess"); return "tick"; }
    if (id === "cure") { if (!life.cure()) { this.go("no"); return "bad"; } this.go("cure"); return this.gain(5); }
    if (id === "wash") { if (!pet.poops) { this.go("no"); return "bad"; } this.go("wash"); return "tick"; }
    const right = life.scold(); this.go("scold"); return right ? this.gain(6) : "bad";
  }
  private accept(): Cue {
    const { life, row } = this;
    if (this.mode === "lamp") { const right = life.light(row === 1); this.go("home"); return right ? this.gain(5) : "tick"; }
    this.snack = row === 1;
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
      const x = 141 + (n % 4) * 66, y = n < 4 ? 56 : 225, on = id === "call" ? calling && Math.sin(t * 9) > -0.3 : n === this.icon;
      if (on) dot(c, x, y, 19, id === "call" ? "#f6b8a4" : "#f6d98a", 0.86);
      stamp(c, art, x - 13.5, y - 11, 3, id === "call" ? on ? "#d9402f" : "#dccfb4" : on ? INK : "#a8977c");
    });
    box(c, LCD.x - 5, LCD.y - 5, LCD.w * LCD.s + 10, LCD.h * LCD.s + 10, "#8a7a5c", 8);
    const dark = pet.dark && this.mode === "home"; box(c, LCD.x, LCD.y, LCD.w * LCD.s, LCD.h * LCD.s, dark ? "#46543f" : "#c3d3a4", 4);
    c.save(); c.beginPath(); c.rect(LCD.x, LCD.y, LCD.w * LCD.s, LCD.h * LCD.s); c.clip(); this.lcd(c, dark ? "#a9bd8c" : DARK); c.restore();
    BUTTONS.forEach(([x, y, name], k) => { const down = k === this.pressed && t - this.pressAt < 0.14 ? 3 : 0; dot(c, x, y + 4, 19, "#b98a2f"); dot(c, x, y + down, 18, "#f2c14e"); dot(c, x - 5, y - 6 + down, 5, "#ffe49a"); text(c, name, x, y + 1 + down, 15); });
    this.side(c);
  }
  /** Alrededor del huevo: el álbum y qué le pasa. */
  private side(c: Pen) {
    const { pet } = this, ink = pet.asleep ? CREAM : INK, hour = `${String(Math.floor(pet.clock / 60)).padStart(2, "0")}:${String(Math.floor(pet.clock % 60)).padStart(2, "0")}`;
    text(c, "Álbum", 36, 18, 14, ink);
    ALBUM.forEach((form, k) => { const x = 8 + (k % 2) * 30, y = 30 + Math.floor(k / 2) * 34, got = pet.album.includes(form); box(c, x, y, 27, 30, got ? CREAM : "rgba(90,70,60,.22)", 6); if (got) { const art = ART[form]; stamp(c, art, x + 13.5 - art[0].length * 0.8, y + 15 - art.length * 0.8, 1.6, INK); } else text(c, "?", x + 13.5, y + 16, 14, "rgba(255,248,232,.8)"); });
    text(c, hour, 440, 18, 17, ink); text(c, `Gen. ${pet.generation}`, 440, 38, 13, ink);
    bar(c, 412, 284, 58, 7, this.left / VISIT, "#e8745a"); text(c, "visita", 441, 272, 12, ink);
    const chosen = this.icon >= 0 ? ICONS[this.icon].name : ""; if (chosen) text(c, chosen, 436, 250, 14, ink);
  }
  private lcd(c: Pen, ink: string) {
    const { pet, mode, at, t } = this, beat = Math.floor(t * 2.4) % 2;
    const put = (art: readonly string[], x: number, y: number, flip = false) => stamp(c, art, LCD.x + x * LCD.s, LCD.y + y * LCD.s, LCD.s, ink, flip);
    const say = (value: string, x: number, y: number, size = 17, align: CanvasTextAlign = "center") => text(c, value, LCD.x + x * LCD.s, LCD.y + y * LCD.s, size, ink, align);
    const art = ART[pet.form], floor = 24 - art.length;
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
    if (mode === "result") { say(`${this.game.wins} de 5`, 24, 6, 20); put(this.game.wins >= 3 ? HEART : ZED, 6, 13 - beat); put(art, 24 - art[0].length / 2, floor + 2 - (this.game.wins >= 3 ? beat * 2 : 0)); return; }
    if (mode === "grow") { const flick = at < 2 && Math.floor(at * (4 + at * 6)) % 2 === 0, form = ART[flick ? this.from : pet.form]; put(form, 24 - form[0].length / 2, 24 - form.length); if (at > 2) { say("¡Creció!", 24, 4, 18); } return; }
    if (mode === "leave") { const up = Math.min(30, at * 6); put(art, 24 - art[0].length / 2 + up * 0.6, floor - up * 0.35); say(at < 2.6 ? "Vuelve al bosque…" : "…y te deja un huevo.", 24, at < 2.6 ? 4 : 5, 15); if (at > 2.6) put(ART.egg, 5, 12); return; }
    if (mode === "eat") { const bite = Math.floor(at * 2), food = (this.snack ? CANDY : BREAD).slice(Math.min(5, bite * 2)); put(art, 22, floor, true); put(food, 9, 22 - food.length); return; }
    const slide = mode === "wash" ? at * 34 : 0, x = Math.round(this.walk.x + slide);
    // Las cacas se apilan a la derecha y sueltan vapor.
    for (let k = 0; k < pet.poops; k++) { const px = 38 - (k % 2) * 9 + slide, py = k < 2 ? 18 : 11; put(POOP, px, py); if (beat) put(["#", ".", "#"], px + 2, py - 4); }
    if (mode === "wash") for (let k = 0; k < 6; k++) put(["#.", ".#", "#.", ".#"], at * 34 - 4 + (k % 2), k * 4);
    if (pet.asleep) { put(art, 17, floor + (pet.dark ? 1 : 0)); put(ZED, 34, 7 - beat * 2); put(ZED, 40, 3 + beat); return; }
    if (mode === "no") { put(art, 18, floor, Math.floor(at * 7) % 2 === 0); say("No", 40, 6, 18); return; }
    if (mode === "scold") { put(art, 18, floor + 1); say("¡Eso no!", 24, 4, 17); return; }
    if (mode === "cure") { put(art, 18, floor - (at > 0.8 ? beat * 2 : 0)); put(["..#..", "..#..", "#####", "..#..", "..#.."], 6, 8 + Math.floor(at * 5)); return; }
    const hop = pet.form === "egg" ? 0 : pet.tantrum ? Math.floor(t * 8) % 2 * 2 : beat;
    put(art, pet.form === "egg" ? 18 + (Math.sin(t * (3 + pet.lived)) > 0.6 ? 1 : 0) : x, floor - hop, this.walk.dir > 0);
    if (pet.sick) put(SKULL, x > 24 ? x - 8 : x + 15, 3); if (pet.tantrum) say("¡!", x > 24 ? x - 4 : x + 18, 5, 20);
  }
}
/** Un dibujo de puntos: cada almohadilla, un cuadrado con su rendija, como en la pantalla de verdad. */
function stamp(c: Pen, art: readonly string[], x: number, y: number, s: number, color: string, flip = false) {
  c.fillStyle = color; const gap = s > 4 ? 0.6 : 0;
  art.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[flip ? row.length - 1 - i : i] === "#") c.fillRect(x + i * s, y + j * s, s - gap, s - gap); });
}

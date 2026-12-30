/** La vida de MiPudu, sin pantalla: qué necesita, cómo crece y qué guarda. El tiempo va en minutos suyos. */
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
  /** Bayas ganadas jugando, y lo comprado con ellas. */
  berries: number; goods: GoodId[]; hat: GoodId | "";
}
/** La tienda del huevo. Lo que se come se gasta; lo demás se queda. */
export type GoodId = "sopaipilla" | "mote" | "pelota" | "lampara" | "gorro" | "casco" | "copihues" | "chupalla";
export const GOODS: ReadonlyArray<{ id: GoodId; name: string; price: number; kind: "food" | "thing" | "hat"; note: string }> = [
  { id: "sopaipilla", name: "Sopaipilla", price: 3, kind: "food", note: "Llena el doble" },
  { id: "mote", name: "Mote con huesillo", price: 5, kind: "food", note: "Llena y alegra" },
  { id: "gorro", name: "Gorro de lana", price: 8, kind: "hat", note: "Tejido a cuerno" },
  { id: "pelota", name: "Pelota de trapo", price: 12, kind: "thing", note: "Se aburre menos" },
  { id: "casco", name: "Casco de brigada", price: 15, kind: "hat", note: "Le tapa un ojo" },
  { id: "lampara", name: "Luz con sueño", price: 18, kind: "thing", note: "Se apaga sola" },
  { id: "copihues", name: "Corona de copihues", price: 20, kind: "hat", note: "No se la come" },
  { id: "chupalla", name: "Chupalla", price: 25, kind: "hat", note: "Para el dieciocho" },
];
export const DAY = 1440, HEARTS = 4;
/** Ritmos, en minutos del pudú. */
export const LIFE = { hatch: 12, baby: 75, child: 2 * DAY, teen: 5 * DAY, silver: 10 * DAY, farewell: 16 * DAY, hunger: 62, fun: 74, poop: 170, call: 45, sleep: 20 * 60, wake: 8 * 60, away: 0.45 } as const;
/** Minutos que pasan por segundo con el juego en la mano; dormida y a oscuras, la noche vuela. */
export const PACE = { day: 3, night: 45, /** En la mochila, mientras se juega a otra cosa. */ pocket: 0.1 } as const;

const fresh = (generation = 1, album: FormId[] = []): PetSave => ({
  food: 0.5, fun: 0.5, clean: 1, rest: 1, age: 0, seen: Date.now(), lived: 0, clock: 9 * 60, form: "egg", generation, weight: 5, discipline: 0, slips: 0, poops: 0, sick: 0, asleep: false, dark: false, tantrum: 0, album, berries: 0, goods: [], hat: "",
});
export const hearts = (k: number) => Math.round(k * HEARTS);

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
        if (s.asleep && (away || s.goods.includes("lampara"))) s.dark = true;
        if (!s.asleep) {
          const small = this.stage === "baby" ? 1.7 : 1;
          s.food = Math.max(0, s.food - dt * k * small / LIFE.hunger / HEARTS); s.fun = Math.max(0, s.fun - dt * k * small * (s.goods.includes("pelota") ? 0.7 : 1) / LIFE.fun / HEARTS);
          s.rest = Math.max(0, s.rest - dt / (LIFE.sleep - LIFE.wake));
          if ((this.bowel -= dt * k * small) <= 0) { this.bowel = LIFE.poop * (0.8 + this.random() * 0.4); if (s.poops < 4) { s.poops++; out.push("poop"); } }
          s.clean = 1 - s.poops / 4;
          // Enferma por suciedad, por dulces o porque sí.
          if (!s.sick && this.random() < dt * k * (s.poops > 2 ? 0.012 : s.weight > 30 ? 0.004 : 0.0005)) s.sick = 1;
          if (!s.tantrum && !this.need && this.stage !== "baby" && s.discipline < 1 && this.random() < dt * k * 0.006) s.tantrum = 40;
          if (s.tantrum && (s.tantrum = Math.max(0, s.tantrum - dt)) === 0) s.discipline = Math.max(0, s.discipline - 0.05);
        }
        if (this.need) { if ((this.waiting += dt * k) > LIFE.call * (s.asleep ? 3 : 1)) { this.waiting = 0; s.slips++; if (s.sick) s.sick = Math.max(s.sick, Math.min(away ? 2 : 4, s.sick + 1)); } } else this.waiting = 0;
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
  /** Una caricia: alegra un poquito. En pleno berrinche no se deja. */
  pat() { const s = this.save; if (s.form === "egg" || s.asleep || s.tantrum || s.sick) return false; s.fun = Math.min(1, s.fun + 0.04); return true; }
  /** Compra, o se pone y se quita lo que ya es suyo. */
  buy(id: GoodId): "bought" | "worn" | "off" | "owned" | "poor" | "no" {
    const s = this.save, good = GOODS.find((g) => g.id === id)!;
    if (s.goods.includes(id)) { if (good.kind !== "hat") return "owned"; s.hat = s.hat === id ? "" : id; return s.hat ? "worn" : "off"; }
    if (good.kind === "food" && (s.form === "egg" || s.asleep || s.sick || s.tantrum || s.food >= 0.95 && (id !== "mote" || s.fun >= 0.95))) return "no";
    if (s.berries < good.price) return "poor";
    s.berries -= good.price;
    if (good.kind === "food") { s.food = Math.min(1, s.food + (id === "mote" ? 1 : 2) / HEARTS); if (id === "mote") s.fun = Math.min(1, s.fun + 2 / HEARTS); s.weight += 2; return "bought"; }
    s.goods.push(id); if (good.kind === "hat") s.hat = id;
    return "bought";
  }
  /** Vuelve al bosque y deja un huevo: la cría hereda el álbum y sus cosas. */
  heir() { const { generation, album, berries, goods, hat } = this.save; this.save = { ...fresh(generation + 1, album), berries, goods, hat }; this.waiting = 0; }
  store() { this.save.seen = Date.now(); try { localStorage.setItem(PET_KEY, JSON.stringify(this.save)); } catch { /* sin almacenamiento */ } }
}

/** Lee lo guardado, sea de ahora o de la primera versión, y le cuenta el tiempo que pasó sola. */
export function readPet(random?: () => number): Life {
  let save: PetSave | null = null;
  try {
    const raw = JSON.parse(localStorage.getItem(PET_KEY) ?? "null") as Partial<PetSave> | null;
    if (raw && typeof raw === "object") {
      const base = fresh(), bits: Record<string, unknown> = base as unknown as Record<string, unknown>;
      for (const k of Object.keys(base)) { const v = (raw as Record<string, unknown>)[k]; if (typeof v === typeof bits[k] && (typeof v !== "number" || Number.isFinite(v)) && k !== "form" && k !== "album" && k !== "goods" && k !== "hat") bits[k] = v; }
      for (const k of ["food", "fun", "clean", "rest"] as const) base[k] = Math.max(0, Math.min(1, base[k]));
      if (Array.isArray(raw.album)) base.album = ALBUM.filter((f) => raw.album!.includes(f));
      base.berries = Math.max(0, Math.floor(base.berries));
      if (Array.isArray(raw.goods)) base.goods = GOODS.filter((g) => g.kind !== "food" && raw.goods!.includes(g.id)).map((g) => g.id);
      if (raw.hat && base.goods.includes(raw.hat)) base.hat = raw.hat;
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

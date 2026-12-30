/** Cosas rotas que alguien botó y que vuelven a servir: un escúter, un patito inflable y un equipo de buceo. */
export const FINDS_KEY = "patitas:cosas:v1";
export const SCOOTER = { /** Cosas recogidas en el Basural antes de verlo. */ found: 45, fix: 60, part: 45, /** Segundos de carga y de recarga. */ charge: 60, refill: 30, /** Con las dos piezas se guarda solo al quedarse quieto. */ idle: 5, pace: 1.75 } as const;
export const DUCK = { patch: 12, pace: 1.4 } as const;
/** MiPudu: cosas recogidas en el Basural antes de oírlo, y lo que cobra Clavija por la batería. */
export const POCKET_PET = { found: 6, fix: 20 } as const;
export type Condition = "none" | "broken" | "ready";
export type FindId = "scooter" | "duck" | "kit" | "pet";
const states: readonly Condition[] = ["none", "broken", "ready"];
const isState = (v: unknown): v is Condition => states.includes(v as Condition);

/** En qué estado está cada cosa. Se guarda sola. */
export class Finds {
  scooter: Condition = "none";
  duck: Condition = "none";
  pet: Condition = "none";
  sun = false;
  wind = false;
  /** El patito se pone solo al nadar mientras siga equipado. */
  worn = true;
  /** Equipos de buceo guardados. */
  kits = 0;
  constructor() {
    try {
      const raw = JSON.parse(localStorage.getItem(FINDS_KEY) ?? "null") as Partial<Finds> | null;
      if (raw && typeof raw === "object") {
        if (isState(raw.scooter)) this.scooter = raw.scooter;
        if (isState(raw.duck)) this.duck = raw.duck;
        if (isState(raw.pet)) this.pet = raw.pet;
        this.sun = raw.sun === true; this.wind = raw.wind === true; this.worn = raw.worn !== false;
        if (Number.isFinite(raw.kits)) this.kits = Math.max(0, Math.min(3, Math.floor(raw.kits!)));
      }
    } catch { /* sin guardado, se empieza de cero */ }
  }
  /** Con sol y viento, la batería no se acaba. */
  get endless() { return this.sun && this.wind; }
  set(part: Partial<Pick<Finds, "scooter" | "duck" | "pet" | "sun" | "wind" | "worn" | "kits">>) {
    Object.assign(this, part);
    const { scooter, duck, pet, sun, wind, worn, kits } = this;
    try { localStorage.setItem(FINDS_KEY, JSON.stringify({ scooter, duck, pet, sun, wind, worn, kits })); } catch { /* sin espacio */ }
  }
}

/** La batería: un minuto de paseo, medio de recarga. */
export class Battery {
  left: number = SCOOTER.charge;
  /** Se vació: hasta que no se llene, no parte. */
  flat = false;
  private still = 0;
  /** Avanza un instante y dice si hay que bajarse. */
  tick(dt: number, riding: boolean, moving: boolean, endless: boolean): "empty" | "idle" | null {
    if (!riding) {
      this.still = 0;
      this.left = Math.min(SCOOTER.charge, this.left + dt * SCOOTER.charge / SCOOTER.refill);
      if (this.left >= SCOOTER.charge) this.flat = false;
      return null;
    }
    if (endless) {
      this.left = SCOOTER.charge; this.still = moving ? 0 : this.still + dt;
      if (this.still < SCOOTER.idle) return null;
      this.still = 0;
      return "idle";
    }
    this.left = Math.max(0, this.left - dt);
    if (this.left) return null;
    this.flat = true;
    return "empty";
  }
  /** Segundos que faltan para poder salir otra vez. */
  get wait() { return this.flat ? Math.ceil((1 - this.left / SCOOTER.charge) * SCOOTER.refill) : 0; }
}

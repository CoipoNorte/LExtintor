import { DANGER_RADIUS, SPRAY_RANGE } from "../rules/balance";
import { canExtinguish, EXTINGUISHER_NAMES, idealExtinguisherForFireType } from "../rules/extinguishers";
import type { ExtinguisherStation } from "../world/levelTypes";
import { clearLine } from "../world/geometry";
import type { ActiveFire, PromptOption } from "./types";
import { AID } from "./fireAid";
import { System } from "./system";

type Spot = { x: number; z: number };
/** A qué distancia se planta para rociar, y hasta dónde sigue con el foco de al lado. */
const STAND = Math.min(2.4, SPRAY_RANGE - 0.4), NEXT = 9;
/** Con el modo «Tocar», un toque basta: va, busca el extintor que sirve, apaga y usa cada cosa. */
export class OneTouch extends System {
  private fire: ActiveFire | null = null;
  private stage: "fetch" | "go" | "spray" = "go";
  private station: ExtinguisherStation | null = null;
  private gift: Spot | null = null;
  private tries = 0;
  private clock = 0;
  /** Cosa que se tocó, para usar esa y no la de al lado. */
  private wish: Spot | null = null;
  private clearing: PromptOption | null = null;
  get busy() { return !!this.fire; }
  /** El chorro sale solo mientras dure el encargo. */
  get wants() { return this.stage === "spray" && !!this.fire; }
  stop() { this.fire = null; this.station = this.gift = null; this.stage = "go"; this.clearing = null; }

  douse(fire: ActiveFire) {
    this.stop(); this.fire = fire; this.tries = 0;
    const { g } = this;
    if (canExtinguish(fire.fireType, g.extinguisherType)) { this.approach(); return; }
    // El que lleva no sirve: al más cercano que sí, y mejor si es el ideal.
    const ideal = idealExtinguisherForFireType(fire.fireType), far = (s: Spot) => Math.hypot(s.x - g.player.x, s.z - g.player.z);
    this.station = g.scenarioId && !g.site ? null : g.level.extinguisherStations.filter((s) => s.extinguisher !== "X" && canExtinguish(fire.fireType, s.extinguisher)).sort((a, b) => far(a) + (a.extinguisher === ideal ? 0 : 6) - far(b) - (b.extinguisher === ideal ? 0 : 6))[0] ?? null;
    // Si no hay ninguno cerca, alguien lo saca de un agujero.
    if (!this.station || far(this.station) > AID.own) {
      const gift = g.aid.offer(fire);
      if (gift) { this.station = null; this.gift = gift; this.stage = "fetch"; g.touch.tapNear(gift, 0.4, null); return; }
    }
    if (!this.station) { g.callbacks.onToast(`Este fuego es clase ${fire.fireType}: necesita ${EXTINGUISHER_NAMES[ideal]}. Busca uno.`, "info"); this.stop(); return; }
    g.callbacks.onToast(`Fuego clase ${fire.fireType}: el ${EXTINGUISHER_NAMES[g.extinguisherType]} no sirve. Voy por ${EXTINGUISHER_NAMES[this.station.extinguisher]}.`, "info");
    this.stage = "fetch"; g.touch.tapNear(this.station, 0.9, null);
  }
  /** Un sitio alcanzable, a buena distancia y sin pared en medio. */
  private approach() {
    const { g } = this, fire = this.fire!.spawn, { player } = g, base = Math.atan2(player.x - fire.x, player.z - fire.z);
    this.stage = "go"; this.clock = 0;
    if (this.good()) { this.stage = "spray"; g.touch.tap.stop(); return; }
    for (const turn of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
      const x = fire.x + Math.sin(base + turn) * STAND, z = fire.z + Math.cos(base + turn) * STAND;
      if (g.blocked(x, z, 0.36) || !clearLine(g.level.walls, x, z, fire.x, fire.z)) continue;
      if (g.fires.some((f) => Math.hypot(f.spawn.x - x, f.spawn.z - z) < DANGER_RADIUS + 0.15)) continue;
      if (g.touch.tap.go(player, { x, z })) return;
    }
    g.touch.tapNear(fire, STAND, null);
    if (!g.touch.tap.active) this.stop();
  }
  private good() {
    const { g } = this, { x, z } = this.fire!.spawn, d = Math.hypot(g.player.x - x, g.player.z - z);
    return !g.nearHeat && d > DANGER_RADIUS && d <= g.firefight.reach && clearLine(g.level.walls, g.player.x, g.player.z, x, z);
  }
  update(dt: number) {
    const { g } = this;
    if (this.clearing) { const still = g.promptOptions.some((o) => o.id === this.clearing!.id); if (!still) { this.clearing = null; g.interactHeld = false; } }
    const { fire } = this;
    if (!fire) return;
    if (g.talk.inDialogue || g.arcade || g.phase !== "playing") { this.stop(); return; }
    if (!g.fires.includes(fire)) {
      // Apagado: si queda otro cerca que también se pueda, sigue sin que se lo pidan.
      const next = g.fires.filter((f) => canExtinguish(f.fireType, g.extinguisherType) && clearLine(g.level.walls, g.player.x, g.player.z, f.spawn.x, f.spawn.z)).map((f) => ({ f, d: Math.hypot(f.spawn.x - g.player.x, f.spawn.z - g.player.z) })).filter((e) => e.d < NEXT).sort((a, b) => a.d - b.d)[0]?.f;
      this.stop(); if (next) this.douse(next);
      return;
    }
    if (this.stage === "fetch") {
      const { station } = this;
      if (canExtinguish(fire.fireType, g.extinguisherType)) { this.approach(); return; }
      if (station && g.holster.nearbyStation() === station && Math.hypot(station.x - g.player.x, station.z - g.player.z) < 1.5) { g.touch.tap.stop(); g.holster.cycleExtinguisher(); return; }
      if (!g.touch.tap.active && (this.clock += dt) > 0.6) { this.clock = 0; if (this.tries++ > 2) this.stop(); else g.touch.tapNear((station ?? this.gift)!, 0.4, null); }
    } else if (this.stage === "go") {
      if (this.good()) { g.touch.tap.stop(); this.stage = "spray"; }
      else if (!g.touch.tap.active && (this.clock += dt) > 0.4) { if (this.tries++ > 3) this.stop(); else this.approach(); }
    } else if (!this.good()) { if (this.tries++ > 6) this.stop(); else this.approach(); }
    else if (!g.targetInRange || g.targetFire !== fire) g.player.facing = g.angleLerp(g.player.facing, Math.atan2(fire.spawn.x - g.player.x, fire.spawn.z - g.player.z), dt * 12);
  }

  /** Lo que ya está a mano y justo bajo el dedo se usa sin dar un paso. */
  useHere(at: Spot): boolean {
    const near = this.closest(at, 0.95);
    if (!near) return false;
    this.use(near); return true;
  }
  /** Al caminar hacia un punto, recuerda qué había allí. */
  aimAt(at: Spot | null) { this.wish = at; }
  /** Llegó: usa lo que haya donde se tocó. */
  arrived(): boolean {
    const at = this.wish; this.wish = null;
    const option = at && this.closest(at, 1.25);
    if (!option) return false;
    this.use(option); return true;
  }
  private closest(at: Spot, reach: number) {
    return this.g.promptOptions.map((o) => ({ o, d: Math.hypot(o.target.x - at.x, o.target.z - at.z) })).filter((e) => e.d < reach).sort((a, b) => a.d - b.d)[0]?.o ?? null;
  }
  private use(option: PromptOption) {
    const { g } = this;
    g.player.facing = Math.atan2(option.target.x - g.player.x, option.target.z - g.player.z);
    g.promptChoice = option.id; g.interactQueued = true;
    // Los escombros se retiran manteniendo: aquí se mantiene solo.
    if (option.kind === "debris") { this.clearing = option; g.interactHeld = true; }
  }
}

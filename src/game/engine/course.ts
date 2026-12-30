import type { Step, StepId } from "../rules/firstSteps";
import { ESTATES } from "../rules/estate";
import { siteOf } from "../sites";
import { ALL_COINS, STEPS, STEP_COINS, firstSteps } from "../rules/firstSteps";
import { audio } from "../audio/audio";
import { gateFront } from "../sites/metroGate";
import { keyNames } from "../input/controls";
import { wardrobe } from "../actors/wardrobe";
import { wayGoals } from "../sites/wayfinding";
import type { HudState } from "./types";
import { System } from "./system";

/** Primeros pasos: qué toca aprender, a dónde llevar y su premio. */
export class Course extends System {
  // ------------------------------------------------------- primeros pasos
  private lessonWait = 0;
  private lessonWalked = 0;
  lessonWay = "";
  /** Se puede atender al curso: en un mapa abierto y sin emergencias. */
  get lessonOpen() { return !!this.g.scenarioId && !this.g.reserve.doom && this.g.phase === "playing" && !this.g.demo && !this.g.duel && !this.g.trips.drill && !this.g.scenarioWaveActive && !this.g.scenarioTimedOut && this.g.fires.length === 0 && !this.g.flight && !this.g.arcade && !this.g.missions.trek?.kind && !this.g.welcome.now && !this.g.seats.lounge?.held; }
  private get lesson(): Step | null { return this.lessonOpen && !this.g.signpost.busy ? firstSteps.current((id) => this.lessonFits(id)) : null; }
  private lessonFits(id: StepId): boolean {
    const outside = this.g.place === this.g.home && !this.g.level.wing;
    if (id === "enter") return !outside || this.lessonDoors().length > 0;
    if (id === "use" || id === "leave") return !outside;
    if (id === "task") return outside && !!this.g.cares.care && this.g.report.keyFolk().some((n) => n.role === "mission" || n.role === "active");
    if (id === "shop") return this.lessonSellers().length > 0;
    if (id === "home") return this.lessonHomes().length > 0;
    if (id === "metro") return outside && !!gateFront(this.g.scenarioId!);
    if (id === "bus") return outside && !!this.lessonStop();
    return true;
  }
  private lessonStop() { return this.g.scenarioId ? wayGoals(this.g.scenarioId).find((g) => g.to !== "metro") ?? null : null; }
  /** Puertas de locales; el Edificio X y las propiedades piden otras cosas. */
  lessonDoors(): Array<{ x: number; z: number; wing?: string | null }> {
    const doors = this.g.trips.passages().filter((d) => d.wing && d.wing !== "edificio" && !d.wing.startsWith("home:")), cabin = doors.length ? null : this.g.place === "camp" ? this.g.trips.cabinDoor() : null;
    return cabin ? [cabin] : doors;
  }
  private sells(name: string) { return this.g.shops.shopOptions(name).some((o) => /^(shop|deco|wear):/.test(o.id)); }
  /** Quien vende aquí mismo; si no hay nadie, la puerta de un local donde sí. */
  private lessonSellers(): Array<{ x: number; z: number }> {
    const here = this.g.npcs.filter((n) => n.state !== "panic" && this.sells(n.name));
    return here.length ? here : this.lessonDoors().filter((d) => d.wing && siteOf(this.g.scenarioId, d.wing)?.folk.some((f) => this.sells(f.name)));
  }
  /** Puerta de una casa que se puede ganar: la cabaña del Forestal, la de una propiedad o, desde la calle, la del local que la guarda. */
  private lessonHomes(): Array<{ x: number; z: number }> {
    const cabin = this.g.place === "camp" && this.g.level.furniture.find((f) => f.id === "forest-home");
    if (cabin) return [{ x: cabin.x, z: cabin.z + cabin.d / 2 + 0.7 }];
    const doors = this.g.trips.passages(), own = doors.filter((d) => d.wing?.startsWith("home:"));
    return own.length ? own : doors.filter((d) => ESTATES.some((e) => e.zone === this.g.scenarioId && e.wing === d.wing));
  }
  private lessonGoal(step: Step): { x: number; z: number } | null {
    const { player } = this.g, closest = <T extends { x: number; z: number }>(list: readonly T[]) => list.reduce<T | null>((best, o) => !best || Math.hypot(o.x - player.x, o.z - player.z) < Math.hypot(best.x - player.x, best.z - player.z) ? o : best, null);
    switch (step.id) {
      case "talk": return closest(this.g.npcs.filter((n) => n.state !== "panic" && !/Campista|^Bombero/.test(n.name)));
      case "enter": return closest(this.lessonDoors());
      case "shop": return closest(this.lessonSellers());
      case "home": return closest(this.lessonHomes());
      case "leave": return this.g.place === "site" ? closest(this.g.trips.passages()) : this.g.trips.cabinDoor();
      case "task": return closest(this.g.report.keyFolk().filter((n) => n.role === "mission"));
      case "metro": return gateFront(this.g.scenarioId!);
      case "bus": return this.lessonStop();
      default: return null;
    }
  }
  lessonHud(): HudState["lesson"] {
    const step = this.lesson;
    return step && { id: step.id, n: STEPS.indexOf(step) + 1, total: STEPS.length, title: step.title, text: step.how(keyNames()), lead: !!this.lessonGoal(step) };
  }
  /** Algo del curso se hizo, le tocara o no. */
  lessonDone(id: StepId) {
    if (!this.g.scenarioId || !firstSteps.finish(id)) return;
    const step = STEPS.find((s) => s.id === id)!;
    if (this.g.waypoint && this.g.waypoint.name === this.lessonWay) this.g.waypoint = null;
    this.lessonWait = 0;
    this.g.coins.add(STEP_COINS);
    audio.sfx("pickup", 0.8);
    this.g.callbacks.onToast(`${step.done} +${STEP_COINS} monedas.`, "good");
    if (firstSteps.complete) {
      this.g.coins.add(ALL_COINS);
      if (!wardrobe.owned.has("egresado")) { wardrobe.gain("egresado"); this.g.redress(); }
      this.g.burstConfetti(this.g.player.x, 1.2, this.g.player.z, 50);
      this.g.callbacks.onToast(`¡Primeros pasos completos! +${ALL_COINS} monedas y un traje. Lo demás se aprende curioseando.`, "good");
    }
    this.g.report.emitHud();
  }
  /** Lleva andando hasta lo que pide el paso, y lo hace al llegar. */
  leadLesson() {
    const step = this.lesson, goal = step && this.lessonGoal(step);
    if (!goal || !step) return;
    this.g.touch.tapWho = step.id === "talk" || step.id === "task" || step.id === "shop" ? this.g.npcs.find((n) => Math.hypot(n.x - goal.x, n.z - goal.z) < 0.05) ?? null : null;
    this.g.touch.tapNear(goal, step.id === "metro" || step.id === "bus" || step.id === "home" ? 0 : 0.95);
  }
  updateLesson(dt: number) {
    if (!firstSteps.on) return;
    if (this.lessonOpen && !this.g.talk.inDialogue) this.lessonWalked += Math.hypot(this.g.player.vx, this.g.player.vz) * dt;
    if ((this.lessonWait -= dt) > 0) return;
    this.lessonWait = 0.5;
    const step = this.lesson;
    if (!step) return;
    const outside = this.g.place === this.g.home && !this.g.level.wing;
    if (step.id === "walk" && this.lessonWalked > 5) return this.lessonDone("walk");
    if (step.id === "enter" && !outside) return this.lessonDone("enter");
    if (step.id === "leave" && outside) return this.lessonDone("leave");
    if (step.id === "task" && this.g.cares.care?.task) return this.lessonDone("task");
    // La flecha del paso cede ante la que haya puesto quien juega.
    const goal = this.lessonGoal(step), mine = !this.g.waypoint || this.g.waypoint.name === this.lessonWay;
    if (goal && mine && Math.hypot(goal.x - this.g.player.x, goal.z - this.g.player.z) > 3.2 && (!this.g.waypoint || Math.hypot(goal.x - this.g.waypoint.x, goal.z - this.g.waypoint.z) > 1.5)) {
      this.lessonWay = step.title;
      this.g.setWaypoint({ name: step.title, x: goal.x, z: goal.z });
    }
  }
}

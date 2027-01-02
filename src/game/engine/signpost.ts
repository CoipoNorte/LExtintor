import { ARCADE_NAMES } from "../arcade";
import { flatName } from "../arcade/flat";
import { playOf } from "../furniture/playables";
import { keyNames } from "../input/controls";
import { ZONE_LABEL } from "../rules/agenda";
import { BRIGADE, type Mission } from "../rules/brigade";
import { nextMove } from "../rules/journey";
import { quests } from "../rules/quests";
import { dutyGuide, type GuideCard, type GuideSpot } from "../rules/missionGuide";
import { lineTo, type WayTo, wayGoals } from "../sites/wayfinding";
import { isHome } from "../sites/homes";
import type { ScenarioId } from "../world/scenarios";
import { mayPlay } from "../rules/unlocks";
import { SITE_OFFERS } from "./constants";
import { System } from "./system";

type Spot = GuideSpot & { x: number; z: number; /** Alguien que se mueve: se le sigue. */ who?: boolean };
interface Found { card: GuideCard; goal: Spot | null; /** Ya hay otra flecha que lleva hasta ahí. */ shown?: boolean }

/** La guía de las misiones: cuál es el siguiente objetivo, cómo se hace y la flecha hasta él. */
export class Signpost extends System {
  private now: Found | null = null;
  private wait = 0;
  private way = "";
  /** Hay un encargo aceptado del que ocuparse: la misión de la historia espera. */
  get busy() {
    const zone = this.g.scenarioId;
    return !!zone && (this.g.missions.squad.active(zone) || !!this.g.cares.care?.task);
  }
  owns(name: string) { return !!this.way && name === this.way; }
  card(): GuideCard | null { return this.now?.card ?? null; }

  private near<T extends { x: number; z: number }>(list: readonly T[]): T | null {
    const { player } = this.g, far = (o: T) => Math.hypot(o.x - player.x, o.z - player.z);
    return list.reduce<T | null>((best, o) => !best || far(o) < far(best) ? o : best, null);
  }
  private neat(name: string) { return name.replace(/^Conejo /, ""); }
  private person(test: (n: (typeof this.g.npcs)[number]) => boolean): Spot | null {
    const n = this.near(this.g.npcs.filter((o) => o.state !== "panic" && test(o)));
    return n && { name: this.neat(n.name), x: n.x, z: n.z, who: true };
  }
  /** La puerta para volver a la calle, si se está bajo techo. */
  private exit(): Spot | null {
    if (!this.g.level.wing) return null;
    const door = this.near(this.g.trips.passages().filter((d) => !d.wing)) ?? this.near(this.g.trips.passages());
    return door && { name: "la calle", x: door.x, z: door.z };
  }

  /** Dónde se cumple la misión de la brigada, desde donde se esté. */
  private target(zone: ScenarioId, { duty }: Mission): Spot | null {
    const { g } = this, { squad } = g.missions;
    if (duty === "fire" || duty === "ideal") return this.person((n) => n.role === "instructor");
    if (duty === "mend") { const h = this.near([...(g.site?.hazards ?? [])]); return h && { name: h.label, x: h.x, z: h.z }; }
    if (duty === "talk") return this.person((n) => !!n.name && n.id !== "brigada" && !squad.counted(zone, n.name));
    if (duty === "venue") {
      const door = this.near(g.trips.passages().filter((d) => d.wing && d.wing !== "edificio" && !isHome(d.wing) && !squad.counted(zone, d.wing)));
      return door && { name: door.label.replace(/^Entrar(:| al?| en)? */, ""), x: door.x, z: door.z };
    }
    const things = g.level.furniture.flatMap((f): Spot[] => { const play = playOf(f); return play && mayPlay(play.game) ? [{ name: play.name, x: f.x, z: f.z }] : []; });
    const hosts = g.npcs.filter((n) => SITE_OFFERS[this.neat(n.name)]).map((n): Spot => ({ name: this.neat(n.name), x: n.x, z: n.z, who: true, label: SITE_OFFERS[this.neat(n.name)].slice(0, 2).map((id) => (ARCADE_NAMES as Partial<Record<string, string>>)[id] ?? flatName(id as Parameters<typeof flatName>[0])).join(" o ") }));
    return this.near([...things, ...hosts]);
  }

  private brigade(zone: ScenarioId): Found | null {
    const { squad } = this.g.missions, mission = squad.mission(zone), keys = keyNames();
    if (!mission || !squad.active(zone)) return null;
    const count = { title: mission.title, done: squad.got(zone), total: mission.goal }, out = this.exit();
    if (squad.ready(zone)) {
      const boss = this.person((n) => n.id === "brigada"), goal = boss ?? out;
      return { goal, card: { ...count, which: `¡Lista! Vuelve con ${BRIGADE[zone].name}${boss ? "" : ", en la calle"}.`, how: `Habla con ${keys.act} y elige «Entregar» para cobrar el premio.`, lead: !!goal } };
    }
    const goal = this.target(zone, mission);
    if (!goal && out) return { goal: out, card: { ...count, which: "Aquí dentro no queda nada para esta misión.", how: `Sal a la calle por la puerta con ${keys.act}.`, lead: true } };
    return { goal, card: { ...count, ...dutyGuide(mission.duty, mission.want, goal, keys), lead: !!goal } };
  }

  /** Cuidados de la zona: cada punto y, al final, a quién contárselo. */
  private care(): Found | null {
    const { care, careBook } = this.g.cares, task = care?.task, keys = keyNames();
    if (!care || !task) return null;
    const count = { title: task.title, done: careBook.count(task), total: task.spots.length }, out = this.exit(), at = out ? null : care.beacon();
    if (out) return { goal: out, card: { ...count, which: `Los puntos de ${task.giver} están afuera.`, how: `Sal por la puerta con ${keys.act}.`, lead: true } };
    if (at) return { goal: { name: task.name, x: at.x, z: at.z }, shown: true, card: { ...count, which: `Siguiente punto: ${task.label.toLowerCase()}.`, how: `Sigue la flecha, párate encima y usa ${keys.act}. No te muevas hasta terminar.`, lead: true } };
    const giver = this.person((n) => n.name === task.giver);
    return { goal: giver, card: { ...count, which: `¡Listo! Cuéntaselo a ${this.neat(task.giver)}.`, how: `Ponte a su lado y usa ${keys.act}: ahí se cobra.`, lead: !!giver } };
  }

  /** Sin encargos: el paso siguiente de la aventura. */
  private journey(zone: ScenarioId): Found | null {
    const { to } = nextMove(), quest = quests.current, keys = keyNames(), out = this.exit();
    if (!to) return null;
    const make = (title: string, which: string, how: string, goal: Spot | null): Found => ({ goal: out ?? goal, card: { title: quest?.title ?? title, which: out ? "Primero, sal a la calle." : which, how: out ? `Usa ${keys.act} en la puerta.` : how, lead: !!(out ?? goal), quiet: !quest } });
    // La misión que se hace aquí mismo tiene su propia tarjeta.
    if (to === zone && quest) return null;
    if (to === zone) {
      const boss = this.person((n) => n.id === "brigada");
      return make(`Echa una mano: ${ZONE_LABEL[zone]}`, boss ? `${boss.name} tiene misiones para ti.` : "Ayuda a quien lleve un «!» en el mapa.", `Habla con ${keys.act} y acepta un encargo. Un minijuego también cuenta.`, boss);
    }
    if (to === "tower" && zone === "centro") {
      const door = this.near(this.g.trips.passages().filter((d) => d.wing === "edificio"));
      return make("Tu turno en el Edificio X", "La puerta grande, al norte de la plaza.", `Párate frente a ella, usa ${keys.act} y elige «Emergencia». Apaga los focos de cada piso y sube.`, door && { name: "Edificio X", x: door.x, z: door.z });
    }
    const goalZone = to === "tower" ? "centro" : to, goals = wayGoals(zone), line = lineTo(zone, goalZone), metro = goals.find((g) => g.to === "metro" && wayGoals(goalZone).some((o) => o.to === "metro"));
    // Sin camino directo se pasa por el Centro, donde se cruzan las dos líneas.
    const by: WayTo | undefined = metro ? "metro" : line ?? goals[0]?.to, stop = goals.find((g) => g.to === by), direct = !!metro || !!line, name = ZONE_LABEL[direct ? goalZone : "centro"];
    if (!stop) return null;
    const ride = by === "metro" ? "la boca roja del Metro, con la M" : `el paradero de la Línea ${by === "azul" ? "Azul" : "Roja"}`;
    return make(to === "tower" ? "Vuelve al Edificio X" : `Conoce: ${ZONE_LABEL[goalZone]}`, `Ve hasta ${ride}.`, by === "metro" ? `Baja con ${keys.act}, sube al tren y bájate en ${name}.` : `Usa ${keys.act} y elige ${name}${direct ? "" : ". Ahí haces transbordo"}.`, { name: by === "metro" ? "Metro" : "Paradero", x: stop.x, z: stop.z });
  }

  private find(): Found | null {
    const { g } = this, zone = g.scenarioId;
    if (!zone || !g.course.lessonOpen || g.trial.active || g.reserve.blaze || g.site?.beacon() || g.incidents?.tracker && !g.missions.engaged || g.quests.tracker || g.field.tracker || g.cares.bathing?.tracker || g.cares.errands.tracker) return null;
    return this.care() ?? this.brigade(zone) ?? (g.course.lessonHud() || g.home !== g.place && !g.level.wing ? null : this.journey(zone));
  }

  /** Vuelve a mirar ya mismo: acaba de cambiar algo. */
  refresh() { this.wait = 0; }
  update(dt: number) {
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.5;
    const { g } = this, found = this.now = this.find(), goal = found?.goal;
    // La flecha cede ante la que haya puesto quien juega.
    const mine = !g.way.spot || this.owns(g.way.spot.name) || g.way.spot.name === g.course.lessonWay;
    if (!found || !goal || found.shown || found.card.quiet) {
      if (g.way.spot && this.owns(g.way.spot.name) && !(found?.card.quiet && this.led)) g.way.spot = null;
      if (!found?.card.quiet) this.led = false;
      return;
    }
    this.point(goal, mine);
  }
  /** Se pidió ir al paso siguiente de la aventura: ahí sí se pone flecha. */
  private led = false;
  private point(goal: Spot, mine: boolean) {
    const { g } = this, far = Math.hypot(goal.x - g.player.x, goal.z - g.player.z);
    if (!mine || far < 3.2 || g.way.spot && this.owns(g.way.spot.name) && Math.hypot(goal.x - g.way.spot.x, goal.z - g.way.spot.z) < 1.5 && this.way === goal.name) return;
    this.way = goal.name;
    g.way.set({ name: goal.name, x: goal.x, z: goal.z });
  }
  /** «Llévame»: camina hasta el objetivo y, al llegar, usa el botón de acción. */
  lead() {
    this.now = this.find();
    const { g, now } = this, goal = now?.goal;
    if (!now || !goal) return;
    if (now.card.quiet) { this.led = true; this.point(goal, true); }
    g.touch.tapWho = goal.who ? g.npcs.find((n) => Math.hypot(n.x - goal.x, n.z - goal.z) < 0.05) ?? null : null;
    g.touch.tapNear(goal, goal.who ? 0.95 : 0.3);
  }
}

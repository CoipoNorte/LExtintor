import { heroInfo } from "../actors/hero";
import { playOf } from "../furniture/playables";
import { bindings, keyNames } from "../input/controls";
import { Coach } from "../rules/coach";
import { Nudge, type Invite } from "../rules/nudge";
import { floraKind } from "../world/nativeFlora";
import { has, mayPlay } from "../rules/unlocks";
import { System } from "./system";

/** La guía sutil: pistas a quien se atasca e ideas de qué hacer cerca. */
export class Hints extends System {
  nudge: Nudge | null = null;
  /** Pistas a quien se atasca. */
  readonly coach = new Coach((text) => this.g.callbacks.onToast(text, "info"), keyNames);
  updateCoach(dt: number) {
    const { player, targetFire } = this.g;
    this.coach.on = bindings.guide;
    const alight = !this.g.scenarioId && !this.g.tutorial && !this.g.trips.visit ? this.g.roomsAlight() : { burning: 0, rooms: 0 };
    this.coach.update(dt, {
      free: this.g.phase === "playing" && !this.g.demo && !this.g.duel && !this.g.trips.drill && !this.g.talk.inDialogue && !this.g.camp?.active && !this.g.photos.snap && !this.g.quests.armed && !this.g.arcade && !this.g.flight && !this.g.seats.meal && (!this.g.seats.lounge || !!this.g.roads.ride),
      moving: Math.hypot(player.vx, player.vz) > 0.4,
      wants: this.g.sprayHeld || this.g.sprayButton || this.g.pad.x || this.g.pad.rt,
      fire: targetFire ? { type: targetFire.fireType, distance: Math.hypot(player.x - targetFire.spawn.x, player.z - targetFire.spawn.z) } : null,
      held: this.g.extinguisherType, busy: !!this.g.firefight.soakAt,
      fires: this.g.fires.length, ...alight, limit: this.g.upgrades.skills.limit,
      scared: this.g.npcs.some((n) => n.state === "panic" && Math.hypot(n.x - player.x, n.z - player.z) < 3),
      wave: this.g.scenarioWaveActive && !!this.g.scenarioId, tutorial: this.g.tutorial, ride: !!this.g.roads.ride,
    });
  }
  createNudge(): Nudge {
    return new Nudge({
      player: this.g.player, world: this.g.levelGroup,
      invites: () => this.invites(),
      free: () => !this.g.scenarioWaveActive && !this.g.scenarioTimedOut && this.g.fires.length === 0 && !this.g.talk.inDialogue && !this.g.duel && !this.g.arcade && !this.g.flight && !this.g.camp?.firstPerson && !this.g.photos.snap && !this.g.seats.lounge && !this.g.seats.meal && !this.g.motion.leap && !this.g.cares.shut
        && !this.g.missions.trek?.kind && !this.g.cares.bathing?.tracker && !this.g.quests.tracker && !this.g.larder.busy && !this.g.cares.care?.busy && !this.g.cares.care?.task && !this.g.camp?.active,
      say: (text) => {
        // Lo dice quien esté cerca, mirando a quien juega; si no hay nadie, se piensa en voz alta.
        const { player } = this.g, near = this.g.npcs.filter((n) => n.name && Math.hypot(n.x - player.x, n.z - player.z) < 6).sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0];
        if (near) near.facing = Math.atan2(player.x - near.x, player.z - near.z);
        const name = near?.name ?? heroInfo(this.g.heroId).name;
        if (this.g.camp) this.g.camp.comment(name, text); else this.g.callbacks.onToast(text, "info");
      },
      glow: (x, z, size, alpha) => this.g.fx.glow(x, 0.09, z, size, alpha, true),
    });
  }
  /** Todo lo que ahora mismo se puede hacer aquí, con su tema. */
  private invites(): Invite[] {
    const { level } = this.g, out: Invite[] = [], low = (text: string) => text[0].toLowerCase() + text.slice(1);
    for (const c of this.g.cares.care?.open ?? []) out.push({ id: c.id, theme: "ambiente", what: low(c.label), x: c.x, z: c.z });
    for (const h of this.g.site?.hazards ?? []) out.push({ id: `risk-${h.id}`, theme: "prevencion", what: low(h.label), x: h.x, z: h.z, signed: true });
    for (const s of level.flora ?? []) if (!this.g.nature.floraBook.seen.has(s.id)) out.push({ id: `flora-${s.id}`, theme: "ambiente", what: `conocer una planta nativa: ${floraKind(s.id).name.toLowerCase()}`, x: s.x, z: s.z });
    for (const f of level.furniture) { const play = playOf(f); if (play && mayPlay(play.game)) out.push({ id: `play-${play.game}-${f.id}`, theme: "juego", what: low(play.label), x: f.x, z: f.z }); }
    for (const n of this.g.npcs) if (n.id === "brigada" && has("brigada")) out.push({ id: `talk-${n.id}`, theme: "gente", what: `hablar con ${n.name}`, x: n.x, z: n.z });
    return out;
  }
}

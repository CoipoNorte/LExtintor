import { zoneEase } from "../rules/zoneLevel";
import { Culprit } from "../sites/causes";
import { INCIDENTS, Incidents, ROOM_INCIDENTS } from "../sites/incidents";
import { audio } from "../audio/audio";
import { rand } from "./constants";
import { System } from "./system";

/** Descuidos de Nube Oscura: nacen solos, avisan y crecen si nadie va. */
export class Mishaps extends System {
  update(dt: number) {
    if (this.g.demo || this.g.cares.shut || this.g.home !== this.g.place) return;
    const list = this.g.level.wing ? ROOM_INCIDENTS[this.g.level.wing] : INCIDENTS[this.g.scenarioId!] ?? [];
    if (!list) return;
    if (this.g.scenarioWaveActive || this.g.trips.drill || this.g.duel || this.g.scenarioTimedOut) { if (this.g.incidents?.live) this.g.incidents.clear(); return; }
    this.g.incidents ??= new Incidents({
      sky: this.g.level.wing || this.g.scenarioId === "reserva" ? undefined : () => ({ weather: this.g.weather, part: this.g.climate.now.part, litter: this.g.climate.zone(this.g.scenarioId!).litter }),
      culprit: (kind, x, z) => {
        // Huye alejándose de quien juega, por donde haya paso.
        const away = Math.atan2(x - this.g.player.x, z - this.g.player.z), run = kind === "maldad" ? 11 : 8;
        const angle = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9].map((a) => away + a).find((a) => { for (let s = 0.8; s < run; s += 0.8) if (this.g.blocked(x + Math.sin(a) * s, z + Math.cos(a) * s, 0.35)) return false; return true; });
        if (angle === undefined) return;
        this.g.culprit?.dispose(); this.g.culprit = new Culprit(this.g.actorsGroup, this.g.mobile, kind, { x, z }, angle, (sx, sz) => this.g.puffs.spawn(sx, 0.12, sz, rand(-0.3, 0.3), 0.4, rand(-0.3, 0.3), 0.5, 0xd8c8a8, 0.1, 0.3, 0.5));
      },
      toll: (def, fixed) => { const trash = def.origin === "basura" || def.prop === "litter"; this.g.light.tollZone(fixed ? trash ? -0.55 : -0.08 : 0.08, fixed ? def.fire ? 1 : 6 : -6); },
      scene: (scene, at) => this.g.scenes.play(scene, at),
      group: this.g.levelGroup, builder: this.g.builder, player: this.g.player, tempo: () => zoneEase(this.g.scenarioId).tempo,
      spawns: () => this.g.level.spawns,
      free: (x, z) => (this.g.blocked(x, z, 0.5) ? this.g.nav?.nearestFree(x, z) ?? null : { x, z }),
      burning: (id) => this.g.fires.some((f) => f.id === id),
      ignite: (spawn) => { this.g.firefight.addFire(spawn, -0.3); this.g.report.emitHud(); },
      help: () => { for (const fire of this.g.fires) if (!this.g.scenarioHelpers.some((h) => h.fireId === fire.id && h.phase !== "return")) this.g.waves.spawnScenarioHelper(fire); },
      murmur: (x, z, text) => {
        const near = this.g.npcs.filter((n) => n.role && n.state !== "panic").map((n) => ({ n, d: Math.hypot(n.x - x, n.z - z) })).sort((a, b) => a.d - b.d)[0];
        if (near && near.d < 26) { near.n.facing = Math.atan2(x - near.n.x, z - near.n.z); this.g.people.murmur(near.n, text, true, 3 + text.length * 0.04); }
      },
      smoke: (x, z, k) => this.g.puffs.spawn(x + rand(-0.12, 0.12), 0.6, z + rand(-0.12, 0.12), rand(-0.12, 0.12), 0.7 + k * 0.5, rand(-0.12, 0.12), 1.6, k > 0.6 ? 0x6f6862 : 0xd8d2ca, 0.12 + k * 0.1, 0.5 + k * 0.5, 0.5),
      reward: (text, note, x, z, points) => { this.g.scenarioPoints += points; this.g.score += points; this.g.marks.emitPopup(text, x, 1.5, z, note, "score"); this.g.saves.saveScenarioProgress(); },
      toast: (text, kind) => this.g.callbacks.onToast(text, kind),
      sound: (name, volume) => audio.sfx(name, volume),
    }, list);
    this.g.incidents.update(dt, !this.g.missions.engaged && !this.g.talk.inDialogue && !this.g.seats.lounge && !this.g.seats.meal && !this.g.quests.busy && !this.g.cares.care?.busy && !this.g.flight);
  }
}

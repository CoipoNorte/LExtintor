import type { ExtinguisherType } from "../rules/extinguishers";
import type { FoxWorld } from "../actors/foxAlly";
import type { FurnitureDef } from "../world/levelTypes";
import { CAMPER_CAST, COSPLAY_LOOKS, FOX_LOOKS } from "../actors/rabbitCast";
import { Companion, THINGS } from "../actors/companion";
import { FoxAlly } from "../actors/foxAlly";
import { clearLine } from "../world/geometry";
import { equipFirefighter } from "../actors/hero";
import { GRAVITY, LOLA_HAUNTS, SITE_OFFERS, clamp, rand } from "./constants";
import type { ArcadeId } from "../arcade";
import { ARCADE_NAMES } from "../arcade";
import { flatName, isFlat } from "../arcade/flat";
import { COMPANY, LAND_PLAYS } from "../dialogue/companyLines";
import { tokensOf, type TokenId } from "../rules/tokens";
import { mayPlay } from "../rules/unlocks";
import type { GameNpc, Helper, HelperKind, ScenarioDialogueOption } from "./types";
import { System } from "./system";

/** Quien acompaña: paseos, ayudantes y Lola, Anya o Nickolai. */
export class Companions extends System {
  /** Vecino que pasea contigo. */
  buddy: GameNpc | null = null;
  buddyWay: { path: Array<{ x: number; z: number }>; cursor: number; next: number } = { path: [], cursor: 0, next: 0 };
  walkBuddy(npc: GameNpc, dt: number) {
    if (this.verdict) { this.g.people.murmur(npc, this.verdict, true, 4); this.verdict = null; }
    if (this.strollBuddy(npc, dt)) return;
    const dx = this.g.player.x - npc.x;
    const dz = this.g.player.z - npc.z;
    const far = Math.hypot(dx, dz);
    npc.errand = null;
    if (far < 1.7) { npc.vx = npc.vz = 0; npc.facing = this.g.angleLerp(npc.facing, Math.atan2(dx, dz), dt * 6); return; }
    const way = this.buddyWay;
    if ((way.next -= dt) <= 0) { way.next = 0.5; way.path = this.g.nav?.path(npc, this.g.player) ?? []; way.cursor = 0; }
    const to = way.path[way.cursor];
    if (!to) { npc.vx = npc.vz = 0; return; }
    const [tx, tz] = [to.x - npc.x, to.z - npc.z];
    const d = Math.hypot(tx, tz);
    const pace = far > 5 ? 4.8 : 3.4;
    if (d <= pace * dt) { npc.x = to.x; npc.z = to.z; way.cursor++; return; }
    npc.vx = tx / d * pace;
    npc.vz = tz / d * pace;
    npc.x += npc.vx * dt;
    npc.z += npc.vz * dt;
  }
  /** Juegos que un vecino sabe jugar y ya se pueden abrir. */
  private gamesOf(name: string) { return [...(SITE_OFFERS[name] ?? []), ...(LAND_PLAYS[name] ?? [])].filter((id) => id in ARCADE_NAMES && mayPlay(id)) as ArcadeId[]; }
  /** Pasear y jugar con cualquier vecino que no esté de servicio. Lola, Anya y Nickolai tienen su propia manera. */
  walkOptions(name: string): ScenarioDialogueOption[] {
    const npc = this.g.talk.dialogueNpc?.name === name ? this.g.talk.dialogueNpc : this.g.npcs.find((n) => n.name === name);
    if (this.buddy?.name === name) return [{ id: "buddy-play", label: "¡Juguemos juntos!" }, { id: "buddy-bye", label: "Seguir por mi cuenta" }];
    const free = npc && this.g.nav && npc.role !== "zorro" && npc.seat === undefined && !this.g.seats.service?.owns(name) && !this.g.scenarioWaveActive && this.g.place !== "tent" && this.g.place !== "cabin";
    return free && (npc.roams || tokensOf(name).length) ? [{ id: "buddy-go", label: "¿Damos un paseo?" }] : [];
  }
  choose(id: string, npc: GameNpc) {
    const say = (text: string, options: ScenarioDialogueOption[] | null = null) => this.g.talk.openScenarioDialogue(npc, npc.name, text, options);
    const pick = (list: readonly string[]) => list[Math.floor(Math.random() * list.length)];
    if (id === "buddy-go") {
      this.buddy = npc;
      this.buddyWay.next = 0;
      const secret = this.g.siteDef?.out?.secrets.find((s) => s.who === npc.name);
      say(!secret ? pick(COMPANY.go) : this.g.cares.careBook.secrets.has(secret.id) ? `¡Vamos! ¿Repetimos en ${secret.hint}?` : `¡Vamos! Oye, si pasamos por ${secret.hint}, te enseño una cosa que no sabe nadie.`);
    } else if (id === "buddy-play") {
      const games = this.gamesOf(npc.name);
      if (!games.length) { say(COMPANY.none); return; }
      say(pick(COMPANY.play), [...games.map((g) => ({ id: `buddy-game:${g}`, label: isFlat(g) ? flatName(g) : ARCADE_NAMES[g] })), { id: "close", label: "Mejor sigamos andando" }]);
    } else if (id.startsWith("buddy-game:")) { this.g.talk.closeScenarioDialogue(); this.g.games.playArcade(id.slice(11) as ArcadeId); }
    else if (id === "buddy-bye") { this.buddy = null; this.outing = null; say(pick(COMPANY.bye)); }
  }
  /** La confianza de quien va contigo: con él al lado, jugar vale el doble. */
  playmate(): TokenId | null {
    const name = this.buddy?.name ?? this.g.pal?.npc.name;
    return name ? tokensOf(name)[0]?.id ?? null : null;
  }
  /** Terminó un juego: quien te acompaña lo comenta al volver. */
  private verdict: string | null = null;
  played(medal: number) { if (this.buddy) { const list = medal ? COMPANY.won : COMPANY.lost; this.verdict = list[Math.floor(Math.random() * list.length)]; } }
  private companion = new Companion();
  /** Escapada de quien acompaña: algo le llamó la atención. */
  outing: { x: number; z: number; look: { x: number; z: number }; kind: FurnitureDef["kind"] | null; path: Array<{ x: number; z: number }>; at: number; left: number; there: boolean } | null = null;
  private stillness = 0;
  private lastFires = 0;
  /** Comenta lo que ve y, si hay pausa, se aparta a curiosear. Devuelve true mientras anda en lo suyo. */
  private strollBuddy(npc: GameNpc, dt: number): boolean {
    const { player } = this.g, { companion } = this, moving = Math.hypot(player.vx, player.vz) > 0.5;
    this.stillness = moving ? 0 : this.stillness + dt;
    if (this.g.fires.length < this.lastFires && !this.g.fires.length) companion.relief();
    const relieved = this.lastFires > 0 && !this.g.fires.length;
    this.lastFires = this.g.fires.length;
    if (this.g.fires.length || this.g.talk.inDialogue) { this.outing = null; return false; }
    const { outing } = this;
    const near = this.g.level.furniture.filter((f) => THINGS[f.kind]).map((f) => ({ f, d: Math.hypot(f.x - npc.x, f.z - npc.z) })).filter(({ d }) => d < 6.5);
    if (!outing) {
      const line = companion.chat(dt, relieved ? "after" : this.g.cares.spilled ? "spill" : Math.hypot(player.vx, player.vz) > 4.6 ? "run" : "calm", this.g.scenarioId, near.sort((a, b) => a.d - b.d)[0]?.f.kind ?? null);
      if (line) this.g.people.murmur(npc, line, false, 2.2 + line.length * 0.05);
      if (this.stillness < 6 || !near.length) return false;
      const { f } = near[Math.floor(Math.random() * near.length)], reach = Math.max(f.w, f.d) / 2 + 0.75, a = Math.atan2(npc.x - f.x, npc.z - f.z);
      const spot = this.g.nav?.nearestFree(f.x + Math.sin(a) * reach, f.z + Math.cos(a) * reach);
      const path = spot && Math.hypot(spot.x - f.x, spot.z - f.z) < reach + 1.4 ? this.g.nav?.path(npc, spot) : null;
      this.stillness = -8;
      if (!spot || !path?.length) return false;
      if (Math.random() < 0.4) this.g.people.murmur(npc, companion.resting());
      this.outing = { ...spot, look: { x: f.x, z: f.z }, kind: f.kind, path, at: 0, left: 5 + Math.random() * 4, there: false };
      return true;
    }
    // Si quien juega se aleja, se acaba el paseo propio.
    if (Math.hypot(player.x - npc.x, player.z - npc.z) > 9) { this.outing = null; return false; }
    if (outing.there) {
      npc.vx = npc.vz = 0;
      npc.facing = this.g.angleLerp(npc.facing, Math.atan2(outing.look.x - npc.x, outing.look.z - npc.z), dt * 5);
      if ((outing.left -= dt) <= 0) this.outing = null;
      return true;
    }
    const to = outing.path[outing.at];
    if (!to) {
      outing.there = true;
      npc.habit?.play(companion.gesture());
      if (outing.kind) { const line = companion.about(outing.kind); this.g.people.murmur(npc, line, true, 2.2 + line.length * 0.05); }
      return true;
    }
    const dx = to.x - npc.x, dz = to.z - npc.z, d = Math.hypot(dx, dz), pace = 2;
    if (d <= pace * dt) { npc.x = to.x; npc.z = to.z; outing.at++; return true; }
    npc.vx = dx / d * pace; npc.vz = dz / d * pace;
    npc.x += npc.vx * dt; npc.z += npc.vz * dt;
    return true;
  }

  /** Nickolai, o Momo disfrazado de él si el jugador ya es Nickolai. */
  spawnHelper(kind: HelperKind, x: number, z: number) {
    const cosplay = this.g.who === "fox";
    const free = this.g.nav?.nearestFree(x, z) ?? { x, z };
    const [name, job, look, costume] = kind === "lola" ? ["Lola", "Guía de naturaleza", CAMPER_CAST.find((c) => c.name === "Lola")!.look, "campero"] as const
      : kind === "anya" ? ["Anya", "Líder Campista", FOX_LOOKS.anya, "campero"] as const
        : cosplay ? ["Momo", "Disfrazado de Nickolai", COSPLAY_LOOKS.fox, undefined] as const : ["Nickolai", "Zorro bombero", FOX_LOOKS.nickolai, "overol"] as const;
    const npc = this.g.people.makeNpc({ id: `camp-${kind}`, roomId: 0, ...free }, costume, { role: "zorro", name, homeX: free.x, homeZ: free.z, homeRadius: 0 }, look);
    npc.job = job;
    // Lola no apaga: enseña y calma. Los zorros hacen de todo.
    const kit = kind === "lola" ? null : equipFirefighter(npc.rig, this.g.mobile);
    kit?.setExtinguisher("A");
    this.g.npcs.push(npc);
    const ally = new FoxAlly(npc);
    if (kind === this.g.mate) ally.setMode("follow");
    this.g.helpers.push({ kind, ally, npc, kit, accum: 0 });
  }

  /** Cambia de compañía. Quien iba contigo vuelve a lo suyo. */
  setMate(kind: HelperKind | null) {
    const before = this.g.mate;
    this.g.mate = kind;
    this.g.stroll.guide?.end();
    for (const h of this.g.helpers) if (h.ally.mode !== "rival") h.ally.setMode(h.kind === kind ? "follow" : "roam");
    if (before === "anya" && kind !== "anya") {
      // Anya no pasea: vuelve a la casona.
      const anya = this.g.helpers.find((h) => h.kind === "anya");
      if (anya) {
        for (let i = 0; i < 12; i++) this.g.puffs.spawn(anya.npc.x, 0.4, anya.npc.z, rand(-1, 1), rand(0.4, 1.6), rand(-1, 1), 0.8, 0xe8dcc6, 0.2, 0.6, 0.55);
        this.g.helpers = this.g.helpers.filter((h) => h !== anya);
        this.g.npcs = this.g.npcs.filter((n) => n !== anya.npc);
        this.g.actorsGroup.remove(anya.npc.rig.root);
        anya.kit?.dispose();
        anya.npc.rig.dispose();
      }
    }
    if (this.g.reader) this.g.reader.root.visible = kind !== "anya";
  }

  private foxWorld(h: Helper): FoxWorld {
    const active = this.g.scenarioWaveActive || !!this.g.duel;
    return {
      nav: this.g.nav!,
      player: this.g.player,
      playerFire: this.g.spraying && this.g.targetInRange ? this.g.targetFire?.id ?? null : null,
      // Sin extintor no se acerca al fuego, pero sí a quien lo necesita.
      fires: h.kit ? this.g.fires : [],
      rabbits: active ? this.g.npcs.filter((n) => !n.role && n.state === "panic") : [],
      active,
      home: h.kind === "lola" ? LOLA_HAUNTS[Math.floor(this.g.simTime / 70) % LOLA_HAUNTS.length] : { x: 0, z: 1 },
      canShoot: (x, z, tx, tz) => clearLine(this.g.level.walls, x, z, tx, tz),
      move: (_, dt) => this.g.people.moveNpc(h.npc, dt),
      hitFire: (id, damage) => {
        const fire = this.g.fires.find((f) => f.id === id);
        if (!fire) return;
        fire.hp -= damage;
        fire.hit = Math.max(fire.hit, 0.7);
        if (fire.hp <= 0) this.asHelper(h, () => this.g.firefight.extinguishFire(fire), "A");
      },
      calm: (id) => {
        const npc = this.g.npcs.find((n) => n.id === id);
        if (npc) this.asHelper(h, () => this.g.waves.calmScenarioRabbit(npc));
      },
      warp: (body, to) => {
        for (const at of [{ x: body.x, z: body.z }, to]) {
          for (let i = 0; i < 9; i++) this.g.puffs.spawn(at.x, 0.3, at.z, rand(-1, 1), rand(0.4, 1.4), rand(-1, 1), 0.7, 0xe8dcc6, 0.2, 0.6, 0.55);
        }
        body.x = to.x;
        body.z = to.z;
        body.vx = body.vz = 0;
      },
    };
  }

  /** Ejecuta algo en nombre del zorro: como ayudante puntúa igual; como rival, no. */
  private asHelper(h: Helper, run: () => void, type?: ExtinguisherType) {
    const own = this.g.extinguisherType;
    if (type) this.g.extinguisherType = type;
    this.g.helperName = h.npc.name;
    this.g.helperScores = !this.g.duel;
    run();
    this.g.helperName = null;
    this.g.helperScores = true;
    this.g.extinguisherType = own;
  }

  updateHelpers(dt: number) {
    this.g.people.updateWaterKids(dt);
    for (const h of this.g.helpers) this.updateHelper(h, dt);
  }

  private updateHelper(fox: Helper, dt: number) {
    if (!this.g.nav) return;
    if (this.g.duel && fox.kind === "fox") {
      if (this.g.duel.countdown > 0) { fox.ally.stop(); return; }
      fox.ally.wantsRabbits = this.g.duel.them.rabbits < this.g.duel.level.rabbits;
    }
    fox.ally.update(dt, this.foxWorld(fox));
    const target = fox.ally.spraying;
    if (!target || !fox.kit) return;
    // Chorro propio, con menos gotas que el del jugador.
    fox.accum += dt * (this.g.mobile ? 45 : 70);
    const tip = fox.kit.nozzleTip.getWorldPosition(this.g.tmpV);
    const T = clamp(Math.hypot(target.x - tip.x, target.z - tip.z) / 7.2, 0.16, 0.7);
    while (fox.accum >= 1) {
      fox.accum -= 1;
      this.g.water.spawn(tip.x, tip.y, tip.z,
        (target.x - tip.x) / T + rand(-0.3, 0.3), (0.7 - tip.y) / T - 0.5 * GRAVITY * T + rand(-0.25, 0.25), (target.z - tip.z) / T + rand(-0.3, 0.3),
        T + 0.03, Math.random() > 0.5 ? 0xe9fbff : 0xbfe8f2, rand(0.08, 0.11), rand(0.15, 0.2), 0.9);
    }
  }
}

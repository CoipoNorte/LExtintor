import { audio } from "../audio/audio";
import { cueFor, sectorAt } from "../audio/musicPlan";
import { isGames } from "../sites/gamesHouse";
import { isHome } from "../sites/homes";
import { isUpper } from "../sites/upstairs";
import { eraOf } from "../tower/tower";
import { LANDMARKS, MEADOW_MARKS } from "../world/campLands";
import { System } from "./system";

/** Le dice a la música dónde se está. Qué suena y cuándo cambia lo deciden `musicPlan.ts` y `music.ts`. */
export class Tunes extends System {
  private sector: string | null = null;
  private zone: string | null = null;
  private asked = 0;
  private scene = "";
  /** Escena que se asoma, y desde cuándo: cruzar una puerta y volver no cambia la música. */
  private door = { scene: "", since: 0 };
  private hot = -Infinity;
  update(now: number) {
    if (now - this.asked < 350) return;
    this.asked = now;
    const { g } = this, zone = g.scenarioId ?? null, wing = g.level.wing ?? null;
    if (zone !== this.zone) { this.zone = zone; this.sector = null; }
    const inside = g.place === "tent" || g.place === "cabin" || isHome(wing);
    // En una oleada o bajo techo no se cambia de sector: se sigue donde se estaba.
    if (zone && !wing && !inside && g.place !== "ancient" && !g.scenarioWaveActive) this.sector = sectorAt(zone, zone === "forest" ? [...LANDMARKS, ...MEADOW_MARKS] : g.siteDef?.out?.marks ?? [], g.player, this.sector);
    // El fuego de verdad cambia la música; al apagarse, se espera un poco antes de volver a la calma.
    if (g.scenarioWaveActive || g.fires.length > 2) this.hot = now;
    const cue = cueFor({
      fire: now - this.hot < 5000,
      menu: g.demo, tutorial: g.tutorial, zone, era: zone ? undefined : eraOf(g.floor), arcade: g.arcade?.id ?? null, sector: this.sector,
      home: inside, ancient: g.place === "ancient", games: isGames(wing), room: wing && !inside && !isGames(wing) ? isUpper(wing) ? wing.replace(/-alto$/, "") : wing : null,
    });
    if (cue.scene !== this.scene) {
      if (this.door.scene !== cue.scene) this.door = { scene: cue.scene, since: now };
      if (this.scene && cue.scene !== "foco" && cue.scene !== "portada" && now - this.door.since < 1200) return;
      this.scene = cue.scene;
    } else this.door.scene = "";
    audio.setCue(cue);
  }
}

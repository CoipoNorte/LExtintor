import { pickMenuScene, type MenuScene } from "../render/menuScene";
import { siteOf } from "../sites";
import { northEdge } from "../world/levelShape";
import { generateScenarioLevel } from "../world/scenarioLevel";
import { System } from "./system";

/** El mundo que se ve detrás del menú, y los puntos que la cámara recorre despacio. */
export class MenuBackdrop extends System {
  menu: MenuScene = { place: "office", fire: false, floor: 3 };
  menuStops: Array<{ x: number; z: number }> = [{ x: 0, z: 0 }];
  menuTime = 0;
  buildMenu(scene = pickMenuScene()) {
    this.menu = scene;
    this.g.night = false;
    const { fire, place, wing } = this.menu;
    if (place === "office") this.g.world.buildLevel(this.menu.floor, true);
    else this.g.world.buildLevel(0, true, wing ? generateScenarioLevel(place, wing) : undefined, false, place, siteOf(place) ? "site" : "camp");
    if (place !== "office") {
      this.g.fires = [];
      this.g.scenarioWaveActive = fire;
      // Los focos, juntos y con campistas cerca: se ve la acción de un vistazo.
      if (fire) {
        const center = this.g.level.spawns[Math.floor(Math.random() * this.g.level.spawns.length)];
        const near = [...this.g.level.spawns].sort((a, b) => Math.hypot(a.x - center.x, a.z - center.z) - Math.hypot(b.x - center.x, b.z - center.z)).slice(0, 5);
        near.forEach((spawn) => this.g.firefight.addFire(spawn, 1));
      }
    }
    this.g.rig.root.visible = false;
    // Puntos de interés que la cámara recorre despacio.
    const points = fire ? this.g.fires.map((f) => ({ x: f.spawn.x, z: f.spawn.z })) : this.g.npcs.map((n) => ({ x: n.x, z: n.z }));
    // Mejor donde hay gente junta y lejos del borde del edificio, que da al vacío.
    const props = place === "office" ? [] : this.g.level.furniture.filter((f) => f.h > 0.35 && f.w < 5 && f.d < 5);
    const crowd = (p: { x: number; z: number }) => points.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 3.2).length
      + Math.min(5, props.filter((f) => Math.hypot(f.x - p.x, f.z - p.z) < 4).length) * 0.5
      + Math.min(0, p.x + this.g.level.width / 2 - 6) * 0.6 + Math.min(0, p.z - northEdge(this.g.level) - 6) * 0.6;
    this.menuStops = points.sort((a, b) => crowd(b) - crowd(a)).filter((p, i, all) => all.slice(0, i).every((q) => Math.hypot(q.x - p.x, q.z - p.z) > 3)).slice(0, 5);
    if (!this.menuStops.length) this.menuStops = [{ x: 0, z: 0 }];
    this.menuTime = 0;
    this.g.camera3d.updateCamera(0, true);
  }
}

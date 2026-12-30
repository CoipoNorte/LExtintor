import * as THREE from "three";
import { Arcade, type ArcadeHost, clamp } from "../stage";
import { GRIPS } from "../../input/gameControls";
import { dot, type Flat, H, INK, W } from "./base";
import { FLAT, type FlatId, flatName } from ".";
import { Pet } from "./pet";
import { drawFinale, FINALE } from "./finale";

/** Pantalla para los juegos planos: un lienzo grande con marco, igual con dedo, ratón, teclado o mando. */
const SHARP = 2;
/** Cuánto se desliza el dedo por cada paso, en alturas de pantalla. */
const STEP = { blocks: 0.05, lanes: 0.09 } as const, DROP = 0.045, LEAP = 0.08;
export class Cabinet extends Arcade {
  readonly id: FlatId;
  private game: Flat;
  private ctx: CanvasRenderingContext2D;
  private texture: THREE.CanvasTexture;
  private pull = { x: 0, y: 0 };
  /** Lo deslizado que aún no llega a un paso. */
  private trail = { x: 0, y: 0, idle: 0, beat: false, drop: 0 };
  private cursor = { x: W / 2, y: H / 2, keys: false };
  private lastAt: { x: number; y: number } | null = null;
  private ray = new THREE.Vector3();
  /** Segundos de escena final; negativo mientras aún se lee el resultado sobre la partida. */
  private closing: number = -FINALE.wait;
  constructor(host: ArcadeHost, id: FlatId) {
    super(host, "#f3e3c3", [30, 60]);
    this.id = id; this.game = id === "pet" ? new Pet(undefined, !!host.pocket) : FLAT[id].make(); this.hint = this.game.help;
    // MiPudu se juega de pie: en vertical el huevo llena la pantalla.
    this.frame = { v: 43, h: id === "pet" ? 40 : 53 };
    const canvas = document.createElement("canvas"); canvas.width = W * SHARP; canvas.height = H * SHARP;
    this.ctx = canvas.getContext("2d")!; this.ctx.scale(SHARP, SHARP);
    this.texture = this.keep(new THREE.CanvasTexture(canvas)); this.texture.colorSpace = THREE.SRGBColorSpace; this.texture.anisotropy = 4;
    this.camera.position.set(0, -0.28, 5); this.camera.lookAt(0, -0.28, 0);
    const { builder: b } = host;
    this.bake((g) => { b.soft(g, 0, 0, -0.16, 5.02, 3.22, 0.2, "#8a5f3d", 0.09); b.soft(g, 0, 0, -0.1, 4.9, 3.1, 0.16, "#fff8e8", 0.06); for (const s of [-1, 1]) b.sphere(g, s * 2.4, 1.52, 0, 0.07, "#f2c14e"); });
    const screen = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(W / 100, H / 100)), this.keep(new THREE.MeshBasicMaterial({ map: this.texture, fog: false, toneMapped: false })));
    screen.position.z = 0.02; this.scene.add(screen);
    this.paint();
  }
  override hud() { const hud = super.hud(); return { ...hud, wide: this.id !== "pet", ...(this.host.pocket && { leave: "A la mochila", ladder: null }) }; }
  override resize(aspect: number) { super.resize(aspect); this.game.narrow = this.id === "pet" && aspect < 0.9; }
  override dispose() { this.game.close(); super.dispose(); }
  override get actRest() { return this.game.rest; }
  /** Deslizar por pasos: cada tramo es una columna o un carril; abajo suelta y arriba salta. */
  private swipe(dt: number) {
    const { trail, input: { drag } } = this, step = this.id === "lanes" ? STEP.lanes : STEP.blocks;
    if (drag.x || drag.y) { trail.x += drag.x; trail.y += drag.y; trail.idle = 0; } else if ((trail.idle += dt) > 0.2) trail.x = trail.y = 0;
    let x = 0, leap = false;
    // Entre paso y paso, un respiro: así cada uno cuenta por separado.
    if (trail.beat) trail.beat = false;
    else if (Math.abs(trail.x) >= step) { x = Math.sign(trail.x); trail.x -= x * step; trail.y = 0; trail.beat = true; }
    if (this.id === "lanes") { if (trail.y < -LEAP) { leap = true; trail.x = trail.y = 0; } }
    else if (trail.y > DROP) { trail.y -= DROP; trail.x = 0; trail.drop += 0.075; }
    trail.drop = Math.max(0, trail.drop - dt);
    return { x, y: trail.drop > 0 ? -1 : 0, leap };
  }
  protected action() { return this.game.points && this.cursor.keys ? "Elegir" : this.game.action; }
  protected play(dt: number) {
    const { input, game, cursor } = this;
    const step = Math.min(dt, 0.05);
    if (this.over) { if ((this.closing += dt) > 0) this.paint(); return; }
    const swipe = GRIPS[this.id]?.hands === "swipe" ? this.swipe(dt) : null;
    const ease = 1 - Math.min(1, dt * (input.held ? 0.8 : 11));
    if (swipe) { this.pull.x = swipe.x; this.pull.y = swipe.y; }
    else { this.pull.x = clamp(this.pull.x * ease + input.drag.x * 16, -1, 1); this.pull.y = clamp(this.pull.y * ease - input.drag.y * 16, -1, 1); }
    const [x, y] = [clamp(input.move.x + this.pull.x, -1, 1), clamp(input.move.y + this.pull.y + (input.jump ? 1 : 0), -1, 1)];
    // El puntero manda en cuanto se mueve; si no, la palanca lleva el cursor.
    const { at } = input;
    if (at && (at.x !== this.lastAt?.x || at.y !== this.lastAt?.y)) {
      this.lastAt = { ...at };
      const p = this.ray.set(at.x * 2 / this.camera.aspect, -at.y * 2, 0.5).unproject(this.camera).sub(this.camera.position);
      const k = -this.camera.position.z / p.z;
      cursor.x = (this.camera.position.x + p.x * k) * 100 + W / 2; cursor.y = H / 2 - (this.camera.position.y + p.y * k) * 100; cursor.keys = false;
    } else if (game.points && Math.hypot(input.move.x, input.move.y) > 0.2) { cursor.keys = true; cursor.x = clamp(cursor.x + input.move.x * 280 * dt, 0, W); cursor.y = clamp(cursor.y - input.move.y * 280 * dt, 0, H); }
    const cue = game.step(step, { x, y, held: input.held, tap: input.pressed || !!swipe?.leap, px: cursor.x, py: cursor.y });
    if (cue) { this.host.sfx(cue === "good" ? "pickup" : cue === "bad" ? "thud" : "click", cue === "tick" ? 0.2 : 0.45); if (cue !== "tick") this.host.buzz(cue === "bad" ? 45 : 8); }
    if (this.time > 8) this.hint = null;
    if (game.over) { const best = this.host.keep(this.id, game.score); this.finish(`${game.ending ?? flatName(this.id)} ${game.score} puntos.${best ? " ¡Tu mejor marca!" : ""}`, game.score >= FLAT[this.id].marks[0]); }
    this.paint();
  }
  private paint() {
    const { ctx, game, cursor } = this;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    if (this.closing > 0) {
      const { marks } = FLAT[this.id], stars = marks.filter((m) => game.score >= m).length;
      drawFinale(ctx, this.closing, { score: game.score, stars: Math.min(3, stars), good: game.score >= marks[0], tint: Object.keys(FLAT).indexOf(this.id), scene: (c) => game.draw(c) });
    } else game.draw(ctx);
    if (!this.over && game.points && cursor.keys) { dot(ctx, cursor.x, cursor.y, 10, INK); dot(ctx, cursor.x, cursor.y, 7, "#ffd24a"); }
    ctx.restore(); this.texture.needsUpdate = true;
  }
  protected stats() { return this.game.facts ?? [{ label: "Puntos", value: String(this.game.score) }, { label: "Mejor", value: String(Math.max(this.host.best[this.id] ?? 0, this.game.score)) }]; }
}

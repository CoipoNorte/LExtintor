import * as THREE from "three";
import { COLS, RETRO, ROWS, type RetroGame } from "./retroGames";
import { Arcade, clamp, type ArcadeHost } from "./stage";

/** Un computador de los gordos, con su pantalla de fósforo. Cada vez toca un juego distinto. */
const CELL = 16;
let turn = Math.floor(Math.random() * RETRO.length);

export class RetroDesk extends Arcade {
  readonly id = "retro" as const;
  private game: RetroGame;
  private canvas = document.createElement("canvas");
  private ctx: CanvasRenderingContext2D;
  private texture: THREE.CanvasTexture;
  private boot = 1.5;
  private stick: THREE.Group;
  private button: THREE.Mesh;
  private pull = { x: 0, y: 0 };

  constructor(host: ArcadeHost) {
    super(host, "#4a3f45", [9, 24]);
    this.frame = { v: 34, h: 30 };
    this.game = RETRO[turn++ % RETRO.length]();
    this.canvas.width = COLS * CELL; this.canvas.height = ROWS * CELL;
    this.ctx = this.canvas.getContext("2d")!;
    this.texture = this.keep(new THREE.CanvasTexture(this.canvas));
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.magFilter = THREE.NearestFilter;
    const { builder: b } = host;
    this.camera.position.set(0, 2.35, 5.6);
    this.camera.lookAt(0, 1.62, 0);
    this.bake((g) => {
      b.box(g, 0, 3, -3, 24, 12, 0.3, "#6a5a5e"); b.soft(g, 0, -0.15, 0.6, 11, 0.3, 4.4, "#9a6d46", 0.06);
      b.soft(g, 0, 1.75, -0.45, 3.7, 2.95, 0.5, "#e3d9c0", 0.14); b.soft(g, 0, 1.7, -1.1, 3, 2.3, 1.2, "#d2c6aa", 0.2);
      b.soft(g, 0, 1.86, -0.16, 3.16, 2.42, 0.1, "#3a3532", 0.08); b.soft(g, 0, 0.16, -0.5, 2.4, 0.3, 1.5, "#d2c6aa", 0.08);
      for (let i = 0; i < 6; i++) b.box(g, -1.4 + i * 0.12, 0.45, -0.18, 0.05, 0.12, 0.02, "#a99d82"); b.sphere(g, 1.5, 0.45, -0.18, 0.05, "#7dff9a");
      b.soft(g, -0.7, 0.09, 1.35, 2.5, 0.18, 0.9, "#e3d9c0", 0.05);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) b.box(g, -1.8 + c * 0.2, 0.21, 1.03 + r * 0.2, 0.16, 0.07, 0.15, (r + c) % 9 ? "#f7f1e0" : "#d98a5a");
      b.soft(g, 1.5, 0.14, 1.4, 0.9, 0.28, 0.9, "#3a3532", 0.06);
      b.cylinder(g, -3.1, 0.3, 0.9, 0.3, 0.6, "#d9604a"); b.cylinder(g, -3.1, 0.6, 0.9, 0.26, 0.03, "#5a3320"); b.hoop(g, -3.45, 0.32, 0.9, 0.16, 0.04, "#d9604a");
      for (let i = 0; i < 4; i++) b.box(g, 3.1, 0.06 + i * 0.05, 0.4, 0.8, 0.04, 0.8, ["#f2c33c", "#5f8f8a", "#d9604a", "#fffaf0"][i]).rotation.y = i * 0.12;
      b.box(g, 2.9, 1.2, -1.4, 0.05, 2.4, 0.05, "#7a5638"); for (const [x, y, c] of [[-3.4, 3.4, "#f4a6b8"], [-2.7, 3.7, "#ffd766"], [3.2, 3.6, "#8fc0e0"], [3.8, 3.1, "#bfe08a"]] as const) b.box(g, x, y, -2.82, 0.5, 0.5, 0.02, c);
    });
    const screen = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(2.88, 2.16)), this.keep(new THREE.MeshBasicMaterial({ map: this.texture, fog: false })));
    screen.position.set(0, 1.86, -0.1);
    this.scene.add(screen);
    this.stick = this.bake((g) => { b.cylinder(g, 0, 0.24, 0, 0.05, 0.48, "#8f969c"); b.sphere(g, 0, 0.52, 0, 0.14, "#d9483b"); });
    this.stick.position.set(1.4, 0.28, 1.4);
    this.button = new THREE.Mesh(this.keep(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 16)), this.keep(new THREE.MeshLambertMaterial({ color: "#ffc65c" })));
    this.button.position.set(1.78, 0.32, 1.62);
    this.scene.add(this.button);
    this.hint = this.game.help;
    this.paint();
  }
  protected action() { return this.game.name === "Llamas del espacio" ? "Disparar" : "Acción"; }

  protected play(dt: number) {
    const { input } = this;
    // El dedo hace de palanca: se arrastra hacia donde se quiere ir.
    this.pull.x = clamp((this.pull.x + input.drag.x * 14) * (1 - Math.min(1, dt * (input.held ? 1.2 : 9))), -1, 1);
    this.pull.y = clamp((this.pull.y - input.drag.y * 14) * (1 - Math.min(1, dt * (input.held ? 1.2 : 9))), -1, 1);
    const x = clamp(input.move.x + this.pull.x, -1, 1);
    const y = clamp(input.move.y + this.pull.y, -1, 1);
    this.stick.rotation.set(-y * 0.4, 0, -x * 0.4);
    this.button.position.y = input.held ? 0.29 : 0.33;
    if (this.boot > 0) this.boot -= dt;
    else if (!this.over) {
      const cue = this.game.step(dt, { x, y, fire: input.held });
      if (cue) { this.host.sfx(cue === "eat" ? "pickup" : cue === "crash" ? "thud" : "click", cue === "tick" ? 0.2 : 0.45); if (cue !== "tick") this.host.buzz(cue === "crash" ? 50 : 8); }
      if (this.time > 9) this.hint = null;
      if (this.game.over) {
        const record = this.host.keep("retro", this.game.score);
        this.finish(`${this.game.name}: ${this.game.score} puntos.${record ? " ¡Récord de la oficina!" : ""}`, this.game.score >= 10);
        this.say(this.game.score >= 25 ? "Si preguntan, estaba haciendo un informe." : "Una más y vuelvo al trabajo. Una.", true);
      }
    }
    this.paint();
  }
  private paint() {
    const { ctx, canvas } = this;
    ctx.fillStyle = "#0d1f16";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const text = (value: string, y: number, size: number, color = "#7dff9a") => { ctx.fillStyle = color; ctx.font = `bold ${size}px monospace`; ctx.textAlign = "center"; ctx.fillText(value, canvas.width / 2, y); };
    if (this.boot > 0) {
      text("PATITAS-DOS 3.1", 60, 22, "#ffc65c"); text("Cargando…", 100, 16);
      ctx.strokeStyle = "#7dff9a"; ctx.lineWidth = 2; ctx.strokeRect(60, 124, 200, 18); ctx.fillRect(64, 128, 192 * (1 - this.boot / 1.5), 10);
      text(this.game.name.toUpperCase(), 190, 18, "#eafff0");
    } else {
      for (const p of this.game.draw()) { ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x * CELL), Math.round(p.y * CELL), Math.round(p.w * CELL), Math.round(p.h * CELL)); }
      if (this.over) { ctx.fillStyle = "rgba(8,20,14,0.78)"; ctx.fillRect(40, 78, 240, 84); text("FIN DE LA PARTIDA", 112, 20, "#ff7a6b"); text(`${this.game.score} PUNTOS`, 142, 18, "#ffc65c"); }
    }
    // Líneas de barrido.
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    for (let y = 0; y < canvas.height; y += 4) ctx.fillRect(0, y, canvas.width, 1);
    this.texture.needsUpdate = true;
  }
  protected stats() { return [{ label: "Juego", value: this.game.name }, { label: "Puntos", value: String(this.game.score) }, { label: "Mejor", value: String(Math.max(this.host.best.retro ?? 0, this.game.score)) }]; }
}

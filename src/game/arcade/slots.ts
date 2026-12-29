import * as THREE from "three";
import { FRUIT_NAMES, pullReels, REEL, slotPays, type Fruit } from "../rules/casino";
import { CasinoTable } from "./casinoTable";
import { pick, type ArcadeHost } from "./stage";

const N = REEL.length;
const CELL = 128;
const PRIZES = "Tres iguales: zanahoria ×8, queso ×12, campana ×25, trébol ×60, corona ×200.";

function drawFruit(c: CanvasRenderingContext2D, fruit: Fruit) {
  const shape = (color: string, path: () => void) => { c.fillStyle = color; c.beginPath(); path(); c.closePath(); c.fill(); };
  const ball = (color: string, x: number, y: number, r: number) => shape(color, () => c.arc(x, y, r, 0, Math.PI * 2));
  if (fruit === "carrot") {
    for (const [x, tilt] of [[-14, -0.35], [0, 0], [14, 0.35]]) shape("#5fa04a", () => c.ellipse(x, -34, 7, 18, tilt, 0, Math.PI * 2));
    shape("#ef8a33", () => { c.moveTo(-25, -20); c.quadraticCurveTo(0, -32, 25, -20); c.quadraticCurveTo(16, 24, 0, 48); c.quadraticCurveTo(-16, 24, -25, -20); });
    c.fillStyle = "#c96a1f"; c.fillRect(-16, -6, 16, 4); c.fillRect(2, 8, 12, 4);
  } else if (fruit === "cheese") {
    shape("#f7c948", () => { c.moveTo(-42, 8); c.lineTo(32, -32); c.lineTo(42, 8); c.lineTo(42, 34); c.lineTo(-42, 34); });
    shape("#ffe08a", () => { c.moveTo(-42, 8); c.lineTo(32, -32); c.lineTo(42, 8); });
    ball("#d9a21f", -16, 22, 7); ball("#d9a21f", 18, 20, 9); ball("#e2b23a", 14, -8, 6);
  } else if (fruit === "bell") {
    shape("#e8b53a", () => { c.moveTo(-36, 26); c.quadraticCurveTo(-24, 14, -22, -8); c.quadraticCurveTo(-18, -38, 0, -38); c.quadraticCurveTo(18, -38, 22, -8); c.quadraticCurveTo(24, 14, 36, 26); });
    ball("#b9822a", 0, 34, 9); ball("#b9822a", 0, -41, 6); c.fillStyle = "#fff0b8"; c.fillRect(-13, -22, 6, 30);
  } else if (fruit === "clover") {
    c.fillStyle = "#3f7a3f"; c.fillRect(-4, 8, 8, 38);
    for (const [x, y] of [[-17, -17], [17, -17], [-17, 15], [17, 15]]) ball("#58a84f", x, y, 19);
    ball("#8fd07a", 0, -1, 7);
  } else if (fruit === "crown") {
    shape("#ffcf3f", () => { c.moveTo(-42, 32); c.lineTo(-46, -24); c.lineTo(-20, 2); c.lineTo(0, -38); c.lineTo(20, 2); c.lineTo(46, -24); c.lineTo(42, 32); });
    ball("#e0382f", 0, 16, 8); ball("#4f8fc9", -24, 18, 6); ball("#58a84f", 24, 18, 6);
  } else {
    shape("#e2543f", () => { c.moveTo(0, -46); c.bezierCurveTo(34, -8, 36, 44, 0, 46); c.bezierCurveTo(-36, 44, -30, 2, 0, -46); });
    shape("#ffc65c", () => { c.moveTo(0, -4); c.bezierCurveTo(18, 14, 16, 40, 0, 42); c.bezierCurveTo(-16, 40, -16, 14, 0, -4); });
  }
}

/** Tragaperras de tres rodillos. Dos zanahorias devuelven la apuesta; tres iguales, premio. */
export class SlotMachine extends CasinoTable {
  readonly id = "slots" as const;
  protected verb = "Tirar";
  private reels: Array<{ map: THREE.CanvasTexture; pos: number; from: number; to: number; stop: number; done: boolean }> = [];
  private lever: THREE.Group;
  private bulbs: THREE.Mesh[] = [];
  private line: number[] = [0, 0, 0];
  private clock = 0;
  private party = 0;

  constructor(host: ArcadeHost) {
    super(host, "#3a2140", [12, 30]);
    this.frame = { v: 38, h: 36 };
    const { builder: b } = host;
    this.camera.position.set(0, 2.5, 8.4);
    this.camera.lookAt(0, 1.45, 0);
    this.bake((g) => {
      b.box(g, 0, 2, -3.4, 26, 14, 0.3, "#5b2a3a"); for (let i = 0; i < 9; i++) b.box(g, -8.8 + i * 2.2, 2, -3.2, 0.08, 14, 0.05, "#c9a24d");
      b.soft(g, 0, -1.5, 0, 14, 0.3, 6, "#7b2f38", 0.1);
      b.soft(g, 0, 1.4, -0.7, 5.2, 5.4, 1.5, "#b3202c", 0.35); b.soft(g, 0, 1.75, 0.05, 4.7, 2.75, 0.2, "#d8b25a", 0.14); b.soft(g, 0, 4.05, -0.4, 4.4, 0.9, 1.2, "#ffd766", 0.3);
      b.soft(g, 0, -0.1, 0.3, 5, 0.35, 1.3, "#d8b25a", 0.12); b.soft(g, 0, -0.75, 0.15, 3, 0.6, 0.3, "#2b2024", 0.08);
      for (let i = 0; i < 9; i++) b.cylinder(g, -1.1 + i * 0.28, -0.92 + (i % 2) * 0.08, 0.36, 0.16, 0.06, "#ffcf4a").rotation.x = 0.5;
      for (const [x, c] of [[-0.9, "#8fe08a"], [0, "#ffd24a"], [0.9, "#ff6a5a"]] as const) b.cylinder(g, x, 0.13, 0.6, 0.22, 0.12, c);
      b.cylinder(g, 2.85, 0.9, -0.4, 0.28, 0.5, "#8f969c").rotation.z = Math.PI / 2;
    });
    const canvas = document.createElement("canvas");
    canvas.width = CELL; canvas.height = CELL * N;
    const c = canvas.getContext("2d");
    if (c) {
      c.fillStyle = "#fffaf0"; c.fillRect(0, 0, canvas.width, canvas.height);
      REEL.forEach((fruit, i) => { c.save(); c.translate(CELL / 2, CELL * (i + 0.5)); drawFruit(c, fruit); c.restore(); c.fillStyle = "#e6d9bd"; c.fillRect(0, CELL * i - 1, CELL, 2); });
    }
    const pane = this.keep(new THREE.PlaneGeometry(1.32, 2.4));
    for (let i = 0; i < 3; i++) {
      const map = this.keep(new THREE.CanvasTexture(canvas));
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(1, 3 / N);
      const mesh = new THREE.Mesh(pane, this.keep(new THREE.MeshBasicMaterial({ map, fog: false })));
      mesh.position.set((i - 1) * 1.44, 1.75, 0.17);
      this.scene.add(mesh);
      const pos = [0, 1, 2][i];
      this.reels.push({ map, pos, from: pos, to: pos, stop: 0, done: true });
    }
    const shade = this.keep(new THREE.MeshBasicMaterial({ color: "#3a2430", transparent: true, opacity: 0.34, fog: false }));
    const band = this.keep(new THREE.PlaneGeometry(4.3, 0.72));
    for (const s of [-1, 1]) { const m = new THREE.Mesh(band, shade); m.position.set(0, 1.75 + s * 0.84, 0.19); this.scene.add(m); }
    this.bake((g) => { for (const s of [-1, 1]) { b.box(g, 0, 1.75 + s * 0.45, 0.2, 4.3, 0.045, 0.03, "#c1272d", false); b.taper(g, s * 2.22, 1.75, 0.22, 0.14, 0.02, 0.24, "#c1272d", 3).rotation.z = s * Math.PI / 2; } });
    this.lever = this.bake((g) => { b.cylinder(g, 0, 0.8, 0, 0.09, 1.6, "#b9c1c6"); b.sphere(g, 0, 1.7, 0, 0.27, "#e0382f"); });
    this.lever.position.set(3.1, 0.9, -0.4);
    const bulb = this.keep(new THREE.SphereGeometry(0.11, 10, 8));
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(bulb, this.keep(new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false })));
      m.position.set(-1.76 + i * 0.44, 4.05, 0.24);
      this.bulbs.push(m);
      this.scene.add(m);
    }
    this.show();
    this.hint = PRIZES;
    this.say("Solo una. O dos. Bueno, ya veremos.", true);
  }
  private show() { for (const reel of this.reels) reel.map.offset.y = 1 - (reel.pos + 2) / N; }

  protected spin() {
    this.line = pullReels();
    this.owed = slotPays(this.line.map((i) => REEL[i])) * this.bet;
    this.clock = 0;
    this.party = 0;
    this.reels.forEach((reel, i) => {
      reel.from = ((reel.pos % N) + N) % N + N * (3 + i);
      reel.to = this.line[i];
      reel.stop = 1.3 + i * 0.6;
      reel.done = false;
    });
    this.hint = null;
    this.host.sfx("thud", 0.6);
    this.host.buzz(14);
  }
  protected play(dt: number) {
    this.readChoices();
    this.clock += dt;
    this.party = Math.max(0, this.party - dt);
    const pulled = this.spinning ? Math.max(0, 1 - Math.abs(this.clock - 0.25) / 0.3) : 0;
    this.lever.rotation.x = pulled * 1.25;
    this.bulbs.forEach((m, i) => {
      const on = this.party > 0 ? Math.floor(this.time * 12) % 2 === i % 2 : this.spinning ? Math.floor(this.time * 16) % 9 === i : Math.floor(this.time * 2) % 3 === i % 3;
      (m.material as THREE.MeshBasicMaterial).color.set(on ? "#fffbe0" : "#c9562e");
    });
    if (!this.spinning) return;
    for (const reel of this.reels) {
      if (reel.done) continue;
      const p = Math.min(1, this.clock / reel.stop);
      reel.pos = reel.to + (reel.from - reel.to) * (1 - p) ** 1.6;
      if (p === 1) { reel.done = true; reel.pos = reel.to; this.host.sfx("click", 0.8); this.host.buzz(8); }
    }
    this.show();
    if (this.reels.some((reel) => !reel.done)) return;
    const [first] = this.line.map((i) => REEL[i]);
    const triple = this.line.every((i) => REEL[i] === first);
    const won = this.collect();
    this.hint = PRIZES;
    if (triple && won) {
      this.party = 3;
      this.note(`¡Tres ${FRUIT_NAMES[first]}! Ganas ${won} monedas.`, true, 3.2);
      this.burst(0, 1.8, 0.8, ["#ffd24a", "#ffe9a8", "#ff8a5a"], 60, 3.6, 0.13);
      this.host.sfx("clear", 0.8);
      this.host.bell();
      this.say(pick(["¡Suena a lluvia, pero de monedas!", "¡La máquina se ha rendido!", "¡Otra! No, espera. ¡Otra!"]), true);
    } else if (won) { this.note("Dos zanahorias: recuperas lo apostado.", true, 2); this.host.sfx("pickup", 0.6); }
    else this.note(triple ? "Tres fuegos. Ni una moneda, pero qué puntería." : "Nada esta vez.", false, 1.8);
  }
}

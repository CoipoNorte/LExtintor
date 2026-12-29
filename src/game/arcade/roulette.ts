import * as THREE from "three";
import { BETS, isRed, spinWheel, WHEEL } from "../rules/casino";
import { CasinoTable } from "./casinoTable";
import { pick, type ArcadeHost } from "./stage";

const STEP = (Math.PI * 2) / WHEEL.length;
const TIME = 4.6;

/** La ruleta del casino privado: se elige dónde, cuánto, y la bola decide. */
export class RouletteTable extends CasinoTable {
  readonly id = "roulette" as const;
  protected verb = "Girar";
  private choice = 0;
  private wheel = new THREE.Group();
  private ball: THREE.Mesh;
  private chips: THREE.Group;
  private clock = 0;
  private slot = 0;
  private turn = 0;
  private last: number[] = [];
  private tick = 0;

  constructor(host: ArcadeHost) {
    super(host, "#4b1f27", [14, 34]);
    this.frame = { v: 40, h: 40 };
    const { builder: b } = host;
    this.camera.position.set(0, 7.6, 6.4);
    this.camera.lookAt(0, 0, 1.75);
    this.bake((g) => {
      b.soft(g, 0, -0.35, 0, 15, 0.5, 9.4, "#6b2f22", 0.2); b.soft(g, 0, -0.08, 0, 14.2, 0.06, 8.6, "#1f6b4a", 0.03);
      b.taper(g, 0, 0.05, 0, 3.15, 2.95, 0.4, "#5a3a24", 48); b.hoop(g, 0, 0.3, 0, 2.85, 0.1, "#d8b25a").rotation.x = Math.PI / 2;
      for (const [x, z, n, c] of [[-4.6, 1.6, 6, "#c1272d"], [-5.2, 0.9, 4, "#2456a6"], [4.6, 1.5, 7, "#d2a53c"], [5.2, 0.7, 3, "#2f9a5e"], [4.3, -1.6, 5, "#c1272d"]] as const)
        for (let i = 0; i < n; i++) b.cylinder(g, x, 0.02 + i * 0.13, z, 0.36, 0.12, i % 2 ? "#fffaf0" : c);
      for (const s of [-1, 1]) { b.cylinder(g, s * 6.1, 0.3, -2.6, 0.2, 0.7, "#d8b25a"); b.sphere(g, s * 6.1, 0.85, -2.6, 0.34, "#fff0c4"); }
    });
    const disc = new THREE.Mesh(this.keep(new THREE.CircleGeometry(2.72, 64)), this.keep(new THREE.MeshBasicMaterial({ map: this.face(), fog: false })));
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.27;
    this.wheel.add(disc);
    this.bake((g) => { b.taper(g, 0, 0.4, 0, 0.75, 0.3, 0.24, "#d8b25a", 28); b.cylinder(g, 0, 0.7, 0, 0.08, 0.5, "#ffe39a"); b.sphere(g, 0, 1, 0, 0.16, "#ffe39a"); for (let i = 0; i < 4; i++) b.sphere(g, Math.cos(i * 1.571) * 0.62, 0.5, Math.sin(i * 1.571) * 0.62, 0.1, "#ffe39a"); }, this.wheel);
    this.ball = new THREE.Mesh(this.keep(new THREE.SphereGeometry(0.13, 18, 12)), this.keep(new THREE.MeshLambertMaterial({ color: "#ffffff", emissive: "#777777" })));
    this.wheel.add(this.ball);
    this.scene.add(this.wheel);
    this.chips = this.bake((g) => { for (let i = 0; i < 3; i++) b.cylinder(g, 0, i * 0.12, 0, 0.3, 0.11, i % 2 ? "#fffaf0" : "#d2a53c"); });
    this.chips.position.set(0, 0.02, 3.5);
    this.place(0, 2.02);
    this.hint = "Elige dónde y cuánto. Luego, gira.";
    this.say("Rojo, negro… o zanahoria.", true);
  }

  /** Cara de la rueda: casillas, números y una zanahoria en el cero. */
  private face(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1024;
    const c = canvas.getContext("2d");
    if (c) {
      c.translate(512, 512);
      WHEEL.forEach((n, i) => {
        c.save();
        c.rotate(i * STEP);
        c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 508, -Math.PI / 2 - STEP / 2, -Math.PI / 2 + STEP / 2); c.closePath();
        c.fillStyle = n === 0 ? "#2f9a5e" : isRed(n) ? "#c1272d" : "#1f1c20"; c.fill();
        c.strokeStyle = "#e6c46a"; c.lineWidth = 5; c.stroke();
        if (n === 0) {
          c.fillStyle = "#ef8a33"; c.beginPath(); c.moveTo(-20, -468); c.lineTo(20, -468); c.lineTo(0, -404); c.fill();
          c.fillStyle = "#bfe08a"; for (const x of [-12, 0, 12]) c.fillRect(x - 4, -492, 8, 24);
        } else { c.fillStyle = "#fffaf0"; c.font = "800 58px sans-serif"; c.textAlign = "center"; c.fillText(String(n), 0, -428); }
        c.restore();
      });
      c.beginPath(); c.arc(0, 0, 316, 0, Math.PI * 2); c.fillStyle = "#6b4028"; c.fill(); c.strokeStyle = "#e6c46a"; c.lineWidth = 9; c.stroke();
    }
    const map = this.keep(new THREE.CanvasTexture(canvas));
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  /** La bola, en giros de rueda desde el cero y en el mismo sentido que las casillas. */
  private place(angle: number, radius: number, lift = 0) { this.ball.position.set(Math.sin(angle) * radius, 0.4 + lift, -Math.cos(angle) * radius); }

  protected shift(step: number) { this.choice = (this.choice + step + BETS.length) % BETS.length; }
  choose(id: string) {
    super.choose(id);
    const at = BETS.findIndex((bet) => bet.id === id);
    if (at >= 0 && !this.spinning) { this.choice = at; this.host.sfx("click", 0.4); }
  }
  protected rows() { return [{ label: "Dónde", items: BETS.map((bet, i) => ({ id: bet.id, label: `${bet.label} ×${bet.pays}`, on: i === this.choice })) }]; }
  protected stats() { return [...super.stats(), ...(this.last.length ? [{ label: "Últimos", value: this.last.map((n) => n || "Z").join(" ") }] : [])]; }

  protected spin() {
    const n = spinWheel();
    this.slot = WHEEL.indexOf(n);
    this.owed = BETS[this.choice].wins(n) ? this.bet * BETS[this.choice].pays : 0;
    this.clock = 0;
    this.turn = 6 + Math.floor(Math.random() * 2);
    this.hint = "No va más…";
    this.host.sfx("pickup", 0.5);
  }
  protected play(dt: number) {
    this.readChoices();
    this.wheel.rotation.y += dt * (this.spinning ? 1.1 : 0.12);
    this.chips.scale.setScalar(this.spinning ? 1 : 0.94 + Math.sin(this.time * 4) * 0.05);
    if (!this.spinning) return;
    this.clock = Math.min(TIME, this.clock + dt);
    const p = this.clock / TIME;
    const left = (1 - p) ** 2.3;
    const angle = this.slot * STEP + left * this.turn * Math.PI * 2;
    const fall = Math.min(1, Math.max(0, (p - 0.55) / 0.35));
    this.place(angle, 2.6 - fall * 0.58, Math.abs(Math.sin(fall * Math.PI * 3)) * (1 - fall) * 0.42);
    // Un clic por casilla mientras se oye la bola.
    const at = Math.floor(angle / STEP);
    if (at !== this.tick) { this.tick = at; if (p > 0.35) this.host.sfx("click", 0.25); }
    if (p < 1) return;
    const n = WHEEL[this.slot];
    this.last = [n, ...this.last].slice(0, 5);
    const name = n === 0 ? "¡Zanahoria!" : `${n} ${isRed(n) ? "rojo" : "negro"}.`;
    const won = this.collect();
    this.hint = "Elige dónde y cuánto. Luego, gira.";
    if (won) {
      this.note(`${name} Ganas ${won} monedas.`, true, 3);
      this.burst(0, 1, 1.5, ["#ffd24a", "#ffe9a8", "#d2a53c"], 40, 3.2, 0.11);
      this.host.sfx("clear", 0.7);
      this.say(pick(["¡La bola me conoce!", "Lo sabía. Bueno, no lo sabía.", "¡Más monedas para la hucha!"]), true);
    } else {
      this.note(`${name} Esta vez no.`, false, 2.6);
      this.host.sfx("thud", 0.4);
    }
  }
}

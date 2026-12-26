import * as THREE from "three";
import { animateRabbit, createRabbit, type RabbitRig } from "../npc";
import { FLORA_LOOK } from "../rabbitCast";
import { BrewBar, backdrop, burner, cup, grade, jar, shelf, type BrewStep, type Focus } from "./brewBar";
import { clamp, pick, type ArcadeHost } from "./stage";

/** Matcha con Flora: tamizar, templar el agua, batir en zigzag, llenar el cuenco y coronarlo con una flor. */
export const MATCHA_STEPS: readonly BrewStep[] = [
  { id: "sift", name: "Tamizar", hint: "Toca al compás: golpecitos suaves al colador.", action: "¡Toc!" },
  { id: "warm", name: "Templar", hint: "Toca a 80 grados. Si hierve, amarga.", action: "¡Fuera!" },
  { id: "whisk", name: "Batir", hint: "De lado a lado, rápido y parejo: arrastra o mueve la palanca.", action: "Batir" },
  { id: "fill", name: "Servir", hint: "Mantén para servir y suelta en la franja.", action: "Servir" },
  { id: "bloom", name: "Coronar", hint: "Toca cuando la flor pase por el centro.", action: "¡Ahí!" },
];
export const matchaVerdict = (total: number) => (total >= 92 ? "Matcha de ceremonia. Hasta el musgo tiene envidia." : total >= 75 ? "Verde, cremoso y en calma. Como un claro del bosque." : total >= 50 ? "Tiene grumitos, pero grumitos simpáticos." : "Sabe a césped recién cortado. Hay a quien le gusta.");
/** Batir: cada cambio de sentido suma; quieto, se apaga. */
export const WHISK = { gain: 0.17, fade: 0.62, span: 7, band: [0.5, 0.82] as const };
export const whiskPace = (pace: number, dt: number, turns: number) => clamp(pace + turns * WHISK.gain - pace * WHISK.fade * dt * 1.6, 0, 1);

const AT = { sieve: -4.4, fire: -1.8, bowl: 1.2, serve: 3.9 };
const SAYS: Record<string, string[]> = {
  sift: ["Primero, sin prisa. El polvo también quiere sentarse cómodo.", "Toc, toc. Como si llamaras a la puerta de una hormiga."],
  warm: ["¡Ojo! El agua que hierve se enfada, y el té lo nota.", "Ochenta grados. Ni un suspiro más."],
  whisk: ["¡Zigzag, zigzag! ¡Dibuja una M muy, muy nerviosa!", "¡Eso es, con la muñeca! ¡Mira qué espuma!"],
  fill: ["Despacito… que cuente un secreto al caer.", "Que quede sitio para la flor, ¿eh?"],
  bloom: ["Y ahora lo importante. ¡La flor!", "Respira… y ¡plop!"],
};

export class MatchaBar extends BrewBar {
  readonly id = "matcha" as const;
  protected readonly steps = MATCHA_STEPS;
  protected readonly dish = "matcha" as const;
  private flora: RabbitRig;
  private joy = 0;
  private shock = 0;
  private energy = 0;
  private told = -1;
  private started = false;
  private side = 0;
  private swing = 0;
  private good = 0;
  private sieve: THREE.Group;
  private kettle: THREE.Group;
  private whisk: THREE.Group;
  private pitcher: THREE.Group;
  private flower: THREE.Group;
  private powder: THREE.Mesh;
  private tea: THREE.Mesh;
  private foam: THREE.Mesh;
  private served: THREE.Mesh;
  private stream: THREE.Mesh;
  private flame: THREE.Mesh;
  private landed: number | null = null;

  constructor(host: ArcadeHost) {
    const speak = host.speak;
    super({ ...host, speak: (ch) => { this.energy = 1; speak(ch); } }, "#e6ecd6");
    const { builder: b } = host;
    const [wood, dark, clay, cream] = ["#b98a5c", "#8a6242", "#7d8f7a", "#fff8ea"];
    this.bake((g) => {
      backdrop(b, g, { wall: "#e9e4cb", slat: "#d6cfae", wood, dark, sky: "#dff0ea" }, 3.9);
      shelf(b, g, -3.6, 2.45, 4.6, wood, dark);
      ["#7fa04e", "#c9b45e", "#b86f62", "#9a83bb"].forEach((c, i) => jar(b, g, -5.3 + i * 0.72, 2.5, -2.1, 0.25, 0.66, c));
      b.lathe(g, -2.1, 2.5, -2.1, [[0.16, 0], [0.26, 0.16], [0.13, 0.4], [0.17, 0.48], [0.14, 0.48]], "#f2b8c4"); for (let i = 0; i < 5; i++) { const a = i * 1.26; b.tube(g, [[-2.1, 2.92, -2.1], [-2.1 + Math.cos(a) * 0.12, 3.2, -2.1], [-2.1 + Math.cos(a) * 0.27, 3.4 + (i % 2) * 0.14, -2.05]], 0.012, "#6a9a48"); this.petals(g, -2.1 + Math.cos(a) * 0.27, 3.42 + (i % 2) * 0.14, -2, 0.1, ["#f4a6b8", "#fff3ea", "#f7cf6b"][i % 3]); }
      for (let i = 0; i < 9; i++) { b.tube(g, [[-6.6 + i * 1.7, 4.55, -2.2], [-6.5 + i * 1.7, 4.2, -2.1], [-6.6 + i * 1.7, 3.9 - (i % 3) * 0.12, -2.1]], 0.015, "#6a9a48"); this.petals(g, -6.6 + i * 1.7, 3.88 - (i % 3) * 0.12, -2.05, 0.13, ["#f4a6b8", "#c9a7e4", "#fff3ea"][i % 3]); }
      // Lata del té, cucharilla de bambú y paño bajo el colador.
      b.soft(g, AT.sieve, 0.012, 0.1, 1.9, 0.024, 1.5, "#f2c4cd", 0.01);
      cup(b, g, AT.sieve, 0.02, 0.1, 0.3, 0.62, 0.46, clay, "#e9ead6");
      b.lathe(g, AT.sieve + 1.3, 0, -0.45, [[0.3, 0], [0.33, 0.03], [0.33, 0.52], [0.31, 0.55]], "#4f7a52"); b.lathe(g, AT.sieve + 1.3, 0.55, -0.45, [[0.34, 0], [0.34, 0.13], [0.3, 0.17], [0, 0.18]], "#d8b25a"); b.soft(g, AT.sieve + 1.3, 0.3, -0.12, 0.34, 0.26, 0.03, cream, 0.02);
      b.tube(g, [[AT.sieve - 1.15, 0.05, 0.75], [AT.sieve - 0.9, 0.05, 0.6], [AT.sieve - 0.62, 0.06, 0.45], [AT.sieve - 0.5, 0.12, 0.38]], 0.032, "#d9b56e");
      burner(b, g, AT.fire, 0);
      // Cuenco de batir, sobre su bandeja.
      b.lathe(g, AT.bowl, 0, 0.1, [[1.08, 0], [1.14, 0.03], [1.14, 0.08], [1.08, 0.06], [0, 0.05]], "#a9713f");
      cup(b, g, AT.bowl, 0.05, 0.1, 0.36, 0.8, 0.62, "#5f7f74", "#dfe6d2"); b.hoop(g, AT.bowl, 0.5, 0.1, 0.775, 0.02, "#e9d8a8").rotation.x = Math.PI / 2;
      // Donde se sirve: cuenco rosa, platito y mochis.
      b.soft(g, AT.serve, 0.012, 0.1, 1.8, 0.024, 1.6, "#c9dcb4", 0.01);
      cup(b, g, AT.serve, 0.02, 0.1, 0.34, 0.72, 0.62, "#f0b3bf", cream);
      b.lathe(g, AT.serve + 1.6, 0, 0.35, [[0.5, 0], [0.56, 0.05], [0.54, 0.07], [0, 0.04]], cream); ([[-0.18, 0, "#f7c4cf"], [0.2, 0.05, "#dbe8bd"], [0.02, -0.22, "#fffaf0"]] as const).forEach(([x, z, c]) => b.sphere(g, AT.serve + 1.6 + x, 0.17, 0.35 + z, 0.19, c, 0.72));
    });
    this.sieve = this.bake((g) => { b.lathe(g, 0, 0, 0, [[0.44, 0], [0.47, 0], [0.47, 0.2], [0.44, 0.2]], "#c99a63"); b.cylinder(g, 0, 0.03, 0, 0.445, 0.015, "#e9e4d0"); b.tube(g, [[0.46, 0.1, 0], [0.8, 0.12, 0], [1.1, 0.16, 0]], 0.04, "#a9713f"); });
    this.powder = this.part(new THREE.ConeGeometry(0.34, 0.22, 32), new THREE.MeshLambertMaterial({ color: "#8fb04a" }));
    this.kettle = this.bake((g) => {
      // Tetera de hierro con su relieve de puntos y asa de cesta.
      b.lathe(g, 0, -0.34, 0, [[0.36, 0], [0.56, 0.12], [0.62, 0.3], [0.54, 0.5], [0.34, 0.62], [0.3, 0.62]], "#3f4a4a"); b.lathe(g, 0, 0.28, 0, [[0.32, 0], [0.3, 0.05], [0.12, 0.09], [0, 0.1]], "#354040"); b.sphere(g, 0, 0.42, 0, 0.065, "#d8b25a");
      for (let k = 0; k < 2; k++) for (let i = 0; i < 22; i++) { const a = i * 0.2856 + k * 0.14; b.sphere(g, Math.cos(a) * (0.605 - k * 0.03), -0.09 + k * 0.12, Math.sin(a) * (0.605 - k * 0.03), 0.028, "#566363"); }
      b.tube(g, [[0.5, -0.08, 0], [0.74, 0, 0], [0.86, 0.2, 0]], 0.075, "#3f4a4a"); b.tube(g, [[-0.42, 0.18, 0], [-0.4, 0.62, 0], [0, 0.82, 0], [0.4, 0.62, 0], [0.42, 0.18, 0]], 0.045, "#a9713f");
    });
    this.whisk = this.bake((g) => { b.lathe(g, 0, 0.5, 0, [[0.09, 0], [0.12, 0.08], [0.11, 0.5], [0, 0.52]], "#e0c07a"); b.hoop(g, 0, 0.53, 0, 0.11, 0.018, "#4a3729").rotation.x = Math.PI / 2; for (let i = 0; i < 26; i++) { const a = i * 0.2417; const r = i % 2 ? 0.21 : 0.15; b.tube(g, [[Math.cos(a) * 0.09, 0.5, Math.sin(a) * 0.09], [Math.cos(a) * r, 0.24, Math.sin(a) * r], [Math.cos(a) * r * 0.86, 0, Math.sin(a) * r * 0.86]], 0.011, "#ecd9a4"); } });
    this.pitcher = this.bake((g) => { cup(b, g, 0, -0.3, 0, 0.36, 0.56, 0.5, "#5f7f74", "#a9c266"); b.cylinder(g, 0, 0.1, 0, 0.46, 0.03, "#a9c266"); });
    this.flower = this.bake((g) => { this.petals(g, 0, 0, 0, 0.2, "#f4a6b8"); this.petals(g, 0, 0.05, 0, 0.12, "#fbd3dc"); b.sphere(g, 0, 0.1, 0, 0.055, "#f7c64f"); });
    const mat = (color: string) => new THREE.MeshLambertMaterial({ color });
    this.tea = this.part(new THREE.CylinderGeometry(0.66, 0.6, 0.03, 44), mat("#8fae45")); this.tea.position.set(AT.bowl, 0.43, 0.1);
    this.foam = this.part(new THREE.CylinderGeometry(0.66, 0.66, 0.035, 44), mat("#cfe09a")); this.foam.position.set(AT.bowl, 0.45, 0.1);
    this.served = this.part(new THREE.CylinderGeometry(0.62, 0.6, 0.03, 44), mat("#bcd383")); this.served.position.set(AT.serve, 0.2, 0.1);
    this.stream = this.part(new THREE.CylinderGeometry(0.05, 0.035, 1, 14), mat("#a9c266")); this.stream.visible = false;
    this.flame = this.part(new THREE.ConeGeometry(0.34, 0.3, 24, 1, true), new THREE.MeshBasicMaterial({ color: "#5fb4ee", transparent: true, opacity: 0.75 })); this.flame.position.set(AT.fire, 0.35, 0);
    this.flora = createRabbit(host.mobile, { look: FLORA_LOOK });
    this.keep(this.flora);
    this.flora.root.scale.setScalar(2.5);
    this.scene.add(this.flora.root);
    this.hint = MATCHA_STEPS[0].hint;
  }
  private petals(g: THREE.Object3D, x: number, y: number, z: number, r: number, color: string) {
    const { builder: b } = this.host;
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; b.sphere(g, x + Math.cos(a) * r * 0.75, y, z + Math.sin(a) * r * 0.75, r * 0.62, color, 0.32); }
    b.sphere(g, x, y + r * 0.12, z, r * 0.36, "#f7c64f", 0.6);
  }

  protected focus(id: string): Focus {
    switch (id) {
      case "sift": return { x: AT.sieve, y: 0.75, far: 6 };
      case "warm": return { x: AT.fire, y: 0.8, far: 6 };
      case "whisk": return { x: AT.bowl, y: 0.65, far: 5.2, up: 2.3 };
      case "fill": return { x: AT.serve - 0.2, y: 0.8, far: 5.8 };
      case "bloom": return { x: AT.serve, y: 0.55, far: 4.2, up: 3.2 };
      default: return { x: AT.serve - 0.5, y: 0.95, far: 6.8, up: 1.5 };
    }
  }
  protected band(id: string): [number, number] | null {
    return id === "warm" ? [0.54, 0.66] : id === "whisk" ? [...WHISK.band] : id === "fill" ? [0.66, 0.8] : id === "bloom" ? [0.42, 0.58] : null;
  }
  protected vapor(id: string) {
    if (id === "warm") return { x: AT.fire + 0.86, y: 0.95, z: 0, much: this.value };
    return id === "bloom" || id === "end" ? { x: AT.serve, y: 0.75, z: 0, much: 0.45 } : null;
  }

  protected work(id: string, dt: number, press: boolean) {
    const { input } = this;
    const [from, to] = this.band(id) ?? [0, 0];
    if (id === "sift") {
      const off = this.ring(AT.sieve, 1, 0.1, dt, 1.2, 0.5);
      if (press && this.beat > 0.4) {
        this.hits.push(off < 0.1 ? 4 : off < 0.19 ? 2 : 0);
        this.swing = 1;
        this.host.sfx(off < 0.19 ? "click" : "thud", 0.6); this.host.buzz(8);
        this.burst(AT.sieve, 0.85, 0.1, ["#8fb04a", "#a9c266"], off < 0.19 ? 12 : 3, 0.5, 0.035, 4);
      }
      this.value = this.hits.length / 5;
      if (this.hits.length >= 5 || this.beat > 10) this.score(this.hits.reduce((a, n) => a + n, 0), "Quedan grumos. Los llamaremos «textura».");
    } else if (id === "warm") {
      this.value = 0.5 - Math.cos(this.clock * 1.15) * 0.5;
      if (press && this.clock > 0.4) this.score(grade(this.value, from, to, 0.35), this.value > to ? "¡Uy, hervía! Amargará." : "Está fresquita. El polvo tirita.");
    } else if (id === "whisk") {
      // Vale cualquier vaivén: dedo, palanca, teclas o el propio botón.
      const way = Math.abs(input.drag.x) > 0.004 ? Math.sign(input.drag.x) : Math.abs(input.move.x) > 0.4 ? Math.sign(input.move.x) : press && !input.at ? -(this.side || 1) : 0;
      const turn = way !== 0 && way !== this.side;
      if (turn) { this.side = way; this.host.nature("flutter", 0.25); if (Math.random() < 0.5) this.burst(AT.bowl, 0.55, 0.1, ["#cfe09a", "#e6efc4"], 2, 0.9, 0.04); }
      this.value = whiskPace(this.value, dt, turn ? 1 : 0);
      if (this.value > from && this.value < to) this.good += dt;
      if (this.clock > WHISK.span) this.score(Math.round(clamp(this.good / (WHISK.span * 0.66), 0, 1) * 20), this.value > to ? "¡Ha salpicado hasta el techo!" : "Poca espuma. Le faltó baile.");
    } else if (id === "fill") {
      if (input.held) { this.started = true; this.value = Math.min(1, this.value + dt * 0.34); if (Math.random() < dt * 6) this.host.nature("plop", 0.2); }
      if (this.started && (!input.held || this.value >= 1)) this.score(grade(this.value, from, to), this.value > to ? "¡Se desborda! Ha bebido la mesa." : "Medio cuenco. Medio abrazo.");
    } else {
      this.value = 0.5 + Math.sin(this.clock * 2.1) * 0.5;
      if (press && this.clock > 0.4) { this.landed = this.value; this.score(grade(this.value, from, to, 0.4), pick(["La flor ha elegido otro sitio. Se respeta.", "Un poco al borde. Tiene personalidad."])); this.host.nature("plop", 0.6); }
    }
  }
  protected score(points: number, sorry: string) { super.score(points, sorry); if (points >= 18) this.joy = 1.4; else if (points < 8) this.shock = 1.1; }
  protected reset() { this.started = false; this.swing = this.side = 0; }
  protected close(total: number) { this.joy = 9; this.tell("Flora", total >= 75 ? "¡Ay! ¡Pero qué bonito! ¿Me lo puedo quedar? ¡Es broma! …¿O puedo?" : "¡Lo has hecho tú, y eso ya sabe bien! ¿Otro, para practicar?"); return matchaVerdict(total); }

  protected dress(id: string, dt: number) {
    if (this.told !== this.step && !this.over) { this.told = this.step; this.tell("Flora", pick(SAYS[id])); }
    const working = !this.over && this.rest <= 0;
    const ease = this.time < 0.1 ? 1 : Math.min(1, dt * 5);
    this.swing = Math.max(0, this.swing - dt * 5);
    this.sieve.position.set(AT.sieve + Math.sin(this.swing * 9) * 0.05, 0.9, 0.1);
    const sifted = this.step > 0 ? 1 : this.value;
    this.powder.visible = sifted > 0; this.powder.scale.setScalar(Math.max(0.01, sifted)); this.powder.position.set(AT.sieve, 0.2 + sifted * 0.09, 0.1);
    this.flame.visible = id === "warm" && !this.over; this.flame.scale.y = 0.85 + Math.sin(this.time * 18) * 0.15;
    this.kettle.position.set(AT.fire, 0.68, 0); this.kettle.rotation.z = id === "warm" && this.value > 0.75 ? Math.sin(this.time * 40) * 0.03 : 0;
    // El batidor va y viene de verdad con la mano.
    const whisking = id === "whisk" && !this.over;
    const reach = whisking ? this.side * 0.34 : 0;
    this.whisk.position.lerp(whisking ? new THREE.Vector3(AT.bowl + reach, 0.42, 0.1 + Math.sin(this.time * 9) * 0.05 * this.value) : new THREE.Vector3(AT.bowl + 1.45, 0.02, -0.35), whisking ? Math.min(1, dt * 22) : ease);
    this.whisk.rotation.z += ((whisking ? -reach * 0.6 : 0) - this.whisk.rotation.z) * Math.min(1, dt * 14);
    this.tea.visible = this.step >= 2 && this.step < 3;
    const froth = whisking ? clamp(this.good / (WHISK.span * 0.66), 0, 1) : 1;
    this.foam.visible = this.tea.visible && froth > 0.03; this.foam.scale.set(froth, 1, froth);
    const filling = id === "fill" && !this.over;
    this.pitcher.visible = filling;
    const pour = filling && this.input.held && working;
    this.pitcher.position.set(AT.serve - 1, 1.75, 0.1); this.pitcher.rotation.z += ((pour ? -0.95 : -0.35) - this.pitcher.rotation.z) * Math.min(1, dt * 9);
    const level = this.step > 3 || this.over ? 0.74 : filling ? this.value : 0;
    this.served.visible = level > 0.02; this.served.scale.set(0.62 + level * 0.36, 1, 0.62 + level * 0.36); this.served.position.y = 0.16 + level * 0.42;
    this.stream.visible = pour; this.stream.position.set(AT.serve - 0.42, 1.0 + level * 0.2, 0.1); this.stream.scale.y = 1.35 - level * 0.4;
    // La flor cuelga y se mece hasta que cae.
    const crowned = id === "bloom" || this.over;
    this.flower.visible = crowned;
    const x = AT.serve + ((this.landed ?? this.value) - 0.5) * 1.5;
    this.flower.position.x = x; this.flower.position.z = 0.1;
    this.flower.position.y += ((this.landed === null ? 1.25 : Math.abs(x - AT.serve) < 0.62 ? 0.52 : 0.1) - this.flower.position.y) * Math.min(1, dt * 9);
    this.flower.rotation.y += dt * (this.landed === null ? 1.2 : 0.15);
    // Flora acompaña detrás de la barra y reacciona a cada paso.
    const spot = this.focus(this.over ? "end" : id).x + (this.over ? -1.3 : id === "fill" || id === "bloom" ? -1.7 : 1.75);
    const { root } = this.flora;
    const gap = spot - root.position.x;
    if (this.time < 0.1) root.position.x = spot; else root.position.x += clamp(gap, -dt * 3.4, dt * 3.4);
    root.position.set(root.position.x, -0.72, -1.55);
    root.rotation.y = Math.abs(gap) > 0.2 ? Math.sign(gap) * 1.2 : -Math.sign(root.position.x - this.focus(id).x) * 0.35;
    this.joy = Math.max(0, this.joy - dt); this.shock = Math.max(0, this.shock - dt);
    this.energy *= Math.exp(-13 * dt);
    animateRabbit(this.flora, "walk", false, Math.abs(gap) > 0.2 ? 1.6 : 0, this.time, dt, this.joy > 0 ? "cheer" : this.energy > 0.05 ? "talk" : undefined, this.energy);
    if (this.shock > 0) { this.flora.eyes.scale.y = 1.35; this.flora.body.position.y += Math.sin(Math.min(1, this.shock) * Math.PI) * 0.05; this.flora.ears.rotation.x -= 0.25; }
  }
}

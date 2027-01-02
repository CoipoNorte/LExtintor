import * as THREE from "three";
import { BOTTLE_TOP } from "../rules/skills";
import { audio } from "../audio/audio";
import { buzz } from "../input/pad";
import { WATCHERS, trialLevel, trialPlan, trialSpec, trialWing, type TrialSpec } from "../sites/trialRoom";
import { rand } from "./constants";
import { System } from "./system";

/** Lo que se oye al otro lado del vidrio. */
const MUTTER = ["Anoto: «corre».", "Interesante. No lloró.", "¿Eso estaba en el protocolo?", "Yo aposté por el sillón.", "¿Nos ve? No nos ve. …¿Nos ve?", "Súbele. No, bájale. Súbele.", "Se acabó el café. Eso sí es grave.", "Dice «casi ignífugo». Casi."] as const;
const WON = ["Prueba superada. Los datos dicen que usted es… molesto. Para el fuego, digo.", "Se rompió el termómetro. Le vamos a creer.", "Bien. Muy bien. Apaguen la cámara, que me emocioné."] as const;
type Phase = "brief" | "beep" | "run" | "over";
/** Sala de pruebas del Laboratorio: suena «pi, pi, pi» y no se para hasta que no quede ninguno. */
export class Trial extends System {
  private spec: TrialSpec | null = null;
  private phase: Phase = "brief";
  private left = 0;
  private time = 0;
  private beeps = 0;
  private wait = 0;
  private chatter = 5;
  private glass: THREE.Mesh[] = [];
  /** Mientras dura no entran encargos, regalos ni descuidos. */
  get active() { return !!this.spec && this.phase !== "over"; }
  get tracker(): string | null { return this.spec && this.phase === "run" ? `Prueba ${this.spec.level}: quedan ${this.left + this.g.fires.length}. Aguantas menos de ${this.g.upgrades.skills.limit} a la vez.` : null; }

  enter() {
    const { g } = this;
    g.talk.closeScenarioDialogue();
    if (g.scenarioWaveActive || g.fires.length) { g.callbacks.onToast("Primero hay que terminar con los focos de aquí.", "fire"); return; }
    g.trips.travel("site", null, false, trialWing(g.upgrades.skills.level("ABC") + 1));
  }
  /** Al montar la sala: vidrio, bata y silencio incómodo. */
  build() {
    this.clear();
    const { g } = this, level = trialLevel(g.level.wing);
    if (!level || g.demo) return;
    this.spec = trialSpec(level);
    const { glass } = trialPlan(this.spec), pane = new THREE.Mesh(new THREE.BoxGeometry(this.spec.w - 0.3, 1.15, 0.05), new THREE.MeshLambertMaterial({ color: "#a9cfe0", transparent: true, opacity: 0.36, depthWrite: false }));
    pane.position.set(0, 1.38, glass);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(this.spec.w - 0.2, 0.08, 0.14), new THREE.MeshLambertMaterial({ color: "#3f4652" }));
    rail.position.set(0, 1.98, glass);
    this.glass = [pane, rail];
    for (const mesh of this.glass) { mesh.userData.dynamic = true; g.levelGroup.add(mesh); }
    this.phase = "brief"; this.time = 0;
  }
  private begin() {
    const { g } = this;
    this.phase = "beep"; this.time = 0; this.beeps = 0; this.left = this.spec!.fires; this.wait = 0;
    g.holster.setExtinguisher("ABC");
    g.talk.closeScenarioDialogue();
    g.report.emitHud();
  }
  choose(id: string) {
    const { g } = this;
    if (id === "trial:go") { this.begin(); return; }
    g.talk.closeScenarioDialogue();
    if (id === "trial:out") g.trips.travel("site");
    if (id === "trial:next") this.enter();
  }
  private say(text: string, options: Array<{ id: string; label: string }>) {
    this.g.talk.openScenarioDialogue(null, WATCHERS[0].name, text, options);
    this.g.talk.scenarioDialogue!.role = "Por el parlante";
    this.g.report.emitHud();
  }
  /** Verdadero mientras la sala manda: nada más de la zona se mueve. */
  update(dt: number): boolean {
    const { g, spec } = this;
    if (!spec) return false;
    this.time += dt;
    if ((this.chatter -= dt) <= 0 && this.phase === "run") {
      this.chatter = rand(6, 11);
      const crowd = g.npcs.filter((n) => WATCHERS.some((w) => w.name === n.name)), who = crowd[Math.floor(Math.random() * crowd.length)];
      if (who) g.people.murmur(who, MUTTER[Math.floor(Math.random() * MUTTER.length)], true);
    }
    if (this.phase === "brief") {
      if (this.time > 0.9 && !g.veil.busy && !g.talk.inDialogue) this.say(spec.level === 1 ? "Buenas. Esta es una casa normal. El espejo es un espejo. Cuando suene «pi, pi, pi», apague lo que se prenda. Todo. Gracias por su colaboración voluntaria." : `Prueba ${spec.level}. La casa creció. El presupuesto también. ¿Lista su firma? ¿No? Da igual.`, [{ id: "trial:go", label: "¡Que suene!" }, { id: "trial:out", label: "Mejor me voy" }]);
      return true;
    }
    if (this.phase === "beep") {
      if (this.beeps < 3 && this.time > 0.3 + this.beeps * 0.62) {
        this.beeps++;
        audio.pianoNote(96, 0.8, 0.16);
        g.marks.emitPopup("¡PI!", g.player.x, 1.9, g.player.z, undefined, "danger");
        buzz(12);
      }
      if (this.time > 2.4) { this.phase = "run"; for (let i = 0; i < spec.start; i++) this.light(); this.wait = spec.every; g.report.emitHud(); }
      return true;
    }
    if (this.phase === "over") return true;
    if (g.fires.length >= g.upgrades.skills.limit) { this.lose(); return true; }
    if (this.left > 0 && ((this.wait -= dt) <= 0 || !g.fires.length)) { this.light(); this.wait = spec.every; }
    if (!this.left && !g.fires.length) this.win();
    return true;
  }
  private light() {
    const { g } = this, busy = new Set(g.fires.map((f) => f.id)), free = g.level.spawns.filter((s) => !busy.has(s.furnitureId)), away = free.filter((s) => Math.hypot(s.x - g.player.x, s.z - g.player.z) > 2.4), pool = away.length ? away : free;
    if (!pool.length || !this.left) return;
    this.left--;
    g.scenarioIntensity = 1 + this.spec!.level * 0.2;
    g.firefight.addFire(pool[Math.floor(Math.random() * pool.length)], -0.6);
    audio.sfx("spread", 0.5);
  }
  private win() {
    const { g } = this, { skills } = g.upgrades, level = this.spec!.level;
    this.phase = "over";
    if (skills.level("ABC") < level) skills.raise("ABC");
    g.triumph.win({ title: `Extintor ABC, nivel ${level}`, who: WATCHERS[0].name, say: WON[level % WON.length], coins: 6 + level * 2 });
    g.coins.add(6 + level * 2);
    this.after(3.4, () => this.say(level >= BOTTLE_TOP ? "No quedan pruebas. Tampoco casa. Puede retirarse." : "¿Otra? La siguiente es más grande. Solo si cumplió sus misiones, claro.", [...(level < BOTTLE_TOP && g.upgrades.ready ? [{ id: "trial:next", label: `A la prueba ${level + 1}` }] : []), { id: "trial:out", label: "Salir" }]));
  }
  private lose() {
    const { g } = this;
    this.phase = "over";
    g.controls.resetInput();
    audio.sfx("gameover", 0.6);
    g.shake = Math.max(g.shake, 0.6);
    for (const fire of g.fires) g.waves.spawnScenarioHelper(fire);
    this.after(2.6, () => this.say(`Demasiado calor: ${g.upgrades.skills.limit} focos a la vez. Los rociadores hicieron el resto. Entrene la resistencia y vuelva; la casa no se va a ninguna parte.`, [{ id: "trial:next", label: "Otra vez" }, { id: "trial:out", label: "Salir" }]));
  }
  private after(seconds: number, run: () => void) { const { spec } = this; window.setTimeout(() => { if (this.spec === spec && !this.g.disposed) run(); }, seconds * 1000); }
  clear() {
    for (const mesh of this.glass) { mesh.removeFromParent(); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); }
    this.glass = []; this.spec = null; this.left = 0;
  }
}

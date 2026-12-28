import * as THREE from "three";

/**
 * La guía sutil. No manda: invita. Cuatro temas con su insignia, que asoma sobre
 * lo que se puede hacer al acercarse; y, tras un rato sin plan, una sola idea a
 * la vez, del tema que menos se ha tocado. Si no interesa, espera cada vez más.
 */
export type Theme = "ambiente" | "prevencion" | "juego" | "gente";
export const THEMES: Record<Theme, { name: string; color: string }> = {
  ambiente: { name: "Cuidar el ambiente", color: "#5f9a4a" }, prevencion: { name: "Prevenir", color: "#e8803a" },
  juego: { name: "Minijuego", color: "#8a5fc9" }, gente: { name: "Conversar", color: "#3f8fb8" },
};
export interface Invite { id: string; theme: Theme; /** En infinitivo y minúscula: «regar el brote». */ what: string; x: number; z: number; /** Ya trae su propia señal en el mapa. */ signed?: boolean }
export const NUDGE_KEY = "raton-bombero:guia:v1";
export const NUDGE = { quiet: 20, lasts: 32, rest: 45, most: 4, far: 26, near: 1.5, see: 8.5, badges: 5 } as const;
const LINES: Record<Theme, readonly string[]> = {
  ambiente: ["¿Y si le damos una mano a la tierra? Se puede {x}.", "Aquí cerca se puede {x}. El lugar lo agradece.", "Mira por ahí: falta {x}."],
  prevencion: ["Antes de que haya humo: conviene {x}.", "Eso no me gusta nada. ¿Y si vamos a {x}?", "Un minuto ahora ahorra un incendio después: {x}."],
  juego: ["¿Un descanso? Aquí cerca se puede {x}.", "Me pican las patas por {x}.", "Dicen que nadie supera la marca. Prueba a {x}."],
  gente: ["Alguien tiene algo que contar: {x}.", "¿Y si vas a {x}?", "Por aquí conocen el barrio. Puedes {x}."],
};

/** Del tema menos hecho, lo más cercano que no se haya propuesto hace poco. */
export function pickInvite(list: readonly Invite[], at: { x: number; z: number }, done: Readonly<Record<Theme, number>>, recent: readonly string[] = []): Invite | null {
  let best: Invite | null = null, score = Infinity;
  for (const i of list) {
    const d = Math.hypot(i.x - at.x, i.z - at.z);
    if (d > NUDGE.far || d < NUDGE.near || recent.includes(i.id)) continue;
    // Los minijuegos sobran en el mapa: solo se sugieren cuando el resto ya tuvo su turno.
    const s = (done[i.theme] + (i.theme === "juego" ? 1 : 0)) * 100 + d;
    if (s < score) { score = s; best = i; }
  }
  return best;
}
/** A qué tema pertenece lo que se acaba de hacer, por el identificador de la acción. */
export const themeOf = (id: string): Theme | null => /^(care-|flora-|fauna|trek-(garden|dig|gather)|agua-basura)/.test(id) ? "ambiente" : /^(risk-|cut|spill|trek-embers|drills|brigada)/.test(id) ? "prevencion" : /^(play-|agua-)/.test(id) ? "juego" : /^(talk|npc)/.test(id) ? "gente" : null;

/** Insignia redonda: se reconoce por la forma y no solo por el color. */
function badge(theme: Theme): THREE.Texture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d");
  if (!c) return null;
  canvas.width = canvas.height = 96;
  c.translate(48, 48);
  c.fillStyle = "rgba(60,40,24,.22)"; c.beginPath(); c.arc(0, 4, 40, 0, 7); c.fill();
  c.fillStyle = THEMES[theme].color; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill();
  c.fillStyle = "#fff9ec"; c.beginPath(); c.arc(0, 0, 33, 0, 7); c.fill();
  c.fillStyle = c.strokeStyle = THEMES[theme].color; c.lineWidth = 4; c.lineCap = c.lineJoin = "round"; c.beginPath();
  if (theme === "ambiente") { c.moveTo(-15, 17); c.bezierCurveTo(-24, -10, 0, -22, 20, -20); c.bezierCurveTo(22, 2, 10, 24, -15, 17); c.fill(); c.strokeStyle = "#fff9ec"; c.lineWidth = 3; c.beginPath(); c.moveTo(-20, 22); c.quadraticCurveTo(-4, 6, 11, -11); c.stroke(); }
  else if (theme === "prevencion") { c.moveTo(0, -22); c.quadraticCurveTo(10, -14, 19, -14); c.quadraticCurveTo(20, 12, 0, 23); c.quadraticCurveTo(-20, 12, -19, -14); c.quadraticCurveTo(-10, -14, 0, -22); c.fill(); c.strokeStyle = "#fff9ec"; c.lineWidth = 5; c.beginPath(); c.moveTo(-8, 1); c.lineTo(-2, 8); c.lineTo(9, -6); c.stroke(); }
  else if (theme === "juego") { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 10 : 23; c.lineTo(Math.cos(a) * r, Math.sin(a) * r + 1); } c.closePath(); c.fill(); c.stroke(); }
  else { c.ellipse(0, -3, 21, 16, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-10, 8); c.lineTo(-14, 22); c.lineTo(2, 11); c.fill(); c.fillStyle = "#fff9ec"; for (const x of [-9, 0, 9]) { c.beginPath(); c.arc(x, -3, 2.8, 0, 7); c.fill(); } }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export interface NudgeHost {
  player: { x: number; z: number }; world: THREE.Object3D;
  invites: () => readonly Invite[];
  /** Nada entre manos: ni focos, ni charla, ni encargo. */
  free: () => boolean;
  say: (text: string, invite: Invite) => void;
  glow: (x: number, z: number, size: number, alpha: number) => void;
  random?: () => number;
}
export class Nudge {
  /** La idea del momento. */
  idea: Invite | null = null;
  on = true;
  private list: readonly Invite[] = [];
  private look = 0;
  private quiet = 0;
  private left = 0;
  private ignored = 0;
  private recent: string[] = [];
  private done: Record<Theme, number> = { ambiente: 0, prevencion: 0, juego: 0, gente: 0 };
  private group = new THREE.Group();
  private art = new Map<Theme, THREE.SpriteMaterial>();
  private pool: Array<{ sprite: THREE.Sprite; invite: Invite | null; size: number }> = [];

  constructor(private host: NudgeHost) {
    try { const raw = JSON.parse(localStorage.getItem(NUDGE_KEY) ?? "{}") as Partial<Record<Theme, unknown>>; for (const k of Object.keys(THEMES) as Theme[]) if (typeof raw[k] === "number" && Number.isFinite(raw[k])) this.done[k] = Math.max(0, Math.floor(raw[k] as number)); } catch { /* sin almacenamiento */ }
    for (const theme of Object.keys(THEMES) as Theme[]) this.art.set(theme, new THREE.SpriteMaterial({ map: badge(theme), transparent: true, depthWrite: false }));
    this.group.userData.dynamic = true;
    for (let i = 0; i < NUDGE.badges; i++) { const sprite = new THREE.Sprite(this.art.get("juego")); sprite.visible = false; sprite.userData.dynamic = true; this.group.add(sprite); this.pool.push({ sprite, invite: null, size: 0 }); }
    host.world.add(this.group);
  }
  get line(): string | null { return this.idea ? `¿Y si…? ${this.idea.what[0].toUpperCase()}${this.idea.what.slice(1)}` : null; }
  /** Se hizo algo: cuenta para su tema y la guía se calla un rato. */
  did(id: string) {
    const theme = themeOf(id);
    this.quiet = 0;
    if (!theme) return;
    // Se cuenta lo relativo: nunca un tema queda tan atrás que ya no salga.
    this.done[theme]++;
    const low = Math.min(...Object.values(this.done)); if (low > 0) for (const k of Object.keys(this.done) as Theme[]) this.done[k] -= low;
    if (this.idea?.theme === theme) { this.idea = null; this.ignored = 0; }
    this.look = 0;
    try { localStorage.setItem(NUDGE_KEY, JSON.stringify(this.done)); } catch { /* sin almacenamiento */ }
  }
  update(dt: number) {
    const { host } = this, free = this.on && host.free();
    if ((this.look -= dt) <= 0) { this.look = 0.5; this.list = free ? host.invites() : []; this.assign(); }
    if (!free) { this.idea = null; this.quiet = Math.min(this.quiet, NUDGE.quiet * 0.5); return; }
    if (this.idea) {
      const { idea } = this, gone = !this.list.some((i) => i.id === idea.id);
      if (Math.hypot(idea.x - host.player.x, idea.z - host.player.z) < NUDGE.near) { this.idea = null; this.ignored = 0; this.quiet = 0; }
      else if (gone || (this.left -= dt) <= 0) { this.idea = null; if (!gone) this.ignored = Math.min(NUDGE.most, this.ignored + 1); this.quiet = -NUDGE.rest * this.ignored; }
      return;
    }
    if ((this.quiet += dt) < NUDGE.quiet) return;
    this.quiet = NUDGE.quiet - 4;
    const next = pickInvite(this.list, host.player, this.done, this.recent);
    if (!next) { this.recent.shift(); return; }
    this.idea = next; this.left = NUDGE.lasts; this.quiet = 0;
    this.recent = [...this.recent, next.id].slice(-5);
    const lines = LINES[next.theme];
    host.say(lines[Math.floor((host.random ?? Math.random)() * lines.length) % lines.length].replace("{x}", next.what), next);
    this.assign();
  }
  /** Las insignias van a lo más cercano; la idea en curso siempre tiene la suya. */
  private assign() {
    const { x, z } = this.host.player, far = (i: Invite) => Math.hypot(i.x - x, i.z - z);
    const near = this.list.filter((i) => i !== this.idea && !i.signed && far(i) < NUDGE.see).sort((a, b) => far(a) - far(b)), show = [...(this.idea ? [this.idea] : []), ...near].slice(0, this.pool.length);
    const free = this.pool.filter((p) => !p.invite || !show.some((i) => i.id === p.invite!.id));
    for (const p of free) p.invite = null;
    for (const i of show) if (!this.pool.some((p) => p.invite?.id === i.id)) { const p = free.shift(); if (!p) break; p.invite = i; p.size = 0; p.sprite.material = this.art.get(i.theme)!; }
  }
  draw(t: number, dt: number) {
    const { x, z } = this.host.player;
    for (const p of this.pool) {
      const { invite: i, sprite } = p, d = i ? Math.hypot(i.x - x, i.z - z) : 99, idea = !!i && i.id === this.idea?.id;
      // De muy cerca manda el botón: la insignia se retira.
      const goal = !i || d < 1.1 ? 0 : idea ? 0.62 : 0.4 * Math.min(1, (NUDGE.see - d) / 2.5 + 0.25);
      p.size += (goal - p.size) * Math.min(1, dt * 7);
      sprite.visible = p.size > 0.02;
      if (!sprite.visible || !i) continue;
      const beat = idea ? 1 + Math.max(0, Math.sin(t * 3.2)) ** 3 * 0.18 : 1;
      sprite.scale.setScalar(p.size * beat);
      sprite.position.set(i.x, (idea ? 2.05 : 1.75) + Math.sin(t * 2.2 + i.x) * 0.06, i.z);
      if (idea) this.host.glow(i.x, i.z, 1.5, 0.2 + Math.sin(t * 3.2) * 0.07);
    }
  }
  dispose() { this.group.removeFromParent(); for (const m of this.art.values()) { m.map?.dispose(); m.dispose(); } }
}

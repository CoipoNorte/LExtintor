import * as THREE from "three";

/**
 * La superficie de una bebida como lienzo: se vierte crema, se arrastra con la
 * aguja, se espolvorea y se dejan flores. Con el espejo o la mandala, cada
 * trazo se repite alrededor del centro. No hay dibujo malo ni plantilla.
 */
const SIZE = 512, MID = SIZE / 2;
export type Brush = "cream" | "needle" | "dust" | "thread" | "petal" | "leaf" | "puff" | "heart";
export interface ArtTool { id: string; label: string; brush: Brush; colors: readonly string[]; size: number; /** Cómo se cuenta después: «con …». */ told: string }
export const FOLDS = [{ id: "free", label: "Libre", n: 1 }, { id: "mirror", label: "Espejo", n: 2 }, { id: "mandala", label: "Mandala", n: 6 }] as const;

export class CupArt {
  readonly mesh: THREE.Mesh;
  readonly texture: THREE.Texture;
  /** Trazos hechos y con qué. */
  strokes = 0;
  readonly used = new Set<string>();
  fold = 0;
  private g: CanvasRenderingContext2D | null = null;
  private last: { x: number; y: number } | null = null;
  private still = 0;

  constructor(readonly radius: number, private tones: { base: string; edge: string; glow: string }) {
    const canvas = typeof document === "undefined" ? null : document.createElement("canvas");
    if (canvas) { canvas.width = canvas.height = SIZE; this.g = canvas.getContext("2d"); }
    this.texture = canvas ? new THREE.CanvasTexture(canvas) : new THREE.Texture();
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 56), new THREE.MeshBasicMaterial({ map: this.texture }));
    this.mesh.rotation.x = -Math.PI / 2;
    this.clear();
  }
  clear() {
    this.strokes = 0; this.used.clear(); this.last = null;
    const { g, tones } = this;
    if (!g) return;
    const wash = g.createRadialGradient(MID, MID, 30, MID, MID, MID);
    wash.addColorStop(0, tones.glow); wash.addColorStop(0.72, tones.base); wash.addColorStop(1, tones.edge);
    g.globalAlpha = 1; g.fillStyle = wash; g.fillRect(0, 0, SIZE, SIZE);
    // Crema fina: motas claras que dan vida al borde.
    for (let i = 0; i < 240; i++) { const a = i * 2.4, r = MID * (0.55 + 0.42 * ((i * 37) % 100) / 100); g.globalAlpha = 0.12; g.fillStyle = i % 2 ? tones.glow : tones.edge; g.beginPath(); g.arc(MID + Math.cos(a) * r, MID + Math.sin(a) * r, 1 + (i % 4), 0, 7); g.fill(); }
    g.globalAlpha = 1;
    this.texture.needsUpdate = true;
  }
  /** Levanta la mano: el próximo trazo empieza limpio. */
  lift() { this.last = null; this.still = 0; }
  /** Pinta en (x, y), de -1 a 1 desde el centro. Fuera de la taza no pasa nada. */
  paint(tool: ArtTool, x: number, y: number, dt: number): boolean {
    if (Math.hypot(x, y) > 0.97) { this.lift(); return false; }
    const at = { x: MID + x * MID, y: MID + y * MID }, from = this.last ?? at;
    const gap = Math.hypot(at.x - from.x, at.y - from.y);
    const spaced = tool.brush === "petal" || tool.brush === "leaf" || tool.brush === "puff" || tool.brush === "heart";
    if (this.last && spaced && gap < tool.size * 2.1) return false;
    if (!this.last) this.strokes++;
    this.used.add(tool.id);
    this.still = gap < 2 ? Math.min(1, this.still + dt * 0.9) : Math.max(0, this.still - dt * 3);
    const { g } = this;
    if (g) {
      const n = FOLDS[this.fold].n;
      g.save(); g.beginPath(); g.arc(MID, MID, MID * 0.985, 0, 7); g.clip();
      for (let i = 0; i < n; i++) {
        const turn = (p: { x: number; y: number }) => {
          if (n === 1) return p;
          if (n === 2) return i ? { x: SIZE - p.x, y: p.y } : p;
          const a = i * Math.PI * 2 / n, u = p.x - MID, v = p.y - MID;
          return { x: MID + u * Math.cos(a) - v * Math.sin(a), y: MID + u * Math.sin(a) + v * Math.cos(a) };
        };
        this.mark(g, tool, turn(from), turn(at), dt, i * Math.PI * 2 / n);
      }
      g.restore(); g.globalAlpha = 1;
      this.texture.needsUpdate = true;
    }
    this.last = at;
    return true;
  }
  private mark(g: CanvasRenderingContext2D, tool: ArtTool, from: { x: number; y: number }, to: { x: number; y: number }, dt: number, turned: number) {
    const { size, colors } = tool, gap = Math.hypot(to.x - from.x, to.y - from.y);
    const along = Math.atan2(to.y - MID, to.x - MID);
    const steps = Math.max(1, Math.ceil(gap / 5));
    switch (tool.brush) {
      case "cream": {
        // Quieta, la mancha crece; al moverse, deja una cinta con su borde tostado.
        const r = size * (1 + this.still * 1.5);
        g.lineCap = "round";
        g.globalAlpha = 0.4; g.strokeStyle = this.tones.base; g.lineWidth = r * 2 + 7; this.line(g, from, to);
        g.globalAlpha = 1; g.strokeStyle = colors[0]; g.lineWidth = r * 2; this.line(g, from, to);
        break;
      }
      case "needle":
        // La aguja no añade nada: arrastra lo que hay.
        for (let i = 0; i < steps && gap > 0; i++) {
          const a = { x: from.x + (to.x - from.x) * i / steps, y: from.y + (to.y - from.y) * i / steps }, b = { x: from.x + (to.x - from.x) * (i + 1) / steps, y: from.y + (to.y - from.y) * (i + 1) / steps };
          g.save(); g.beginPath(); g.arc(b.x, b.y, size, 0, 7); g.clip(); g.globalAlpha = 0.86;
          g.drawImage(g.canvas, a.x - size, a.y - size, size * 2, size * 2, b.x - size, b.y - size, size * 2, size * 2); g.restore();
        }
        break;
      case "dust":
        for (let i = 0; i < 90 * dt + 1; i++) { const a = Math.random() * 7, r = Math.sqrt(-Math.log(1 - Math.random() * 0.98)) * size; g.globalAlpha = 0.55; g.fillStyle = colors[i % colors.length]; g.beginPath(); g.arc(to.x + Math.cos(a) * r, to.y + Math.sin(a) * r, 0.9 + Math.random() * 1.5, 0, 7); g.fill(); }
        break;
      case "thread": g.lineCap = "round"; g.globalAlpha = 0.95; g.strokeStyle = colors[0]; g.lineWidth = size; this.line(g, from, to); g.globalAlpha = 0.6; g.strokeStyle = colors[1] ?? "#ffffff"; g.lineWidth = size * 0.28; this.line(g, from, to); break;
      case "petal":
        for (let i = 0; i < 5; i++) { const a = along + i * 1.2566; this.oval(g, to.x + Math.cos(a) * size * 0.62, to.y + Math.sin(a) * size * 0.62, size * 0.52, size * 0.38, a, colors[(this.strokes) % (colors.length - 1)]); }
        this.oval(g, to.x, to.y, size * 0.26, size * 0.26, 0, colors[colors.length - 1]);
        break;
      case "leaf": {
        const a = along + 0.5; this.oval(g, to.x, to.y, size, size * 0.42, a, colors[0]);
        g.strokeStyle = colors[1]; g.lineWidth = 2; g.globalAlpha = 0.9; this.line(g, { x: to.x - Math.cos(a) * size, y: to.y - Math.sin(a) * size }, { x: to.x + Math.cos(a) * size * 0.8, y: to.y + Math.sin(a) * size * 0.8 });
        break;
      }
      case "puff": this.oval(g, to.x + 2, to.y + 4, size, size * 0.92, along, "#00000033"); this.oval(g, to.x, to.y, size, size * 0.92, along, colors[this.strokes % colors.length]); this.oval(g, to.x - size * 0.25, to.y - size * 0.3, size * 0.4, size * 0.25, along, "#ffffffaa"); break;
      case "heart": {
        g.save(); g.translate(to.x, to.y); g.rotate(FOLDS[this.fold].n > 2 ? turned : 0); g.scale(size, size); g.fillStyle = colors[0]; g.globalAlpha = 1;
        g.beginPath(); g.moveTo(0, 1); g.bezierCurveTo(-1.7, -0.1, -0.9, -1.3, 0, -0.45); g.bezierCurveTo(0.9, -1.3, 1.7, -0.1, 0, 1); g.fill(); g.restore();
      }
    }
  }
  private line(g: CanvasRenderingContext2D, a: { x: number; y: number }, b: { x: number; y: number }) { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x + 0.01, b.y); g.stroke(); }
  private oval(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a: number, color: string) { g.globalAlpha = 1; g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.texture.dispose(); }
}
/** Un nombre para la obra, según con qué se hizo. */
export function titleOf(used: ReadonlySet<string>, fold: number, seed: number): string {
  const first = fold === 2 ? ["Mandala", "Rosetón", "Rueda"] : fold === 1 ? ["Alas", "Reflejo", "Mariposa"] : ["Paseo", "Nube", "Orilla"];
  const second = used.has("flores") ? ["de primavera", "del jardín", "en flor"] : used.has("miel") ? ["de miel", "del colmenar"] : used.has("polvo") || used.has("canela") ? ["de otoño", "con canela", "de tierra tibia"] : used.size ? ["en calma", "de luna", "de la mañana"] : ["en silencio", "sin adornos"];
  return `${first[seed % first.length]} ${second[(seed * 7 + 1) % second.length]}`;
}

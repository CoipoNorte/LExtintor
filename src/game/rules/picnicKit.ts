/** El pícnic que se arma en cualquier parte: tres piezas sueltas en cada mapa y un botón en la mochila. */
export type KitPiece = "manta" | "canasta" | "termo";
export const KIT: Readonly<Record<KitPiece, { name: string; found: string }>> = {
  manta: { name: "Manta a cuadros", found: "Una manta a cuadros. Sin dueño y sin hormigas." },
  canasta: { name: "Canasta con comida", found: "Una canasta con sándwiches y fruta. Todavía tibia." },
  termo: { name: "Termo de té", found: "Un termo lleno. Suena a buena tarde." },
};
export const PIECES = Object.keys(KIT) as KitPiece[];
const KEY = "patitas-picnic:v1";

export class PicnicKit {
  readonly held = new Set<KitPiece>();
  constructor() {
    try { const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown; if (Array.isArray(raw)) for (const id of PIECES) if (raw.includes(id)) this.held.add(id); } catch { /* sin guardado o dañado: canasta vacía */ }
  }
  private store() { try { localStorage.setItem(KEY, JSON.stringify([...this.held])); } catch { /* En memoria. */ } }
  get ready() { return this.held.size === PIECES.length; }
  get missing() { return PIECES.filter((id) => !this.held.has(id)); }
  take(id: KitPiece) { this.held.add(id); this.store(); }
  /** Pruebas: solo las primeras `n` piezas. */
  rig(n: number) { this.held.clear(); for (const id of PIECES.slice(0, n)) this.held.add(id); this.store(); }
  /** Se armó: las piezas quedan en el pasto. */
  spend(): boolean { if (!this.ready) return false; this.held.clear(); this.store(); return true; }
}

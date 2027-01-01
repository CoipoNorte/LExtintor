/** Actos de la Aventura: su tarjeta sale una sola vez, al empezar cada uno. */
export interface Act { id: "recluta" | "bosque"; number: string; title: string; line: string }
export const ACTS: Record<Act["id"], Act> = {
  recluta: { id: "recluta", number: "Acto 1", title: "Recluta de la 19", line: "Casco prestado, ganas propias." },
  bosque: { id: "bosque", number: "Acto 2", title: "El bosque enseña", line: "Camina despacio: aquí todo habla." },
};
const KEY = "patitas-actos:v1";
let seen: Set<string> | null = null;
const load = () => {
  if (seen) return seen;
  try { const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null"); seen = new Set((saved as { vistos?: string[] } | null)?.vistos ?? []); } catch { seen = new Set(); }
  return seen;
};
/** La tarjeta del acto, o nada si ya se vio. */
export function takeAct(id: Act["id"]): Act | null {
  const known = load();
  if (known.has(id)) return null;
  known.add(id);
  try { localStorage.setItem(KEY, JSON.stringify({ vistos: [...known] })); } catch { /* sin guardado, basta con la memoria */ }
  return ACTS[id];
}
/** Pruebas: las tarjetas vuelven a salir. */
export function forgetActs() { seen = new Set(); try { localStorage.removeItem(KEY); } catch { /* sin almacenamiento */ } }

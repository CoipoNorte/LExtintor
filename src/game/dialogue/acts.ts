import { actsSave, storeActs } from "../save/actsSave";

/** Actos de la Aventura: su tarjeta sale una sola vez, al empezar cada uno. */
export interface Act { id: "recluta" | "bosque"; number: string; title: string; line: string }
export const ACTS: Record<Act["id"], Act> = {
  recluta: { id: "recluta", number: "Acto 1", title: "Recluta de la 19", line: "Casco prestado, ganas propias." },
  bosque: { id: "bosque", number: "Acto 2", title: "El bosque enseña", line: "Camina despacio: aquí todo habla." },
};
/** La tarjeta del acto, o nada si ya se vio. */
export function takeAct(id: Act["id"]): Act | null {
  const { vistos } = actsSave();
  if (vistos.includes(id)) return null;
  vistos.push(id);
  storeActs();
  return ACTS[id];
}
/** Las tarjetas vuelven a salir. */
export function forgetActs() { actsSave().vistos = []; storeActs(); }

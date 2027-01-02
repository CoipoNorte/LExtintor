import { actsSave, storeActs } from "../save/actsSave";

/** Actos de la Aventura: su tarjeta sale una sola vez, al empezar cada uno. */
export interface Act { id: "recluta" | "bosque" | "letras" | "voluntad" | "cenizas" | "raices"; number: string; title: string; line: string; /** Al cerrarlo. */ over: string }
export const ACTS: Record<Act["id"], Act> = {
  recluta: { id: "recluta", number: "Acto 1", title: "Recluta de la 19", line: "Casco prestado, ganas propias.", over: "El Metro volvió a andar. Próxima parada: el bosque." },
  bosque: { id: "bosque", number: "Acto 2", title: "El bosque enseña", line: "Camina despacio: aquí todo habla.", over: "El bosque ya te conoce. En la 19 te están esperando." },
  letras: { id: "letras", number: "Acto 3", title: "Dos incendios distintos", line: "Uno huele a gasolina. El otro no avisa.", over: "Dos letras más en el casco. El Centro, mientras tanto, se está calentando." },
  voluntad: { id: "voluntad", number: "Acto 4", title: "Fuerza y voluntad", line: "El cuerpo llega primero. La voluntad se queda.", over: "El Metro tiene una parada más. Casi nadie baja ahí." },
  cenizas: { id: "cenizas", number: "Acto 5", title: "Zonas de sacrificio", line: "Donde no crece nada, alguien insiste.", over: "Nadie vuelve a llamarlas así. El bus azul sale hacia el bosque más viejo." },
  raices: { id: "raices", number: "Acto 6", title: "Lo que queda y lo que se pierde", line: "Un bosque de pie. Otro, bajo el agua.", over: "Ya no llegas solo a ninguna parte. El río sigue bajando, y hay que seguirlo." },
};
/** Los actos, en orden. */
export const ACT_LIST = Object.values(ACTS);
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

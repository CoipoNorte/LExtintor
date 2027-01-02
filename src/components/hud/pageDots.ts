/** Puntos que caben a la vista en una charla. */
export const DOTS = 5;
/**
 * Los puntos de la charla: nunca más de cinco. Mientras queden más páginas que
 * puntos, hacen una onda; después, parpadea el de la página actual y los ya
 * leídos se van, de izquierda a derecha.
 */
export function pageDots(page: number, pages: number): { wave: boolean; dots: ReadonlyArray<"wave" | "gone" | "now" | "next"> } {
  const n = Math.min(DOTS, pages), left = pages - page + 1;
  if (left > DOTS) return { wave: true, dots: Array.from({ length: n }, () => "wave" as const) };
  const now = n - left;
  return { wave: false, dots: Array.from({ length: n }, (_, i) => i < now ? "gone" : i === now ? "now" : "next") };
}

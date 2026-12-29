/** Dónde se dibuja una guía: sobre lo que señala si se ve, o en el borde apuntando hacia allá. */
export interface Box { left: number; top: number; right: number; bottom: number }
export interface Point { x: number; y: number }
/** Margen del borde: el círculo y su flecha caben enteros. */
export const EDGE = 36;
/** Con entrar un poco basta para posarse; para soltarse hay que salir más, y así no parpadea en el filo. */
const LAND = 26, LEAVE = 8;
const GAP = 24;

const within = (p: Point, b: Box, grow = 0) => p.x > b.left - grow && p.x < b.right + grow && p.y > b.top - grow && p.y < b.bottom + grow;

/** ¿Se ve el objetivo? Dentro de esta pantalla y sin un panel del juego encima. */
export function inSight(p: Point, w: number, h: number, panels: readonly Box[], landed: boolean): boolean {
  const pad = landed ? LEAVE : LAND;
  return Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= pad && p.x <= w - pad && p.y >= pad && p.y <= h - pad && !panels.some((b) => within(p, b, landed ? -4 : 6));
}

/** Punto del borde hacia el objetivo, desde quien juega, sin meterse bajo ningún panel. */
export function onEdge(from: Point, to: Point, w: number, h: number, panels: readonly Box[]): Point & { angle: number } {
  const minX = EDGE, maxX = Math.max(EDGE, w - EDGE), minY = EDGE, maxY = Math.max(EDGE, h - EDGE);
  const ox = Math.min(maxX, Math.max(minX, from.x)), oy = Math.min(maxY, Math.max(minY, from.y));
  let ux = to.x - from.x, uy = to.y - from.y;
  if (!Number.isFinite(ux) || !Number.isFinite(uy) || Math.hypot(ux, uy) < 0.001) { ux = 0; uy = 1; }
  const tx = ux > 0.001 ? (maxX - ox) / ux : ux < -0.001 ? (minX - ox) / ux : Infinity;
  const ty = uy > 0.001 ? (maxY - oy) / uy : uy < -0.001 ? (minY - oy) / uy : Infinity;
  const k = Math.max(0, Math.min(tx, ty)), angle = Math.atan2(uy, ux);
  let x = ox + ux * k, y = oy + uy * k;
  for (const b of panels) {
    if (!within({ x, y }, b, GAP)) continue;
    // Sale por el lado más corto que quede dentro de la pantalla.
    const ways = [{ x, y: b.bottom + GAP }, { x, y: b.top - GAP }, { x: b.right + GAP, y }, { x: b.left - GAP, y }].filter((p) => p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY);
    const best = ways.sort((a, c) => Math.hypot(a.x - x, a.y - y) - Math.hypot(c.x - x, c.y - y))[0];
    if (best) ({ x, y } = best);
  }
  return { x, y, angle };
}

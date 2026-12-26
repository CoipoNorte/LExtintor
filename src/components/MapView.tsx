import { useEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import Minimap from "./Minimap";

/** Centro y aumento, en unidades del plano (200 de ancho). */
export interface MapWindow { x: number; y: number; z: number }
const MAX = 7;
const STEP = 1.7;
/** Margen que `Minimap` deja alrededor del plano. */
const EDGE = 4;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Mapa grande que se acerca y se arrastra: dedos, ratón, teclado y mando. */
export default function MapView(props: Omit<ComponentProps<typeof Minimap>, "view" | "expanded">) {
  const { hud, level } = props;
  const width = level?.width ?? 26;
  const k = 200 / width;
  const [W, H] = [200 + EDGE * 2, (level?.depth ?? 19.5) * k + EDGE * 2];
  const me = { x: (hud.playerX + width / 2) * k, y: (hud.playerZ - (level?.centerZ ?? 0) + (level?.depth ?? 19.5) / 2) * k };
  const fit = ({ x, y, z }: MapWindow): MapWindow => {
    const [halfW, halfH] = [W / z / 2, H / z / 2];
    return { z, x: clamp(x, halfW - EDGE, W - EDGE - halfW), y: clamp(y, halfH - EDGE, H - EDGE - halfH) };
  };
  const [view, setView] = useState<MapWindow>(() => fit({ x: 100, y: H / 2, z: 1 }));
  const box = useRef<HTMLDivElement>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(0);
  const tap = useRef({ at: 0, x: 0, y: 0 });

  /** Mueve el plano en píxeles y lo escala sin que se escape el punto señalado. */
  const shift = (dx: number, dy: number, scale = 1, px?: number, py?: number) => {
    const area = box.current?.getBoundingClientRect();
    if (!area) return;
    const [fx, fy] = [px === undefined ? 0 : (px - area.left) / area.width - 0.5, py === undefined ? 0 : (py - area.top) / area.height - 0.5];
    setView((old) => {
      const z = clamp(old.z * scale, 1, MAX);
      return fit({ z, x: old.x - (dx / area.width) * (W / old.z) + fx * (W / old.z - W / z), y: old.y - (dy / area.height) * (H / old.z) + fy * (H / old.z - H / z) });
    });
  };
  const move = useRef(shift);
  move.current = shift;
  useEffect(() => {
    const el = box.current!;
    // React escucha la rueda en pasivo y no dejaría frenar el desplazamiento de la ventana.
    const wheel = (event: WheelEvent) => { event.preventDefault(); move.current(0, 0, Math.exp(-clamp(event.deltaY * (event.deltaMode ? 30 : 1), -160, 160) * 0.0028), event.clientX, event.clientY); };
    const pad = (event: Event) => { const { x, y } = (event as CustomEvent<{ x: number; y: number }>).detail; move.current(-x * 12, -y * 12); };
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("map-pan", pad);
    return () => { el.removeEventListener("wheel", wheel); el.removeEventListener("map-pan", pad); };
  }, []);

  const down = (event: PointerEvent) => {
    if (event.button) return;
    if (!fingers.current.size) moved.current = 0;
    fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  };
  const drag = (event: PointerEvent) => {
    const list = fingers.current;
    const last = list.get(event.pointerId);
    if (!last || list.size > 2) return;
    const now = { x: event.clientX, y: event.clientY };
    const [dx, dy] = [now.x - last.x, now.y - last.y];
    moved.current += Math.hypot(dx, dy);
    // Se captura solo al arrastrar: un toque quieto sigue llegando a la canasta.
    if (list.size === 1 && moved.current < 6) return;
    if (!box.current!.hasPointerCapture(event.pointerId)) box.current!.setPointerCapture(event.pointerId);
    const other = [...list].find(([id]) => id !== event.pointerId)?.[1];
    list.set(event.pointerId, now);
    if (!other) { shift(dx, dy); return; }
    const spread = Math.hypot(now.x - other.x, now.y - other.y) / Math.max(12, Math.hypot(last.x - other.x, last.y - other.y));
    shift(dx / 2, dy / 2, spread, (now.x + other.x) / 2, (now.y + other.y) / 2);
  };
  const up = (event: PointerEvent) => {
    if (!fingers.current.delete(event.pointerId) || fingers.current.size || event.type !== "pointerup") return;
    const { at, x, y } = tap.current;
    const quiet = moved.current < 6 && !(event.target as Element).closest(".map-basket");
    const twice = quiet && event.timeStamp - at < 320 && Math.hypot(event.clientX - x, event.clientY - y) < 26;
    if (twice) shift(0, 0, 2.2, event.clientX, event.clientY);
    tap.current = { at: quiet && !twice ? event.timeStamp : 0, x: event.clientX, y: event.clientY };
  };
  const press = (scale: number) => setView((old) => fit({ ...(old.z === 1 ? me : old), z: clamp(old.z * scale, 1, MAX) }));
  const keys = (event: KeyboardEvent) => {
    const way = ({ ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[event.key];
    if (way) shift(way[0] * 60, way[1] * 60);
    else if (event.key === "+" || event.key === "=") press(STEP);
    else if (event.key === "-") press(1 / STEP);
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  return (
    <div className="map-view">
      <div ref={box} className="map-window" data-map tabIndex={0} role="group" aria-label="Mapa: arrastra para moverlo, pellizca o usa la rueda para acercar"
        onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onKeyDown={keys}>
        <Minimap {...props} expanded view={view} />
      </div>
      <div className="map-tools" role="group" aria-label="Aumento del mapa">
        <button type="button" aria-label="Acercar" disabled={view.z >= MAX} onClick={() => press(STEP)}>+</button>
        <button type="button" aria-label="Alejar" disabled={view.z <= 1} onClick={() => press(1 / STEP)}>−</button>
        <button type="button" className="is-word" aria-label="Ir a donde estoy" onClick={() => setView((old) => fit({ ...me, z: Math.max(old.z, 3) }))}>Yo</button>
        {view.z > 1 && <button type="button" className="is-word" aria-label="Ver todo el mapa" onClick={() => setView(fit({ x: 100, y: H / 2, z: 1 }))}>Todo</button>}
      </div>
    </div>
  );
}

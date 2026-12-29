import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import type { HudState, LevelInfo } from "@/game/engine";
import { cn } from "@/utils/cn";
import { CloseIcon, LocateIcon } from "../ui/Icons";
import { SkyIcon } from "../ui/SkyIcon";
import { heading } from "@/game/world/mapPlan";
import { FolkFace, GROUP_COLOR, KeyFace, MapGlyph } from "./MapGlyph";
import { mapItems, nameless, type MapItem, type MapLayer } from "./mapItems";
import { useEscape } from "../ui/Menu";
import Minimap from "./Minimap";
import CityMap from "./CityMap";

/** Centro y aumento, en unidades del plano (200 de ancho). */
interface MapWindow { x: number; y: number; z: number }
const STEP = 1.6;
/** Margen alrededor del plano. */
const EDGE = 6;
/** Metros que se ven de lado a lado al abrirlo, y los mínimos al acercar. */
const OPEN = 44;
const CLOSE = 13;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const LAYERS: ReadonlyArray<[MapLayer, string]> = [["key", "Misiones y guías"], ["place", "Lugares"], ["play", "Actividades"], ["food", "Comida"], ["picnic", "Pícnics"], ["folk", "Vecinos"]];
/** Al abrirlo solo sale lo que orienta; el resto se enciende arriba. */
const FIRST: readonly MapLayer[] = ["key", "place", "picnic"];

/** Dibujo de un sitio, igual en el plano, en la lista y en la ficha. */
function Badge({ item }: { item: MapItem }) {
  if (item.who) return <svg viewBox="-12 -12 24 24" aria-hidden="true"><KeyFace who={item.who} /></svg>;
  if (item.folk) return <svg viewBox="-8 -11 16 18" aria-hidden="true"><FolkFace {...item.folk} /></svg>;
  if (item.icon) return <svg viewBox="-9 -9 18 18" aria-hidden="true"><MapGlyph icon={item.icon} color={item.layer === "picnic" ? "#fff" : GROUP_COLOR[item.layer as keyof typeof GROUP_COLOR]} /></svg>;
  return <svg viewBox="-9 -9 18 18" aria-hidden="true"><circle r="8" fill={item.layer === "goal" ? "#cfe6cf" : "#fff6e2"} stroke="#3a2c21" strokeWidth="1.1" /><path d="M0 4.6C-3.4 0.8-3.8-0.600-3.8-1.600a3.800 3.800 0 0 1 7.600 0C3.800-0.600 3.400 0.800 0 4.600Z" fill={item.layer === "goal" ? "#3f8f5a" : "#ed6a36"} /><circle cy="-1.600" r="1.300" fill="#fff" /></svg>;
}

/**
 * Mapa a pantalla completa: se abre sobre quien juega, se mueve con un dedo, se
 * acerca con dos (o rueda, teclas y mando) y al tocar un sitio dice qué es y cómo llegar.
 */
export default function MapView({ hud, level, heroColor, title, note, foot, onClose, onPicnic, onGuide }: {
  hud: HudState; level: LevelInfo; heroColor: string; title: string; note?: string; foot?: ReactNode;
  onClose: () => void; onPicnic: (id: string) => void;
  onGuide: (spot: { name: string; x: number; z: number } | null) => void;
}) {
  const [city, setCity] = useState(false);
  useEscape(!city, onClose);
  const { width, depth } = level;
  const k = 200 / width;
  const [W, H] = [200 + EDGE * 2, depth * k + EDGE * 2];
  const X = (x: number) => (x + width / 2) * k;
  const Y = (z: number) => (z - (level.centerZ ?? 0) + depth / 2) * k;
  const me = { x: X(hud.playerX), y: Y(hud.playerZ) };

  const [area, setArea] = useState({ w: window.innerWidth, h: window.innerHeight });
  // Entero cabe siempre, sea cual sea la forma de la pantalla.
  // Se deja aire arriba y abajo para que los botones no tapen nada.
  const low = area.h <= 480;
  /** En el teléfono el mapa manda: lo demás vive en una hoja que se despliega desde abajo. */
  const phone = low || area.w <= 640;
  const [top, bottom] = low ? [58, 8] : phone ? [64, 132] : [112, 66];
  const whole = Math.min(area.w / W, (area.h - top - bottom) / H);
  const max = Math.max(1, Math.min(area.w, area.h) / (CLOSE * k) / whole);
  const fit = ({ x, y, z }: MapWindow): MapWindow => {
    const px = whole * z;
    const hold = (v: number, half: number, size: number) => half * 2 >= size - 0.01 ? size / 2 - EDGE : clamp(v, half - EDGE, size - EDGE - half);
    // Los extremos se pueden correr hasta quedar fuera de los botones.
    const [half, up, down] = [area.h / px / 2, top / px, bottom / px];
    const tall = H + up + down;
    return { z, x: hold(x, area.w / px / 2, W), y: half * 2 >= tall - 0.01 ? H / 2 - EDGE + (down - up) / 2 : clamp(y, half - EDGE - up, H - EDGE + down - half) };
  };
  const [view, setView] = useState<MapWindow>(() => ({ ...me, z: clamp(Math.min(area.w, area.h) / (OPEN * k) / whole, 1, max) }));
  const [layers, setLayers] = useState<ReadonlySet<MapLayer>>(() => new Set(FIRST));
  const [listing, setListing] = useState(false);
  const [sheet, setSheet] = useState(false);
  const pull = useRef<number | null>(null);
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<{ key: string; spot?: { x: number; z: number } } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(0);
  const tap = useRef({ at: 0, x: 0, y: 0 });
  const seen = fit(view);
  const px = whole * seen.z;

  const every = useMemo(() => mapItems(hud, level), [hud, level]);
  const items = every.filter(({ layer }) => layer === "zone" || layer === "tool" || layer === "goal" || layers.has(layer));
  const chosen: MapItem | null = picked && (picked.spot ? { key: "spot", name: "Este punto", layer: "zone", ...picked.spot } : every.find((item) => item.key === picked.key) ?? null);
  const away = (item: { x: number; z: number }) => Math.round(Math.hypot(item.x - hud.playerX, item.z - hud.playerZ));

  /** Mueve el plano en píxeles y lo escala sin que se escape el punto señalado. */
  const shift = (dx: number, dy: number, scale = 1, cx?: number, cy?: number) => {
    const rect = box.current?.getBoundingClientRect();
    const [fx, fy] = [cx === undefined || !rect ? 0 : cx - rect.left - area.w / 2, cy === undefined || !rect ? 0 : cy - rect.top - area.h / 2];
    setView((raw) => {
      const old = fit(raw);
      const z = clamp(old.z * scale, 1, max);
      const [a, b] = [whole * old.z, whole * z];
      return fit({ z, x: old.x - dx / a + fx / a - fx / b, y: old.y - dy / a + fy / a - fy / b });
    });
  };
  const move = useRef(shift);
  move.current = shift;
  const go = (item: { x: number; z: number }) => setView((old) => fit({ x: X(item.x), y: Y(item.z), z: Math.max(old.z, clamp(Math.min(area.w, area.h) / (30 * k) / whole, 1, max)) }));

  useEffect(() => {
    const el = box.current!;
    // React escucha la rueda en pasivo y no dejaría frenar el desplazamiento de la ventana.
    const wheel = (event: WheelEvent) => { event.preventDefault(); move.current(0, 0, Math.exp(-clamp(event.deltaY * (event.deltaMode ? 30 : 1), -160, 160) * 0.0028), event.clientX, event.clientY); };
    const pad = (event: Event) => { const { x, y } = (event as CustomEvent<{ x: number; y: number }>).detail; move.current(-x * 12, -y * 12); };
    const measure = () => { if (el.clientWidth && el.clientHeight) setArea({ w: el.clientWidth, h: el.clientHeight }); };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("map-pan", pad);
    return () => { watch.disconnect(); el.removeEventListener("wheel", wheel); el.removeEventListener("map-pan", pad); };
  }, []);

  const down = (event: PointerEvent) => {
    if (event.button) return;
    if (!fingers.current.size) moved.current = 0;
    fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    box.current!.setPointerCapture(event.pointerId);
  };
  const drag = (event: PointerEvent) => {
    const list = fingers.current;
    const last = list.get(event.pointerId);
    if (!last || list.size > 2) return;
    const now = { x: event.clientX, y: event.clientY };
    const [dx, dy] = [now.x - last.x, now.y - last.y];
    // El temblor del dedo no arrastra: un toque sigue siendo un toque.
    if (list.size === 1 && moved.current < 8 && (moved.current = Math.hypot(dx, dy)) < 8) return;
    moved.current = 99;
    const other = [...list].find(([id]) => id !== event.pointerId)?.[1];
    list.set(event.pointerId, now);
    if (!other) { shift(dx, dy); return; }
    const spread = Math.hypot(now.x - other.x, now.y - other.y) / Math.max(12, Math.hypot(last.x - other.x, last.y - other.y));
    shift(dx / 2, dy / 2, spread, (now.x + other.x) / 2, (now.y + other.y) / 2);
  };
  const up = (event: PointerEvent) => {
    if (!fingers.current.delete(event.pointerId) || fingers.current.size || event.type !== "pointerup" || moved.current >= 8) return;
    const { at, x, y } = tap.current;
    if (event.timeStamp - at < 300 && Math.hypot(event.clientX - x, event.clientY - y) < 26) { tap.current.at = 0; shift(0, 0, 2, event.clientX, event.clientY); return; }
    tap.current = { at: event.timeStamp, x: event.clientX, y: event.clientY };
    // Vale tocar cerca: gana lo que esté más próximo al dedo.
    const rect = box.current!.getBoundingClientRect();
    const [mx, my] = [seen.x + (event.clientX - rect.left - area.w / 2) / px, seen.y + (event.clientY - rect.top - area.h / 2) / px];
    const near = items.map((item) => ({ item, far: Math.hypot(X(item.x) - mx, Y(item.z) - my) * px * (item.layer === "zone" ? 1.5 : 1) })).sort((a, b) => a.far - b.far)[0];
    if (near && near.far < 30) setPicked({ key: near.item.key });
    else if (picked || mx < 0 || my < 0 || mx > 200 || my > depth * k) setPicked(null);
    else setPicked({ key: "spot", spot: { x: mx / k - width / 2, z: my / k - depth / 2 + (level.centerZ ?? 0) } });
  };
  const press = (scale: number) => shift(0, 0, scale);
  const keys = (event: KeyboardEvent) => {
    const way = ({ ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[event.key];
    if (way) shift(way[0] * 70, way[1] * 70);
    else if (event.key === "+" || event.key === "=") press(STEP);
    else if (event.key === "-") press(1 / STEP);
    else return;
    event.preventDefault();
    event.stopPropagation();
  };

  const toggle = (id: MapLayer) => setLayers((old) => { const next = new Set(old); if (!next.delete(id)) next.add(id); return next; });
  const shown = LAYERS.filter(([id]) => every.some((item) => item.layer === id));
  const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const found = every.filter((item) => !nameless(item.name) && plain(item.name).includes(plain(search.trim()))).sort((a, b) => away(a) - away(b));
  const query = search.trim();
  // Sin buscar nada, de lo repetido solo sale lo más cercano.
  const listed = query ? found : found.filter((item, i) => found.findIndex((other) => other.name === item.name) === i);
  const { plan } = level;
  const lead = (item: { name: string; x: number; z: number }) => { onGuide({ name: item.name, x: item.x, z: item.z }); onClose(); };
  /** El sitio con nombre más cercano: dónde se está. */
  const near = plan ? every.filter((item) => item.layer === "zone").sort((a, b) => away(a) - away(b))[0] : null;
  const goal = every.find((item) => item.layer === "goal");
  const missions = every.filter((item) => item.who?.role === "mission").sort((a, b) => away(a) - away(b)).slice(0, phone ? 12 : 3);
  const guided = !!chosen && hud.waypoint?.x === chosen.x && hud.waypoint?.z === chosen.z;

  return (
    <div className={cn("map-screen overlay-in", phone && "is-phone")} role="dialog" aria-modal="true" aria-label={title}>
      {hud.scenario && !city && !phone && <p className="map-sky"><SkyIcon id={hud.scenario.sky.id} dark={hud.scenario.sky.part === "noche" || hud.scenario.sky.part === "madrugada"} className="h-5 w-5" /><span><b>{hud.scenario.sky.clock} · {hud.scenario.sky.name}</b><br />{hud.scenario.sky.date}. Agua {hud.scenario.sky.waterWord}. {hud.scenario.sky.litter >= 70 ? "Mucha basura: puede arder." : hud.scenario.sky.litter >= 40 ? "Se junta basura." : "Zona limpia."}{hud.scenario.sky.fire > 1.3 ? " Riesgo de fuego alto." : hud.scenario.sky.fire < 0.6 ? " Riesgo de fuego bajo." : ""}</span></p>}
      {city && <CityMap here={hud.scenario?.id ?? null} onClose={() => setCity(false)} />}
      <div ref={box} className="map-window" data-map tabIndex={0} role="group" aria-label="Mapa: arrastra para moverlo, pellizca o usa la rueda para acercar, toca un sitio para saber qué es"
        onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onKeyDown={keys}>
        <Minimap hud={hud} level={level} heroColor={heroColor} expanded items={items} chosen={chosen?.key} spot={picked?.spot} view={{ x: seen.x, y: seen.y, w: area.w / px, h: area.h / px, px }} />
      </div>

      <header className="map-bar">
        <h2>{title}</h2>
        <button type="button" className={cn("map-find", listing && "is-on")} aria-expanded={listing} onClick={() => { setListing((on) => !on); setPicked(null); }}>Buscar</button>
        <button type="button" className="map-round" aria-label="Volver al juego" onClick={onClose}><CloseIcon className="h-5 w-5" /></button>
      </header>
      {!phone && shown.length > 1 && (
        <div className="map-filters" role="group" aria-label="Qué se ve en el mapa">
          {shown.map(([id, name]) => <button key={id} type="button" aria-pressed={layers.has(id)} onClick={() => toggle(id)}>{name}</button>)}
        </div>
      )}

      <div className="map-tools" role="group" aria-label="Aumento del mapa">
        {!phone && <><button type="button" className="map-round" aria-label="Acercar" disabled={seen.z >= max - 0.001} onClick={() => press(STEP)}>+</button>
        <button type="button" className="map-round" aria-label="Alejar" disabled={seen.z <= 1.001} onClick={() => press(1 / STEP)}>−</button></>}
        <button type="button" className="map-round" aria-label="Ir a donde estoy" onClick={() => { setPicked(null); go({ x: hud.playerX, z: hud.playerZ }); }}><LocateIcon className="h-5 w-5" /></button>
        <button type="button" className="map-round is-word" aria-label="Ver todo el mapa" onClick={() => setView(fit({ x: 100, y: H / 2, z: 1 }))}>Todo</button>
        {hud.scenario && <button type="button" className="map-round is-word" onClick={() => setCity(true)}>Ciudad</button>}
      </div>

      {listing && (
        <aside className="map-list" aria-label="Sitios del mapa">
          <input type="search" value={search} placeholder="¿Qué buscas?" aria-label="Buscar un sitio" onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key !== "Escape") event.stopPropagation(); }} />
          <ul className="scroll-thin">
            {listed.map((item) => (
              <li key={item.key}><button type="button" onClick={() => { setPicked({ key: item.key }); setListing(false); go(item); }}><Badge item={item} /><span>{item.name}</span><small>{away(item)} m</small></button></li>
            ))}
            {!listed.length && <li className="map-none">No hay nada con ese nombre.</li>}
          </ul>
        </aside>
      )}

      {!listing && (chosen ? (
        <section className="map-card" aria-label="Sitio elegido" aria-live="polite">
          <Badge item={chosen} />
          <div><b>{chosen.name}</b><small>{chosen.note && `${chosen.note} · `}a {away(chosen)} metros de ti</small></div>
          <div className="map-card-go">
            {chosen.picnic && <button type="button" className="is-soft" aria-label={chosen.picnic.muted ? "Volver a marcar este pícnic" : "Quitar la marca de este pícnic"} onClick={() => onPicnic(chosen.picnic!.id)}>{chosen.picnic.muted ? "Avisar" : "No avisar"}</button>}
            <button type="button" onClick={() => { if (guided) onGuide(null); else { onGuide({ name: chosen.name === "Este punto" ? "el punto que marcaste" : chosen.name, x: chosen.x, z: chosen.z }); onClose(); } }}>{guided ? "Quitar guía" : "Llévame"}</button>
          </div>
        </section>
      ) : hud.waypoint ? (
        <section className="map-card" aria-label="Guía en marcha">
          <div><small>Vas hacia</small><b>{hud.waypoint.name}</b></div>
          <div className="map-card-go"><button type="button" onClick={() => onGuide(null)}>Quitar guía</button></div>
        </section>
      ) : plan && phone ? (
        <section className={cn("map-sheet", sheet && "is-open")} aria-label="Dónde estoy">
          <button type="button" className="map-sheet-head" aria-expanded={sheet}
            onPointerDown={(event) => { pull.current = event.clientY; }}
            onClick={(event) => { const from = pull.current; pull.current = null; const far = from === null || !event.detail ? 0 : event.clientY - from; setSheet(Math.abs(far) > 14 ? far < 0 : !sheet); }}>
            <span>Estás {near && away(near) < 7 ? "en" : "cerca de"} <b>{near?.name ?? title}</b></span>
            <em>{sheet ? "Cerrar" : missions.length ? `Misiones · ${missions.length}` : "Ver más"}</em>
          </button>
          {goal && <button type="button" className="map-sheet-goal" onClick={() => lead(goal)}>Llévame al encargo · {away(goal)} m</button>}
          {sheet && (
            <div className="map-sheet-body scroll-thin">
              {goal?.note && <p>{goal.note}</p>}
              {missions.length > 0 && <ul>{missions.map((item) => (
                <li key={item.key}>
                  <button type="button" onClick={() => { setSheet(false); setPicked({ key: item.key }); go(item); }}><Badge item={item} /><span>{item.name}<small>{item.note} · {away(item)} m</small></span></button>
                  <button type="button" className="is-go" aria-label={`Llévame con ${item.name}`} onClick={() => lead(item)}>Llévame</button>
                </li>
              ))}</ul>}
              {note && <p>{note}</p>}
              {shown.length > 1 && <><h3>Qué se ve en el mapa</h3><div className="map-sheet-layers">{shown.map(([id, name]) => <button key={id} type="button" aria-pressed={layers.has(id)} onClick={() => toggle(id)}>{name}</button>)}</div></>}
              {hud.scenario && <p className="map-sheet-sky"><SkyIcon id={hud.scenario.sky.id} dark={hud.scenario.sky.part === "noche" || hud.scenario.sky.part === "madrugada"} className="h-6 w-6" /><span>{hud.scenario.sky.clock} · {hud.scenario.sky.name}. {hud.scenario.sky.date}. Agua {hud.scenario.sky.waterWord}.</span></p>}
              {foot}
            </div>
          )}
        </section>
      ) : plan ? (
        <section className="map-now" aria-label="Dónde estoy">
          <p>Estás {near && away(near) < 7 ? "en" : "cerca de"} <b>{near?.name ?? title}</b>, mirando {heading(hud.viewFacing, plan.edges)}.</p>
          {goal?.note && <p>{goal.note}</p>}
          <ul>
            {goal && <li className="is-goal"><button type="button" onClick={() => lead(goal)}>Llévame al encargo · {away(goal)} m</button></li>}
            {missions.map((item) => <li key={item.key}><button type="button" onClick={() => { setPicked({ key: item.key }); go(item); }}><Badge item={item} /><span>{item.name}<br /><small>{item.note}</small></span></button></li>)}
          </ul>
          {!goal && !missions.length && note && <p>{note}</p>}
          {foot}
        </section>
      ) : (note || foot) && <div className="map-note">{note && <p>{note}</p>}{foot}</div>)}
    </div>
  );
}

import { Fragment, useEffect, useRef, useState } from "react";
import type { ActivityHud } from "@/game/rules/campActivities";
import type { Food } from "@/game/arcade/kitchens";
import { actLabel, bindings } from "@/game/input/controls";
import { cn } from "@/utils/cn";
import { PauseIcon } from "../ui/Icons";
import PadButtons from "./PadButtons";

/** Cuántas filas ocupa el marcador: lo que va debajo baja con él. */
const watchRows = (box: HTMLElement | null) => {
  if (!box) return;
  const watch = new ResizeObserver(() => box.parentElement?.style.setProperty("--act-extra", `${Math.max(0, Math.round(box.offsetHeight) - 36)}px`));
  watch.observe(box);
  return () => watch.disconnect();
};

export interface ActivityControls {
  onPress: (down: boolean) => void;
  onLook: (dx: number, dy: number) => void;
  /** Dónde está el dedo, en alturas de pantalla desde el centro. */
  onPoint: (x: number, y: number) => void;
  /** Joystick de pantalla, de −1 a 1 y con «arriba» positivo. */
  onStick: (x: number, y: number) => void;
  /** Pulsar y soltar el botón principal: también vale mantenerlo. */
  onAction: (down: boolean) => void;
  /** Botones redondos que se mantienen. */
  onHold: (id: string, down: boolean) => void;
  onLeave: () => void;
  onChoose: (id: string) => void;
  /** Tocar un comentario: lo completa o lo quita, sin jugar. */
  onSkip: () => void;
}

/** Recorrido del joystick, en píxeles. */
const STICK = 46;

/** Comentario de quien acompaña: se escribe solo y no detiene nada. */
export function Caption({ caption, onSkip }: { caption: NonNullable<ActivityHud["caption"]>; onSkip: () => void }) {
  return (
    <p className="act-caption" onPointerDown={(event) => { event.preventDefault(); event.stopPropagation(); onSkip(); }}>
      <b>{caption.name}</b>
      <span aria-hidden="true">{caption.text.slice(0, caption.revealed)}</span>
      <span aria-hidden="true" className="invisible">{caption.text.slice(caption.revealed)}</span>
      <span className="sr-only">{caption.text}</span>
    </p>
  );
}

/** Dos lentes redondas con su montura; tumbado, más separadas para que se lean como binoculares. */
function Lenses({ wide }: { wide: boolean }) {
  const id = wide ? "binoculars-wide" : "binoculars";
  const [left, right, box] = wide ? [68, 172, "-8 0 256 130"] : [82, 118, "18 0 164 130"];
  return (
    <svg className={cn("act-lens", wide ? "is-wide" : "is-tall")} width="100%" height="100%" aria-hidden="true">
      <mask id={id}>
        <rect width="100%" height="100%" fill="#fff" />
        <svg viewBox={box} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
          <circle cx={left} cy="65" r="61" fill="#000" />
          <circle cx={right} cy="65" r="61" fill="#000" />
        </svg>
      </mask>
      <rect width="100%" height="100%" fill="#1c1410" mask={`url(#${id})`} />
      <g mask={`url(#${id})`}>
        <svg viewBox={box} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
          {[left, right].map((x) => <circle key={x} cx={x} cy="65" r="62.5" fill="none" stroke="#4a3a2e" strokeWidth="3.5" />)}
          {wide && <><rect x="112" y="8" width="16" height="15" rx="4" fill="#4a3a2e" /><circle cx="120" cy="112" r="9" fill="#4a3a2e" /><circle cx="120" cy="112" r="5" fill="#2b211a" /></>}
        </svg>
      </g>
    </svg>
  );
}

const FOODS = {
  lettuce: { label: "lechuga", art: <><circle cx="12" cy="13" r="8" fill="#7fb84c" /><path d="M12 20V8M12 14l-4-3M12 12l4-3" stroke="#e4f3c4" strokeWidth="1.800" fill="none" strokeLinecap="round" /></> },
  tomato: { label: "tomate", art: <><circle cx="12" cy="13" r="8" fill="#dc4430" /><path d="M12 7l-4-2 4 .5L13 2l1 4 4-1-4 2.500Z" fill="#5a8a48" /></> },
  meat: { label: "carne", art: <><rect x="3" y="7" width="18" height="11" rx="5" fill="#8a4f2f" /><path d="M7 10.500h9M7 14h7" stroke="#d99a6a" strokeWidth="1.800" strokeLinecap="round" /></> },
  bread: { label: "pan", art: <><path d="M3 13c0-5 4-8 9-8s9 3 9 8Z" fill="#dc9a4a" /><rect x="3" y="15" width="18" height="4.500" rx="2.200" fill="#c5823a" /></> },
  avocado: { label: "palta", art: <><path d="M12 3c3 0 3.500 4 5 7a6.500 6.500 0 1 1-10 0c1.500-3 2-7 5-7Z" fill="#4f7a3a" /><path d="M12 6c2 0 2.300 3 3.400 5.500a4.500 4.500 0 1 1-6.800 0C9.700 9 10 6 12 6Z" fill="#d5e38c" /><circle cx="12" cy="14.500" r="2.500" fill="#8a5a3c" /></> },
  sausage: { label: "vienesa", art: <><path d="M5 16C9 19 17 15 19 8" stroke="#b8452f" strokeWidth="6" strokeLinecap="round" fill="none" /><path d="M8 15.500c3-.5 6-2.500 8-6" stroke="#f0a08a" strokeWidth="1.500" strokeLinecap="round" fill="none" /></> },
  empanada: { label: "empanada", art: <><path d="M2 16C2 9 7 6 12 6s10 3 10 10Z" fill="#d9973f" /><path d="M2 16h20" stroke="#a8601c" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 3" /></> },
  sopaipilla: { label: "sopaipilla", art: <><circle cx="12" cy="12" r="9" fill="#e59a3a" /><g fill="#a8601c"><circle cx="9" cy="9" r="1.200" /><circle cx="15" cy="10" r="1.200" /><circle cx="11" cy="15" r="1.200" /></g></> },
  fish: { label: "reineta", art: <><path d="M3 12c4-6 10-6 14 0-4 6-10 6-14 0Z" fill="#6fa3bd" /><path d="M16 12l5-4v8Z" fill="#4f869f" /><circle cx="7" cy="11" r="1.200" fill="#22313a" /></> },
  potato: { label: "papa", art: <><ellipse cx="12" cy="13" rx="9" ry="6.500" fill="#c99a62" /><g fill="#8a6242"><circle cx="8" cy="12" r="1" /><circle cx="14" cy="10.500" r="1" /><circle cx="15" cy="15" r="1" /></g></> },
  corn: { label: "choclo", art: <><rect x="8.500" y="3" width="7" height="16" rx="3.500" fill="#f7c22e" /><path d="M8.500 7.500h7M8.500 11h7M12 4v11" stroke="#d99a1e" strokeWidth="1" /><path d="M12 21C6 20 5 15 5.500 11c3 1.500 5.500 5 6.500 10 1-5 3.500-8.500 6.500-10C19 15 18 20 12 21Z" fill="#6f9a4c" /></> },
} satisfies Record<Food, { label: string; art: React.ReactNode }>;
/** Comandas: dibujos, sin leer, y la barra de paciencia de cada cliente. */
function Tickets({ orders }: { orders: NonNullable<ActivityHud["orders"]> }) {
  return (
    <ul className="act-tickets" aria-label="Pedidos">
      {orders.map((order, i) => (
        <li key={i} className={cn(order.left < 0.3 && "is-late")} aria-label={`${order.name}: ${order.foods.map((f) => FOODS[f].label).join(", ")}`}>
          <i><b style={{ width: `${order.left * 100}%` }} /></i>
          <span>{order.foods.map((f) => <svg key={f} viewBox="0 0 24 24" aria-hidden="true">{FOODS[f].art}</svg>)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Barro pegado a la pantalla: cuanto más, más pegotes; siempre deja libre el centro. */
const BLOBS = [[4, 12, 9], [93, 20, 11], [12, 82, 12], [84, 88, 10], [50, 3, 8], [2, 48, 8], [98, 60, 9], [30, 97, 9], [70, 5, 7], [22, 26, 5], [80, 40, 5], [35, 8, 5]] as const;
function Mud({ level }: { level: number }) {
  return (
    <svg className="act-mud" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {BLOBS.map(([x, y, r], i) => {
        const k = Math.max(0, Math.min(1, level * 1.6 - i * 0.075));
        return k > 0 && <g key={i} opacity={Math.min(0.92, k * 1.3)} transform={`translate(${x} ${y}) scale(${0.5 + k * 0.6})`}>
          <path d={`M${-r} 0C${-r} ${-r * 0.9} ${-r * 0.2} ${-r * 0.7} 0 ${-r}S${r} ${-r * 0.6} ${r * 0.9} 0 ${r * 0.5} ${r * 0.8} ${r * 0.1} ${r * 0.8} ${-r} ${r * 0.9} ${-r} 0Z`} fill={i % 2 ? "#5d4229" : "#6f5033"} />
          <circle cx={r * 1.15} cy={-r * 0.5} r={r * 0.16} fill="#5d4229" /><circle cx={-r * 0.7} cy={r * 1.1} r={r * 0.13} fill="#6f5033" />
        </g>;
      })}
    </svg>
  );
}

/** Mira telescópica: un solo cristal con su cruz. */
function Scope() {
  return (
    <svg className="act-lens" viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
      <path d="M-400-400h800v800h-800ZM0-52a52 52 0 1 0 0 104 52 52 0 1 0 0-104Z" fillRule="evenodd" fill="#141c22" />
      <circle r="52" fill="none" stroke="#2f8fcb" strokeWidth="2.4" />
      <path d="M-50 0h40M10 0h40M0-50v40M0 10v40" stroke="#16242c" strokeWidth="0.7" />
      <circle r="1.1" fill="#e2543f" />
    </svg>
  );
}

/**
 * Un rato libre del campamento: toda la pantalla es el mando. Se mantiene, se
 * arrastra o se toca según lo que se esté haciendo.
 */
/** A partir de aquí, una fila de botones ya no se lee: pasa a lista vertical, a la derecha. */
const MANY = 6;
type Row = NonNullable<ActivityHud["choices"]>[number];
function SideList({ row, onChoose }: { row: Row; onChoose: (id: string) => void }) {
  const list = useRef<HTMLDivElement>(null);
  const current = row.items.find((item) => item.on)?.id;
  useEffect(() => { list.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" }); }, [current]);
  return (
    <div className="side-list" role="group" aria-label={row.label}>
      <b className="side-title">{row.label}</b>
      <div ref={list} className="side-scroll">
        {row.items.map(({ id, label, on, off, group, note }, i) => (
          <Fragment key={id}>
            {group && group !== row.items[i - 1]?.group && <i className="side-group">{group}</i>}
            <button type="button" className="side-item" aria-pressed={on} disabled={off && !on} onClick={() => onChoose(id)}><span>{label}</span>{note && <small>{note}</small>}</button>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

/** Botón principal: responde al apretar, y sigue mientras no se suelte. */
function HoldButton({ label, hotkey, onHold }: { label: string; hotkey: string | null; onHold: (down: boolean) => void }) {
  const down = useRef(false), hold = useRef(onHold);
  useEffect(() => { hold.current = onHold; }, [onHold]);
  const set = (on: boolean) => { if (down.current === on) return; down.current = on; hold.current(on); };
  // Si el botón desaparece apretado, no se queda pulsado.
  useEffect(() => () => { if (down.current) hold.current(false); }, []);
  return (
    <button
      type="button" className="act-btn is-main" data-testid="activity-action"
      onPointerDown={(event) => { if (event.button !== 0) return; event.preventDefault(); event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); navigator.vibrate?.(8); set(true); }}
      onPointerUp={() => set(false)} onPointerCancel={() => set(false)} onContextMenu={(event) => event.preventDefault()}
      onClick={(event) => { if (event.detail === 0) { set(true); set(false); } }}
    >{label}{hotkey && <kbd>{hotkey}</kbd>}</button>
  );
}

/** Flechas en pantalla para lo que se mueve: con el dedo, con el ratón y a la vez que el botón. */
const WAYS = [["left", "Izquierda", -1, 0, "M15 5l-7 7 7 7"], ["right", "Derecha", 1, 0, "M9 5l7 7-7 7"], ["up", "Arriba", 0, 1, "M5 15l7-7 7 7"], ["down", "Abajo", 0, -1, "M5 9l7 7 7-7"]] as const;
function Arrows({ cross, onStick }: { cross: boolean; onStick: (x: number, y: number) => void }) {
  const held = useRef(new Map<number, readonly [number, number]>());
  const send = () => { let x = 0, y = 0; for (const [dx, dy] of held.current.values()) { x += dx; y += dy; } onStick(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))); };
  const free = (id: number) => { if (held.current.delete(id)) send(); };
  return (
    <div className={cn("act-ways", cross && "is-cross")} role="group" aria-label="Mover">
      {WAYS.slice(0, cross ? 4 : 2).map(([id, label, x, y, path]) => (
        <button
          key={id} type="button" className={`is-${id}`} aria-label={label} data-testid={`way-${id}`}
          onPointerDown={(event) => { if (event.button !== 0) return; event.preventDefault(); event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); held.current.set(event.pointerId, [x, y]); send(); }}
          onPointerUp={(event) => free(event.pointerId)} onPointerCancel={(event) => free(event.pointerId)} onContextMenu={(event) => event.preventDefault()}
        ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg></button>
      ))}
    </div>
  );
}

export default function ActivityLayer({ activity, isTouch, controls, onPause }: {
  activity: ActivityHud; isTouch: boolean; controls: ActivityControls; onPause: () => void;
}) {
  const finger = useRef<{ id: number; x: number; y: number } | null>(null);
  /** Segundo dedo: con la pantalla partida, el de la izquierda solo mira. */
  const gaze = useRef<{ id: number; x: number; y: number } | null>(null);
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  /** Dónde empezó el dedo, para distinguir un toque de un arrastre. */
  const from = useRef<{ x: number; y: number; at: number } | null>(null);
  /** Segunda palanca: la de apuntar. */
  const [sight, setSight] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  // Si la actividad se cierra con el dedo puesto, nadie se queda andando.
  const { onStick } = controls;
  const locked = !!activity.dual;
  useEffect(() => () => { if (locked && document.pointerLockElement) document.exitPointerLock(); }, [locked]);
  useEffect(() => () => onStick(0, 0), [onStick]);
  const { result, arrows, aim, caption, hint, stats, meter } = activity;
  // En primera persona lo que se dice va a una esquina: el centro es para mirar.
  const firstPerson = activity.view !== "world";
  const point = (event: React.PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const [x, y] = [(event.clientX - box.left - box.width / 2) / box.height, (event.clientY - box.top) / box.height - 0.5];
    // Al apuntar con ratón, el recorrido cómodo es la mitad central de la pantalla.
    if (activity.twin) controls.onPoint(x * 2.6, (y + 0.1) * 3.2); else controls.onPoint(x, y);
  };
  const release = (id: number) => {
    if (activity.hands === "stick" && gaze.current?.id === id) { gaze.current = null; controls.onPress(false); return; }
    if (gaze.current?.id === id) { gaze.current = null; if (sight) { setSight(null); controls.onPress(false); } return; }
    if (finger.current?.id !== id) return;
    finger.current = null;
    if (stick) { setStick(null); controls.onStick(0, 0); }
    if (!activity.dual && !activity.twin && !activity.hands) controls.onPress(false);
  };
  return (
    <div className={cn("act-layer", firstPerson && "is-first", activity.pad && "has-pad", activity.pad?.some(({ at }) => at === "l") && "has-pair", activity.dirs && !activity.pad && (activity.dirs === "xy" ? "has-ways is-xy" : "has-ways"))} role="group" aria-label="Rato libre">
      {activity.view === "binoculars" && <><Lenses wide={false} /><Lenses wide /></>}
      {activity.view === "scope" && <Scope />}
      {!!activity.wet && activity.wet > 0.02 && <span className="act-wet" style={{ opacity: Math.min(1, activity.wet * 1.1) }} aria-hidden="true" />}
      {!!activity.orders?.length && <Tickets orders={activity.orders} />}
      {!!activity.mud && activity.mud > 0.03 && <Mud level={activity.mud} />}
      <div
        className="act-pad"
        data-testid="activity-pad"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          const pad = event.currentTarget.getBoundingClientRect();
          if (activity.split && event.clientX < pad.left + pad.width * 0.49) {
            if (gaze.current) return;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            gaze.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
            return;
          }
          if (activity.twin && event.pointerType !== "mouse") {
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            const [x, y] = [event.clientX - pad.left, event.clientY - pad.top];
            if (event.clientX < pad.left + pad.width * 0.48) {
              if (finger.current) return;
              finger.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
              setStick({ x, y, dx: 0, dy: 0 });
            } else if (!gaze.current) {
              gaze.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
              setSight({ x, y, dx: 0, dy: 0 });
              controls.onPoint(0, 0);
              controls.onPress(true);
            }
            return;
          }
          if (activity.twin) { event.preventDefault(); point(event); controls.onPress(true); return; }
          if (activity.dual) {
            event.preventDefault();
            // Con ratón se captura el puntero: mirar no gasta alfombrilla ni se sale de la ventana.
            if (event.pointerType === "mouse") { void Promise.resolve(event.currentTarget.requestPointerLock?.()).catch(() => undefined); return; }
            event.currentTarget.setPointerCapture(event.pointerId);
            if (event.clientX < pad.left + pad.width * 0.45) {
              if (finger.current) return;
              finger.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
              setStick({ x: event.clientX - pad.left, y: event.clientY - pad.top, dx: 0, dy: 0 });
            } else if (!gaze.current) gaze.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
            return;
          }
          // Palanca bajo un pulgar y acción bajo el otro: moverse no dispara nada.
          if (activity.hands === "stick") {
            event.preventDefault();
            const left = event.clientX < pad.left + pad.width * 0.55;
            if (left ? finger.current : gaze.current) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            const at = { id: event.pointerId, x: event.clientX, y: event.clientY };
            if (left) { finger.current = at; setStick({ x: event.clientX - pad.left, y: event.clientY - pad.top, dx: 0, dy: 0 }); } else { gaze.current = at; controls.onPress(true); }
            return;
          }
          if (finger.current) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          finger.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
          // Deslizando, la acción llega al soltar y solo si fue un toque.
          if (activity.hands === "swipe") { from.current = { x: event.clientX, y: event.clientY, at: event.timeStamp }; return; }
          // Con el dedo la paleta se arrastra: no salta bajo él.
          if (!activity.hover || event.pointerType === "mouse") point(event);
          if (activity.stick) { const box = event.currentTarget.getBoundingClientRect(); setStick({ x: event.clientX - box.left, y: event.clientY - box.top, dx: 0, dy: 0 }); }
          controls.onPress(true);
        }}
        onPointerMove={(event) => {
          if (activity.dual && event.pointerType === "mouse") {
            if (document.pointerLockElement === event.currentTarget) controls.onLook(event.movementX, event.movementY);
            return;
          }
          if (event.pointerType === "mouse" && (activity.twin || activity.hover)) { point(event); return; }
          if (sight && gaze.current?.id === event.pointerId) {
            const box = event.currentTarget.getBoundingClientRect();
            const [dx, dy] = [event.clientX - box.left - sight.x, event.clientY - box.top - sight.y];
            const far = Math.max(1, Math.hypot(dx, dy) / STICK);
            setSight({ ...sight, dx: dx / far, dy: dy / far });
            controls.onPoint(dx / far / STICK, dy / far / STICK);
            return;
          }
          if (gaze.current?.id === event.pointerId) {
            if (activity.hands) return;
            controls.onLook(event.clientX - gaze.current.x, event.clientY - gaze.current.y);
            gaze.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
            return;
          }
          const last = finger.current;
          if (last?.id !== event.pointerId) return;
          if (!activity.dual && !activity.hover && !activity.hands) point(event);
          if (stick) {
            const box = event.currentTarget.getBoundingClientRect();
            const [dx, dy] = [event.clientX - box.left - stick.x, event.clientY - box.top - stick.y];
            const far = Math.max(1, Math.hypot(dx, dy) / STICK);
            setStick({ ...stick, dx: dx / far, dy: dy / far });
            controls.onStick(dx / far / STICK, -dy / far / STICK);
            return;
          }
          controls.onLook(event.clientX - last.x, event.clientY - last.y);
          finger.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        }}
        onPointerUp={(event) => {
          const start = from.current;
          if (activity.hands === "swipe" && start && finger.current?.id === event.pointerId) {
            from.current = null;
            if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 14 && event.timeStamp - start.at < 400) { controls.onAction(true); controls.onAction(false); }
          }
          if (event.pointerType === "mouse" && (activity.twin || activity.hover)) { finger.current = null; controls.onPress(false); point(event); } else release(event.pointerId);
        }}
        onPointerCancel={(event) => release(event.pointerId)}
        onContextMenu={(event) => { event.preventDefault(); if (activity.dual) controls.onChoose("scope"); }}
      />
      {activity.hands === "stick" && isTouch && !stick && <span className="act-stick is-idle" aria-hidden="true"><i /></span>}
      {stick && <span className="act-stick" style={{ left: stick.x, top: stick.y }} aria-hidden="true"><i style={{ transform: `translate(${stick.dx}px, ${stick.dy}px)` }} /></span>}
      {sight && <span className="act-stick is-aim" style={{ left: sight.x, top: sight.y }} aria-hidden="true"><i style={{ transform: `translate(${sight.dx}px, ${sight.dy}px)` }} /></span>}
      {aim && activity.view !== "scope" && <span className={cn("act-aim", activity.dual && "is-dot")} style={{ left: `${aim.x * 100}%`, top: `${aim.y * 100}%` }} />}
      {arrows && (
        <div className="act-arrows" aria-label={`Flechas: ${arrows.left}. Puntos: ${arrows.score}`}>
          {Array.from({ length: arrows.total }, (_, i) => <i key={i} className={cn(i >= arrows.left && "is-used")} />)}
          {arrows.score}
        </div>
      )}
      {stats && stats.length > 0 && (
        <dl className="act-stats" ref={watchRows}>
          {stats.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      )}
      {activity.ladder && (
        <div className="act-ladder" role="img" aria-label={activity.ladder.next ?? "Medallas"}>
          <i><b style={{ width: `${activity.ladder.now * 100}%` }} />{activity.ladder.best !== null && <em style={{ left: `${activity.ladder.best * 100}%` }} title="Tu mejor marca" />}</i>
          {activity.ladder.steps.map((at, k) => <span key={at} className={cn(`is-${k + 1}`, activity.ladder!.got > k && "is-won")} style={{ left: `${at * 100}%` }} />)}
          <small>{activity.ladder.next}</small>
        </div>
      )}
      {activity.wide && isTouch && (
        <p className="act-turn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" aria-hidden="true"><rect x="7" y="2.500" width="10" height="19" rx="2.500" /><path d="M11 18.500h2" strokeLinecap="round" /></svg>Gíralo y se ve en grande</p>
      )}
      <button type="button" className="hud-btn act-top" onClick={onPause} aria-label="Pausa"><PauseIcon className="h-4 w-4" /></button>
      {activity.pad && activity.leave && <button type="button" className="hud-btn act-exit" onClick={controls.onLeave} aria-label={activity.leave}><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>}
      {activity.pad && <PadButtons buttons={activity.pad} isTouch={isTouch} onChoose={controls.onChoose} onHold={controls.onHold} />}
      {caption && firstPerson && <Caption caption={caption} onSkip={controls.onSkip} />}
      {activity.choices?.filter((row) => row.items.length > MANY).map((row) => <SideList key={row.label} row={row} onChoose={controls.onChoose} />)}
      {activity.dirs && <Arrows cross={activity.dirs === "xy"} onStick={onStick} />}
      <div className="act-low">
        {caption && !firstPerson && <Caption caption={caption} onSkip={controls.onSkip} />}
        {result && <p key={result.text} className={cn("act-result", result.tone === "good" && "is-good")} role="status">{result.text}</p>}
        {hint && <p className={cn("act-hint", hint === "¡AHORA!" && "is-now")}>{isTouch ? hint : hint.replace(/^Toca\b/, `Pulsa ${actLabel()}`)}</p>}
        {meter && (
          <div className="act-meter" role="img" aria-label={meter.label ?? "Compás"}>
            {meter.to > meter.from && <i style={{ left: `${meter.from * 100}%`, width: `${(meter.to - meter.from) * 100}%` }} />}
            {meter.to > meter.from ? <b style={{ left: `${meter.value * 100}%` }} /> : <span style={{ width: `${meter.value * 100}%` }} />}
          </div>
        )}
        {activity.choices?.filter((row) => row.items.length <= MANY).map((row) => (
          <div key={row.label} className="act-choices" role="group" aria-label={row.label}>
            <b aria-hidden="true">{row.label}</b>
            {row.items.map(({ id, label, on, off }) => <button key={id} type="button" aria-pressed={on} disabled={off && !on} onClick={() => controls.onChoose(id)}>{label}</button>)}
          </div>
        ))}
        <div className="act-buttons">
          {activity.leave && !activity.pad && <button type="button" className="act-btn" onClick={controls.onLeave}>{activity.leave}</button>}
          {activity.extras?.map(({ id, label }) => <button key={id} type="button" className="act-btn" onClick={() => controls.onChoose(id)}>{label}{bindings.pad && !isTouch && " · RB"}</button>)}
          {activity.action && <HoldButton label={activity.action} hotkey={isTouch ? null : actLabel()} onHold={controls.onAction} />}
        </div>
      </div>
    </div>
  );
}

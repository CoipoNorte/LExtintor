import { type ReactNode, useEffect, useRef } from "react";
import type { PadButtonHud } from "@/game/rules/campActivities";
import { cn } from "@/utils/cn";

/** Dibujos grandes y sin letras: se entienden de reojo. */
const ICONS: Record<PadButtonHud["icon"], ReactNode> = {
  left: <path d="M19 12H6M11 6l-6 6 6 6" />,
  right: <path d="M5 12h13M13 6l6 6-6 6" />,
  up: <><path d="M12 20V8M6 12l6-6 6 6" /><path d="M5 3h14" /></>,
  down: <><path d="M12 4v11M7 11l5 5 5-5" /><path d="M5 20.500h14" strokeDasharray="2.500 3.200" /></>,
  jump: <><path d="M12 14V4M7.500 8.500 12 4l4.500 4.500" /><path d="M5 20c2-3 4-3 7-3s5 0 7 3" /></>,
  cover: <><path d="M3 12.500h18v7H3z" fill="currentColor" stroke="none" opacity="0.9" /><circle cx="12" cy="7.500" r="3.200" /><path d="M8 12.500c.4-1.600 2-2.200 4-2.200s3.600.6 4 2.200" /></>,
  scope: <><circle cx="12" cy="12" r="7" /><path d="M12 2v6M12 16v6M2 12h6M16 12h6" /><circle cx="12" cy="12" r="1" fill="currentColor" /></>,
  balloon: <><path d="M12 7c4 3.500 5.500 6 5.500 8.500a5.500 5.500 0 0 1-11 0C6.500 13 8 10.500 12 7Z" fill="currentColor" fillOpacity="0.35" /><path d="M10.200 4.500h3.600L12 7ZM9.500 16c.3 1.400 1.200 2.200 2.500 2.400" /></>,
  cry: <><path d="M4 10v4l4 .5L13 19V5L8 9.500Z" fill="currentColor" fillOpacity="0.35" /><path d="M16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11" /></>,
  hand: <><path d="M7 12V6.500a1.500 1.500 0 0 1 3 0V11V4.500a1.500 1.500 0 0 1 3 0V11V5.500a1.500 1.500 0 0 1 3 0V12V8.500a1.500 1.500 0 0 1 3 0V15a6 6 0 0 1-6 6h-1c-2.500 0-4-1-5.500-3.500L4 13.500c-.6-1.200 1-2.500 2-1.300Z" fill="currentColor" fillOpacity="0.3" /></>,
  knife: <><path d="M20 3 8 15l3 3C17 14 20 9 20 3Z" fill="currentColor" fillOpacity="0.35" /><path d="M8 15l-4.500 4.500a1.800 1.800 0 0 0 2.500 2.500" /></>,
  spray: <><path d="M8 9h6v12H8Z" fill="currentColor" fillOpacity="0.35" /><path d="M9 9V6h4v3M13 6h3M19 4.500l2-1M19 7h2.500M19 9.500l2 1" /></>,
  drift: <><path d="M4 19c5 0 7-2 8-6s3-6 8-6" /><path d="M16 3.500 20 7l-4 3.500M4 14.500c2.500 0 4-1 5-3" /></>,
  box: <><path d="M4 8l8-4 8 4v8l-8 4-8-4Z" /><path d="M4 8l8 4 8-4M12 12v8" /></>,
  boost: <><path d="M8 8h8l-1 12.500H9Z" fill="currentColor" fillOpacity="0.35" /><path d="M7 8h10M12 8l2-5h2.500M10.500 12.500h3" /></>,
  foam: <><circle cx="9" cy="14" r="4.500" fill="currentColor" fillOpacity="0.35" /><circle cx="15.500" cy="15" r="3.500" /><circle cx="13" cy="8.500" r="3.500" /></>,
  oil: <><path d="M3 16c0-3 3-3 5-4s2-4 5-4 3 3 5 4 3 1 3 4-4 4-9 4-9-1-9-4Z" fill="currentColor" fillOpacity="0.35" /><path d="M8 16h4" /></>,
  flame: <path d="M12 3c1 3.500 5.500 5.500 5.500 10.500a5.500 5.500 0 0 1-11 0c0-2 1-3.500 2-4.500.3 1.500 1 2.300 2 2.500C10 8.500 10.500 5.500 12 3Z" fill="currentColor" fillOpacity="0.35" />,
  hammer: <><path d="M5 4h9l3 3.500-3 2.500H5Z" fill="currentColor" fillOpacity="0.35" /><path d="M9.500 10v10.500" /></>,
  fist: <><path d="M5 11V8.500a1.800 1.800 0 0 1 3.500 0V7a1.800 1.800 0 0 1 3.500 0 1.800 1.800 0 0 1 3.500 0v1.500a1.800 1.800 0 0 1 3.500 0V14a6 6 0 0 1-6 6h-2a6 6 0 0 1-6-6Z" fill="currentColor" fillOpacity="0.35" /><path d="M5 12h6.500a2 2 0 0 1 0 4H9" /></>,
  saber: <><path d="M10 14 20 4" strokeWidth="3.400" /><path d="M4 20l5-5M7 12.500l4.500 4.500" /></>,
  siren: <><path d="M7 17v-4.500a5 5 0 0 1 10 0V17Z" fill="currentColor" fillOpacity="0.35" /><path d="M5 20h14M12 2.500V4.500M4 6l1.500 1.500M20 6l-1.500 1.500" /></>,
  oar: <><path d="M20 4 9.500 14.500" /><path d="M9.500 14.500c-3-.5-5.500 1.500-6.500 6.500 5-1 7-3.500 6.500-6.500Z" fill="currentColor" fillOpacity="0.35" /><path d="M13 20.500c1.500-1 3 1 4.500 0s2.500.5 3.500 0" /></>,
  spool: <><path d="M7 3.500h10M7 20.500h10M8.500 3.500v17M15.500 3.500v17" /><path d="M8.500 8h7M8.500 12h7M8.500 16h7" /></>,
  tub: <><path d="M4 12h16l-2 8.500H6Z" fill="currentColor" fillOpacity="0.35" /><path d="M12 2.500V9M9 6.500l3 3 3-3M7.500 15.500c1.500-1 3 1 4.500 0s3 1 4.500 0" /></>,
  roll: <><path d="M19.500 12a7.500 7.500 0 1 1-2.600-5.700" /><path d="M20 3v4.500h-4.500" /></>,
};

/** Botón que se mantiene: avisa al apretar y al soltar, y no se queda puesto si desaparece. */
function HoldKey({ button: { id, icon, label, at, rest = 0, key }, isTouch, onHold }: { button: PadButtonHud; isTouch: boolean; onHold: (id: string, down: boolean) => void }) {
  const down = useRef(false), hold = useRef(onHold);
  useEffect(() => { hold.current = onHold; }, [onHold]);
  const set = (on: boolean) => { if (down.current === on) return; down.current = on; hold.current(id, on); };
  useEffect(() => () => { if (down.current) hold.current(id, false); }, [id]);
  return (
    <button
      type="button" aria-label={label} data-testid={`pad-${id}`} className={cn("act-pad-btn is-hold", `is-${at}`, rest > 0 && "is-resting")}
      onPointerDown={(event) => { if (event.button !== 0) return; event.preventDefault(); event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); navigator.vibrate?.(8); set(true); }}
      onPointerUp={() => set(false)} onPointerCancel={() => set(false)} onContextMenu={(event) => event.preventDefault()}
      onClick={(event) => { if (event.detail === 0) { set(true); set(false); } }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[icon]}</svg>
      <small>{label}</small>
      {rest > 0 && <i style={{ height: `${Math.min(1, rest) * 100}%` }} />}
      {!isTouch && key && <kbd>{key}</kbd>}
    </button>
  );
}

/** Botones de acción de un minijuego, en cruz bajo el pulgar derecho; o dos grandes, uno por mano. */
export default function PadButtons({ buttons, isTouch, onChoose, onHold }: { buttons: readonly PadButtonHud[]; isTouch: boolean; onChoose: (id: string) => void; onHold: (id: string, down: boolean) => void }) {
  const pair = buttons.some(({ at }) => at === "l" || at === "r");
  return (
    <div className={pair ? "act-pair" : "act-cross"} role="group" aria-label="Acciones">
      {buttons.map(({ id, icon, label, at, on, rest = 0, count, key, hold }) => (hold ? <HoldKey key={id} button={{ id, icon, label, at, rest, key }} isTouch={isTouch} onHold={onHold} /> : (
        <button
          key={id} type="button" aria-label={label} aria-pressed={on} data-testid={`pad-${id}`}
          className={cn("act-pad-btn", `is-${at}`, on && "is-on", (rest > 0 || count === 0) && "is-resting")}
          onPointerDown={(event) => { event.preventDefault(); event.stopPropagation(); navigator.vibrate?.(8); onChoose(id); }}
          onContextMenu={(event) => event.preventDefault()}
          onClick={(event) => { if (event.detail === 0) onChoose(id); }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[icon]}</svg>
          {rest > 0 && <i style={{ height: `${Math.min(1, rest) * 100}%` }} />}
          {pair && <small>{label}</small>}
          {count !== undefined && <b>{count}</b>}
          {!isTouch && key && <kbd>{key}</kbd>}
        </button>
      )))}
    </div>
  );
}

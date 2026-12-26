import type { ReactNode } from "react";
import type { PadButtonHud } from "@/game/campActivities";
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
  roll: <><path d="M19.500 12a7.500 7.500 0 1 1-2.600-5.700" /><path d="M20 3v4.500h-4.500" /></>,
};

/** Botones de acción de un minijuego, en cruz bajo el pulgar derecho. */
export default function PadButtons({ buttons, isTouch, onChoose }: { buttons: readonly PadButtonHud[]; isTouch: boolean; onChoose: (id: string) => void }) {
  return (
    <div className="act-cross" role="group" aria-label="Acciones">
      {buttons.map(({ id, icon, label, at, on, rest = 0, count, key }) => (
        <button
          key={id} type="button" aria-label={label} aria-pressed={on} data-testid={`pad-${id}`}
          className={cn("act-pad-btn", `is-${at}`, on && "is-on", (rest > 0 || count === 0) && "is-resting")}
          onPointerDown={(event) => { event.preventDefault(); event.stopPropagation(); navigator.vibrate?.(8); onChoose(id); }}
          onContextMenu={(event) => event.preventDefault()}
          onClick={(event) => { if (event.detail === 0) onChoose(id); }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[icon]}</svg>
          {rest > 0 && <i style={{ height: `${Math.min(1, rest) * 100}%` }} />}
          {count !== undefined && <b>{count}</b>}
          {!isTouch && key && <kbd>{key}</kbd>}
        </button>
      ))}
    </div>
  );
}

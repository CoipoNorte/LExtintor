import { useRef } from "react";
import type { ActivityHud } from "@/game/campActivities";
import { bindings, keyLabel } from "@/game/controls";
import { cn } from "@/utils/cn";
import { PauseIcon } from "./Icons";

export interface ActivityControls {
  onPress: (down: boolean) => void;
  onLook: (dx: number, dy: number) => void;
  onAction: () => void;
  onLeave: () => void;
}

/** Comentario de quien acompaña: se escribe solo y no detiene nada. */
export function Caption({ caption }: { caption: NonNullable<ActivityHud["caption"]> }) {
  return (
    <p className="act-caption">
      <b>{caption.name}</b>
      <span aria-hidden="true">{caption.text.slice(0, caption.revealed)}</span>
      <span aria-hidden="true" className="invisible">{caption.text.slice(caption.revealed)}</span>
      <span className="sr-only">{caption.text}</span>
    </p>
  );
}

/** Dos lentes redondas sobre fondo oscuro, a la medida de la pantalla. */
function Lenses() {
  return (
    <svg className="act-lens" width="100%" height="100%" aria-hidden="true">
      <mask id="binoculars">
        <rect width="100%" height="100%" fill="#fff" />
        <svg viewBox="22 0 156 130" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
          <circle cx="85" cy="65" r="60" fill="#000" />
          <circle cx="115" cy="65" r="60" fill="#000" />
        </svg>
      </mask>
      <rect width="100%" height="100%" fill="#1c1410" mask="url(#binoculars)" />
    </svg>
  );
}

/**
 * Un rato libre del campamento: toda la pantalla es el mando. Se mantiene, se
 * arrastra o se toca según lo que se esté haciendo.
 */
export default function ActivityLayer({ activity, isTouch, controls, onPause }: {
  activity: ActivityHud; isTouch: boolean; controls: ActivityControls; onPause: () => void;
}) {
  const finger = useRef<{ id: number; x: number; y: number } | null>(null);
  const { result, arrows, aim, caption, hint } = activity;
  const release = (id: number) => {
    if (finger.current?.id !== id) return;
    finger.current = null;
    controls.onPress(false);
  };
  return (
    <div className="act-layer" role="group" aria-label="Rato libre">
      {activity.view === "binoculars" && <Lenses />}
      <div
        className="act-pad"
        data-testid="activity-pad"
        onPointerDown={(event) => {
          if (finger.current || event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          finger.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
          controls.onPress(true);
        }}
        onPointerMove={(event) => {
          const last = finger.current;
          if (last?.id !== event.pointerId) return;
          controls.onLook(event.clientX - last.x, event.clientY - last.y);
          finger.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        }}
        onPointerUp={(event) => release(event.pointerId)}
        onPointerCancel={(event) => release(event.pointerId)}
        onContextMenu={(event) => event.preventDefault()}
      />
      {aim && <span className="act-aim" style={{ left: `${aim.x * 100}%`, top: `${aim.y * 100}%` }} />}
      {arrows && (
        <div className="act-arrows" aria-label={`Flechas: ${arrows.left}. Puntos: ${arrows.score}`}>
          {Array.from({ length: arrows.total }, (_, i) => <i key={i} className={cn(i >= arrows.left && "is-used")} />)}
          {arrows.score}
        </div>
      )}
      <button type="button" className="hud-btn act-top" onClick={onPause} aria-label="Pausa"><PauseIcon className="h-4 w-4" /></button>
      <div className="act-low">
        {caption && <Caption caption={caption} />}
        {result && <p key={result.text} className={cn("act-result", result.tone === "good" && "is-good")} role="status">{result.text}</p>}
        {hint && <p className={cn("act-hint", hint === "¡AHORA!" && "is-now")}>{isTouch ? hint : hint.replace(/^Toca\b/, `Pulsa ${keyLabel(bindings.interact)}`)}</p>}
        <div className="act-buttons">
          {activity.leave && <button type="button" className="act-btn" onClick={controls.onLeave}>{activity.leave}</button>}
          {activity.action && <button type="button" className="act-btn is-main" onClick={controls.onAction}>{activity.action}</button>}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState, type PointerEvent } from "react";

const REACH = 38;
/** Joystick de la cámara: para caminar mientras el otro pulgar encuadra. */
export default function SnapStick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const finger = useRef<number | null>(null);
  const move = useRef(onMove);
  move.current = onMove;
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const point = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    let [x, y] = [event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2];
    const far = Math.hypot(x, y);
    if (far > REACH) { x *= REACH / far; y *= REACH / far; }
    setKnob({ x, y });
    const still = Math.hypot(x, y) < REACH * 0.16;
    move.current(still ? 0 : x / REACH, still ? 0 : -y / REACH);
  };
  const stop = () => { finger.current = null; setKnob({ x: 0, y: 0 }); move.current(0, 0); };
  useEffect(() => {
    window.addEventListener("blur", stop);
    return () => { window.removeEventListener("blur", stop); move.current(0, 0); };
  }, []);
  return (
    <div className="snap-stick" role="group" aria-label="Joystick para caminar"
      onPointerDown={(event) => { if (event.button || finger.current !== null) return; finger.current = event.pointerId; event.currentTarget.setPointerCapture(event.pointerId); point(event); }}
      onPointerMove={(event) => { if (event.pointerId === finger.current) point(event); }}
      onPointerUp={(event) => { if (event.pointerId === finger.current) stop(); }}
      onPointerCancel={(event) => { if (event.pointerId === finger.current) stop(); }}>
      <span style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}

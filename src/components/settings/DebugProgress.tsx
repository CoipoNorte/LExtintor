import { useState } from "react";
import type { GameEngine } from "@/game/engine";
import { progressKnobs, turnKnob, type Knob } from "@/game/engine/debugKnobs";

/** Qué grupos quedaron abiertos: el panel se abre y se cierra muchas veces. */
const open = new Set<string>(["historia"]);

/** Cada cosa del progreso, por separado: bajar, subir o volver a cero. */
export default function DebugProgress({ engine, onNote }: { engine: GameEngine; onNote: (text: string) => void }) {
  const [, refresh] = useState(0);
  const read = (knob: Knob) => { const n = knob.at(); return knob.show ? knob.show(n) : `${n} de ${knob.top}`; };
  const turn = (knob: Knob, way: -1 | 0 | 1, stage?: boolean) => () => {
    turnKnob(knob, way);
    if (stage) engine.debug.debugRemount();
    engine.report.emitHud();
    onNote(`${knob.label}: ${read(knob)}.`);
    refresh((n) => n + 1);
  };
  return (
    <>
      {progressKnobs(engine).map(({ id, title, knobs, stage }) => (
        <details key={id} className="knobs" open={open.has(id)} onToggle={(event) => { if (event.currentTarget.open) open.add(id); else open.delete(id); }}>
          <summary>{title}</summary>
          <ul>
            {knobs.map((knob) => (
              <li key={knob.id}>
                <span><b>{knob.label}</b><small>{read(knob)}</small></span>
                <button type="button" aria-label={`Bajar ${knob.label}`} disabled={knob.at() <= 0} onClick={turn(knob, -1, stage)}>−</button>
                <button type="button" aria-label={`Subir ${knob.label}`} disabled={knob.at() >= knob.top} onClick={turn(knob, 1, stage)}>+</button>
                <button type="button" aria-label={`Reiniciar ${knob.label}`} disabled={knob.at() <= 0} onClick={turn(knob, 0, stage)}>↺</button>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </>
  );
}

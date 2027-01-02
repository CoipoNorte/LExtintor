import { useState } from "react";
import type { GameEngine } from "@/game/engine";
import { trainingSheet, type TrainingGroup } from "@/game/rules/trainingSheet";
import { ExtinguisherIcon } from "../ui/Icons";
import { MenuHeader, Modal, Tabs, useEscape } from "../ui/Menu";

/** «Mi entrenamiento»: qué tengo, qué hace el siguiente nivel, cuánto cuesta y quién lo enseña. */
export function TrainingModal({ engine, onClose }: { engine: GameEngine; onClose: () => void }) {
  const groups = trainingSheet(engine.upgrades.skills, engine.purse, engine.upgrades.missions);
  const [tab, setTab] = useState<TrainingGroup["id"]>("self");
  useEscape(true, onClose);
  const coins = engine.coins.left, { rows, label } = groups.find((g) => g.id === tab)!;
  return (
    <Modal label="Mi entrenamiento">
      <MenuHeader icon={ExtinguisherIcon} title="Mi entrenamiento" subtitle={coins === 1 ? "1 moneda en la bolsa" : `${coins} monedas en la bolsa`} onClose={onClose} />
      <div className="mt-4 space-y-3">
        <Tabs label="Qué se entrena" value={tab} onChange={setTab} items={groups.map(({ id, label: name }) => ({ id, label: name }))} />
        <ul className="training-list" aria-label={label}>
          {rows.map((row) => (
            <li key={row.id}>
              <div className="training-top"><b>{row.label}</b><span>{row.level} de {row.top}</span></div>
              <div className="training-bar" role="progressbar" aria-label={row.label} aria-valuemin={0} aria-valuemax={row.top} aria-valuenow={row.level}><i style={{ width: `${row.level / row.top * 100}%` }} /></div>
              <p>{row.next ? <>Siguiente: {row.next}.</> : "Al máximo. Nada que agregar."}</p>
              <p className="training-who">{row.price !== null && <b className={row.price > coins ? "is-short" : undefined}>{row.price} monedas</b>}{row.who}</p>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}

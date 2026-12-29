import { useMemo, useState } from "react";
import { cn } from "@/utils/cn";
import { agenda, DAY_BONUS, WEEK_BONUS, ZONE_LABEL, ZONES, type Job } from "@/game/rules/agenda";
import { today } from "@/game/arcade/flat/talks";
import { CoinBag } from "@/game/rules/casino";
import type { ScenarioId } from "@/game/world/scenarios";
import { zoneRows, type ZoneRow } from "@/game/rules/zonePanel";
import { AlbumIcon, CheckIcon, PlayIcon, TokenIcon } from "../ui/Icons";
import { MenuAction, MenuHeader, MenuSection, Modal, Tabs, useEscape } from "../ui/Menu";

type Leaf = "hoy" | "semana" | "mes" | "zonas";
const Meter = ({ have, need }: { have: number; need: number }) => <div className="bag-meter" aria-hidden="true"><i style={{ width: `${need ? Math.min(100, (have / need) * 100) : 100}%` }} /></div>;

function Jobs({ list, bonus, note }: { list: Array<{ job: Job; n: number; done: boolean }>; bonus: number; note: string }) {
  const left = list.filter((item) => !item.done).length;
  return (
    <>
      <ul className="agenda-jobs">
        {list.map(({ job, n, done }) => (
          <li key={job.id} className={cn(done && "is-done")}>
            <span className="agenda-tick" aria-hidden="true">{done && <CheckIcon className="h-4 w-4" />}</span>
            <div>
              <b>{job.text}</b>
              <small>{done ? "Hecho." : job.hint}</small>
              {!done && job.goal > 1 && <Meter have={n} need={job.goal} />}
            </div>
            <span className="agenda-pay"><span className="hud-coins"><i aria-hidden="true" />{job.coins}</span>{job.goal > 1 && !done && <small>{n} de {job.goal}</small>}</span>
          </li>
        ))}
      </ul>
      <p className="set-note px-1">{left ? `${note} Al completarla, ${bonus} monedas más.` : "Completa. ¡Buen trabajo!"}</p>
    </>
  );
}

function Month() {
  const now = new Date();
  const day = today(now);
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const start = day - now.getDate() + 1;
  const blank = (first.getDay() + 6) % 7;
  const full = Array.from({ length: days }, (_, i) => agenda.stamps.get(start + i) ?? 0);
  return (
    <MenuSection title={first.toLocaleDateString("es-CL", { month: "long", year: "numeric" }).replace(/^./, (c) => c.toUpperCase())} action={<b className="set-name">{full.filter((n) => n >= 4).length} días completos</b>}>
      <div className="agenda-month">
        {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => <b key={i} aria-hidden="true">{d}</b>)}
        {Array.from({ length: blank }, (_, i) => <span key={`b${i}`} />)}
        {full.map((n, i) => (
          <span key={i} className={cn("agenda-day", start + i === day && "is-today", n >= 4 && "is-full")} aria-label={`Día ${i + 1}: ${n} de 4`}>
            {i + 1}<em aria-hidden="true">{[0, 1, 2, 3].map((k) => <i key={k} className={cn(k < n && "on")} />)}</em>
          </span>
        ))}
      </div>
      <p className="set-note px-1">Cada punto es un encargo del día. Los lunes cambia la semana.</p>
    </MenuSection>
  );
}

const Row = ({ row }: { row: ZoneRow }) => (
  <li>
    {row.token && <TokenIcon id={row.token} className="h-8 w-8" />}
    <div><b>{row.label}<span>{row.token ? row.have : `${row.have} de ${row.need}`}</span></b><Meter have={row.have} need={row.need} /><small>{row.note}</small></div>
  </li>
);

/** Agenda: encargos del día y de la semana, el mes y lo que falta en cada zona. */
export default function AgendaModal({ zone, onClose }: { zone: ScenarioId | null; onClose: () => void }) {
  const [leaf, setLeaf] = useState<Leaf>("hoy");
  const [at, setAt] = useState<ScenarioId>(zone ?? "forest");
  useEscape(true, onClose);
  const coins = useMemo(() => CoinBag.load().left, []);
  const rows = useMemo(() => zoneRows(at), [at]);
  return (
    <Modal label="Agenda">
      <MenuHeader icon={AlbumIcon} tone="bg-ember" title="Agenda" subtitle={`${coins} ${coins === 1 ? "moneda" : "monedas"} en la bolsa`} onClose={onClose} />
      <div className="bag-tabs">
        <Tabs label="Hojas de la agenda" value={leaf} onChange={setLeaf} items={[{ id: "hoy", label: "Hoy" }, { id: "semana", label: "Semana" }, { id: "mes", label: "Mes" }, { id: "zonas", label: "Zonas" }]} />
      </div>
      {leaf === "hoy" && <Jobs list={agenda.daily} bonus={DAY_BONUS} note="Mañana hay otra lista." />}
      {leaf === "semana" && <Jobs list={agenda.weekly} bonus={WEEK_BONUS} note="Hay tiempo hasta el domingo." />}
      {leaf === "mes" && <Month />}
      {leaf === "zonas" && (
        <div className="space-y-3">
          <div className="agenda-zones" role="group" aria-label="Zona">
            {ZONES.map((id) => <button key={id} type="button" aria-pressed={at === id} onClick={() => setAt(id)}>{ZONE_LABEL[id]}</button>)}
          </div>
          {rows.goals.length > 0 && <MenuSection title="Por hacer"><ul className="agenda-rows">{rows.goals.map((row) => <Row key={row.id} row={row} />)}</ul></MenuSection>}
          <MenuSection title="Emblemas"><ul className="agenda-rows">{rows.tokens.map((row) => <Row key={row.id} row={row} />)}</ul></MenuSection>
        </div>
      )}
      <MenuAction variant="primary" icon={PlayIcon} title="Volver" onClick={onClose} className="mt-3" />
    </Modal>
  );
}

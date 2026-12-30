import { useEffect, useMemo, useRef, useState } from "react";
import type { HeroId } from "@/game/actors/hero";
import { ACTION_LABELS, catalogOf, MODEL_CLASSES, type CatalogItem, type ModelClass, type StageAction } from "@/game/render/modelCatalog";
import { ModelStage } from "@/game/render/modelStage";
import { ArrowRightIcon } from "../ui/Icons";

const wrap = (index: number, length: number) => (index + length) % length;
const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Se vuelve a abrir por donde se dejó. */
let last: { kind: ModelClass; group: string; index: number } = { kind: "heroes", group: "", index: 0 };

/** Todos los modelos del juego, por clase y por lugar. En partida, además, se usan o se traen al mapa. */
export default function ModelInspector({ onHero, onWear, onBring }: {
  onHero?: (id: HeroId) => void;
  onWear?: (item: CatalogItem) => void;
  onBring?: (item: CatalogItem, look: number) => void;
}) {
  const [kind, setKind] = useState(last.kind), [groupId, setGroupId] = useState(last.group), [index, setIndex] = useState(last.index);
  const [look, setLook] = useState(0), [action, setAction] = useState<StageAction>("idle"), [find, setFind] = useState(""), [broken, setBroken] = useState(false);
  const box = useRef<HTMLDivElement>(null), stage = useRef<ModelStage | null>(null);
  const groups = useMemo(() => catalogOf(kind), [kind]), group = groups.find((g) => g.id === groupId) ?? groups[0];
  const all = useMemo(() => group.items(), [group]), items = find ? all.filter((i) => plain(i.name).includes(plain(find))) : all, at = Math.min(index, Math.max(0, items.length - 1)), item = items[at] as CatalogItem | undefined;
  const looks = item?.looks ?? 1;

  useEffect(() => {
    if (!box.current) return;
    try { stage.current = new ModelStage(box.current, true); } catch { setBroken(true); }
    return () => { stage.current?.dispose(); stage.current = null; };
  }, []);
  useEffect(() => {
    last = { kind, group: group.id, index: at };
    if (item) try { stage.current?.show((mobile) => item.build(mobile, look)); setBroken(false); } catch { setBroken(true); }
  }, [item, look]);
  useEffect(() => { stage.current?.setAction(action); }, [action, item]);

  const go = (to: number) => { setIndex(to); setLook(0); setAction("idle"); };
  const pickKind = (id: ModelClass) => { setKind(id); setGroupId(""); setFind(""); go(0); };
  const move = (by: number) => { if (items.length) go(wrap(at + by, items.length)); };
  return (
    <div className="inspector">
      <div className="chips" role="group" aria-label="Clases">
        {MODEL_CLASSES.map((c) => <button key={c.id} type="button" aria-pressed={c.id === kind} onClick={() => pickKind(c.id)}>{c.label}</button>)}
      </div>
      <div className="cast">
        <div className="cast-view">
          <div ref={box} className="cast-stage is-inspect" style={{ ["--tone" as string]: "#e7c58c" }} role="img" aria-label={item?.name ?? "Modelo"} />
          <button type="button" className="cast-arrow is-back" onClick={() => move(-1)} aria-label="Anterior"><ArrowRightIcon className="h-5 w-5" /></button>
          <button type="button" className="cast-arrow" onClick={() => move(1)} aria-label="Siguiente"><ArrowRightIcon className="h-5 w-5" /></button>
          <div className="cast-zoom">
            <button type="button" onClick={() => stage.current?.zoomBy(1.25)} aria-label="Acercar">+</button>
            <button type="button" onClick={() => stage.current?.zoomBy(0.8)} aria-label="Alejar">−</button>
          </div>
          <span className="cast-count tabular">{items.length ? at + 1 : 0} / {items.length}</span>
        </div>
        <div className="cast-info">
          <b aria-live="polite">{item?.name ?? "Nada por aquí"}</b>
          <p>{broken ? "Este modelo no se pudo dibujar." : item?.note ?? "Prueba con otra colección u otro nombre."}</p>
          <label className="cast-select"><span>De</span>
            <select value={group.id} onChange={(event) => { setGroupId(event.target.value); setFind(""); go(0); }}>{groups.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}</select>
          </label>
          <label className="cast-select"><span>Modelo</span>
            <select value={at} onChange={(event) => go(Number(event.target.value))}>{items.map((entry, i) => <option key={entry.id} value={i}>{entry.name}</option>)}</select>
          </label>
          {all.length > 12 && <input type="search" className="debug-select mt-2" placeholder="Buscar en esta colección" aria-label="Buscar modelo" value={find} onChange={(event) => { setFind(event.target.value); go(0); }} />}
          {looks > 1 && (
            <div className="debug-row mt-2">
              <button type="button" className="pill" onClick={() => setLook(wrap(look - 1, looks))}>‹</button>
              <span className="set-name tabular">Versión {look + 1} de {looks}</span>
              <button type="button" className="pill" onClick={() => setLook(wrap(look + 1, looks))}>›</button>
            </div>
          )}
          {!!item?.actions.length && (
            <div className="chips is-actions" role="group" aria-label="Animaciones">
              {item.actions.map((id) => <button key={id} type="button" aria-pressed={action === id} onClick={() => setAction(id)}>{ACTION_LABELS[id]}</button>)}
            </div>
          )}
          {item && (onHero || onWear || onBring) && (
            <div className="debug-row mt-2">
              {item.hero && onHero && <button type="button" className="pill is-main" onClick={() => onHero(item.hero!)}>Jugar con este</button>}
              {item.wear && onWear && <button type="button" className="pill is-main" onClick={() => onWear(item)}>Ponérmelo</button>}
              {onBring && kind !== "scenes" && <button type="button" className="pill" onClick={() => onBring(item, look)}>Traer al mapa</button>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

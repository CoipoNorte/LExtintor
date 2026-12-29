import { useEffect, useMemo, useRef, useState } from "react";
import { HEROES, heroInfo, isUnlocked, type HeroId, type WhoId } from "@/game/actors/hero";
import { ACTION_LABELS, heroModel, modelCatalog, type StageAction } from "@/game/render/modelCatalog";
import { ModelStage } from "@/game/render/modelStage";
import { cn } from "@/utils/cn";
import type { HeroPortraits } from "@/hooks/useHeroPortraits";
import { MenuHeader, Modal, Tabs } from "../ui/Menu";
import { ArrowRightIcon, LockIcon, MomoMark, SparkIcon } from "../ui/Icons";

type Step = "who" | "outfit" | "models";
const CAST: WhoId[] = [...new Set(HEROES.map((hero) => hero.who))];
const outfitsOf = (who: WhoId) => HEROES.filter((hero) => hero.who === who);
const wrap = (index: number, length: number) => (index + length) % length;

/** Vestuario en tres pasos: quién sale, con qué ropa y un paseo por todos los modelos. */
export function HeroModal({ value, unlocked, portraits, onChange, onClose }: {
  value: HeroId;
  unlocked: ReadonlySet<HeroId>;
  portraits: HeroPortraits;
  onChange: (id: HeroId) => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState<Step>("who");
  const [shown, setShown] = useState<HeroId>(value);
  const [groupId, setGroupId] = useState("heroes");
  const [index, setIndex] = useState(0);
  const [action, setAction] = useState<StageAction>("idle");
  const [broken, setBroken] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<ModelStage | null>(null);

  const hero = heroInfo(shown);
  const open = isUnlocked(hero, unlocked);
  const outfits = outfitsOf(hero.who);
  const inspecting = step === "models";
  const catalog = useMemo(() => (inspecting ? modelCatalog() : null), [inspecting]);
  const group = catalog?.find((item) => item.id === groupId);
  const item = group?.items[index];

  useEffect(() => {
    if (!box.current) return;
    try {
      stage.current = new ModelStage(box.current, inspecting);
    } catch {
      setBroken(true); // sin WebGL quedan las fotos y los textos
    }
    return () => {
      stage.current?.dispose();
      stage.current = null;
    };
  }, [inspecting]);

  useEffect(() => {
    if (inspecting) {
      if (item) stage.current?.show(item.build);
    } else stage.current?.show((mobile) => heroModel(shown, mobile), !open);
  }, [inspecting, item, shown, open]);

  useEffect(() => { stage.current?.setAction(action); }, [action, inspecting, item, shown]);

  const move = (by: number) => {
    if (inspecting) {
      if (group) setIndex(wrap(index + by, group.items.length));
      setAction("idle");
    } else if (step === "who") {
      const who = CAST[wrap(CAST.indexOf(hero.who) + by, CAST.length)];
      setShown(heroInfo(value).who === who ? value : outfitsOf(who)[0].id);
    } else {
      const next = outfits[wrap(outfits.indexOf(hero) + by, outfits.length)];
      setShown(next.id);
      if (isUnlocked(next, unlocked)) onChange(next.id);
    }
  };
  const pickGroup = (id: string) => {
    setGroupId(id);
    setIndex(0);
    setAction("idle");
  };
  const name = inspecting ? item?.name : !open ? "???" : step === "who" ? hero.name : hero.outfit;
  // En «Personaje» basta con el mapa; el cómo se cuenta en «Traje».
  const map = hero.from?.map;
  const note = inspecting ? item?.note : open ? hero.about : step === "who" ? "Todavía no lo conoces." : hero.unlock;
  const origin = inspecting ? null : step === "who" ? (map ? `Se consigue en: ${map}` : "Desde el principio")
    : !hero.from ? "Tuyo desde el principio" : open ? `Desbloqueado en ${map}. ${hero.from.how}` : `Mapa: ${map}`;
  const count = inspecting ? group?.items.length ?? 1 : step === "who" ? CAST.length : outfits.length;
  const at = inspecting ? index : step === "who" ? CAST.indexOf(hero.who) : outfits.indexOf(hero);

  return (
    <Modal label="Personajes" wide>
      <MenuHeader icon={MomoMark} title={inspecting ? "Inspector de modelos" : "¿Quién sale hoy?"} onClose={onClose} />
      <Tabs label="Pasos" value={step} onChange={(next) => { setStep(next); setAction("idle"); }}
        items={[{ id: "who", label: "Personaje" }, { id: "outfit", label: "Traje" }, { id: "models", label: "Modelos" }]} />

      <div className="cast">
        <div className="cast-view">
          <div ref={box} className={cn("cast-stage", inspecting && "is-inspect")} style={{ ["--tone" as string]: inspecting ? "#e7c58c" : hero.color }}
            role="img" aria-label={name ?? "Modelo"}>
            {broken && portraits?.[shown] && !inspecting && <img src={portraits[shown]} alt="" draggable={false} />}
          </div>
          {!inspecting && !open && <LockIcon className="cast-lock h-9 w-9" />}
          <button type="button" className="cast-arrow is-back" onClick={() => move(-1)} aria-label="Anterior"><ArrowRightIcon className="h-5 w-5" /></button>
          <button type="button" className="cast-arrow" onClick={() => move(1)} aria-label="Siguiente"><ArrowRightIcon className="h-5 w-5" /></button>
          {inspecting && (
            <div className="cast-zoom">
              <button type="button" onClick={() => stage.current?.zoomBy(1.25)} aria-label="Acercar">+</button>
              <button type="button" onClick={() => stage.current?.zoomBy(0.8)} aria-label="Alejar">−</button>
            </div>
          )}
          <span className="cast-count tabular">{at + 1} / {count}</span>
        </div>

        <div className="cast-info">
          <b aria-live="polite">{name}</b>
          <p>{note}</p>
          {origin && <p className="cast-origin" data-testid="hero-origin">{origin}</p>}

          {step === "who" && (open
            ? <button type="button" className="pill is-main" onClick={() => { onChange(shown); setStep("outfit"); }}>{heroInfo(value).who === hero.who ? "Ver sus trajes" : `Elegir a ${hero.name}`}</button>
            : <button type="button" className="pill" onClick={() => setStep("outfit")}>Ver sus trajes</button>)}

          {step === "outfit" && (
            <div className="hero-row" role="group" aria-label="Trajes">
              {outfits.map((outfit) => ({ outfit, open: isUnlocked(outfit, unlocked) })).map(({ outfit, open }) => (
                <button key={outfit.id} type="button" data-testid={`skin-${outfit.id}`} aria-pressed={value === outfit.id}
                  aria-label={open ? `${outfit.name}, ${outfit.outfit}` : `Bloqueado. ${outfit.unlock}`}
                  className={cn("hero-pick", shown === outfit.id && "is-shown", value === outfit.id && "is-on", !open && "is-locked")}
                  onClick={() => { setShown(outfit.id); if (open) onChange(outfit.id); }}>
                  {portraits?.[outfit.id] && <img src={portraits[outfit.id]} alt="" draggable={false} />}
                  {!open && <LockIcon className="h-5 w-5" />}
                </button>
              ))}
            </div>
          )}

          {inspecting && catalog && (
            <>
              <div className="chips" role="group" aria-label="Colecciones">
                {catalog.map((entry) => <button key={entry.id} type="button" aria-pressed={entry.id === groupId} onClick={() => pickGroup(entry.id)}>{entry.label}</button>)}
              </div>
              <label className="cast-select">
                <span>Modelo</span>
                <select value={index} onChange={(event) => { setIndex(Number(event.target.value)); setAction("idle"); }}>
                  {group?.items.map((entry, i) => <option key={entry.id} value={i}>{entry.name}</option>)}
                </select>
              </label>
              {!!item?.actions.length && (
                <div className="chips is-actions" role="group" aria-label="Animaciones">
                  {item.actions.map((id) => <button key={id} type="button" aria-pressed={action === id} onClick={() => setAction(id)}>{ACTION_LABELS[id]}</button>)}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}

/** Celebración al ganar un personaje nuevo. */
export function RewardModal({ id, portrait, onUse, onClose }: { id: HeroId; portrait?: string; onUse: () => void; onClose: () => void }) {
  const hero = heroInfo(id);
  const suit = !!hero.key;
  return (
    <Modal label={suit ? "Traje nuevo" : "Personaje nuevo"}>
      <div className="reward">
        <p><SparkIcon className="h-5 w-5" /> {suit ? "¡Traje nuevo!" : "¡Personaje nuevo!"}</p>
        <span className="hero-stage portrait-in" style={{ background: `radial-gradient(circle at 50% 70%, #fffaf0, ${hero.color}88)` }}>
          {portrait && <img src={portrait} alt={hero.name} draggable={false} />}
        </span>
        <h2>{suit ? hero.outfit : hero.name}</h2>
        <i>{hero.title}</i>
        <small>{hero.about}{!suit && " Viene con dos trajes, sus propios andares y su propio final en la azotea."}</small>
        <div className="mt-4 grid w-full grid-cols-2 gap-3">
          <button type="button" className="pill" onClick={onClose}>Más tarde</button>
          <button type="button" className="pill is-main" onClick={onUse}>Usar ahora</button>
        </div>
      </div>
    </Modal>
  );
}

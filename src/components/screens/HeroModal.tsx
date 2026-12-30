import { useEffect, useRef, useState } from "react";
import { HEROES, heroInfo, isUnlocked, type HeroId, type WhoId } from "@/game/actors/hero";
import { heroModel } from "@/game/render/modelCatalog";
import { ModelStage } from "@/game/render/modelStage";
import { cn } from "@/utils/cn";
import type { HeroPortraits } from "@/hooks/useHeroPortraits";
import { MenuHeader, Modal, Tabs } from "../ui/Menu";
import { ArrowRightIcon, LockIcon, MomoMark, SparkIcon } from "../ui/Icons";

type Step = "who" | "outfit";
const CAST: WhoId[] = [...new Set(HEROES.map((hero) => hero.who))];
const outfitsOf = (who: WhoId) => HEROES.filter((hero) => hero.who === who);
const wrap = (index: number, length: number) => (index + length) % length;

/** Vestuario en dos pasos: quién sale y con qué ropa. */
export function HeroModal({ value, unlocked, portraits, onChange, onClose, title = "¿Quién sale hoy?" }: {
  value: HeroId;
  unlocked: ReadonlySet<HeroId>;
  portraits: HeroPortraits;
  onChange: (id: HeroId) => void;
  onClose: () => void;
  title?: string;
}) {
  const [step, setStep] = useState<Step>("who");
  const [shown, setShown] = useState<HeroId>(value);
  const [broken, setBroken] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<ModelStage | null>(null);

  const hero = heroInfo(shown);
  const open = isUnlocked(hero, unlocked);
  const outfits = outfitsOf(hero.who);

  useEffect(() => {
    if (!box.current) return;
    try {
      stage.current = new ModelStage(box.current, false);
    } catch {
      setBroken(true); // sin WebGL quedan las fotos y los textos
    }
    return () => {
      stage.current?.dispose();
      stage.current = null;
    };
  }, []);

  useEffect(() => { stage.current?.show((mobile) => heroModel(shown, mobile), !open); }, [shown, open]);

  const move = (by: number) => {
    if (step === "who") {
      const who = CAST[wrap(CAST.indexOf(hero.who) + by, CAST.length)];
      setShown(heroInfo(value).who === who ? value : outfitsOf(who)[0].id);
    } else {
      const next = outfits[wrap(outfits.indexOf(hero) + by, outfits.length)];
      setShown(next.id);
      if (isUnlocked(next, unlocked)) onChange(next.id);
    }
  };
  const name = !open ? "???" : step === "who" ? hero.name : hero.outfit;
  // En «Personaje» basta con el mapa; el cómo se cuenta en «Traje».
  const map = hero.from?.map;
  const note = open ? hero.about : step === "who" ? "Todavía no lo conoces." : hero.unlock;
  const origin = step === "who" ? (map ? `Se consigue en: ${map}` : "Desde el principio")
    : !hero.from ? "Tuyo desde el principio" : open ? `Desbloqueado en ${map}. ${hero.from.how}` : `Mapa: ${map}`;
  const count = step === "who" ? CAST.length : outfits.length;
  const at = step === "who" ? CAST.indexOf(hero.who) : outfits.indexOf(hero);

  return (
    <Modal label="Personajes" wide>
      <MenuHeader icon={MomoMark} title={title} onClose={onClose} />
      <Tabs label="Pasos" value={step} onChange={setStep}
        items={[{ id: "who", label: "Personaje" }, { id: "outfit", label: "Traje" }]} />

      <div className="cast">
        <div className="cast-view">
          <div ref={box} className="cast-stage" style={{ ["--tone" as string]: hero.color }}
            role="img" aria-label={name ?? "Modelo"}>
            {broken && portraits?.[shown] && <img src={portraits[shown]} alt="" draggable={false} />}
          </div>
          {!open && <LockIcon className="cast-lock h-9 w-9" />}
          <button type="button" className="cast-arrow is-back" onClick={() => move(-1)} aria-label="Anterior"><ArrowRightIcon className="h-5 w-5" /></button>
          <button type="button" className="cast-arrow" onClick={() => move(1)} aria-label="Siguiente"><ArrowRightIcon className="h-5 w-5" /></button>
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

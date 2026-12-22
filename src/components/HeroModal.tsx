import { useState } from "react";
import { HEROES, heroInfo, type HeroId } from "@/game/hero";
import { cn } from "@/utils/cn";
import type { HeroPortraits } from "@/hooks/useHeroPortraits";
import { MenuHeader, Modal } from "./Menu";
import { LockIcon, MomoMark, SparkIcon } from "./Icons";

/** Vestuario: los pelajes de Momo y los personajes que se van ganando. */
export function HeroModal({ value, unlocked, portraits, onChange, onClose }: {
  value: HeroId;
  unlocked: ReadonlySet<HeroId>;
  portraits: HeroPortraits;
  onChange: (id: HeroId) => void;
  onClose: () => void;
}) {
  const [shown, setShown] = useState<HeroId>(value);
  const hero = heroInfo(shown);
  const open = !hero.unlock || unlocked.has(shown);
  return (
    <Modal label="Personajes" wide>
      <MenuHeader icon={MomoMark} title="¿Quién sale hoy?" onClose={onClose} />
      <div className="hero-show">
        <span className={cn("hero-stage", !open && "is-locked")} style={{ background: `radial-gradient(circle at 50% 70%, #fffaf0, ${hero.color}66)` }}>
          {portraits?.[shown] && <img src={portraits[shown]} alt={open ? hero.name : "Personaje bloqueado"} draggable={false} />}
          {!open && <LockIcon className="h-9 w-9" />}
        </span>
        <div>
          <b>{open ? hero.name : "???"}</b>
          <i>{open ? hero.title : "Todavía por descubrir"}</i>
          <p>{open ? hero.about : hero.unlock}</p>
        </div>
      </div>
      <div className="hero-row" role="group" aria-label="Personajes">
        {HEROES.map((item) => {
          const has = !item.unlock || unlocked.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`skin-${item.id}`}
              aria-pressed={value === item.id}
              aria-label={has ? `${item.name}, ${item.title}` : `Bloqueado. ${item.unlock}`}
              className={cn("hero-pick", shown === item.id && "is-shown", value === item.id && "is-on", !has && "is-locked")}
              onClick={() => {
                setShown(item.id);
                if (has) onChange(item.id);
              }}
            >
              {portraits?.[item.id] && <img src={portraits[item.id]} alt="" draggable={false} />}
              {!has && <LockIcon className="h-5 w-5" />}
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

/** Celebración al ganar un personaje nuevo. */
export function RewardModal({ id, portrait, onUse, onClose }: { id: HeroId; portrait?: string; onUse: () => void; onClose: () => void }) {
  const hero = heroInfo(id);
  return (
    <Modal label="Personaje nuevo">
      <div className="reward">
        <p><SparkIcon className="h-5 w-5" /> ¡Personaje nuevo!</p>
        <span className="hero-stage portrait-in" style={{ background: `radial-gradient(circle at 50% 70%, #fffaf0, ${hero.color}88)` }}>
          {portrait && <img src={portrait} alt={hero.name} draggable={false} />}
        </span>
        <h2>{hero.name}</h2>
        <i>{hero.title}</i>
        <small>{hero.about} Tiene sus propios andares y su propio final en la azotea.</small>
        <div className="mt-4 grid w-full grid-cols-2 gap-3">
          <button type="button" className="pill" onClick={onClose}>Más tarde</button>
          <button type="button" className="pill is-main" onClick={onUse}>Usar ahora</button>
        </div>
      </div>
    </Modal>
  );
}

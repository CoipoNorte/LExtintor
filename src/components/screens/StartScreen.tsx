import type { ReactNode } from "react";
import type { RunSave } from "@/game/save/progress";
import type { SaveStatus } from "@/hooks/useProgress";
import type { HeroInfo } from "@/game/actors/hero";
import { nextStep } from "@/game/rules/journey";
import { formatScore } from "@/game/save/storage";
import SaveIndicator from "../hud/SaveIndicator";
import { ArrowRightIcon, BugIcon, ExitIcon, FlameIcon, GearIcon, HelpIcon, MomoMark, TrophyIcon } from "../ui/Icons";

interface StartScreenProps {
  best: number | null;
  /** Aventura: el mundo que se va descubriendo. */
  onAdventure: () => void;
  /** Arcade: partidas rápidas por puntos. */
  onArcade: () => void;
  onRecords: () => void;
  onHero: () => void;
  onSettings: () => void;
  onHelp: () => void;
  savedRun: RunSave | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  ready: boolean;
  hero: HeroInfo;
  portrait: string | undefined;
  onExit: () => void;
  /** Con el modo debug activado, ocupa el sitio de Salir. */
  onDebug?: () => void;
  /** Primera visita: se propone empezar por el tutorial. */
  firstTime: boolean;
  onTutorial: () => void;
  onDismiss: () => void;
}

/** Portada: el diorama vive detrás y todo lo demás cabe en una sola pantalla. */
export default function StartScreen({
  best, onAdventure, onArcade, onRecords, onHero, onSettings, onHelp, savedRun, saveStatus, saveError, ready, hero, portrait, onExit, onDebug, firstTime, onTutorial, onDismiss,
}: StartScreenProps) {
  return (
    <section className="home">
      <header className="home-logo">
        <span>Animales, extintores y buenas ideas</span>
        <h1>Patitas <em>al Rescate</em></h1>
      </header>
      <div className="home-sheet paper">
        <button type="button" className="home-hero" onClick={onHero} aria-label={`Personaje: ${hero.name}. Cambiar`}>
          <span className="home-face">{portrait ? <img src={portrait} alt="" data-testid="hero-portrait" draggable={false} /> : <MomoMark className="h-16 w-16" />}</span>
          <span className="min-w-0 flex-1">
            <small>Tu bombero</small>
            <b>{hero.name}</b>
            <i>{hero.title}</i>
          </span>
          <span className="home-swap">Cambiar</span>
        </button>

        {firstTime && ready && (
          <div className="home-first" role="note">
            <p><b>¿Primera vez aquí?</b>El Profesor Mara te enseña a usar los extintores.</p>
            <button type="button" className="go" onClick={onTutorial}>Ir al tutorial</button>
            <button type="button" className="no" aria-label="Ahora no" onClick={onDismiss}>✕</button>
          </div>
        )}

        <button type="button" onClick={onAdventure} disabled={!ready} className="home-play" data-pad-first>
          <span>
            <b>{!ready ? "Cargando…" : firstTime ? "Empezar" : "Aventura"}</b>
            {ready && <small>{firstTime ? "Primero, el tutorial" : nextStep()}</small>}
          </span>
          <ArrowRightIcon className="h-6 w-6" />
        </button>
        {!firstTime && (
          <button type="button" onClick={onArcade} disabled={!ready} className="home-play is-arcade">
            <span>
              <b>Arcade</b>
              <small>{savedRun ? `Continuar: piso ${String(savedRun.floor).padStart(2, "0")} · ${formatScore(savedRun.score)} pts` : "Partidas rápidas, muchos puntos"}</small>
            </span>
            <FlameIcon className="h-6 w-6" />
          </button>
        )}

        <div className="home-tiles">
          <Tile icon={<TrophyIcon className="h-6 w-6" />} label="Récords" note={best != null ? formatScore(best) : undefined} onClick={onRecords} tone="#f3b04a" />
          <Tile icon={<GearIcon className="h-6 w-6" />} label="Ajustes" onClick={onSettings} tone="#9fc2b5" />
          <Tile icon={<HelpIcon className="h-6 w-6" />} label="Cómo jugar" onClick={onHelp} tone="#b9c9e6" />
          {onDebug ? <Tile icon={<BugIcon className="h-6 w-6" />} label="Debug" onClick={onDebug} tone="#d9c0e6" /> : <Tile icon={<ExitIcon className="h-6 w-6" />} label="Salir" onClick={onExit} tone="#e3d3b5" />}
        </div>
        <SaveIndicator status={saveStatus} error={saveError} />
      </div>
    </section>
  );
}

function Tile({ icon, label, note, onClick, tone }: { icon: ReactNode; label: string; note?: string; onClick: () => void; tone: string }) {
  return (
    <button type="button" className="home-tile" onClick={onClick}>
      <span style={{ background: tone }}>{icon}</span>
      <b>{label}</b>
      {note && <small className="tabular">{note}</small>}
    </button>
  );
}

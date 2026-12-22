import { useCallback, useEffect, useRef } from "react";
import { Cinematic3D, type CinematicKind } from "@/game/cinematics3d";
import { heroInfo, type HeroId } from "@/game/hero";

const INTRO_MS = 6000;

function useCinematicStage(kind: CinematicKind, hero: HeroId) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const cine = new Cinematic3D(el, kind, hero);
    return () => cine.dispose();
  }, [kind, hero]);
  return ref;
}

/** Intro 3D: torre de oficinas con humo detrás y Momo entrando por la puerta de abajo. */
export function IntroCinematic({
  hero,
  onDone,
}: {
  hero: HeroId;
  onDone: () => void;
}) {
  const stageRef = useCinematicStage("intro", hero);
  const doneRef = useRef(false);
  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  }, [onDone]);

  useEffect(() => {
    const timer = window.setTimeout(finish, INTRO_MS);
    return () => window.clearTimeout(timer);
  }, [finish]);

  return (
    <div className="cine cine-intro" role="dialog" aria-label="Introducción">
      <div ref={stageRef} className="cine-stage" aria-hidden="true" />
      <div className="cine-vignette" aria-hidden="true" />
      <span className="cine-chip">EDIFICIO X</span>
      <p className="cine-caption">{hero === "scientist" ? "El " : ""}{heroInfo(hero).name} va a apagar el fuego</p>
      <div className="cine-fade" aria-hidden="true" />
      <button type="button" className="cine-skip" onClick={finish}>
        Saltar ›
      </button>
    </div>
  );
}

/** Final 3D: Momo encuentra el queso gigante en la azotea y baila. */
export function RoofFinale({
  hero,
  newReward,
  onRestart,
  onMenu,
}: {
  hero: HeroId;
  /** Primera vez que se termina el juego: se anuncia el extintor Tipo X. */
  newReward: boolean;
  onRestart: () => void;
  onMenu: () => void;
}) {
  const stageRef = useCinematicStage("roof", hero);
  const { treat } = heroInfo(hero);
  return (
    <div className="cine cine-roof" role="dialog" aria-label="Final en la azotea">
      <div ref={stageRef} className="cine-stage" aria-hidden="true" />
      <div className="cine-vignette cine-vignette--roof" aria-hidden="true" />
      <div className="cine-roof-title">
        <div className="cine-roof-card">
          <p>Piso 99 · Azotea</p>
          <h2>{treat.finale}</h2>
          <b className="cine-roof-sub">{treat.finaleSub}</b>
          {newReward && <b className="cine-roof-sub">Extintor Tipo X desbloqueado: búscalo junto a la escalera de cada piso.</b>}
        </div>
      </div>
      <div className="cine-roof-actions">
        <button type="button" className="cine-btn cine-btn--primary" onClick={onRestart}>
          Jugar otro turno
        </button>
        <button type="button" className="cine-btn" onClick={onMenu}>
          Menú principal
        </button>
      </div>
    </div>
  );
}

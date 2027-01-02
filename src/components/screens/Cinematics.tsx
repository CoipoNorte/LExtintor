import { useCallback, useEffect, useRef, useState } from "react";
import { savePhoto } from "@/game/render/photo";
import { Cinematic3D, type CinematicKind } from "@/game/render/cinematics3d";
import { heroInfo, type HeroId } from "@/game/actors/hero";
import { useLinger } from "@/components/ui/peel";
import type { EndingHud } from "@/game/sites/ending";

const INTRO_MS = 6000;

function useCinematicStage(kind: CinematicKind, hero: HeroId) {
  const ref = useRef<HTMLDivElement>(null);
  const stage = useRef<Cinematic3D | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const cine = new Cinematic3D(el, kind, hero);
    stage.current = cine;
    return () => { stage.current = null; cine.dispose(); };
  }, [kind, hero]);
  return { ref, stage };
}

/** Intro 3D: torre de oficinas con humo detrás y Momo entrando por la puerta de abajo. */
export function IntroCinematic({
  hero,
  onDone,
}: {
  hero: HeroId;
  onDone: () => void;
}) {
  const { ref: stageRef } = useCinematicStage("intro", hero);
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
      <p className="cine-caption">{heroInfo(hero).who === "scientist" ? "El " : ""}{heroInfo(hero).name} va a apagar el fuego</p>
      <div className="cine-fade" aria-hidden="true" />
      <button type="button" className="cine-skip" onClick={finish}>
        Saltar ›
      </button>
    </div>
  );
}

const FLIGHTS = {
  forest: { chip: "Campamento Araucana", title: "Respira. Ya estás en el bosque.", steps: [] as string[] },
  gasolinera: { chip: "Gasolinera Evilla 24 h", title: "Respira… pero lejos de los surtidores.", steps: ["Previene", "Avisa", "Apaga"] },
  cocina: { chip: "LomitosAlpaso Juan Chonguito", title: "Huele a lomito. Y un poco a humo.", steps: ["Previene", "Corta el gas", "Tapa"] },
  centro: { chip: "Centro · Edificio X", title: "Veinticuatro puertas y todas se abren.", steps: ["Previene", "Avisa", "Apaga"] },
  playa: { chip: "Caleta Pilpilén", title: "El mar no tiene prisa. Hoy, tú tampoco.", steps: ["Bandera", "Sombra", "Agua"] },
  represa: { chip: "Cajón del Puelche", title: "Sube el río. El agua viene de más lejos de lo que crees.", steps: ["Mira", "Cuida", "Sube"] },
  retreat: { chip: "Compañías 19 y 33", title: "El fuego ganó hoy. Ustedes salieron todos.", steps: [] as string[] },
  reserva: { chip: "Reserva de Araucarias", title: "Habla bajito. Hay quien lleva mil años aquí.", steps: ["Sendero", "Agua", "Cuida"] },
  laboratorio: { chip: "Laboratorio Nube Oscura", title: "Cuarenta conejos y ninguna prisa por explotar.", steps: ["Lentes puestos", "Etiqueta", "Apaga"] },
  fundidora: { chip: "Evilla · Fundidora", title: "El metal no espera. Tú, mejor sí.", steps: ["Vístete", "Mira la luz", "Polvo D"] },
  servidores: { chip: "Nube Oscura · Centro de datos", title: "Mil lucecitas. Que ninguna sea una llama.", steps: ["Previene", "Corta la fila", "Apaga"] },
  basural: { chip: "Basural · río abajo", title: "Todo esto lo quiso alguien. Un rato.", steps: ["Mira", "Recoge", "Vuelve"] },
  station19: { chip: "Compañía 19 · Bomberos del Centro", title: "Aquí trabajamos. Somos bomberos: los que entran cuando todos salen.", steps: ["Prevenir", "Apagar", "Café"] },
  station33: { chip: "Compañía 33 · Agua y altura", title: "Los del casco verde. Bajan gatos, suben cerros y no discuten con ninguno.", steps: ["Cuerda", "Arnés", "Gato"] },
  hall: { chip: "Sala de charlas", title: "Las sillas ya miran a la pizarra. Costó tres reuniones.", steps: [] as string[] },
  bus: { chip: "En el bus", title: "Patas sacudidas y cinturón puesto.", steps: [] as string[] },
  ancient: { chip: "Bosque antiguo", title: "Mira hacia arriba. Aquí nadie tiene prisa.", steps: [] as string[] },
  home: { chip: "Centro del Forestal", title: "Una casa vieja, muchas manos.", steps: [] as string[] },
  tutorial: { chip: "Experiencia guiada", title: "El Profesor Mara te acompaña paso a paso", steps: ["Mira", "Prueba", "Aprende"] },
};

/** Rótulos de la presentación de un modo. El escenario lo mueve el motor. */
export function FlightTitle({ kind, onSkip }: { kind: keyof typeof FLIGHTS; onSkip: () => void }) {
  const { chip, title, steps } = FLIGHTS[kind], sheet = useLinger<HTMLDivElement>();
  return (
    <div ref={sheet} className={`flight flight--${kind}`} role="dialog" aria-label="Presentación" onClick={onSkip}>
      <div className="flight-card">
        <span>{chip}</span>
        <h2>{title}</h2>
        {steps.length > 0 && <ol>{steps.map((step, i) => <li key={step} style={{ animationDelay: `${0.9 + i * 1.3}s` }}><b>{i + 1}</b>{step}</li>)}</ol>}
      </div>
      <button type="button" className="cine-skip" onClick={(event) => { event.stopPropagation(); onSkip(); }}>Saltar ›</button>
    </div>
  );
}

/** Rótulos de la escena final de un mapa: un capítulo por cuidado. Un toque pasa al siguiente. */
export function EndingTitle({ title, line, step, of, last, onNext, onSkip }: EndingHud & { onNext: () => void; onSkip: () => void }) {
  const sheet = useLinger<HTMLDivElement>();
  return (
    <div ref={sheet} className="flight flight--ending" role="dialog" aria-label="Escena final" onClick={onNext}>
      <div className="flight-card" key={step} aria-live="polite">
        <h2>{title}</h2>
        <p>{line}</p>
        <div className="flight-dots" aria-hidden="true">{Array.from({ length: of }, (_, i) => <i key={i} className={i <= step ? "on" : ""} />)}</div>
      </div>
      <button type="button" className="cine-skip" onClick={(event) => { event.stopPropagation(); onSkip(); }}>{last ? "Terminar ›" : "Saltar ›"}</button>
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
  const { ref: stageRef, stage } = useCinematicStage("roof", hero);
  const { treat, name } = heroInfo(hero);
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const share = async () => {
    const picture = stage.current?.snapshot();
    if (!picture || busy) return;
    setBusy(true);
    setPhoto(await savePhoto(picture, treat.finale, `${name} llegó a la azotea del Edificio X`));
    setBusy(false);
  };
  return (
    <div className="cine cine-roof" role="dialog" aria-label="Final en la azotea">
      <div ref={stageRef} className="cine-stage" aria-hidden="true" />
      <div className="cine-vignette cine-vignette--roof" aria-hidden="true" />
      <div className="cine-roof-title">
        <div className="cine-roof-card">
          <p>Piso 30 · Azotea</p>
          <h2>{treat.finale}</h2>
          <b className="cine-roof-sub">{treat.finaleSub}</b>
          {newReward && <b className="cine-roof-sub">¡Extintor Tipo X desbloqueado! Actívalo en Ajustes y aparecerá junto a la escalera de cada piso.</b>}
        </div>
      </div>
      <div className="cine-roof-actions">
        {photo && <p role="status" className="cine-note">{photo}</p>}
        <button type="button" className="cine-btn cine-btn--primary" onClick={onRestart}>
          Jugar otro turno
        </button>
        <button type="button" className="cine-btn" onClick={onMenu}>
          Menú principal
        </button>
        <button type="button" className="cine-btn" onClick={() => void share()} disabled={busy}>
          Compartir foto
        </button>
      </div>
    </div>
  );
}

import type { ReactNode } from "react";
import type { RunSave } from "@/game/save/progress";
import type { SaveStatus } from "@/hooks/useProgress";
import type { HeroInfo } from "@/game/actors/hero";
import type { ScenarioId } from "@/game/world/scenarios";
import { formatScore, loadScenarioRecord, zoneSeen } from "@/game/save/storage";
import SaveIndicator from "../hud/SaveIndicator";
import { MenuAction, MenuHeader, Modal } from "../ui/Menu";
import {
  ArrowRightIcon, ExitIcon, ExtinguisherIcon, FlaskIcon, GearIcon, HelpIcon, MomoMark, PanIcon, PlayIcon, PumpIcon, AnvilIcon, BuildingIcon, ServerIcon,
  StairsIcon, TreeIcon, TrophyIcon,
} from "../ui/Icons";

interface StartScreenProps {
  best: number | null;
  onOpenLevels: () => void;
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
  /** Primera visita: se propone empezar por el tutorial. */
  firstTime: boolean;
  onTutorial: () => void;
  onDismiss: () => void;
}

/** Portada: el diorama vive detrás y todo lo demás cabe en una sola pantalla. */
export default function StartScreen({
  best, onOpenLevels, onRecords, onHero, onSettings, onHelp, savedRun, saveStatus, saveError, ready, hero, portrait, onExit, firstTime, onTutorial, onDismiss,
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

        <button type="button" onClick={onOpenLevels} disabled={!ready} className="home-play" data-pad-first>
          <span>
            <b>{!ready ? "Cargando…" : savedRun ? "Continuar turno" : firstTime ? "Empezar por el tutorial" : "Iniciar turno"}</b>
            {ready && savedRun && <small>Piso {String(savedRun.floor).padStart(2, "0")} · {formatScore(savedRun.score)} pts</small>}
          </span>
          <ArrowRightIcon className="h-6 w-6" />
        </button>

        <div className="home-tiles">
          <Tile icon={<TrophyIcon className="h-6 w-6" />} label="Récords" note={best != null ? formatScore(best) : undefined} onClick={onRecords} tone="#f3b04a" />
          <Tile icon={<GearIcon className="h-6 w-6" />} label="Ajustes" onClick={onSettings} tone="#9fc2b5" />
          <Tile icon={<HelpIcon className="h-6 w-6" />} label="Cómo jugar" onClick={onHelp} tone="#b9c9e6" />
          <Tile icon={<ExitIcon className="h-6 w-6" />} label="Salir" onClick={onExit} tone="#e3d3b5" />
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

/** Elección de modo. Cada tarjeta dice qué te espera y qué se gana. */
export function LevelsModal({ savedRun, onClose, onContinue, onStart, onTutorial, onScenario }: {
  savedRun: RunSave | null;
  onClose: () => void;
  onContinue: () => void;
  onStart: () => void;
  onTutorial: () => void;
  onScenario: (id: ScenarioId) => void;
}) {
  const go = (action: () => void) => () => {
    onClose();
    action();
  };
  const record = (id: ScenarioId) => {
    const best = loadScenarioRecord(id)?.score;
    return best === undefined ? "Explorar" : `Récord ${formatScore(best)}`;
  };
  return (
    <Modal label="Elegir nivel" wide>
      <MenuHeader icon={PlayIcon} title="¿A dónde vamos?" onClose={onClose} />
      <div className="mode-list mt-4">
        {savedRun && (
          <MenuAction
            variant="primary"
            title="Continuar turno"
            subtitle={`Piso ${String(savedRun.floor).padStart(2, "0")} · ${formatScore(savedRun.score)} pts`}
            icon={PlayIcon}
            onClick={go(onContinue)}
          />
        )}
        <Mode icon={<StairsIcon className="h-7 w-7" />} tone="#f9c9a4" title={savedRun ? "Turno nuevo en el Edificio X" : "Turno del Edificio X"}
          body="Hay fuego dentro: piso a piso, hasta la azotea." tag="Emergencia" onClick={go(onStart)} />
        <Mode icon={<BuildingIcon className="h-7 w-7" />} tone="#e9c0b0" title="Centro"
          body="La ciudad entera: hospital, colegio, cine, dos compañías y tiendas donde entrar."
          tag={record("centro")} onClick={go(() => onScenario("centro"))} />
        <Mode icon={<TreeIcon className="h-7 w-7" />} tone="#bcd9a4" title="Forestal"
          body="Oleadas de focos, un zorro con experiencia y una casona que visitar."
          tag={record("forest")} onClick={go(() => onScenario("forest"))} />
        <Mode icon={<PumpIcon className="h-7 w-7" />} tone="#f3b9a2" title="Gasolinera"
          body="Surtidores, un pueblo con encargos y un arroyo que cuidar."
          tag={record("gasolinera")} onClick={go(() => onScenario("gasolinera"))} />
        <Mode icon={<PanIcon className="h-7 w-7" />} tone="#f2d58a" title="Restaurante"
          body="Fogones, un mercado con vecinos, huertas y un río que cuidar."
          tag={record("cocina")} onClick={go(() => onScenario("cocina"))} />
        <Mode icon={<ServerIcon className="h-7 w-7" />} tone="#b9cdea" title="Centro de datos"
          body="Mil servidores, una colonia con antenas, un embalse y un observatorio."
          tag={record("servidores")} onClick={go(() => onScenario("servidores"))} />
        <Mode icon={<AnvilIcon className="h-7 w-7" />} tone="#f0b48a" title="Fundidora"
          body="Metal en llamas, un barrio con campanario y un río que era azul."
          tag={record("fundidora")} onClick={go(() => onScenario("fundidora"))} />
        <Mode icon={<FlaskIcon className="h-7 w-7" />} tone="#cdbff0" title="Laboratorio"
          body="Nube Oscura por dentro: cuarenta conejos, un museo de errores y un cerro que replantar."
          tag={record("laboratorio")} onClick={go(() => onScenario("laboratorio"))} />
        {zoneSeen("reserva") && <Mode icon={<TreeIcon className="h-7 w-7" />} tone="#b6cf9c" title="Reserva"
          body="Araucarias de mil años y un desafío: que nunca ardan nueve focos a la vez."
          tag={record("reserva")} onClick={go(() => onScenario("reserva"))} />}
        {zoneSeen("represa") && <Mode icon={<TreeIcon className="h-7 w-7" />} tone="#c4d8a8" title="Represa"
          body="Sube el río: prado, molinos de viento, una presa y su lago. Se llega en bus."
          tag={record("represa")} onClick={go(() => onScenario("represa"))} />}
        {zoneSeen("playa") && <Mode icon={<TreeIcon className="h-7 w-7" />} tone="#a9dfe4" title="Playa"
          body="Mar, pozas, vóley y una excavación. Se llega en bus desde la ciudad."
          tag={record("playa")} onClick={go(() => onScenario("playa"))} />}
        <Mode icon={<ExtinguisherIcon className="h-7 w-7" />} tone="#b9d3e2" title="Tipos de Extintores"
          body="El Profesor Mara te enseña qué extintor va con cada fuego." tag="Tutorial" onClick={go(onTutorial)} />
      </div>
    </Modal>
  );
}

function Mode({ icon, tone, title, body, tag, onClick }: {
  icon: ReactNode; tone: string; title: string; body: string; tag: string; onClick: () => void;
}) {
  return (
    <button type="button" className="mode-card" onClick={onClick}>
      <span className="mode-icon" style={{ background: tone }}>{icon}</span>
      <span className="min-w-0 flex-1">
        <b>{title}</b>
        <small>{body}</small>
        <span className="mode-tags">
          <i>{tag}</i>
        </span>
      </span>
    </button>
  );
}

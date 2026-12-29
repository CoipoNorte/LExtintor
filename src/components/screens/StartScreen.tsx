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

type Icon = (props: { className?: string }) => ReactNode;
/** Los lugares, con lo justo: dibujo, nombre y una idea de qué hay. */
const PLACES: ReadonlyArray<{ id: ScenarioId; name: string; idea: string; icon: Icon; tone: string; found?: boolean }> = [
  { id: "forest", name: "Forestal", idea: "Bosque y campamento", icon: TreeIcon, tone: "#bcd9a4" },
  { id: "centro", name: "Centro", idea: "La gran ciudad", icon: BuildingIcon, tone: "#e9c0b0" },
  { id: "gasolinera", name: "Gasolinera", idea: "Pueblo y arroyo", icon: PumpIcon, tone: "#f3b9a2" },
  { id: "cocina", name: "Restaurante", idea: "Fogones y mercado", icon: PanIcon, tone: "#f2d58a" },
  { id: "servidores", name: "Centro de datos", idea: "Antenas y embalse", icon: ServerIcon, tone: "#b9cdea" },
  { id: "fundidora", name: "Fundidora", idea: "Metal y campanario", icon: AnvilIcon, tone: "#f0b48a" },
  { id: "laboratorio", name: "Laboratorio", idea: "Cuarenta conejos", icon: FlaskIcon, tone: "#cdbff0" },
  { id: "playa", name: "Playa", idea: "Mar y pozas", icon: TreeIcon, tone: "#a9dfe4", found: true },
  { id: "represa", name: "Represa", idea: "Río arriba", icon: TreeIcon, tone: "#c4d8a8", found: true },
  { id: "reserva", name: "Reserva", idea: "Mil años de bosque", icon: TreeIcon, tone: "#b6cf9c", found: true },
];
const LAST = "patitas:ultimo-lugar";
const lastPlace = () => { try { return localStorage.getItem(LAST); } catch { return null; } };

/** ¿A dónde vamos? Primero, seguir donde quedó; después, un dibujo por lugar. */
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
  const visit = (id: ScenarioId) => go(() => { try { localStorage.setItem(LAST, id); } catch { /* sin almacenamiento */ } onScenario(id); });
  const open = PLACES.filter((p) => !p.found || zoneSeen(p.id)), last = open.find((p) => p.id === lastPlace());
  return (
    <Modal label="Elegir nivel" wide>
      <MenuHeader icon={PlayIcon} title="¿A dónde vamos?" onClose={onClose} />
      <div className="mt-4 space-y-3">
        {savedRun && (
          <MenuAction
            variant="primary"
            title="Continuar turno"
            subtitle={`Edificio X, piso ${String(savedRun.floor).padStart(2, "0")} · ${formatScore(savedRun.score)} pts`}
            icon={PlayIcon}
            onClick={go(onContinue)}
          />
        )}
        {last && <MenuAction variant={savedRun ? "secondary" : "primary"} icon={last.icon} title={`Volver a: ${last.name}`} onClick={visit(last.id)} />}
        <div className="place-grid">
          {open.map(({ id, name, idea, icon, tone }) => {
            const best = loadScenarioRecord(id)?.score;
            return <Place key={id} icon={icon} tone={tone} name={name} idea={best === undefined ? idea : `Récord ${formatScore(best)}`} onClick={visit(id)} />;
          })}
          <Place icon={StairsIcon} tone="#f9c9a4" name={savedRun ? "Edificio X, de nuevo" : "Edificio X"} idea="Piso a piso, con fuego" onClick={go(onStart)} />
          <Place icon={ExtinguisherIcon} tone="#b9d3e2" name="Aprender" idea="Qué extintor va con cada fuego" onClick={go(onTutorial)} />
        </div>
      </div>
    </Modal>
  );
}

function Place({ icon: Drawing, tone, name, idea, onClick }: { icon: Icon; tone: string; name: string; idea: string; onClick: () => void }) {
  return (
    <button type="button" className="place-card" onClick={onClick}>
      <span style={{ background: tone }}><Drawing className="h-8 w-8" /></span>
      <b>{name}</b>
      <small>{idea}</small>
    </button>
  );
}

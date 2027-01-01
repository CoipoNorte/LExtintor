import { useState, type ReactNode } from "react";
import type { RunSave } from "@/game/save/progress";
import type { ScenarioId } from "@/game/world/scenarios";
import { found, isOpen, needs, nextStep, progress, unveiled } from "@/game/rules/journey";
import { quests } from "@/game/rules/quests";
import { worldWide } from "@/game/rules/unlocks";
import { formatScore, loadScenarioRecord } from "@/game/save/storage";
import { MenuAction, MenuHeader, Modal } from "../ui/Menu";
import { TravelCard } from "./TravelCard";
import { AnvilIcon, BuildingIcon, ExtinguisherIcon, FlameIcon, FlaskIcon, MapIcon, PanIcon, PlayIcon, PumpIcon, ServerIcon, StairsIcon, TreeIcon } from "../ui/Icons";

type Icon = (props: { className?: string }) => ReactNode;
/** Los lugares en el orden en que se descubren: dibujo, nombre y una idea de qué hay. */
const PLACES: ReadonlyArray<{ id: ScenarioId; name: string; idea: string; icon: Icon; tone: string }> = [
  { id: "centro", name: "Centro", idea: "La gran ciudad", icon: BuildingIcon, tone: "#e9c0b0" },
  { id: "forest", name: "Forestal", idea: "Bosque y campamento", icon: TreeIcon, tone: "#bcd9a4" },
  { id: "fundidora", name: "Fundidora", idea: "Metal y campanario", icon: AnvilIcon, tone: "#f0b48a" },
  { id: "cocina", name: "Restaurante", idea: "Fogones y mercado", icon: PanIcon, tone: "#f2d58a" },
  { id: "servidores", name: "Centro de datos", idea: "Antenas y embalse", icon: ServerIcon, tone: "#b9cdea" },
  { id: "gasolinera", name: "Gasolinera", idea: "Pueblo y arroyo", icon: PumpIcon, tone: "#f3b9a2" },
  { id: "playa", name: "Playa", idea: "Mar y pozas", icon: TreeIcon, tone: "#a9dfe4" },
  { id: "represa", name: "Represa", idea: "Río arriba", icon: TreeIcon, tone: "#c4d8a8" },
  { id: "basural", name: "Basural", idea: "Torres y río negro", icon: BuildingIcon, tone: "#b5ad92" },
  { id: "laboratorio", name: "Laboratorio", idea: "Cuarenta conejos", icon: FlaskIcon, tone: "#cdbff0" },
  { id: "reserva", name: "Reserva", idea: "Mil años de bosque", icon: TreeIcon, tone: "#b6cf9c" },
];
const LAST = "patitas:ultimo-lugar";
const lastPlace = () => { try { return localStorage.getItem(LAST); } catch { return null; } };
const record = (id: string) => { const best = loadScenarioRecord(id)?.score; return best === undefined ? null : `Récord ${formatScore(best)}`; };

/** Aventura: lo descubierto se visita de un toque; lo demás dice cómo llegar. */
export function PlacesModal({ onClose, onScenario, onStory }: { onClose: () => void; onScenario: (id: ScenarioId) => void; /** La historia desde el principio, para quien ya tenía el mundo abierto. */ onStory: () => void }) {
  const [tip, setTip] = useState(nextStep), [going, setGoing] = useState<ScenarioId | null>(null);
  const known = PLACES.filter((p) => found(p.id)), rest = PLACES.filter((p) => !found(p.id) && unveiled(p.id)), story = worldWide() && !quests.current;
  const last = known.find((p) => p.id === lastPlace()) ?? known[0], { found: seen, total } = progress();
  const visit = (id: ScenarioId) => () => setGoing(id);
  const leave = (id: ScenarioId) => { try { localStorage.setItem(LAST, id); } catch { /* sin almacenamiento */ } onClose(); onScenario(id); };
  const about = (id: ScenarioId, name: string) => () => setTip(isOpen(id) ? `${name}: ya puedes ir. Toma ${["playa", "represa", "reserva", "basural"].includes(id) ? "el bus, Línea Azul," : id === "laboratorio" ? "el bus, Línea Roja," : "el Metro"} y saluda al llegar.` : `${name}: ${needs(id)}`);
  if (going) return <TravelCard id={going} name={PLACES.find((p) => p.id === going)!.name} note={record(going)} onBack={() => setGoing(null)} onGo={() => leave(going)} />;
  return (
    <Modal label="Elegir lugar" wide>
      <MenuHeader icon={MapIcon} title="¿A dónde vamos?" subtitle={known.length + rest.length < total ? seen === 1 ? "Un lugar descubierto" : `${seen} lugares descubiertos` : `${seen} de ${total} lugares descubiertos`} onClose={onClose} />
      <div className="mt-4 space-y-3">
        <p className="place-tip" role="status"><b>Lo que sigue</b>{tip}</p>
        {last && known.length > 1 && <MenuAction variant="primary" icon={last.icon} title={`Volver a: ${last.name}`} onClick={visit(last.id)} />}
        <div className="place-grid">
          {known.map(({ id, name, idea, icon, tone }) => <Place key={id} icon={icon} tone={tone} name={name} idea={record(id) ?? idea} onClick={visit(id)} />)}
          {rest.map(({ id, name, icon }) => <Place key={id} icon={icon} tone="#ddd2bd" name={name} idea={isOpen(id) ? "Puedes ir" : "Por descubrir"} state={isOpen(id) ? "open" : "shut"} onClick={about(id, name)} />)}
        </div>
        {story && <MenuAction icon={StairsIcon} title="Empezar la Historia" subtitle="Desde la primera mañana en la 19. Conservas todo." onClick={onStory} />}
      </div>
    </Modal>
  );
}

/** Arcade: se entra directo, se juega por puntos y se sale con monedas. */
export function ArcadeModal({ savedRun, best, onClose, onContinue, onTower, onDoom, onTutorial }: {
  savedRun: RunSave | null; best: number | null; onClose: () => void; onContinue: () => void; onTower: () => void; onDoom: () => void; onTutorial: () => void;
}) {
  const go = (action: () => void) => () => { onClose(); action(); };
  return (
    <Modal label="Arcade" wide>
      <MenuHeader icon={FlameIcon} title="Arcade" subtitle="Partidas rápidas. El puntaje deja monedas." onClose={onClose} />
      <div className="mt-4 space-y-3">
        {savedRun && <MenuAction variant="primary" icon={PlayIcon} title="Continuar turno" subtitle={`Edificio X, piso ${String(savedRun.floor).padStart(2, "0")} · ${formatScore(savedRun.score)} pts`} onClick={go(onContinue)} />}
        <div className="arcade-grid">
          <button type="button" className="arcade-card is-tower" onClick={go(onTower)}>
            <span><StairsIcon className="h-9 w-9" /></span>
            <b>Edificio X</b>
            <p>Treinta pisos con fuego. Sube, elige bien el extintor y no pierdas la racha.</p>
            <small>{best === null ? "Sin récord todavía" : `Récord ${formatScore(best)}`}</small>
          </button>
          <button type="button" className="arcade-card is-doom" onClick={go(onDoom)}>
            <span><TreeIcon className="h-9 w-9" /></span>
            <b>Reserva en apuros</b>
            <p>El fuego va a ganar. Salva animales y visitantes hasta donde te den las patas.</p>
            <small>{record("apuros") ?? "Sin récord todavía"}</small>
          </button>
        </div>
        <MenuAction icon={ExtinguisherIcon} title="Repasar el tutorial" subtitle="Qué extintor va con cada fuego" onClick={go(onTutorial)} />
      </div>
    </Modal>
  );
}

function Place({ icon: Drawing, tone, name, idea, state, onClick }: { icon: Icon; tone: string; name: string; idea: string; state?: "open" | "shut"; onClick: () => void }) {
  return (
    <button type="button" className={`place-card${state ? ` is-${state}` : ""}`} onClick={onClick}>
      <span style={{ background: tone }}><Drawing className="h-8 w-8" /></span>
      <b>{name}</b>
      <small>{idea}</small>
    </button>
  );
}

import { useState } from "react";
import type { GameEngine, HudState } from "@/game/engine";
import { DUEL_LEVELS } from "@/game/dialogue/campLines";
import { getScenario, SCENARIOS, type ScenarioId } from "@/game/world/scenarios";
import { ARCADE_NAMES } from "@/game/arcade";
import {
  EXTINGUISHER_NAMES, EXTINGUISHER_TYPES, EXTINGUISHER_VISUALS, FIRE_NAMES, FIRE_TYPES, FIRE_VISUALS, type ExtinguisherType, type FireType,
} from "@/game/rules/extinguishers";
import { BugIcon, ClockIcon, ExtinguisherIcon, FlameIcon, FoxIcon, GearIcon, MapIcon, MusicIcon, PlayIcon, RabbitIcon, StairsIcon, TreeIcon, TrophyIcon } from "../ui/Icons";
import { MenuAction, MenuHeader, MenuSection, Modal } from "../ui/Menu";
import DebugWorld from "./DebugWorld";
import DebugProgress from "./DebugProgress";
import DebugMusic from "./DebugMusic";
import ResetData from "./ResetData";
import { TOP_FLOOR } from "@/game/tower/tower";
import type { ArcadeId } from "@/game/arcade";
import type { CampSpotKind } from "@/game/rules/campActivities";
import { HEROES, type HeroId } from "@/game/actors/hero";
import { GamePicker, HOUSE_GAMES, LAND_GAMES, VisitPicker } from "../screens/ActivityPicker";

interface DebugMenuProps {
  engine: GameEngine | null;
  hud: HudState;
  xUnlocked: boolean;
  onClose: () => void;
  onFloor: (floor: number) => void;
  onTime: (seconds: number) => void;
  onExtinguisher: (type: ExtinguisherType) => void;
  onSpawnFire: (type: FireType) => { ok: boolean; message: string };
  onWave: (size: number) => void;
  onDuel: (levelId: string) => void;
  hero: HeroId;
  /** Se puede llevar cualquier traje, esté o no ganado. */
  onHero: (id: HeroId) => void;
  allUnlocked: boolean;
  onUnlockAll: () => void;
  onTokens: () => void;
  onCalm: (people: boolean) => void;
  onNight: () => void;
  /** Salta a otro mapa, o a un interior del actual (`null`: a la calle). */
  onScenario: (id: ScenarioId) => void;
  wings: ReadonlyArray<{ id: string; name: string }>;
  onWing: (id: string | null) => void;
  onTravel: (place: "camp" | "cabin" | "meadow") => void;
  onPlay: (id: ArcadeId) => void;
  onVisit: (kind: CampSpotKind) => void;
}

const clock = (seconds: number) => `${Math.floor(Math.ceil(seconds) / 60)}:${String(Math.ceil(seconds) % 60).padStart(2, "0")}`;

type Part = "progress" | "music" | "world" | "go" | "hero" | "fire" | "games" | "data";
const PARTS: Array<{ id: Part; label: string; icon: typeof BugIcon }> = [
  { id: "progress", label: "Progreso", icon: PlayIcon }, { id: "music", label: "Música", icon: MusicIcon }, { id: "world", label: "Mundo", icon: TreeIcon }, { id: "go", label: "Ir a", icon: MapIcon }, { id: "fire", label: "Fuego", icon: FlameIcon }, { id: "hero", label: "Personaje", icon: RabbitIcon }, { id: "games", label: "Juegos", icon: TrophyIcon }, { id: "data", label: "Datos", icon: GearIcon },
];
/** Se vuelve a abrir por donde se dejó. */
let lastPart: Part = "go";
const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Panel de pruebas. Cada modo enseña solo lo que en él funciona. */
export default function DebugMenu({ engine, hud, xUnlocked, onClose, onFloor, onTime, onExtinguisher, onSpawnFire, onWave, onDuel, hero, onHero, allUnlocked, onUnlockAll, onTokens, onCalm, onNight, onScenario, wings, onWing, onTravel, onPlay, onVisit }: DebugMenuProps) {
  const { scenario, tutorial } = hud;
  const building = !scenario && !tutorial;
  const [floor, setFloor] = useState(Math.max(1, hud.floor));
  const [fireType, setFireType] = useState<FireType>("A");
  const [part, setPart] = useState<Part>(lastPart);
  const [find, setFind] = useState("");
  const show = (next: Part) => { lastPart = next; setPart(next); setMessage(null); };
  const games = [...new Set([...LAND_GAMES, ...HOUSE_GAMES])].filter((id) => plain(ARCADE_NAMES[id]).includes(plain(find)));
  const [message, setMessage] = useState<{ ok: boolean; message: string } | null>(null);
  const time = Math.max(0, scenario ? scenario.time : hud.spreadRemaining);
  const maxTime = Math.ceil(Math.max(75, scenario ? time : hud.spreadTotal));
  const showTime = building ? !hud.cleared : !!scenario?.waveActive && !scenario.duel;

  return (
    <Modal wide label="Modo debug">
      <MenuHeader icon={BugIcon} title="Panel de pruebas" subtitle={building ? "Edificio" : scenario ? scenario.name : "Tutorial"} onClose={onClose} />
      <ul className="bag-sum" aria-label="Estado">
        <li><b>{building ? hud.floor : scenario?.wave ?? 0}</b><small>{building ? "piso" : "oleadas"}</small></li>
        <li><b>{hud.activeFires}</b><small>focos</small></li>
        <li><b>{clock(time)}</b><small>tiempo</small></li>
        <li><b>{hud.extinguisher}</b><small>extintor</small></li>
      </ul>
      <nav className="knob-tabs" aria-label="Secciones de pruebas">
        {PARTS.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={part === id} onClick={() => show(id)}><Icon className="h-4 w-4" />{label}</button>)}
      </nav>
      <div className="space-y-2.5">
        {part === "progress" && engine && <DebugProgress engine={engine} onNote={(text) => setMessage({ ok: true, message: text })} />}
        {part === "music" && <DebugMusic onNote={(text) => setMessage({ ok: true, message: text })} />}
        {part === "world" && engine && <DebugWorld engine={engine} onNote={(text) => setMessage({ ok: true, message: text })} />}
        {part === "go" && <>
        {building && (
          <MenuSection title="Piso" icon={StairsIcon}>
            <div className="debug-floor">
              <input type="range" min={1} max={TOP_FLOOR} step={1} value={floor} aria-label="Elegir piso" onChange={(event) => setFloor(Number(event.target.value))} />
              <b className="tabular">{String(floor).padStart(2, "0")}</b>
              <button type="button" className="pill is-main" onClick={() => { setMessage(null); onFloor(floor); }}>Ir</button>
            </div>
          </MenuSection>
        )}

        <MenuSection title="Mapas" icon={MapIcon}>
          <div className="debug-grid">
            {SCENARIOS.map(({ id, name }) => <button key={id} type="button" className="pill" aria-pressed={scenario?.id === id} onClick={() => onScenario(id)}>{name}</button>)}
          </div>
        </MenuSection>
        {scenario && !scenario.site && (
          <MenuSection title="Zonas del Forestal">
            <div className="debug-grid">
              <button type="button" className="pill" onClick={() => onTravel("camp")}>Campamento</button>
              <button type="button" className="pill" onClick={() => onTravel("cabin")}>Casona</button>
              <button type="button" className="pill" onClick={() => onTravel("meadow")}>Pradera</button>
            </div>
          </MenuSection>
        )}
        {wings.length > 0 && (
          <MenuSection title="Interiores de este mapa">
            <div className="debug-grid">
              <button type="button" className="pill" onClick={() => onWing(null)}>Calle</button>
              {wings.map(({ id, name }) => <button key={id} type="button" className="pill" onClick={() => onWing(id)}>{name}</button>)}
            </div>
          </MenuSection>
        )}
        </>}

        {part === "hero" && <>
        <MenuSection title="Personaje y traje">
          <select className="debug-select" aria-label="Elegir personaje y traje" value={hero} onChange={(event) => onHero(event.target.value as HeroId)}>
            {HEROES.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.outfit}</option>)}
          </select>
          <div className="debug-row mt-2">
            <button type="button" className="pill" disabled={allUnlocked} onClick={() => { onUnlockAll(); setMessage({ ok: true, message: "Trajes, personajes y Tipo X desbloqueados." }); }}>{allUnlocked ? "Todo desbloqueado" : "Desbloquear todo"}</button>
            <button type="button" className="pill" onClick={() => { onTokens(); setMessage({ ok: true, message: "+20 emblemas de cada clase." }); }}>+20 emblemas</button>
          </div>
        </MenuSection>

        <MenuSection title={`Extintor: ${EXTINGUISHER_NAMES[hud.extinguisher]}`} icon={ExtinguisherIcon}>
          <div className="debug-row">
            {EXTINGUISHER_TYPES.filter((type) => type !== "X" || xUnlocked).map((type) => {
              const visual = EXTINGUISHER_VISUALS[type];
              return (
                <button key={type} type="button" className="debug-type" aria-pressed={hud.extinguisher === type} aria-label={EXTINGUISHER_NAMES[type]}
                  onClick={() => onExtinguisher(type)} style={{ background: visual.body, color: visual.bandText }}>{type}</button>
              );
            })}
          </div>
        </MenuSection>

        </>}

        {part === "fire" && <>
        {tutorial && <p className="set-note px-1">En el tutorial el fuego lo lleva el Profesor Mara.</p>}
        {!tutorial && (
          <MenuSection title="Situación">
            <div className="debug-grid">
              <button type="button" className="pill" onClick={() => onCalm(false)}>Apagar todo</button>
              {building && <button type="button" className="pill" onClick={() => onCalm(true)}>Apagar y calmar</button>}
              {scenario && <button type="button" className="pill" onClick={onNight}>Día / noche</button>}
            </div>
          </MenuSection>
        )}
        {!tutorial && (
          <MenuSection title="Prender lo más cercano" icon={FlameIcon}>
            {building && (
              <div className="debug-row mb-2">
                {FIRE_TYPES.map((type) => (
                  <button key={type} type="button" className="debug-type" aria-pressed={fireType === type} aria-label={FIRE_NAMES[type]}
                    onClick={() => setFireType(type)} style={{ background: FIRE_VISUALS[type].background, color: FIRE_VISUALS[type].text }}>{type}</button>
                ))}
              </div>
            )}
            <MenuAction variant="primary" icon={FlameIcon} title={building ? `Generar foco ${fireType}` : "Generar foco"} onClick={() => setMessage(onSpawnFire(fireType))} />
          </MenuSection>
        )}
        {scenario && (
          <>
            <MenuSection title="Empezar oleada" icon={FlameIcon}>
              <div className="debug-row">
                {(getScenario(scenario.id)?.waves ?? []).map((size) => <button key={size} type="button" className="pill" onClick={() => onWave(size)}>{size} focos</button>)}
              </div>
            </MenuSection>
            {!scenario.site && <MenuSection title="Desafío contra Nickolai" icon={FoxIcon}>
              <div className="debug-row">
                {DUEL_LEVELS.map((level) => <button key={level.id} type="button" className="pill" onClick={() => onDuel(level.id)}>{level.name}</button>)}
              </div>
            </MenuSection>}
          </>
        )}

        {showTime && (
          <MenuSection title={scenario ? "Tiempo de la oleada" : "Tiempo de propagación"} icon={ClockIcon}>
            <div className="debug-floor">
              <input type="range" min={scenario ? 1 : 0} max={maxTime} step={1} value={Math.min(time, maxTime)} aria-label="Tiempo restante" onChange={(event) => onTime(Number(event.target.value))} />
              <b className="tabular">{clock(time)}</b>
            </div>
          </MenuSection>
        )}

        </>}

        {part === "games" && (tutorial ? <p className="set-note px-1">Sal del tutorial para probar minijuegos.</p> : <>
          <MenuSection title="Minijuegos" action={<b className="set-name">{games.length}</b>}>
            <input type="search" className="debug-select mb-2" placeholder="Buscar un juego" aria-label="Buscar un juego" value={find} onChange={(event) => setFind(event.target.value)} />
            {games.length ? <GamePicker games={games} onPlay={onPlay} /> : <p className="set-note px-1">Ninguno se llama así.</p>}
          </MenuSection>
          {scenario && !scenario.site && <MenuSection title="Actividades del campamento"><VisitPicker onVisit={onVisit} /></MenuSection>}
        </>)}

        {part === "data" && <ResetData />}
      </div>
      {message && <p role="status" className={message.ok ? "debug-note" : "debug-note is-bad"}>{message.message} Focos activos: {hud.activeFires}.</p>}
      <MenuAction variant="primary" icon={PlayIcon} title="Volver al juego" onClick={onClose} className="mt-3" />
    </Modal>
  );
}

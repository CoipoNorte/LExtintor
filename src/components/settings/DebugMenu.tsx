import { useState } from "react";
import type { GameEngine, HudState } from "@/game/engine";
import { DUEL_LEVELS } from "@/game/dialogue/campLines";
import { getScenario, SCENARIOS, type ScenarioId } from "@/game/world/scenarios";
import { ARCADE_NAMES } from "@/game/arcade";
import {
  EXTINGUISHER_NAMES, EXTINGUISHER_TYPES, EXTINGUISHER_VISUALS, FIRE_NAMES, FIRE_TYPES, FIRE_VISUALS, type FireType,
} from "@/game/rules/extinguishers";
import { BugIcon, ClockIcon, ExtinguisherIcon, FlameIcon, FoxIcon, GearIcon, MapIcon, MusicIcon, PlayIcon, RabbitIcon, SparkIcon, StairsIcon, TreeIcon, TrophyIcon } from "../ui/Icons";
import { MenuAction, MenuHeader, MenuSection, Modal } from "../ui/Menu";
import DebugWorld from "./DebugWorld";
import DebugProgress from "./DebugProgress";
import ModelInspector from "./ModelInspector";
import MusicInspector from "./MusicInspector";
import { ALL_GAMES } from "./DebugHub";
import ResetData from "./ResetData";
import { TOP_FLOOR } from "@/game/tower/tower";
import { HEROES, type HeroId } from "@/game/actors/hero";
import { GamePicker, VisitPicker } from "../screens/ActivityPicker";

interface DebugMenuProps {
  engine: GameEngine;
  hud: HudState;
  xUnlocked: boolean;
  onClose: () => void;
  onToast: (text: string) => void;
  /** Habilita el Tipo X si aún no lo estaba. */
  onEnableX: () => void;
  hero: HeroId;
  /** Se puede llevar cualquier traje, esté o no ganado. */
  onHero: (id: HeroId) => void;
  allUnlocked: boolean;
  onUnlockAll: () => void;
  onScenario: (id: ScenarioId) => void;
}

const clock = (seconds: number) => `${Math.floor(Math.ceil(seconds) / 60)}:${String(Math.ceil(seconds) % 60).padStart(2, "0")}`;

type Part = "models" | "progress" | "music" | "world" | "go" | "hero" | "fire" | "games" | "data";
const PARTS: Array<{ id: Part; label: string; icon: typeof BugIcon }> = [
  { id: "progress", label: "Progreso", icon: PlayIcon }, { id: "music", label: "Música", icon: MusicIcon }, { id: "world", label: "Mundo", icon: TreeIcon }, { id: "go", label: "Ir a", icon: MapIcon }, { id: "fire", label: "Fuego", icon: FlameIcon }, { id: "hero", label: "Personaje", icon: RabbitIcon }, { id: "models", label: "Modelos", icon: SparkIcon }, { id: "games", label: "Juegos", icon: TrophyIcon }, { id: "data", label: "Datos", icon: GearIcon },
];
/** Se vuelve a abrir por donde se dejó. */
let lastPart: Part = "go";
const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Panel de pruebas. Cada modo enseña solo lo que en él funciona. */
export default function DebugMenu({ engine, hud, xUnlocked, onClose, onToast, onEnableX, hero, onHero, allUnlocked, onUnlockAll, onScenario }: DebugMenuProps) {
  const { debug } = engine, wings = debug.debugWings;
  /** Cierra el panel y lo hace. */
  const leave = (action: () => void) => { onClose(); action(); };
  const onWing = (id: string | null) => leave(() => debug.debugWing(id)), onTravel = (place: "camp" | "cabin" | "meadow") => leave(() => debug.debugTravel(place));
  const playAs = (id: HeroId) => { debug.debugWear(null); onHero(id); };
  const { scenario, tutorial } = hud;
  const building = !scenario && !tutorial;
  const [floor, setFloor] = useState(Math.max(1, hud.floor));
  const [fireType, setFireType] = useState<FireType>("A");
  const [part, setPart] = useState<Part>(lastPart);
  const [find, setFind] = useState("");
  const show = (next: Part) => { lastPart = next; setPart(next); setMessage(null); };
  const games = ALL_GAMES.filter((id) => plain(ARCADE_NAMES[id]).includes(plain(find)));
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
        {part === "progress" && <DebugProgress engine={engine} onNote={(text) => setMessage({ ok: true, message: text })} />}
        {part === "music" && <MusicInspector inGame />}
        {part === "models" && <ModelInspector onHero={(id) => { playAs(id); onClose(); }} onWear={(item) => leave(() => debug.debugWear(item.wear!))} onBring={(item, look) => leave(() => debug.debugBring((mobile) => item.build(mobile, look)))} />}
        {part === "world" && <DebugWorld engine={engine} onNote={(text) => setMessage({ ok: true, message: text })} />}
        {part === "go" && <>
        {building && (
          <MenuSection title="Piso" icon={StairsIcon}>
            <div className="debug-floor">
              <input type="range" min={1} max={TOP_FLOOR} step={1} value={floor} aria-label="Elegir piso" onChange={(event) => setFloor(Number(event.target.value))} />
              <b className="tabular">{String(floor).padStart(2, "0")}</b>
              <button type="button" className="pill is-main" onClick={() => { setMessage(null); if (debug.debugJumpToFloor(floor)) onToast(`DEBUG · PISO ${String(floor).padStart(2, "0")}`); }}>Ir</button>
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
          <select className="debug-select" aria-label="Elegir personaje y traje" value={hero} onChange={(event) => playAs(event.target.value as HeroId)}>
            {HEROES.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.outfit}</option>)}
          </select>
          <div className="debug-row mt-2">
            <button type="button" className="pill" disabled={allUnlocked} onClick={() => { onUnlockAll(); setMessage({ ok: true, message: "Trajes, personajes y Tipo X desbloqueados." }); }}>{allUnlocked ? "Todo desbloqueado" : "Desbloquear todo"}</button>
            <button type="button" className="pill" onClick={() => { debug.debugTokens(20); setMessage({ ok: true, message: "+20 de confianza con todos." }); }}>+20 de confianza</button>
            <button type="button" className="pill" disabled={!debug.disguise} onClick={() => { debug.debugWear(null); setMessage({ ok: true, message: "De vuelta a tu aspecto." }); }}>Quitar disfraz</button>
            <button type="button" className="pill" onClick={() => { debug.debugClearBrought(); setMessage({ ok: true, message: "Modelos traídos, fuera." }); }}>Quitar lo traído</button>
          </div>
        </MenuSection>

        <MenuSection title={`Extintor: ${EXTINGUISHER_NAMES[hud.extinguisher]}`} icon={ExtinguisherIcon}>
          <div className="debug-row">
            {EXTINGUISHER_TYPES.filter((type) => type !== "X" || xUnlocked).map((type) => {
              const visual = EXTINGUISHER_VISUALS[type];
              return (
                <button key={type} type="button" className="debug-type" aria-pressed={hud.extinguisher === type} aria-label={EXTINGUISHER_NAMES[type]}
                  onClick={() => { if (type === "X") onEnableX(); engine.holster.setExtinguisher(type); }} style={{ background: visual.body, color: visual.bandText }}>{type}</button>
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
              <button type="button" className="pill" onClick={() => debug.debugCalm(false)}>Apagar todo</button>
              {building && <button type="button" className="pill" onClick={() => debug.debugCalm(true)}>Apagar y calmar</button>}
              {scenario && <button type="button" className="pill" onClick={() => leave(() => debug.debugNight())}>Día / noche</button>}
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
            <MenuAction variant="primary" icon={FlameIcon} title={building ? `Generar foco ${fireType}` : "Generar foco"} onClick={() => setMessage(debug.debugSpawnFire(fireType))} />
          </MenuSection>
        )}
        {scenario && (
          <>
            <MenuSection title="Empezar oleada" icon={FlameIcon}>
              <div className="debug-row">
                {(getScenario(scenario.id)?.waves ?? []).map((size) => <button key={size} type="button" className="pill" onClick={() => leave(() => debug.debugStartWave(size))}>{size} focos</button>)}
              </div>
            </MenuSection>
            {!scenario.site && <MenuSection title="Desafío contra Nickolai" icon={FoxIcon}>
              <div className="debug-row">
                {DUEL_LEVELS.map((level) => <button key={level.id} type="button" className="pill" onClick={() => leave(() => debug.debugStartDuel(level.id))}>{level.name}</button>)}
              </div>
            </MenuSection>}
          </>
        )}

        {showTime && (
          <MenuSection title={scenario ? "Tiempo de la oleada" : "Tiempo de propagación"} icon={ClockIcon}>
            <div className="debug-floor">
              <input type="range" min={scenario ? 1 : 0} max={maxTime} step={1} value={Math.min(time, maxTime)} aria-label="Tiempo restante" onChange={(event) => debug.debugSetTime(Number(event.target.value))} />
              <b className="tabular">{clock(time)}</b>
            </div>
          </MenuSection>
        )}

        </>}

        {part === "games" && <>
          <MenuSection title="Minijuegos" action={<b className="set-name">{games.length}</b>}>
            <input type="search" className="debug-select mb-2" placeholder="Buscar un juego" aria-label="Buscar un juego" value={find} onChange={(event) => setFind(event.target.value)} />
            {games.length ? <GamePicker games={games} onPlay={(id) => leave(() => engine.games.openGame(id))} /> : <p className="set-note px-1">Ninguno se llama así.</p>}
          </MenuSection>
          {scenario && !scenario.site && <MenuSection title="Actividades del campamento"><VisitPicker onVisit={(kind) => leave(() => engine.games.visitSpot(kind))} /></MenuSection>}
        </>}

        {part === "data" && <ResetData />}
      </div>
      {message && <p role="status" className={message.ok ? "debug-note" : "debug-note is-bad"}>{message.message} Focos activos: {hud.activeFires}.</p>}
      <MenuAction variant="primary" icon={PlayIcon} title="Volver al juego" onClick={onClose} className="mt-3" />
    </Modal>
  );
}

import { useState } from "react";
import type { HudState } from "@/game/engine";
import { DUEL_LEVELS } from "@/game/campLines";
import { getScenario } from "@/game/scenarios";
import {
  EXTINGUISHER_NAMES, EXTINGUISHER_TYPES, EXTINGUISHER_VISUALS, FIRE_NAMES, FIRE_TYPES, FIRE_VISUALS, type ExtinguisherType, type FireType,
} from "@/game/extinguishers";
import { BugIcon, ClockIcon, ExtinguisherIcon, FlameIcon, FoxIcon, PlayIcon, StairsIcon } from "./Icons";
import { MenuAction, MenuHeader, MenuSection, Modal } from "./Menu";
import ResetData from "./ResetData";
import { TOP_FLOOR } from "@/game/tower";
import type { ArcadeId } from "@/game/arcade";
import type { CampSpotKind } from "@/game/campActivities";
import { HEROES, type HeroId } from "@/game/hero";
import { GamePicker, HOUSE_GAMES, LAND_GAMES, VisitPicker } from "./ActivityPicker";

interface DebugMenuProps {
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
  onTravel: (place: "camp" | "cabin" | "meadow") => void;
  onPlay: (id: ArcadeId) => void;
  onVisit: (kind: CampSpotKind) => void;
}

const clock = (seconds: number) => `${Math.floor(Math.ceil(seconds) / 60)}:${String(Math.ceil(seconds) % 60).padStart(2, "0")}`;

/** Panel de pruebas. Cada modo enseña solo lo que en él funciona. */
export default function DebugMenu({ hud, xUnlocked, onClose, onFloor, onTime, onExtinguisher, onSpawnFire, onWave, onDuel, hero, onHero, allUnlocked, onUnlockAll, onTokens, onCalm, onNight, onTravel, onPlay, onVisit }: DebugMenuProps) {
  const { scenario, tutorial } = hud;
  const building = !scenario && !tutorial;
  const [floor, setFloor] = useState(Math.max(1, hud.floor));
  const [fireType, setFireType] = useState<FireType>("A");
  const [message, setMessage] = useState<{ ok: boolean; message: string } | null>(null);
  const time = Math.max(0, scenario ? scenario.time : hud.spreadRemaining);
  const maxTime = Math.ceil(Math.max(75, scenario ? time : hud.spreadTotal));
  const showTime = building ? !hud.cleared : !!scenario?.waveActive && !scenario.duel;

  return (
    <Modal wide label="Modo debug">
      <MenuHeader icon={BugIcon} title="Panel de pruebas" subtitle={building ? "Edificio" : scenario ? scenario.name : "Tutorial"} onClose={onClose} />
      <div className="mt-3 space-y-2.5">
        {building && (
          <MenuSection title="Piso" icon={StairsIcon}>
            <div className="debug-floor">
              <input type="range" min={1} max={TOP_FLOOR} step={1} value={floor} aria-label="Elegir piso" onChange={(event) => setFloor(Number(event.target.value))} />
              <b className="tabular">{String(floor).padStart(2, "0")}</b>
              <button type="button" className="pill is-main" onClick={() => { setMessage(null); onFloor(floor); }}>Ir</button>
            </div>
          </MenuSection>
        )}

        <MenuSection title="Personaje y traje">
          <select className="debug-select" aria-label="Elegir personaje y traje" value={hero} onChange={(event) => onHero(event.target.value as HeroId)}>
            {HEROES.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.outfit}</option>)}
          </select>
          <div className="debug-row mt-2">
            <button type="button" className="pill" disabled={allUnlocked} onClick={() => { onUnlockAll(); setMessage({ ok: true, message: "Trajes, personajes y Tipo X desbloqueados." }); }}>{allUnlocked ? "Todo desbloqueado" : "Desbloquear todo"}</button>
            <button type="button" className="pill" onClick={() => { onTokens(); setMessage({ ok: true, message: "+20 emblemas de cada clase." }); }}>+20 emblemas</button>
          </div>
        </MenuSection>

        {!tutorial && (
          <MenuSection title="Situación">
            <div className="debug-row">
              <button type="button" className="pill" onClick={() => onCalm(false)}>Apagar todo</button>
              {building && <button type="button" className="pill" onClick={() => onCalm(true)}>Apagar y calmar</button>}
              {scenario && <button type="button" className="pill" onClick={onNight}>Día / noche</button>}
              {scenario && !scenario.site && <button type="button" className="pill" onClick={() => onTravel("camp")}>Campamento</button>}
              {scenario && !scenario.site && <button type="button" className="pill" onClick={() => onTravel("cabin")}>Casona</button>}
              {scenario && !scenario.site && <button type="button" className="pill" onClick={() => onTravel("meadow")}>Pradera</button>}
            </div>
          </MenuSection>
        )}
        {!tutorial && (
          <MenuSection title="Minijuegos">
            <GamePicker games={[...LAND_GAMES, ...HOUSE_GAMES]} onPlay={onPlay} />
          </MenuSection>
        )}
        {scenario && !scenario.site && <MenuSection title="Actividades del campamento"><VisitPicker onVisit={onVisit} /></MenuSection>}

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
      </div>
      {message && <p role="status" className={message.ok ? "debug-note" : "debug-note is-bad"}>{message.message} Focos activos: {hud.activeFires}.</p>}
      <MenuAction variant="primary" icon={PlayIcon} title="Volver al juego" onClick={onClose} className="mt-3" />
      <ResetData />
    </Modal>
  );
}

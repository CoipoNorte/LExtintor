import { useState } from "react";
import type { GameEngine } from "@/game/engine";
import { SEASONS, WEATHER, type WeatherId } from "@/game/world/climate";
import { ZONE_LABEL, ZONES } from "@/game/rules/agenda";
import { found, freeWorld, help, HELP, isOpen, worldFreed } from "@/game/rules/journey";
import { GEAR, type GearId } from "@/game/rules/brigade";
import { BOTTLES, CRAFTS } from "@/game/rules/skills";
import { chapter } from "@/game/dialogue/story";
import { MenuSection } from "../ui/Menu";

const HOURS = [6, 9, 13, 18, 22, 2] as const;
const NEXT = { nuevo: "Sin empezar", edificio: "Camino al Edificio X", vuelta: "De vuelta en la plaza", forestal: "Camino al Forestal", libre: "Libre" } as const;

/** Pruebas del mundo: progreso, hora, cielo, bolsa, equipo, aves, música y celebraciones. */
export default function DebugWorld({ engine, onNote }: { engine: GameEngine; onNote: (text: string) => void }) {
  const [, refresh] = useState(0);
  const { debug } = engine;
  const run = (action: () => void, note: string) => () => { action(); onNote(note); refresh((n) => n + 1); };
  const { season, hour } = engine.climate.now, sky = engine.weather;
  return (
    <>
      <MenuSection title="Progreso" action={<b className="set-name">{NEXT[chapter()]}</b>}>
        <div className="debug-grid">
          <button type="button" className="pill" aria-pressed={worldFreed()} onClick={run(() => freeWorld(!worldFreed()), worldFreed() ? "Lugares cerrados según lo jugado." : "Todos los lugares abiertos.")}>Abrir todo</button>
          <button type="button" className="pill" onClick={run(() => debug.debugStory(1), "Un capítulo más.")}>Avanzar historia</button>
          <button type="button" className="pill" onClick={run(() => debug.debugStory(0), "Como la primera vez.")}>Empezar de cero</button>
        </div>
        <p className="set-note mt-2 px-1">Toca un lugar para descubrirlo y darlo por ayudado.</p>
        <div className="debug-grid mt-1">
          {ZONES.map((id) => <button key={id} type="button" className="pill" aria-pressed={found(id)} onClick={run(() => debug.debugSettle(id), `${ZONE_LABEL[id]}: descubierto y ayudado.`)}>{ZONE_LABEL[id]} · {found(id) ? `${help(id)}/${HELP}` : isOpen(id) ? "abierto" : "cerrado"}</button>)}
        </div>
      </MenuSection>
      <MenuSection title="Hora y estación" action={<b className="set-name">{Math.floor(hour)}:00 · {season}</b>}>
        <div className="debug-row">{HOURS.map((h) => <button key={h} type="button" className="pill" onClick={run(() => debug.debugHours((h - hour + 24) % 24 || 24), `Son las ${h}:00.`)}>{h}:00</button>)}</div>
        <div className="debug-row mt-2">
          {SEASONS.map((s) => <button key={s} type="button" className="pill" aria-pressed={season === s} onClick={run(() => debug.debugSeason(s), `Ahora es ${s}.`)}>{s}</button>)}
          <button type="button" className="pill" onClick={run(() => debug.debugHours(24), "Pasó un día.")}>+1 día</button>
        </div>
      </MenuSection>
      <MenuSection title="Clima" action={<b className="set-name">{sky.name}</b>}>
        <div className="debug-grid">
          <button type="button" className="pill" aria-pressed={!engine.skyForced} onClick={run(() => debug.debugWeather(null), "Clima según la zona.")}>Automático</button>
          {(Object.keys(WEATHER) as WeatherId[]).map((id) => <button key={id} type="button" className="pill" aria-pressed={engine.skyForced?.id === id} onClick={run(() => debug.debugWeather(id), WEATHER[id].name)}>{WEATHER[id].name}</button>)}
        </div>
      </MenuSection>
      <MenuSection title="Bolsa y equipo" action={<b className="set-name">{engine.coins.left} monedas</b>}>
        <div className="debug-grid">
          <button type="button" className="pill" onClick={run(() => debug.debugCoins(200), "+200 monedas.")}>+200 monedas</button>
          <button type="button" className="pill" onClick={run(() => debug.debugCoins(-1e6), "Bolsa vacía.")}>Vaciar bolsa</button>
          {(Object.keys(GEAR) as GearId[]).map((g) => <button key={g} type="button" className="pill" onClick={run(() => debug.debugGear(g), `${GEAR[g].label}: nivel ${engine.missions.squad.level(g)}.`)}>{GEAR[g].label} · {engine.missions.squad.level(g)}</button>)}
          {(["control", "heat"] as const).map((c) => <button key={c} type="button" className="pill" onClick={run(() => engine.upgrades.skills.train(c), `${CRAFTS[c].label}: nivel ${engine.upgrades.skills.craft(c)}.`)}>{CRAFTS[c].label} · {engine.upgrades.skills.craft(c)}</button>)}
          {BOTTLES.map((b) => <button key={b} type="button" className="pill" onClick={run(() => engine.upgrades.skills.raise(b), `Extintor ${b}: nivel ${engine.upgrades.skills.level(b)}.`)}>Extintor {b} · {engine.upgrades.skills.level(b)}</button>)}
          <button type="button" className="pill" onClick={run(() => engine.trial.enter(), "Sala de pruebas: solo desde el Laboratorio.")}>Sala de pruebas</button>
          <button type="button" className="pill" onClick={run(() => debug.debugMission(), "Misión de la zona, lista para entregar.")}>Misión lista</button>
        </div>
      </MenuSection>
      <MenuSection title="Escenas">
        <div className="debug-grid">
          <button type="button" className="pill" onClick={run(() => engine.triumph.win({ title: "¡Misión cumplida! De prueba", who: "Capitana Raulí", say: "Así se ve cuando algo sale bien. Cierra este menú.", coins: 12, points: 60 }), "Cierra el menú para verla.")}>Celebración</button>
          <button type="button" className="pill" onClick={run(() => debug.debugReserve("green"), "Reserva verde.")}>Reserva verde</button>
          <button type="button" className="pill" onClick={run(() => debug.debugReserve("closed"), "Reserva cerrada por el incendio.")}>Reserva quemada</button>
          <button type="button" className="pill" onClick={run(() => debug.debugReserve("regrow"), "Reserva replantándose.")}>Reserva replantada</button>
        </div>
      </MenuSection>
    </>
  );
}

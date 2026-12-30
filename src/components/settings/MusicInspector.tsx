import { useEffect, useMemo, useState } from "react";
import { audio } from "@/game/audio/audio";
import { musicAtlas, trackCard } from "@/game/sites/musicAtlas";
import { PauseIcon, PlayIcon } from "../ui/Icons";
import { MenuSection } from "../ui/Menu";

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;
let lastSector = "momentos";

/** Todas las pistas, por sector y situación: qué son, de dónde salen y cómo suenan. */
export default function MusicInspector({ inGame = false }: { inGame?: boolean }) {
  const [sectorId, setSector] = useState(lastSector), [, tick] = useState(0);
  const atlas = useMemo(musicAtlas, []), sector = atlas.find((s) => s.id === sectorId) ?? atlas[0];
  useEffect(() => { const id = window.setInterval(() => tick((n) => n + 1), 700); return () => window.clearInterval(id); }, []);
  // En la portada, al cerrar vuelve su música. En partida se queda la elegida.
  useEffect(() => () => { if (!inGame) audio.pinSong(null); }, [inGame]);
  const pinned = audio.pinnedSong, playing = pinned ? trackCard(pinned) : null, queue = sector.spots.flatMap((s) => s.songs);
  const play = (key: string | null) => { audio.init(); audio.pinSong(key); tick((n) => n + 1); };
  const move = (by: number) => { const list = [...new Set(queue)], i = pinned ? list.indexOf(pinned) : -1; if (list.length) play(list[(i + by + list.length) % list.length]); };
  return (
    <div className="space-y-2.5">
      <MenuSection title={playing ? "Elegida a mano" : "Suena ahora"} action={<b className="set-name">{audio.nowPlaying ?? (pinned ? "Preparando…" : "Silencio")}</b>}>
        {playing ? <p className="set-note px-1"><b>{playing.title}</b>, de {playing.by}. {playing.mood} {playing.manner}, {clock(playing.seconds)}. Con {playing.voices}.<br />Suena en: {playing.places.slice(0, 6).join("; ")}{playing.places.length > 6 ? ` y ${playing.places.length - 6} lugares más` : ""}.</p>
          : <p className="set-note px-1">{inGame ? "La que toca según el lugar. Elige otra y se queda hasta que la sueltes." : "Toca una pista para oírla."}</p>}
        <div className="debug-row mt-2">
          <button type="button" className="pill" onClick={() => move(-1)}>Anterior</button>
          <button type="button" className="pill" onClick={() => move(1)}>Siguiente</button>
          <button type="button" className="pill" disabled={!pinned} onClick={() => play(null)}>{inGame ? "La del lugar" : "Parar"}</button>
        </div>
      </MenuSection>
      <label className="cast-select"><span>Sector</span>
        <select value={sector.id} onChange={(event) => { lastSector = event.target.value; setSector(event.target.value); }}>{atlas.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
      </label>
      {sector.spots.map((spot) => (
        <MenuSection key={spot.id} title={spot.label}>
          <p className="set-note mb-2 px-1">{spot.note}</p>
          <ul className="tracks">
            {spot.songs.map((key) => { const card = trackCard(key), on = pinned === key; return (
              <li key={key}><button type="button" aria-pressed={on} onClick={() => play(on ? null : key)}>
                {on ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}<span><b>{card.title}</b><small>{card.mood}</small></span><i className="tabular">{clock(card.seconds)}</i>
              </button></li>); })}
          </ul>
        </MenuSection>
      ))}
    </div>
  );
}

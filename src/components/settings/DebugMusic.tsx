import { useEffect, useState } from "react";
import { audio } from "@/game/audio/audio";
import { everyCue, scoreOf } from "@/game/audio/musicPlan";
import { MenuSection } from "../ui/Menu";

const time = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;
/** Todo lo que puede sonar, por título y manera de tocarlo. */
const songs = () => [...new Set(everyCue().flatMap((cue) => cue.program.songs))].map((key) => { const s = scoreOf(key), manner = key.split("~")[1]; return { key, label: `${s.title} · ${manner ?? "banda"} · ${time(s.beats * s.beat)}` }; }).sort((a, b) => a.label.localeCompare(b.label, "es"));

/** Elegir a mano qué canción suena. */
export default function DebugMusic({ onNote }: { onNote: (text: string) => void }) {
  const [list] = useState(songs);
  const [, tick] = useState(0);
  useEffect(() => { const id = window.setInterval(() => tick((n) => n + 1), 1000); return () => window.clearInterval(id); }, []);
  const pinned = audio.pinnedSong ?? "";
  const pin = (key: string) => { audio.pinSong(key || null); onNote(key ? "Suena esta hasta que la sueltes." : "La música vuelve a depender del lugar."); tick((n) => n + 1); };
  const move = (way: number) => pin(list[(list.findIndex((s) => s.key === pinned) + way + list.length) % list.length].key);
  return (
    <MenuSection title="Canción" action={<b className="set-name">{audio.nowPlaying ?? "Silencio"}</b>}>
      <select className="debug-select mb-2" aria-label="Elegir canción" value={pinned} onChange={(event) => pin(event.target.value)}>
        <option value="">La del lugar</option>
        {list.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
      </select>
      <div className="debug-row">
        <button type="button" className="pill" onClick={() => move(-1)}>Anterior</button>
        <button type="button" className="pill" onClick={() => move(1)}>Siguiente</button>
        <button type="button" className="pill" disabled={!pinned} onClick={() => pin("")}>Soltar</button>
      </div>
    </MenuSection>
  );
}

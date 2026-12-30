import { useEffect, useState } from "react";
import { audio } from "@/game/audio/audio";
import { scoreOf, themeOf } from "@/game/audio/musicPlan";
import type { ScenarioId } from "@/game/world/scenarios";
import { ArrowRightIcon, MusicIcon } from "../ui/Icons";
import { Modal } from "../ui/Menu";

const SHOTS = [1, 2, 3, 4] as const;
const ABOUT: Record<ScenarioId, string> = {
  centro: "Tiendas, fuentes y una noria. Al fondo, el Edificio X mira a todos desde arriba.",
  forest: "Carpas, fogata y senderos entre árboles viejos. Aquí se aprende a cuidar sin apuro.",
  fundidora: "Hornos, campanas y un barrio entero que late al compás del yunque.",
  cocina: "Fogones, food trucks y huertas. Se llega por el olor y se vuelve por la gente.",
  servidores: "Torres de datos, antenas y un embalse donde la nube, por fin, es de agua.",
  gasolinera: "Surtidores, taller y un pueblo al borde del camino. Motor apagado, por favor.",
  playa: "Pozas de marea, un faro y arena de sobra. El mar pone la música.",
  represa: "Río arriba: molinos de viento, caminos de tierra y un pueblo bajo el lago.",
  basural: "Torres de todo lo que alguien quiso y botó. Entre medio, sigue creciendo algo.",
  laboratorio: "Matraces, invernaderos y cuarenta conejos que ya no son un experimento.",
  reserva: "Araucarias de mil años. Se entra en silencio y se sale distinto.",
};

/** Un lugar en grande: fotos que van cambiando, su canción y la pregunta de si vamos. */
export function TravelCard({ id, name, note, onGo, onBack }: { id: ScenarioId; name: string; note: string | null; onGo: () => void; onBack: () => void }) {
  const [shot, setShot] = useState(0), songs = themeOf(id);
  useEffect(() => { const timer = window.setInterval(() => setShot((n) => (n + 1) % SHOTS.length), 3600); return () => window.clearInterval(timer); }, []);
  useEffect(() => { audio.init(); audio.pinCue(`viaje:${id}`, themeOf(id)); return () => audio.pinSong(null); }, [id]);
  return (
    <Modal label={`Ir a ${name}`} wide>
      <div className="travel">
        <div className="travel-view" role="img" aria-label={`Fotos de ${name}`}>
          {SHOTS.map((n, i) => <img key={n} src={`${import.meta.env.BASE_URL}places/${id}-${n}.webp`} alt="" draggable={false} className={i === shot ? "is-on" : undefined} />)}
          <span className="travel-dots">{SHOTS.map((n, i) => <button key={n} type="button" aria-label={`Foto ${n}`} aria-pressed={i === shot} onClick={() => setShot(i)} />)}</span>
        </div>
        <div className="travel-info">
          <h2>{name}</h2>
          <p>{ABOUT[id]}</p>
          <p className="travel-song"><MusicIcon className="h-4 w-4" />{songs.length ? scoreOf(songs[0]).title : "Sin música: viento, agua y aves"}</p>
          {note && <small>{note}</small>}
          <div className="travel-go">
            <button type="button" className="pill" onClick={onBack}>Elegir otro</button>
            <button type="button" className="pill is-main" onClick={onGo} data-pad-first>¡Vamos! <ArrowRightIcon className="h-4 w-4" /></button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

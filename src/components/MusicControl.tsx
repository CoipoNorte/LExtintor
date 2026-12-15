import type { MusicSettings } from "@/game/storage";
import { MusicIcon } from "./Icons";

interface Props {
  settings: MusicSettings;
  muted: boolean;
  onToggle: () => void;
  onVolume?: (volume: number) => void;
}

export default function MusicControl({ settings, muted, onToggle, onVolume }: Props) {
  const playing = settings.enabled && !muted && settings.volume > 0;
  return (
    <div className="music-control">
      <button type="button" className="music-toggle" onClick={onToggle}
        aria-label={settings.enabled ? "Desactivar música" : "Activar música"}
        aria-pressed={settings.enabled}>
        <MusicIcon className="h-4 w-4 text-fire-deep" />
        <span className="flex-1 text-left">
          <span className="block font-display text-[11px] font-bold">Turno de Momo</span>
          <span className="block text-[9px] text-ink-soft/60">
            {muted ? "Audio silenciado" : settings.enabled ? "Banda sonora arcade original" : "Música desactivada"}
          </span>
        </span>
        <span className={`music-equalizer ${playing ? "is-playing" : ""}`} aria-hidden="true"><i /><i /><i /><i /></span>
        <span className={`toggle scale-[0.8] ${settings.enabled ? "on" : ""}`} aria-hidden="true" />
      </button>
      {onVolume && (
        <label className="flex items-center gap-3 px-0.5 pb-1 text-[10px] font-medium text-ink-soft/70">
          Volumen musical
          <input type="range" min="0" max="100" step="5" value={Math.round(settings.volume * 100)}
            onChange={(event) => onVolume(Number(event.target.value) / 100)} aria-label="Volumen musical"
            className="music-volume min-w-0 flex-1 accent-[#4f6554]" />
          <span className="tabular w-7 text-right">{Math.round(settings.volume * 100)}%</span>
        </label>
      )}
    </div>
  );
}
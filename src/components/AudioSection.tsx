import type { AudioSettings, MusicSettings } from "@/game/storage";
import { cn } from "@/utils/cn";
import { MenuSection, SliderRow, ToggleRow } from "./Menu";
import { MusicIcon, SoundOffIcon, SoundOnIcon } from "./Icons";

interface Props {
  muted: boolean;
  onToggleMute: () => void;
  music: MusicSettings;
  onToggleMusic: () => void;
  onMusicVolume: (value: number) => void;
  audioSettings: AudioSettings;
  onAudioSettingsChange: (settings: AudioSettings) => void;
}

export default function AudioSection({
  muted,
  onToggleMute,
  music,
  onToggleMusic,
  onMusicVolume,
  audioSettings,
  onAudioSettingsChange,
}: Props) {
  const playing = music.enabled && !muted && music.volume > 0;
  return (
    <MenuSection title="Audio" icon={muted ? SoundOffIcon : SoundOnIcon}>
      <div className="space-y-2">
        <ToggleRow
          icon={muted ? SoundOffIcon : SoundOnIcon}
          title="Sonido general"
          subtitle={muted ? "Todo el audio está silenciado." : "Activa o silencia todo el audio del juego."}
          checked={!muted}
          onChange={onToggleMute}
        />

        <div className="rounded-xl border border-ink/10 bg-cream/55 px-1 py-1.5">
          <ToggleRow
            icon={MusicIcon}
            title="Música"
            subtitle={muted ? "Silenciada por el sonido general." : music.enabled ? "Banda sonora arcade original." : "Música desactivada."}
            checked={music.enabled}
            onChange={onToggleMusic}
            extra={
              <span className={cn("music-equalizer", playing && "is-playing")} aria-hidden="true">
                <i /><i /><i /><i />
              </span>
            }
          />
          <SliderRow
            label="Volumen"
            value={music.volume}
            onChange={onMusicVolume}
            disabled={!music.enabled}
          />
        </div>

        <div className="rounded-xl border border-ink/10 bg-cream/55 px-1 py-1.5">
          <p className="px-1.5 pt-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-ink-soft/55">
            Efectos de sonido
          </p>
          <SliderRow
            label="Fuego"
            value={audioSettings.fireVolume}
            onChange={(value) => onAudioSettingsChange({ ...audioSettings, fireVolume: value })}
            disabled={muted}
          />
          <SliderRow
            label="Pasos"
            value={audioSettings.stepVolume}
            onChange={(value) => onAudioSettingsChange({ ...audioSettings, stepVolume: value })}
            disabled={muted}
          />
          <SliderRow
            label="Voz (diálogos)"
            value={audioSettings.voiceVolume}
            onChange={(value) => onAudioSettingsChange({ ...audioSettings, voiceVolume: value })}
            disabled={muted}
          />
        </div>
      </div>
    </MenuSection>
  );
}

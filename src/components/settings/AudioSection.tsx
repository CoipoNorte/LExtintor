import { readAloud } from "@/game/audio/readAloud";
import type { AudioSettings, MusicSettings } from "@/game/save/storage";
import { cn } from "@/utils/cn";
import { MenuSection, SliderRow, ToggleRow } from "../ui/Menu";
import { MusicIcon, SoundOffIcon, SoundOnIcon } from "../ui/Icons";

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
    <div className="space-y-2">
      <div className="set-group">
        <ToggleRow
          icon={muted ? SoundOffIcon : SoundOnIcon}
          title="Sonido general"
          subtitle={muted ? "Todo el audio está silenciado." : "Activa o silencia todo el audio del juego."}
          checked={!muted}
          onChange={onToggleMute}
        />
      </div>

        <div className="set-group">
          <ToggleRow
            icon={MusicIcon}
            title="Música"
            subtitle={muted ? "Silenciada por el sonido general." : music.enabled ? "Canciones originales. Piano: Salamander, de A. Holm; banda: FluidR3, de F. Wen (CC BY 3.0)." : "Música desactivada."}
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

        <MenuSection title="Efectos">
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
        </MenuSection>
        <div className="set-group">
          <ToggleRow
            title="Voces por tarareo"
            subtitle={audioSettings.humVoices ? "Cada personaje habla con su tarareo. Apágalo para que se lean los diálogos en voz alta." : readAloud.ready ? "Los diálogos se leen con las voces en español de tu equipo." : "Este equipo no ofrece voces en español: por ahora siguen tarareando."}
            checked={audioSettings.humVoices}
            onChange={() => { const humVoices = !audioSettings.humVoices; onAudioSettingsChange({ ...audioSettings, humVoices }); readAloud.set(!humVoices, muted ? 0 : audioSettings.voiceVolume); if (!humVoices) readAloud.say("¡Oe! Ahora te hablo así. ¿Cachai?", "Anya"); }}
          />
        </div>
    </div>
  );
}

import { useState } from "react";
import type { AudioSettings, MusicSettings } from "@/game/storage";
import AudioSection from "./AudioSection";
import { MenuAction, MenuHeader, Modal, Tabs, ToggleRow } from "./Menu";
import { BugIcon, ExitFullscreenIcon, ExtinguisherIcon, FullscreenIcon, GearIcon, KeyboardIcon } from "./Icons";

export interface SettingsProps {
  muted: boolean;
  onToggleMute: () => void;
  music: MusicSettings;
  onToggleMusic: () => void;
  onMusicVolume: (value: number) => void;
  audioSettings: AudioSettings;
  onAudioSettingsChange: (settings: AudioSettings) => void;
  fullscreenSupported: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  xUnlocked: boolean;
  xEnabled: boolean;
  onToggleXEnabled: () => void;
  debugMode: boolean;
  onToggleDebug: () => void;
  onControls: () => void;
  onClose: () => void;
}

export default function SettingsModal(props: SettingsProps) {
  const [tab, setTab] = useState<"sound" | "game">("sound");
  return (
    <Modal label="Ajustes">
      <MenuHeader icon={GearIcon} tone="bg-[#9fc2b5]" title="Ajustes" onClose={props.onClose} />
      <Tabs label="Secciones de ajustes" value={tab} onChange={setTab} items={[{ id: "sound", label: "Sonido" }, { id: "game", label: "Juego y pantalla" }]} />
      {tab === "sound" ? (
        <AudioSection
          muted={props.muted} onToggleMute={props.onToggleMute} music={props.music} onToggleMusic={props.onToggleMusic}
          onMusicVolume={props.onMusicVolume} audioSettings={props.audioSettings} onAudioSettingsChange={props.onAudioSettingsChange}
        />
      ) : (
        <div className="space-y-2">
          <MenuAction icon={KeyboardIcon} title="Controles" subtitle="Teclas, joystick, mapa y fluidez." onClick={props.onControls} />
          <div className="set-group">
            <ToggleRow
              icon={props.isFullscreen ? ExitFullscreenIcon : FullscreenIcon} title="Pantalla completa"
              subtitle={props.fullscreenSupported ? undefined : "Este navegador no la permite."}
              checked={props.isFullscreen} onChange={props.onToggleFullscreen} disabled={!props.fullscreenSupported}
            />
            {props.xUnlocked && (
              <ToggleRow icon={ExtinguisherIcon} title="Extintor Tipo X" subtitle="Aparece junto a la escalera de cada piso." checked={props.xEnabled} onChange={props.onToggleXEnabled} />
            )}
            <ToggleRow icon={BugIcon} title="Modo debug" subtitle="Botón extra en la partida para hacer pruebas." checked={props.debugMode} onChange={props.onToggleDebug} />
          </div>
        </div>
      )}
    </Modal>
  );
}

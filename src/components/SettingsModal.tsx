import { useState } from "react";
import { DEFAULT_HUD_PREFS, HUD_LIMITS, type AudioSettings, type HudPrefs, type MusicSettings } from "@/game/storage";
import { VIEWS, type ViewMode } from "@/game/viewCam";
import AudioSection from "./AudioSection";
import { MenuAction, MenuHeader, Modal, SliderRow, Tabs, ToggleRow } from "./Menu";
import { BugIcon, ClockIcon, ExitFullscreenIcon, ExtinguisherIcon, FlameIcon, FullscreenIcon, GearIcon, KeyboardIcon } from "./Icons";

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
  hudPrefs: HudPrefs;
  onHudPrefs: (prefs: HudPrefs) => void;
  view: ViewMode;
  onView: (view: ViewMode) => void;
  onControls: () => void;
  onClose: () => void;
}

const HUD_ROWS: Array<[keyof HudPrefs, string]> = [["size", "Tamaño barra"], ["opacity", "Fondo barra"], ["mapSize", "Tamaño mapa"], ["mapOpacity", "Fondo mapa"]];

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
            <p className="px-1.5 text-[15px] font-bold">Vista</p>
            <div className="view-picker" role="radiogroup" aria-label="Vista">
              {VIEWS.map(({ id, label }) => (
                <button key={id} type="button" role="radio" aria-checked={props.view === id} onClick={() => props.onView(id)}>{label}</button>
              ))}
            </div>
            {props.view !== "iso" && <p className="px-1.5 text-[13px]">Arrastra la pantalla para mirar alrededor.</p>}
          </div>
          <div className="set-group">
            <ToggleRow
              icon={props.isFullscreen ? ExitFullscreenIcon : FullscreenIcon} title="Pantalla completa"
              subtitle={props.fullscreenSupported ? undefined : "Este navegador no la permite."}
              checked={props.isFullscreen} onChange={props.onToggleFullscreen} disabled={!props.fullscreenSupported}
            />
            {props.xUnlocked && (
              <ToggleRow icon={ExtinguisherIcon} title="Extintor Tipo X" subtitle="Apaga cualquier fuego. Si lo usas, ese turno no cuenta para los récords." checked={props.xEnabled} onChange={props.onToggleXEnabled} />
            )}
            <ToggleRow icon={BugIcon} title="Modo debug" subtitle="Botón extra en la partida para hacer pruebas." checked={props.debugMode} onChange={props.onToggleDebug} />
          </div>
          <div className="set-group">
            <div className="hud-sample" aria-hidden="true" style={{ ["--hud-alpha" as string]: props.hudPrefs.opacity, ["--map-alpha" as string]: props.hudPrefs.mapOpacity }}>
              <span className="hud-bar" style={{ transform: `scale(${props.hudPrefs.size})`, transformOrigin: "top left" }}>
                <span><FlameIcon className="h-3.5 w-3.5 text-fire" />3</span><span><ClockIcon className="h-3.5 w-3.5" />1:24</span>
              </span>
              <i style={{ width: 96 * props.hudPrefs.mapSize, height: 74 * props.hudPrefs.mapSize }} />
            </div>
            {HUD_ROWS.map(([key, label]) => (
              <SliderRow key={key} label={label} min={HUD_LIMITS[key][0]} max={HUD_LIMITS[key][1]} value={props.hudPrefs[key]} onChange={(value) => props.onHudPrefs({ ...props.hudPrefs, [key]: value })} />
            ))}
            <button type="button" className="mt-1 px-1.5 text-[13px] font-bold underline" onClick={() => props.onHudPrefs(DEFAULT_HUD_PREFS)}>Volver a lo normal</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

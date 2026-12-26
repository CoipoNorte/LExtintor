import { useState } from "react";
import { DEFAULT_HUD_PREFS, HUD_LIMITS, type AudioSettings, type HudPrefs, type MusicSettings } from "@/game/storage";
import { VIEWS, type ViewMode } from "@/game/viewCam";
import type { Ambience } from "@/game/look/prefs";
import type { Orientation } from "@/game/controls";
import AmbienceSection from "./AmbienceSection";
import AudioSection from "./AudioSection";
import ControlsMenu, { type ControlsProps } from "./ControlsMenu";
import LayoutEditor from "./LayoutEditor";
import { Choices, MenuAction, MenuHeader, MenuSection, Modal, SliderRow, Tabs, ToggleRow, useEscape } from "./Menu";
import { BugIcon, ClockIcon, ExitFullscreenIcon, ExtinguisherIcon, FlameIcon, FullscreenIcon, GearIcon, MapIcon, RestartIcon } from "./Icons";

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
  ambience: Ambience;
  onAmbience: (prefs: Ambience) => void;
  view: ViewMode;
  onView: (view: ViewMode) => void;
  controls: ControlsProps;
  orientation: Orientation;
  onClose: () => void;
}

const HUD_ROWS: Array<[keyof HudPrefs, string]> = [["size", "Tamaño barra"], ["opacity", "Fondo barra"], ["mapSize", "Tamaño mapa"], ["mapOpacity", "Fondo mapa"]];

const FPS_OPTIONS = [
  { id: 60, label: "60 fps", hint: "Más fluido" },
  { id: 40, label: "40 fps", hint: "Equilibrado" },
  { id: 30, label: "30 fps", hint: "Menos batería" },
  { id: 24, label: "24 fps", hint: "Ahorro" },
];
type SettingsTab = "sound" | "screen" | "game" | "controls" | "hud" | "view" | "look";
const TABS: Array<{ id: SettingsTab; label: string }> = [
  { id: "sound", label: "Sonido" }, { id: "screen", label: "Pantalla" }, { id: "game", label: "Juego" },
  { id: "controls", label: "Controles" }, { id: "hud", label: "HUD" }, { id: "view", label: "Vista" }, { id: "look", label: "Ambientación" },
];

export default function SettingsModal(props: SettingsProps) {
  const [tab, setTab] = useState<SettingsTab>("sound");
  const [layoutOpen, setLayoutOpen] = useState(false);
  const { controls, onChange } = props.controls;
  useEscape(layoutOpen, () => setLayoutOpen(false));
  return (
    <Modal label="Ajustes">
      <MenuHeader icon={GearIcon} tone="bg-[#9fc2b5]" title="Ajustes" onClose={props.onClose} />
      <div className="set-tabs"><Tabs label="Secciones de ajustes" value={tab} onChange={setTab} items={TABS} /></div>
      {tab === "sound" && (
        <AudioSection
          muted={props.muted} onToggleMute={props.onToggleMute} music={props.music} onToggleMusic={props.onToggleMusic}
          onMusicVolume={props.onMusicVolume} audioSettings={props.audioSettings} onAudioSettingsChange={props.onAudioSettingsChange}
        />
      )}
      {tab === "screen" && (
        <div className="space-y-2">
          <div className="set-group">
            <ToggleRow
              icon={props.isFullscreen ? ExitFullscreenIcon : FullscreenIcon} title="Pantalla completa"
              subtitle={props.fullscreenSupported ? undefined : "Este navegador no la permite."}
              checked={props.isFullscreen} onChange={props.onToggleFullscreen} disabled={!props.fullscreenSupported}
            />
          </div>
          <MenuSection title="Fluidez">
            <Choices label="Fluidez" columns={2} value={controls.fps} options={FPS_OPTIONS} onChange={(fps) => onChange({ ...controls, fps })} />
          </MenuSection>
        </div>
      )}
      {tab === "game" && (
        <div className="set-group">
          {props.xUnlocked && (
            <ToggleRow icon={ExtinguisherIcon} title="Extintor Tipo X" subtitle="Apaga cualquier fuego. Si lo usas, ese turno no cuenta para los récords." checked={props.xEnabled} onChange={props.onToggleXEnabled} />
          )}
          <ToggleRow icon={BugIcon} title="Modo debug" subtitle="Botón extra en la partida para hacer pruebas." checked={props.debugMode} onChange={props.onToggleDebug} />
        </div>
      )}
      {tab === "controls" && <ControlsMenu {...props.controls} />}
      {tab === "hud" && (
        <div className="space-y-2">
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
            <MenuAction variant="ghost" icon={RestartIcon} title="Restaurar valores" onClick={() => props.onHudPrefs(DEFAULT_HUD_PREFS)} className="mt-1" />
          </div>
          <MenuAction icon={MapIcon} title="Mover botones y mapa" subtitle="Coloca el joystick, los botones y el minimapa. Se guarda por separado en vertical y en horizontal." onClick={() => setLayoutOpen(true)} />
        </div>
      )}
      {tab === "view" && (
        <div className="set-group">
          <div className="choices" role="radiogroup" aria-label="Vista">
            {VIEWS.map(({ id, label }) => (
              <button key={id} type="button" role="radio" aria-checked={props.view === id} onClick={() => props.onView(id)}>{label}</button>
            ))}
          </div>
          <p className="set-note px-1.5">{props.view === "iso" ? "La cámara de siempre, desde arriba." : "Arrastra la pantalla para mirar alrededor."}</p>
        </div>
      )}
      {tab === "look" && <AmbienceSection value={props.ambience} onChange={props.onAmbience} />}
      {layoutOpen && <LayoutEditor layout={controls.layout} initialOrientation={props.orientation} onChange={(layout) => onChange({ ...controls, layout })} onClose={() => setLayoutOpen(false)} />}
    </Modal>
  );
}

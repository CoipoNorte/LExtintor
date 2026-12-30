import type { SkyClock } from "@/game/world/dayLight";
import { useState } from "react";
import { DEFAULT_HUD_PREFS, HUD_LIMITS, type AudioSettings, type HudPrefs, type MusicSettings } from "@/game/save/storage";
import { VIEWS, type ViewMode } from "@/game/render/viewCam";
import type { Ambience } from "@/game/look/prefs";
import type { LayoutProfile, Orientation } from "@/game/input/controls";
import AmbienceSection from "./AmbienceSection";
import CreditsSection from "./CreditsSection";
import AudioSection from "./AudioSection";
import ControlsMenu, { type ControlsProps } from "./ControlsMenu";
import LayoutEditor from "../hud/LayoutEditor";
import { Choices, MenuAction, MenuHeader, MenuSection, Modal, SliderRow, Tabs, ToggleRow, useEscape } from "../ui/Menu";
import { BugIcon, ClockIcon, ExitFullscreenIcon, ExtinguisherIcon, FlameIcon, FullscreenIcon, GearIcon, JoystickIcon, MapIcon, RestartIcon, SoundOnIcon, SparkIcon } from "../ui/Icons";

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
  onSky: (mode: SkyClock) => void;
  view: ViewMode;
  onView: (view: ViewMode) => void;
  controls: ControlsProps;
  orientation: Orientation;
  onClose: () => void;
}

const HUD_ROWS: Array<[keyof HudPrefs, string]> = [["size", "Tamaño barra"], ["opacity", "Fondo barra"], ["mapSize", "Tamaño mapa"], ["mapOpacity", "Fondo mapa"], ["padOpacity", "Botones"]];

const FPS_OPTIONS = [
  { id: 60, label: "60 fps", hint: "Más fluido" },
  { id: 40, label: "40 fps", hint: "Equilibrado" },
  { id: 30, label: "30 fps", hint: "Menos batería" },
  { id: 24, label: "24 fps", hint: "Ahorro" },
];
/** Tres puntos de partida; después se afina a mano. */
const HUD_PRESETS: Array<{ id: string; label: string; hint: string; prefs: Partial<HudPrefs>; scale: number }> = [
  { id: "calm", label: "Discreto", hint: "Casi no se ve", prefs: { size: 0.75, opacity: 0.35, mapSize: 0.65, mapOpacity: 0.3, padOpacity: 0.45 }, scale: 0.9 },
  { id: "normal", label: "Normal", hint: "Recomendado", prefs: DEFAULT_HUD_PREFS, scale: 1 },
  { id: "tablet", label: "Tableta", hint: "Más grande", prefs: { size: 1.2, opacity: 0.55, mapSize: 1.2, mapOpacity: 0.5, padOpacity: 0.7 }, scale: 1.4 },
];
let lastTab: SettingsTab = "sound";
type SettingsTab = "sound" | "screen" | "controls" | "more";
const TABS: Array<{ id: SettingsTab; label: string; icon: typeof GearIcon }> = [
  { id: "sound", label: "Sonido", icon: SoundOnIcon }, { id: "screen", label: "Pantalla", icon: FullscreenIcon },
  { id: "controls", label: "Controles", icon: JoystickIcon }, { id: "more", label: "Más", icon: GearIcon },
];

export default function SettingsModal(props: SettingsProps) {
  const [tab, setTab] = useState<SettingsTab>(lastTab);
  const [layoutOpen, setLayoutOpen] = useState(false);
  const { controls, onChange } = props.controls;
  useEscape(layoutOpen, () => setLayoutOpen(false));
  return (
    <Modal label="Ajustes">
      <MenuHeader icon={GearIcon} tone="bg-[#9fc2b5]" title="Ajustes" onClose={props.onClose} />
      <div className="set-tabs"><Tabs label="Secciones de ajustes" value={tab} onChange={(next) => { lastTab = next; setTab(next); }} items={TABS} /></div>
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
      {tab === "more" && (
        <div className="set-group">
          {props.xUnlocked && (
            <ToggleRow icon={ExtinguisherIcon} title="Extintor Tipo X" subtitle="Apaga cualquier fuego. Si lo usas, ese turno no cuenta para los récords." checked={props.xEnabled} onChange={props.onToggleXEnabled} />
          )}
          <ToggleRow icon={SparkIcon} title="Guía sutil" subtitle="Insignias, ideas y una pista cuando algo no sale." checked={controls.guide} onChange={() => onChange({ ...controls, guide: !controls.guide })} />
          <ToggleRow icon={BugIcon} title="Modo debug" subtitle="En el menú, Debug en vez de Salir. En la partida, un botón extra." checked={props.debugMode} onChange={props.onToggleDebug} />
        </div>
      )}
      {tab === "controls" && <ControlsMenu {...props.controls} />}
      {tab === "controls" && (
        <div className="space-y-2">
          <MenuSection title="Estilo">
            <Choices label="Estilo del HUD" columns={3} value={HUD_PRESETS.find(({ prefs }) => (Object.keys(prefs) as Array<keyof HudPrefs>).every((key) => key === "zoom" || prefs[key] === props.hudPrefs[key]))?.id ?? null} options={HUD_PRESETS}
              onChange={(id) => { const { prefs, scale } = HUD_PRESETS.find((preset) => preset.id === id)!; props.onHudPrefs({ ...props.hudPrefs, ...prefs, zoom: props.hudPrefs.zoom });
                const grow = <P extends LayoutProfile>(side: P): P => ({ ...side, sizes: { ...side.sizes, joystick: scale, spray: scale, rescue: scale, buttons: scale } });
                onChange({ ...controls, layout: { portrait: grow(controls.layout.portrait), landscape: grow(controls.layout.landscape) } }); }} />
          </MenuSection>
          <MenuAction icon={MapIcon} title="Mover botones y mapa" subtitle="Sitio y tamaño de cada pieza, en vertical y en horizontal." onClick={() => setLayoutOpen(true)} />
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
            <MenuAction variant="ghost" icon={RestartIcon} title="Restaurar valores" onClick={() => props.onHudPrefs({ ...DEFAULT_HUD_PREFS, zoom: props.hudPrefs.zoom })} className="mt-1" />
          </div>
        </div>
      )}
      {tab === "screen" && (
        <MenuSection title="Vista"><div className="set-group">
          <div className="choices" role="radiogroup" aria-label="Vista">
            {VIEWS.map(({ id, label }) => (
              <button key={id} type="button" role="radio" aria-checked={props.view === id} onClick={() => props.onView(id)}>{label}</button>
            ))}
          </div>
          <p className="set-note px-1.5">{props.view === "iso" ? "La cámara de siempre, desde arriba." : props.view === "andes" ? "Más baja y mirando siempre al oriente, con la cordillera al fondo. Arrastra para asomarte a los lados." : "Arrastra la pantalla para mirar alrededor."}</p>
          {props.view === "iso" && <SliderRow label="Cercanía" min={HUD_LIMITS.zoom[0]} max={HUD_LIMITS.zoom[1]} value={props.hudPrefs.zoom} onChange={(zoom) => props.onHudPrefs({ ...props.hudPrefs, zoom })} />}
          {props.view === "iso" && <p className="set-note px-1.5">Al 100 % se ve una habitación completa.</p>}
        </div></MenuSection>
      )}
      {tab === "screen" && <MenuSection title="Cielo y detalle"><AmbienceSection value={props.ambience} onChange={props.onAmbience} onSky={props.onSky} /></MenuSection>}
      {tab === "more" && <CreditsSection />}
      {layoutOpen && <LayoutEditor layout={controls.layout} initialOrientation={props.orientation} onChange={(layout) => onChange({ ...controls, layout })} onClose={() => setLayoutOpen(false)} />}
    </Modal>
  );
}

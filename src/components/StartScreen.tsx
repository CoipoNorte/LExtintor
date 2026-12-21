import type { ScoreEntry, MusicSettings, AudioSettings, MouseColor } from "@/game/storage";
import type { RunSave } from "@/game/progress";
import type { SaveStatus } from "@/hooks/useProgress";
import type { InstallOptions } from "@/pwa";
import { formatScore } from "@/game/storage";
import { useRatPortraits } from "@/hooks/useRatPortraits";
import MousePicker from "./MousePicker";
import InstallButton from "./InstallButton";
import AudioSection from "./AudioSection";
import SaveIndicator from "./SaveIndicator";
import { MenuAction, MenuHeader, MenuSection, Modal, ToggleRow } from "./Menu";
import {
  ArrowRightIcon,
  ExitFullscreenIcon,
  ExitIcon,
  ExtinguisherIcon,
  FlameIcon,
  FullscreenIcon,
  JoystickIcon,
  KeyboardIcon,
  MomoMark,
  PlayIcon,
  StairsIcon,
  TrophyIcon,
} from "./Icons";

interface StartScreenProps {
  best: number | null;
  scores: ScoreEntry[];
  muted: boolean;
  onOpenLevels: () => void;
  onRecords: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onMusicVolume: (volume: number) => void;
  savedRun: RunSave | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  ready: boolean;
  music: MusicSettings;
  audioSettings: AudioSettings;
  onAudioSettingsChange: (settings: AudioSettings) => void;
  mouseColor: MouseColor;
  onMouseColor: (value: MouseColor) => void;
  install: InstallOptions;
  onControls: () => void;
  fullscreenSupported: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onExit: () => void;
  xUnlocked: boolean;
  xEnabled: boolean;
  onToggleXEnabled: () => void;
}

const guideItems = [
  { title: "Muévete", body: "WASD, flechas, joystick o inclinación.", icon: JoystickIcon, tone: "bg-sage/25" },
  { title: "Rocía", body: "Alcance corto: acércate y mantén pulsado.", icon: ExtinguisherIcon, tone: "bg-fire/15" },
  { title: "Elige bien", body: "Cada fuego tiene un extintor ideal. Mira el cartel.", icon: FlameIcon, tone: "bg-ember/30" },
  { title: "Rescata", body: "Calma conejitos y abre la escalera.", icon: StairsIcon, tone: "bg-clay/40" },
];

export default function StartScreen({
  best,
  scores,
  muted,
  onOpenLevels,
  onRecords,
  onToggleMute,
  onToggleMusic,
  onMusicVolume,
  savedRun,
  saveStatus,
  saveError,
  ready,
  music,
  audioSettings,
  onAudioSettingsChange,
  mouseColor,
  onMouseColor,
  install,
  onControls,
  fullscreenSupported,
  isFullscreen,
  onToggleFullscreen,
  onExit,
  xUnlocked,
  xEnabled,
  onToggleXEnabled,
}: StartScreenProps) {
  const portraits = useRatPortraits();
  const heroSrc = portraits?.[mouseColor];
  const skinName = mouseColor === "gray" ? "gris" : mouseColor === "cocoa" ? "cacao" : "crema";

  return (
    <section className="menu-screen">
      <div className="menu-layout">
        {/* Panel de menú: ocupa el alto real de la pantalla y hace scroll dentro. */}
        <div className="paper menu-panel">
          <div className="pointer-events-none absolute -right-3 -top-3 h-20 w-20 rounded-full bg-ember/25 blur-2xl" />

          <header className="relative flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl border-2 border-ink bg-ember shadow-[2px_2px_0_#241b14]">
              <img
                src="./icons/icon-192.png"
                alt=""
                aria-hidden="true"
                className="h-8 w-8 rounded-md object-cover"
                draggable={false}
              />
            </span>
            <div className="leading-none">
              <p className="font-display text-[15px] font-extrabold tracking-tight">RATÓN BOMBERO</p>
              <p className="eyebrow mt-1 !opacity-55">Edificio X · Turno nocturno</p>
            </div>
          </header>

          <div className="relative">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-ink/20 bg-cream-deep/75 px-2.5 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-fire pulse-dot" />
              <span className="eyebrow !opacity-75">Rescate arcade · 99 pisos</span>
            </div>
            <h1 className="font-display text-[clamp(2.35rem,8vw,3.8rem)] font-extrabold leading-[0.84] tracking-[-0.055em]">
              RATÓN
              <br />
              <span className="relative inline-block text-fire">
                BOMBERO
                <svg
                  aria-hidden="true"
                  viewBox="0 0 300 14"
                  className="absolute -bottom-2 left-0 w-full text-ink/75"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M3 9c58-6 113-6 173-3 24 1 61 2 121-2"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="ml-1 inline-block -translate-y-2 align-top font-editorial text-[0.72em] font-normal italic text-fire">
                !
              </span>
            </h1>
            <p className="mt-3 max-w-[380px] text-[12px] leading-[1.45] text-ink-soft">
              Apaga los focos de cerca, calma al equipo y encuentra la escalera.
              <span className="font-semibold text-ink"> Tu próximo rescate empieza aquí.</span>
            </p>
          </div>

          <MenuSection title="Jugar" icon={PlayIcon}>
            <div className="space-y-2">
              {savedRun && (
                <div className="resume-summary !border-ink/10 !px-1">
                  <span className="eyebrow !opacity-65">Tu turno te espera</span>
                  <span className="tabular font-display text-sm font-extrabold">
                    Piso {String(savedRun.floor).padStart(2, "0")}{" "}
                    <span className="font-body text-[11px] font-medium text-ink-soft/60">
                      / {formatScore(savedRun.score)} pts
                    </span>
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={onOpenLevels}
                disabled={!ready}
                className="btn-chunky w-full bg-fire px-5 py-3 text-[14px] uppercase tracking-[0.05em] text-cream"
              >
                {!ready ? "Cargando progreso..." : savedRun ? "Continuar turno" : "Iniciar turno"}
                <ArrowRightIcon className="h-5 w-5" />
              </button>
              <SaveIndicator status={saveStatus} error={saveError} />
            </div>
          </MenuSection>

          <MenuSection title="Tu bombero" icon={MomoMark}>
            <MousePicker value={mouseColor} onChange={onMouseColor} portraits={portraits} />
          </MenuSection>

          <AudioSection
            muted={muted}
            onToggleMute={onToggleMute}
            music={music}
            onToggleMusic={onToggleMusic}
            onMusicVolume={onMusicVolume}
            audioSettings={audioSettings}
            onAudioSettingsChange={onAudioSettingsChange}
          />

          <MenuSection title="Cómo jugar" icon={FlameIcon}>
            <div className="grid grid-cols-2 gap-1.5">
              {guideItems.map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-2 rounded-xl border border-ink/10 bg-cream/55 p-2"
                >
                  <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border border-ink/15 ${item.tone}`}>
                    <item.icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-[11px] font-bold leading-tight">{item.title}</p>
                    <p className="mt-0.5 text-[9.5px] leading-[1.3] text-ink-soft/80">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </MenuSection>

          <MenuSection title="Más" icon={TrophyIcon}>
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-1.5">
                <MenuAction
                  title="Récords"
                  icon={TrophyIcon}
                  onClick={onRecords}
                  right={
                    best != null ? (
                      <span className="tabular rounded-md bg-ink/10 px-1.5 py-0.5 text-[10px] font-bold text-ink-soft">
                        {formatScore(best)}
                      </span>
                    ) : undefined
                  }
                />
                <MenuAction title="Controles" icon={KeyboardIcon} onClick={onControls} />
              </div>
              <MenuAction
                title={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
                subtitle={
                  fullscreenSupported
                    ? isFullscreen
                      ? "Vuelve a la vista normal del navegador."
                      : "Aprovecha toda la pantalla del móvil."
                    : "El navegador no permite pantalla completa aquí."
                }
                icon={isFullscreen ? ExitFullscreenIcon : FullscreenIcon}
                onClick={onToggleFullscreen}
                disabled={!fullscreenSupported}
              />
              <MenuAction
                icon={ExitIcon}
                title="Salir del juego"
                subtitle="Cierra o abandona la partida en este dispositivo."
                onClick={onExit}
              />
              <div className="pt-1">
                <InstallButton state={install.state} onInstall={() => void install.install()} onHelp={() => {}} />
              </div>
            </div>
          </MenuSection>

          {xUnlocked && (
            <MenuSection title="Extintor Tipo X">
              <ToggleRow
                title="Extintor Tipo X"
                subtitle={
                  xEnabled
                    ? "Activado: puedes recogerlo en la sala de la escalera."
                    : "Desactivado: no aparece en los pisos."
                }
                checked={xEnabled}
                onChange={onToggleXEnabled}
              />
            </MenuSection>
          )}

          <footer className="mt-1 flex items-center justify-between gap-2 border-t border-ink/12 pt-2.5 text-[9.5px] text-ink-soft/60">
            <span className="eyebrow !opacity-50">CoipoNorte · Arcade 1.2</span>
            <span className="flex items-center gap-1 font-semibold">
              <kbd className="rounded border border-ink/25 bg-cream px-1 py-0.5 font-mono text-[8.5px]">Enter</kbd>
              para empezar
            </span>
          </footer>
        </div>

        {/* Lado visual: con el escenario 3D de fondo en horizontal y escritorio */}
        <div className="menu-visual">
          <div className="flex items-center gap-2 rounded-full border border-cream/20 bg-ink/55 px-3 py-1.5 text-cream backdrop-blur-md">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ember" />
            <span className="text-[10px] font-bold uppercase tracking-[0.16em]">
              Planta 03 · vista en directo
            </span>
          </div>

          <div className="flex w-full max-w-[390px] flex-col items-end gap-4">
            <div className="menu-hero animate-float w-[260px] rotate-2 rounded-[24px] border-2 border-ink bg-paper p-2.5 text-ink shadow-[8px_10px_0_rgba(24,16,10,0.45)] lg:w-[290px]">
              <div className="relative overflow-hidden rounded-[17px] border border-ink/15 bg-cream-deep">
                <div className="hero-portrait aspect-square w-full">
                  {heroSrc ? (
                    <img
                      key={mouseColor}
                      src={heroSrc}
                      alt={`Momo, el ratón bombero, pelaje ${skinName}`}
                      data-testid="hero-portrait"
                      className="portrait-in h-full w-full object-contain"
                      draggable={false}
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-[11px] font-semibold text-ink-soft/60">
                      Preparando a Momo…
                    </div>
                  )}
                </div>
                <span className="absolute left-2.5 top-2.5 rounded-full border border-ink/25 bg-cream/90 px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em]">
                  Tu compañero
                </span>
                <span className="absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full border border-ink/20 bg-ember/90">
                  <FlameIcon className="h-4 w-4 text-ink" />
                </span>
              </div>
              <div className="flex items-center justify-between px-1.5 pb-0.5 pt-2">
                <div>
                  <p className="font-display text-base font-extrabold leading-none">Momo</p>
                  <p className="mt-1 text-[10px] font-medium text-ink-soft/80">
                    Pelaje {skinName} · así se ve en el juego
                  </p>
                </div>
                <span className="stamp px-2 py-1 font-display text-[10px] font-extrabold uppercase text-fire-deep">
                  En activo
                </span>
              </div>
            </div>

            {scores.length > 0 ? (
              <div className="menu-scores w-[260px] rounded-2xl border border-cream/15 bg-ink/60 p-3 text-cream backdrop-blur-md">
                <div className="mb-2 flex items-center justify-between">
                  <span className="eyebrow !text-cream/60 !opacity-100">Mejores turnos</span>
                  <TrophyIcon className="h-3.5 w-3.5 text-ember" />
                </div>
                <div className="space-y-1.5">
                  {scores.slice(0, 3).map((score, index) => (
                    <div key={score.id} className="flex items-center justify-between text-[11px]">
                      <span className="flex items-center gap-2">
                        <span className="grid h-4 w-4 place-items-center rounded-sm bg-cream/12 text-[9px] font-bold text-ember">
                          {index + 1}
                        </span>
                        Piso {String(score.floor).padStart(2, "0")}
                      </span>
                      <span className="tabular font-display font-bold text-cream">
                        {formatScore(score.score)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="menu-scores w-[260px] rounded-2xl border border-dashed border-cream/25 bg-ink/45 p-3 text-cream backdrop-blur-md">
                <p className="eyebrow !text-cream/60 !opacity-100">Aún no hay récords</p>
                <p className="mt-1.5 text-[11px] leading-4 text-cream/75">
                  Tu primer turno empieza con tres focos. Hazlos desaparecer.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Modal de niveles: se monta en la raíz de la app y se ancla a la pantalla completa. */
export function LevelsModal({
  open,
  savedRun,
  onClose,
  onContinue,
  onStart,
  onTutorial,
  onScenario,
  scenarioBest,
}: {
  open: boolean;
  savedRun: RunSave | null;
  onClose: () => void;
  onContinue: () => void;
  onStart: () => void;
  onTutorial: () => void;
  onScenario: () => void;
  scenarioBest: number | null;
}) {
  if (!open) return null;
  return (
    <Modal label="Elegir nivel" wide>
      <MenuHeader
        eyebrow="Empezar turno"
        title="Niveles"
        subtitle="Elige el turno normal, el modo supervivencia o el nivel de extintores."
        icon={PlayIcon}
        onClose={onClose}
      />
      <div className="mt-4 space-y-2">
        {savedRun ? (
          <>
            <MenuAction
              variant="primary"
              title="Continuar turno"
              subtitle={`Piso ${String(savedRun.floor).padStart(2, "0")} · ${formatScore(savedRun.score)} pts`}
              icon={PlayIcon}
              onClick={() => {
                onClose();
                onContinue();
              }}
            />
            <MenuAction
              title="Turno nuevo"
              subtitle="Empieza desde el piso 01."
              icon={FlameIcon}
              onClick={() => {
                onClose();
                onStart();
              }}
            />
          </>
        ) : (
          <MenuAction
            variant="primary"
            title="Turno normal"
            subtitle="Apaga los focos y rescata conejos piso a piso."
            icon={PlayIcon}
            onClick={() => {
              onClose();
              onStart();
            }}
          />
        )}
        <MenuAction
          title="Supervivencia · Forestal"
          subtitle={
            scenarioBest !== null
              ? `Centro seguro, oleadas y mejora de control. Récord: ${formatScore(scenarioBest)} pts`
              : "Centro seguro, oleadas de focos y mejora de control."
          }
          icon={FlameIcon}
          onClick={() => {
            onClose();
            onScenario();
          }}
        />
        <MenuAction
          title="Tipos de Extintores"
          subtitle="Nivel especial: aprende cada clase de fuego con el Conejo Científico."
          icon={ExtinguisherIcon}
          onClick={() => {
            onClose();
            onTutorial();
          }}
        />
      </div>
    </Modal>
  );
}

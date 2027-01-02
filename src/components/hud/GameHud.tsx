import { SkyIcon } from "../ui/SkyIcon";
import { useLinger, usePeel } from "../ui/peel";
import { type ComponentProps, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import { has } from "@/game/rules/unlocks";
import { BUTTONS_AT, actLabel, swapLabel, type LayoutProfile } from "@/game/input/controls";
import type { DuelHud, HudState, LevelInfo } from "@/game/engine";
import type { HudPrefs } from "@/game/save/storage";
import { EXTINGUISHER_NAMES, EXTINGUISHER_VISUALS } from "@/game/rules/extinguishers";
import ActivityLayer, { Caption, type ActivityControls } from "./ActivityLayer";
import DialogueBox from "./DialogueBox";
import Minimap from "../map/Minimap";
import { HAUL_NAMES } from "@/game/dialogue/landLines";
import { BackpackIcon, BugIcon, ClockIcon, HaulIcon, ExitFullscreenIcon, FlameIcon, FoxIcon, FullscreenIcon, GoalIcon, PauseIcon, RabbitIcon, RadioIcon, StairsIcon, MapIcon } from "../ui/Icons";

export interface ToastItem {
  id: number;
  message: string;
  kind: "fire" | "good" | "info";
}

interface GameHudProps {
  hud: HudState;
  level: LevelInfo | null;
  isTouch: boolean;
  toasts: ToastItem[];
  layout: LayoutProfile;
  heroColor: string;
  prefs: HudPrefs;
  onPause: () => void;
  onOpenMap: () => void;
  onOpenBag: () => void;
  fullscreenSupported: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  debugMode: boolean;
  onOpenDebug: () => void;
  onDialogueAdvance: () => void;
  /** Llamar al equipo por el walkie-talkie. */
  onRadio: () => void;
  onDialogueChoose: (id: string) => void;
  activity: ActivityControls;
  /** La misión de la historia. */
  lesson: LessonControls;
}
export interface LessonControls { tap: boolean; onMode: (tap: boolean) => void; onLead: () => void; onGuide: () => void; onStop: () => void }

const pad = (value: number) => String(value).padStart(2, "0");

/** Los avisos antiguos llegan en mayúsculas: se leen mejor como una frase. */
function sentence(text: string) {
  if (text !== text.toUpperCase() || !/[A-ZÁÉÍÓÚÑ]{4}/.test(text)) return text;
  return text.toLowerCase()
    .replace(/(^|[.!?·]\s*|¡|¿)([a-záéíóúñ])/g, (_, lead: string, letter: string) => lead + letter.toUpperCase())
    .replace(/\b(abc|bc|co2)\b/gi, (code) => code.toUpperCase());
}

/** Aviso que se pega arriba y se despega al caducar. */
function Note({ children, className, sound = 0 }: { children: ReactNode; className?: string; sound?: number }) {
  const ref = usePeel<HTMLParagraphElement>({ sound, pop: 0, still: true });
  return <p ref={ref} className={className}>{children}</p>;
}

/** Pieza del marcador que se desvanece al retirarse: una charla o un minijuego no la cortan de golpe. */
function Piece(props: ComponentProps<"div">) { return <div {...props} ref={useLinger<HTMLDivElement>()} />; }

/** Qué hará el botón de acción ahora mismo. */
export function promptText(hud: HudState): string | null {
  const name = hud.promptLabel?.replace(/^Conejo /, "");
  switch (hud.promptKind) {
    case "rescue": return name ? `Calmar a ${name}` : "Calmar";
    case "talk": return name ? `Hablar con ${name}` : "Hablar";
    case "stairs": return hud.tutorial ? "Salir por la puerta" : "Subir la escalera";
    case "debris": return "Mantén para apartar";
    case "cheese": return "Comer";
    case "camp": case "office": case "quest": return hud.promptLabel;
    case "exit": return hud.promptLabel;
    case "door": return hud.scenario?.wild ? hud.promptLabel : hud.promptLabel === "Salir" ? hud.scenario?.tent ? "Salir de la carpa" : "Salir de la casona" : "Entrar en la casona";
    default: return hud.nearExtinguisher ? "Cambiar de extintor" : null;
  }
}

/** El objetivo se lee un momento y se encoge en un icono; al tocarlo, vuelve. */
function useFleeting(text: string | null, complete: boolean): [shown: string | null, reopen: () => void] {
  const [gone, setGone] = useState<string | null>(null);
  // La cuenta atrás de una oleada no debe volver a abrir el mensaje.
  const key = text?.replace(/\d+/g, "#") ?? null;
  const [again, setAgain] = useState(0);
  useEffect(() => {
    if (!key || !complete) return;
    const timer = window.setTimeout(() => setGone(key), 3200 + key.length * 35);
    return () => window.clearTimeout(timer);
  }, [key, complete, again]);
  return [!complete || key !== gone ? text : null, () => { setGone(null); setAgain((n) => n + 1); }];
}

/** Lo del bolsillo, sin repetir: cada cosa una vez, con su cuenta. */
export function bagItems(hud: Pick<HudState, "bag" | "fruit">): Array<{ kind: string; count: number; name: string }> {
  const items = [...new Set(hud.bag)].map((kind) => ({ kind, count: hud.bag.filter((k) => k === kind).length, name: HAUL_NAMES[kind as keyof typeof HAUL_NAMES] ?? kind }));
  return hud.fruit > 0 ? [...items, { kind: "apple", count: hud.fruit, name: `${hud.fruit} de 5 frutas para una canasta` }] : items;
}
function BagStrip({ hud }: { hud: HudState }) {
  return <>{bagItems(hud).map(({ kind, count, name }) => <span key={kind} role="img" className="hud-item" title={name} aria-label={name}><HaulIcon kind={kind} className="h-5 w-5" />{kind === "apple" ? `${count}/5` : count > 1 ? count : null}</span>)}</>;
}

/** El puntaje solo asoma cuando cambia; fijo, únicamente en la pausa. */
function ScoreFlash({ value }: { value: number }) {
  const last = useRef(value);
  const [gain, setGain] = useState(0);
  useEffect(() => {
    const change = value - last.current;
    last.current = value;
    if (change <= 0) return;
    setGain((old) => old + change);
    const timer = window.setTimeout(() => setGain(0), 1900);
    return () => window.clearTimeout(timer);
  }, [value]);
  return gain > 0 ? <span key={value} className="hud-score" aria-label={`Puntos: ${value}`}>{value.toLocaleString("es")}</span> : null;
}

/** Lo siguiente que hay que hacer: de qué va, qué toca y cuánto se lleva. */
export interface Goal { title: string; text: string; done?: number; total?: number }
export function goalOf(hud: HudState): Goal | null {
  const text = objective(hud);
  if (!text) return null;
  const { tutorial, scenario } = hud;
  // «Flores: 1 de 3.» se cuenta aparte, con puntos en vez de texto.
  const count = tutorial ? null : /\s*([^.:!?]+): (\d+) de (\d+)[^.]*\.?/.exec(text);
  const title = tutorial ? "Entrenamiento" : count ? count[1].trim()
    : scenario ? scenario.timedOut || scenario.waveActive ? "Oleada" : scenario.quest ? "Encargo" : scenario.wild || scenario.tent || scenario.indoors ? "Paseo" : scenario.site ? scenario.name : "Campamento"
      : "Piso despejado";
  const rest = count ? text.replace(count[0], "").trim() : text;
  return { title, text: rest, ...(count ? { done: Number(count[2]), total: Number(count[3]) } : {}) };
}

/** Banderín con lo que toca. Plegado, solo queda la bandera y la cuenta. */
function GoalCard({ goal }: { goal: Goal }) {
  const { title, text, done, total } = goal;
  return (
    <div className="goal-card" role="group" aria-label="Qué hay que hacer">
      <span className="goal-flag"><GoalIcon className="h-4 w-4" /></span>
      <div>
        <b>{title}{total !== undefined && <span className="sr-only">: {done} de {total}</span>}</b>
        {total !== undefined && (total <= 8
          ? <span className="goal-dots" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={cn(i < done! && "is-done")} />)}</span>
          : <span className="goal-count" aria-hidden="true">{done}/{total}</span>)}
        {text && <p>{text}</p>}
      </div>
    </div>
  );
}

/** La misión de la historia: qué hacer ahora, con ayuda para llegar. Se queda a la vista hasta que se hace. */
function LessonCard({ step, isTouch, controls }: { step: NonNullable<HudState["lesson"]>; isTouch: boolean; controls: LessonControls }) {
  const [asking, setAsking] = useState(false);
  return (
    <section data-hud className="lesson-card" aria-label="Misión de la historia">
      <header><i>{step.n} de {step.total}</i><b>{step.title}{step.got && ` · ${step.got}`}</b>{step.free && !asking && <button type="button" onClick={() => setAsking(true)}>Saltar</button>}</header>
      <div className="lesson-bar" aria-hidden="true"><span style={{ width: `${((step.n - 1) / step.total) * 100}%` }} /></div>
      <p>{asking ? "¿Dejar la historia aquí? Todo sigue abierto." : step.text}</p>
      {asking ? (
        <footer><button type="button" className="is-main" onClick={() => setAsking(false)}>Seguir</button><button type="button" onClick={controls.onStop}>Dejarlo</button></footer>
      ) : (
        <footer>
          {step.id === "vecinos" && isTouch && <>
            <button type="button" aria-pressed={controls.tap} onClick={() => controls.onMode(true)}>Tocar el suelo</button>
            <button type="button" aria-pressed={!controls.tap} onClick={() => controls.onMode(false)}>Joystick</button>
          </>}
          {step.lead && <button type="button" className="is-main" onClick={controls.onLead}>Llévame</button>}
        </footer>
      )}
    </section>
  );
}

/** La misión en curso: cuál es el siguiente objetivo, cómo se hace y quién lleva hasta él. Se pliega al tocar el título. */
function MissionCard({ card, onGuide }: { card: NonNullable<HudState["mission"]>; onGuide: () => void }) {
  const [open, setOpen] = useState(!card.quiet);
  const { title, done, total, which, how } = card;
  return (
    <section data-hud className={cn("lesson-card mission-card", !open && "is-shut")} aria-label="Misión">
      <button type="button" className="mission-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="goal-flag"><GoalIcon className="h-4 w-4" /></span><b>{title}</b>{total !== undefined && <i>{done}/{total}</i>}
      </button>
      {open && <>
        <p className="mission-which">{which}</p>
        <p>{how}</p>
        {card.lead && <footer><button type="button" className="is-main" onClick={onGuide}>Llévame</button></footer>}
      </>}
    </section>
  );
}

/** Una frase corta con lo siguiente que hay que hacer. */
export function objective(hud: HudState): string | null {
  const { tutorial, scenario } = hud;
  if (tutorial) return tutorial.message.slice(0, tutorial.revealed);
  if (scenario) {
    if (scenario.tent) return /^(Tu |Segundo piso|Subterr|Departamento|Ático|Terraza)/.test(scenario.tent) ? "Estás en casa. En la caja de mudanza se decora." : scenario.tent === "Carpa de Flora" ? "Flora tiene encargos. Sus tesoros están en la mesa del fondo." : /^(Bodega|Cocina|Cabaña)/.test(scenario.tent) ? "Curiosea y charla. Se sale por la alfombrilla." : "Curiosea un poco. Se sale por la lona.";
    if (scenario.indoors) return "Saluda a Anya, la Líder Campista.";
    if (scenario.wild) return scenario.wild === "trail" ? scenario.quest ?? "Al este, la carpa de Flora. Al oeste, los juegos." : "Mira, escucha y respira.";
    if (scenario.duel) return null;
    if (scenario.timedOut) return "Los bomberos apagan lo que quedó. Respira.";
    if (scenario.waveActive && scenario.alert) return scenario.alert;
    if (scenario.waveActive) return scenario.remaining > 0 ? scenario.remaining === 1 ? "¡Queda un foco por salir!" : `Quedan ${scenario.remaining} focos por salir.` : "¡Apaga los últimos focos!";
    if (scenario.quest) return scenario.quest;
    return scenario.wave === 0 ? "Habla con el Conejo Instructor para empezar." : null;
  }
  if (hud.visit) return hud.visit;
  if (hud.cleared) return "¡Buen trabajo! Sube por la escalera.";
  return null;
}

function DuelScore({ duel }: { duel: DuelHud }) {
  const rows = [{ name: "Tú", side: duel.me, tone: "#3f7f4c" }, { name: duel.rival, side: duel.them, tone: "#c9562e" }];
  return (
    <div data-hud className="hud-bar hud-duel" aria-label="Marcador del desafío">
      {rows.map(({ name, side, tone }) => (
        <div key={name}>
          <b style={{ color: tone }}>{name}</b>
          <span><FlameIcon className="h-3.5 w-3.5 text-fire" />{Math.min(side.fires, duel.fires)}/{duel.fires}</span>
          <span><RabbitIcon className="h-3.5 w-3.5 text-moss" />{Math.min(side.rabbits, duel.rabbits)}/{duel.rabbits}</span>
        </div>
      ))}
    </div>
  );
}

/** Pega una pieza a su sitio sin que se salga: a la izquierda crece hacia la derecha, y al revés. */
const pinned = ({ x, y }: { x: number; y: number }) => ({
  left: `calc(var(--safe-l) + (100% - var(--safe-l) - var(--safe-r)) * ${x.toFixed(3)})`, top: `calc(var(--safe-t) + (100% - var(--safe-t) - var(--safe-b)) * ${y.toFixed(3)})`,
  transform: `translate(${(-x * 100).toFixed(1)}%, ${(-y * 100).toFixed(1)}%)`,
});

/** El walkie-talkie: se toca para llamar y cuenta lo que queda. */
function RadioButton({ radio: { state, left }, keys, onCall }: { radio: NonNullable<NonNullable<HudState["scenario"]>["radio"]>; keys: boolean; onCall: () => void }) {
  const clock = left >= 60 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : `${left} s`;
  return (
    <button type="button" data-hud className={cn("hud-radio", `is-${state}`)} disabled={state !== "ready"} onClick={onCall} aria-label={state === "ready" ? "Llamar a tu equipo" : state === "here" ? `Tu equipo está aquí: ${clock}` : `Tu equipo descansa: ${clock}`}>
      <RadioIcon className="h-4 w-4" /><b>{state === "ready" ? "Llamar al equipo" : state === "here" ? "Equipo aquí" : "Descansan"}</b>{state === "ready" ? keys && <kbd>T</kbd> : <span>{clock}</span>}
    </button>
  );
}

export default function GameHud({
  hud, level, isTouch, toasts, layout, heroColor, prefs, onPause, onOpenMap, onOpenBag, fullscreenSupported, isFullscreen, onToggleFullscreen,
  debugMode, onOpenDebug, onRadio, onDialogueAdvance, onDialogueChoose, activity, lesson,
}: GameHudProps) {
  const goalText = objective(hud);
  const goalInfo = goalOf(hud);
  const [goal, reopenGoal] = useFleeting(goalText, !hud.tutorial || hud.tutorial.revealed >= hud.tutorial.message.length);
  if (hud.dialogue) return <DialogueBox dialogue={hud.dialogue} onAdvance={onDialogueAdvance} onChoose={onDialogueChoose} onPause={onPause} />;

  if (hud.activity?.active) return <ActivityLayer activity={hud.activity} isTouch={isTouch} controls={activity} onPause={onPause} />;

  const { tutorial, scenario } = hud;
  const danger = hud.nearHeat;
  const visual = EXTINGUISHER_VISUALS[hud.extinguisher];
  const seconds = Math.max(0, Math.ceil(hud.spreadRemaining));
  const prompt = isTouch ? null : promptText(hud);

  const toast = toasts.at(-1);
  let clock: ReactNode = `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`;
  let hurry = seconds <= 15;
  if (tutorial || hud.cleared) {
    clock = null;
    hurry = false;
  } else if (scenario) {
    clock = scenario.waveActive ? `${Math.ceil(Math.max(0, scenario.time))} s` : null;
    hurry = scenario.waveActive && !scenario.duel && scenario.time <= 5;
  }

  // En el tutorial guían la flecha y Mara: seis salas en fila no caben en un minimapa.
  const mapless = !!scenario || !!hud.tutorial;
  const mapWidth = `min(45vw, calc(clamp(112px, 15vw, 140px) * ${(layout.minimapScale * prefs.mapSize).toFixed(3)}))`;
  // En el edificio van bajo el mapa, salvo que se les haya dado otro sitio.
  const loose = layout.buttons.x !== BUTTONS_AT.x || layout.buttons.y !== BUTTONS_AT.y;
  const buttons = (
    <div className="hud-buttons" style={{ scale: String(layout.sizes.buttons), transformOrigin: `${layout.buttons.x * 100}% ${layout.buttons.y * 100}%` }}>
      {debugMode && (
        <button type="button" className="hud-btn" onClick={onOpenDebug} aria-label="Abrir menú debug"><BugIcon className="h-3.5 w-3.5" /></button>
      )}
      {fullscreenSupported && (
        <button type="button" className="hud-btn" onClick={onToggleFullscreen} aria-label={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}>
          {isFullscreen ? <ExitFullscreenIcon className="h-3.5 w-3.5" /> : <FullscreenIcon className="h-3.5 w-3.5" />}
        </button>
      )}
      {scenario && !scenario.duel && (level?.landmarks || level?.zoned) && (
        <button type="button" className={cn("hud-btn", hud.lesson?.lit === "map" && "is-lit")} onClick={onOpenMap} aria-label="Abrir mapa" title="Abrir mapa (Tab)"><MapIcon className="h-3.5 w-3.5" /></button>
      )}
      {scenario && !scenario.duel && has("mochila") && (
        <button type="button" className={cn("hud-btn", hud.lesson?.lit === "bag" && "is-lit")} onClick={onOpenBag} aria-label="Abrir mochila" title="Abrir mochila (I)"><BackpackIcon className="h-3.5 w-3.5" /></button>
      )}
      <button type="button" className={cn("hud-btn", hud.lesson?.lit === "pause" && "is-lit")} onClick={onPause} aria-label="Pausa" title="Pausa (Esc)"><PauseIcon className="h-3.5 w-3.5" /></button>
    </div>
  );

  return (
    <>
      {danger && <div className="heat-flash pointer-events-none absolute inset-0 z-[8]" />}
      {!danger && hud.panic > 12 && (
        <div className="smoke-vignette pointer-events-none absolute inset-0 z-[7] transition-opacity duration-500" style={{ opacity: Math.min(0.85, hud.panic / 125) }} />
      )}

      {/* Una barra fina y, debajo, un único mensaje. Nada más. */}
      <Piece className={cn("hud-column", layout.bar.x > 0.5 && "is-right")} style={{
        ...pinned(layout.bar), transformOrigin: `${layout.bar.x * 100}% ${layout.bar.y * 100}%`,
        maxWidth: `calc((100% - ${scenario ? scenario.duel ? "108px" : level?.landmarks || level?.zoned ? "184px" : "146px" : hud.tutorial ? "108px" : `${mapWidth} - 28px`}) / ${(prefs.size * layout.sizes.bar).toFixed(3)})`,
        transform: `${pinned(layout.bar).transform} scale(${(prefs.size * layout.sizes.bar).toFixed(3)})`, ["--hud-alpha" as string]: prefs.opacity,
      }}>
        {scenario?.duel ? <DuelScore duel={scenario.duel} /> : (!scenario?.indoors || bagItems(hud).length > 0) && (
          <div data-hud className="hud-bar">
              <>
                {!scenario?.indoors && <span title="Focos activos" aria-label={`Focos: ${hud.activeFires}`}><FlameIcon className={cn("h-3.5 w-3.5 text-fire", danger && "animate-flicker")} />{hud.activeFires}</span>}
                {clock && <span className={cn(hurry && "is-hurry")}><ClockIcon className="h-3.5 w-3.5" />{clock}</span>}
                {scenario && !scenario.indoors && <span title={`${scenario.sky.name}. ${scenario.sky.tip}`} aria-label={`${scenario.sky.clock}, ${scenario.sky.part}, ${scenario.sky.name}`}><SkyIcon id={scenario.sky.id} dark={scenario.sky.part === "noche" || scenario.sky.part === "madrugada"} className="h-4 w-4" />{scenario.sky.clock}</span>}
                {hud.coins !== null && <span className="hud-coins" title="Monedas" aria-label={`Monedas: ${hud.coins}`}><i aria-hidden="true" />{hud.coins}</span>}
                {!hud.shovel && !scenario?.indoors && <span className="hud-ext" style={{ background: visual.body, color: visual.bandText, borderColor: visual.band }} title={`Extintor: ${EXTINGUISHER_NAMES[hud.extinguisher]}`}>
                  {hud.extinguisher}
                </span>}
              </>
            {scenario?.companion && <span role="img" title={`${scenario.companion} te acompaña`} aria-label={`${scenario.companion} te acompaña`} className="hud-friend">{scenario.companionKind === "lola" ? <RabbitIcon className="h-5 w-5" /> : <FoxIcon className="h-5 w-5" />}</span>}
            <BagStrip hud={hud} />
            <ScoreFlash value={hud.score} />
          </div>
        )}
        <div data-hud className="hud-line" aria-live="polite">
          {toast ? <Note key={toast.id} className={cn("toast-in", `is-${toast.kind}`)} sound={0.5}>{sentence(toast.message)}</Note> : hud.lesson || hud.mission ? null : goal && goalInfo ? <GoalCard key="goal" goal={goalInfo} />
            : goalText ? <button type="button" className="hud-goal" onClick={reopenGoal} aria-label="Ver qué hay que hacer"><span className="goal-flag"><GoalIcon className="h-4 w-4" /></span>{goalInfo?.total !== undefined && <span className="goal-count">{goalInfo.done}/{goalInfo.total}</span>}</button> : null}
        </div>
        {scenario?.radio && <RadioButton radio={scenario.radio} keys={!isTouch} onCall={onRadio} />}
        {hud.mission && !hud.lesson && <MissionCard key={hud.mission.title} card={hud.mission} onGuide={lesson.onGuide} />}
        {hud.lesson && <LessonCard key={hud.lesson.id} step={hud.lesson} isTouch={isTouch} controls={lesson} />}
      </Piece>

      {(mapless || loose) && <Piece data-hud className="hud-corner" style={{ right: "auto", ...pinned(layout.buttons), ["--hud-alpha" as string]: prefs.opacity }}>{buttons}</Piece>}
      {!mapless && (
        <Piece
          data-hud
          className="hud-map"
          // Respeta el sitio elegido, pero sin salirse por ningún borde.
          style={{
            ["--map-alpha" as string]: prefs.mapOpacity, ["--hud-alpha" as string]: prefs.opacity,
            left: `clamp(calc(${mapWidth} / 2 + 10px), ${layout.minimap.x * 100}%, calc(100% - ${mapWidth} / 2 - 10px))`,
            top: `clamp(calc(${mapWidth} * 0.4 + 34px), ${layout.minimap.y * 100}%, calc(100% - ${mapWidth} * 0.4 - 34px))`,
          }}
        >
          <button
            type="button"
            onClick={onOpenMap}
            aria-label="Abrir mapa"
            title="Abrir mapa (Tab)"
            className="hud-map-card"
            style={{ width: mapWidth }}
          >
            <Minimap hud={hud} level={level} heroColor={heroColor} />
          </button>
          {!loose && buttons}
        </Piece>
      )}

      {hud.activity?.caption && <Caption caption={hud.activity.caption} onSkip={activity.onSkip} />}
      {prompt && (
        <div data-hud className="hud-prompt">
          <kbd>{actLabel()}</kbd>
          {hud.promptKind === "stairs" && <StairsIcon className="h-4 w-4" />}
          {prompt}
          {hud.promptAlt && <span className="hud-swap"><kbd>{swapLabel()}</kbd>{hud.promptAlt}</span>}
        </div>
      )}
      {scenario?.duel && scenario.duel.countdown > 0 && (
        <div key={Math.ceil(scenario.duel.countdown)} className="hud-countdown" role="status">
          {scenario.duel.countdown > 3 ? "¡Preparados!" : Math.ceil(scenario.duel.countdown)}
        </div>
      )}
    </>
  );
}

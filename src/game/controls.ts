/** Remappable controls, shared between the React menu and the engine. */
import { readModes, type GameModes } from "./gameControls";

export type Orientation = "portrait" | "landscape";
export type JoystickMode = "fixed" | "free" | "tap";

/** Posición normalizada (0..1) dentro del área de juego. */
export interface LayoutPoint {
  x: number;
  y: number;
}

/** Posiciones y escala de los controles táctiles y del minimapa. */
export interface LayoutProfile {
  joystick: LayoutPoint;
  spray: LayoutPoint;
  rescue: LayoutPoint;
  minimap: LayoutPoint;
  /** Barra de datos y botones de arriba: 0 pega a un borde y 1 al otro. */
  bar: LayoutPoint;
  buttons: LayoutPoint;
  /** Escala del minimapa (0.6 a 1.8). */
  minimapScale: number;
  /** Tamaño de cada pieza (0.6 a 2): en una tableta conviene agrandarlas. */
  sizes: LayoutSizes;
}
export type SizedKey = "joystick" | "spray" | "rescue" | "bar" | "buttons";
export type LayoutSizes = Record<SizedKey, number>;
export const SIZE_LIMITS = [0.6, 2] as const;
export const DEFAULT_SIZES: LayoutSizes = { joystick: 1, spray: 1, rescue: 1, bar: 1, buttons: 1 };
/** Sitio de fábrica de la barra (izquierda) y los botones (derecha). */
export const BAR_AT: LayoutPoint = { x: 0, y: 0 }, BUTTONS_AT: LayoutPoint = { x: 1, y: 0 };

export type LayoutMap = Record<Orientation, LayoutProfile>;

export const DEFAULT_PORTRAIT_LAYOUT: LayoutProfile = {
  joystick: { x: 0.2, y: 0.8 },
  spray: { x: 0.84, y: 0.8 },
  rescue: { x: 0.84, y: 0.58 },
  minimap: { x: 0.85, y: 0.12 },
  bar: BAR_AT, buttons: BUTTONS_AT, sizes: DEFAULT_SIZES,
  minimapScale: 1,
};

export const DEFAULT_LANDSCAPE_LAYOUT: LayoutProfile = {
  joystick: { x: 0.12, y: 0.72 },
  spray: { x: 0.9, y: 0.7 },
  rescue: { x: 0.9, y: 0.47 },
  minimap: { x: 0.92, y: 0.14 },
  bar: BAR_AT, buttons: BUTTONS_AT, sizes: DEFAULT_SIZES,
  minimapScale: 1,
};

export const DEFAULT_LAYOUT: LayoutMap = {
  portrait: DEFAULT_PORTRAIT_LAYOUT,
  landscape: DEFAULT_LANDSCAPE_LAYOUT,
};

export interface ControlBindings {
  /** Action 2 — spray water (default Space). */
  spray: string;
  /** Action 1 — interact: calm conejitos, clear rubble (default E). */
  interact: string;
  /** Cycle extinguisher type near an extinguisher (default B). */
  switchExtinguisher: string;
  joystick: boolean;
  joystickSide: "left" | "right";
  /** Joystick libre (aparece donde tocas) o fijo. */
  joystickMode: JoystickMode;
  /** Control elegido en cada minijuego. */
  games: GameModes;
  /** Posiciones por orientación, guardadas de forma independiente. */
  layout: LayoutMap;
  /** Rapidez de la palanca derecha al mirar y apuntar. */
  padSpeed: number;
  /** Se juega con mando: los carteles enseñan sus botones. No se guarda. */
  pad?: boolean;
  /** Se juega tocando la pantalla. No se guarda. */
  touch?: boolean;
  /** Target frame rate cap (60, 40, 30, 24). Lower values save battery. */
  fps: number;
  /** Insignias e ideas de la guía sutil. */
  guide: boolean;
}

export const DEFAULT_CONTROLS: ControlBindings = {
  spray: "Space",
  interact: "KeyE",
  switchExtinguisher: "KeyB",
  joystick: true,
  joystickSide: "left",
  joystickMode: "free",
  games: {},
  layout: DEFAULT_LAYOUT,
  padSpeed: 1,
  fps: 60,
  guide: true,
};

/** Live copy the engine reads every frame. */
export const bindings: ControlBindings = { ...DEFAULT_CONTROLS };

const KEY = "raton-bombero:controls:v1";

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function readPoint(raw: unknown, fallback: LayoutPoint, edge = 0.05): LayoutPoint {
  const p = (raw ?? {}) as Partial<LayoutPoint>;
  return {
    x: clamp(p.x, edge, 1 - edge, fallback.x),
    y: clamp(p.y, edge, 1 - edge, fallback.y),
  };
}

export function sanitizeLayout(raw: unknown, fallback: LayoutProfile): LayoutProfile {
  const r = (raw ?? {}) as Partial<LayoutProfile>;
  return {
    joystick: readPoint(r.joystick, fallback.joystick),
    spray: readPoint(r.spray, fallback.spray),
    rescue: readPoint(r.rescue, fallback.rescue),
    minimap: readPoint(r.minimap, fallback.minimap),
    bar: readPoint(r.bar, fallback.bar, 0),
    buttons: readPoint(r.buttons, fallback.buttons, 0),
    sizes: Object.fromEntries(Object.entries(fallback.sizes).map(([key, size]) => [key, clamp(r.sizes?.[key as SizedKey], SIZE_LIMITS[0], SIZE_LIMITS[1], size)])) as LayoutSizes,
    minimapScale: clamp(r.minimapScale, 0.6, 1.8, fallback.minimapScale),
  };
}

export function loadControls(): ControlBindings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw && typeof raw.spray === "string" && typeof raw.interact === "string") {
      const storedLayout = (raw.layout ?? {}) as Partial<LayoutMap>;
      return {
        spray: raw.spray,
        interact: raw.interact,
        switchExtinguisher:
          typeof raw.switchExtinguisher === "string"
            ? raw.switchExtinguisher
            : DEFAULT_CONTROLS.switchExtinguisher,
        joystick: true,
        joystickSide: raw.joystickSide === "right" ? "right" : "left",
        joystickMode: raw.joystickMode === "fixed" || raw.joystickMode === "tap" ? raw.joystickMode : "free",
        games: readModes(raw.games, raw.beeSteer),
        layout: {
          portrait: sanitizeLayout(storedLayout.portrait, DEFAULT_PORTRAIT_LAYOUT),
          landscape: sanitizeLayout(storedLayout.landscape, DEFAULT_LANDSCAPE_LAYOUT),
        },
        padSpeed: [0.6, 1, 1.6].includes(raw.padSpeed) ? raw.padSpeed : 1,
        fps: [60, 40, 30, 24].includes(raw.fps) ? raw.fps : DEFAULT_CONTROLS.fps,
        guide: raw.guide !== false,
      };
    }
  } catch {
    /* fall through to defaults */
  }
  return {
    ...DEFAULT_CONTROLS,
    layout: {
      portrait: { ...DEFAULT_PORTRAIT_LAYOUT },
      landscape: { ...DEFAULT_LANDSCAPE_LAYOUT },
    },
  };
}

export function saveControls(controls: ControlBindings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(controls));
  } catch {
    /* preferences are optional */
  }
}

export function applyControls(controls: ControlBindings) {
  Object.assign(bindings, controls);
}

/** Rótulo del botón de interactuar, según con qué se juegue. */
export const actLabel = () => (bindings.pad ? "A" : keyLabel(bindings.interact));
export const swapLabel = () => (bindings.pad ? "RB" : "Q");

/** Cómo se nombra cada botón en las explicaciones, según con qué se juegue. */
export const keyNames = () => bindings.pad ? { move: "la palanca izquierda", spray: "X", act: "A", swap: "Y", map: "el botón del mapa" }
  : bindings.touch ? { move: bindings.joystickMode === "tap" ? "un toque donde quieras ir" : "el joystick de la pantalla", spray: "el botón del extintor", act: "el botón de acción", swap: "el botón de acción", map: "un toque en el mapa pequeño" }
    : { move: "WASD o las flechas", spray: keyLabel(bindings.spray), act: keyLabel(bindings.interact), swap: keyLabel(bindings.switchExtinguisher), map: "Tab" };

export function keyLabel(code: string): string {
  if (code === "Space") return "Espacio";
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code.startsWith("Arrow")) return code.slice(5);
  return code;
}

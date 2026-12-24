/** Remappable controls, shared between the React menu and the engine. */

export type Orientation = "portrait" | "landscape";
export type JoystickMode = "fixed" | "free";
/** Cómo se lleva a la abeja saltarina. */
export type BeeSteer = "touch" | "drag" | "tilt";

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
  /** Escala del minimapa (0.6 a 1.8). */
  minimapScale: number;
}

export type LayoutMap = Record<Orientation, LayoutProfile>;

export const DEFAULT_PORTRAIT_LAYOUT: LayoutProfile = {
  joystick: { x: 0.2, y: 0.8 },
  spray: { x: 0.84, y: 0.8 },
  rescue: { x: 0.84, y: 0.58 },
  minimap: { x: 0.85, y: 0.12 },
  minimapScale: 1,
};

export const DEFAULT_LANDSCAPE_LAYOUT: LayoutProfile = {
  joystick: { x: 0.12, y: 0.72 },
  spray: { x: 0.9, y: 0.7 },
  rescue: { x: 0.9, y: 0.47 },
  minimap: { x: 0.92, y: 0.14 },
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
  beeSteer: BeeSteer;
  /** Posiciones por orientación, guardadas de forma independiente. */
  layout: LayoutMap;
  /** Rapidez de la palanca derecha al mirar y apuntar. */
  padSpeed: number;
  /** Se juega con mando: los carteles enseñan sus botones. No se guarda. */
  pad?: boolean;
  /** Target frame rate cap (60, 40, 30, 24). Lower values save battery. */
  fps: number;
}

export const DEFAULT_CONTROLS: ControlBindings = {
  spray: "Space",
  interact: "KeyE",
  switchExtinguisher: "KeyB",
  joystick: true,
  joystickSide: "left",
  joystickMode: "free",
  beeSteer: "drag",
  layout: DEFAULT_LAYOUT,
  padSpeed: 1,
  fps: 60,
};

/** Live copy the engine reads every frame. */
export const bindings: ControlBindings = { ...DEFAULT_CONTROLS };

const KEY = "raton-bombero:controls:v1";

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function readPoint(raw: unknown, fallback: LayoutPoint): LayoutPoint {
  const p = (raw ?? {}) as Partial<LayoutPoint>;
  return {
    x: clamp(p.x, 0.05, 0.95, fallback.x),
    y: clamp(p.y, 0.05, 0.95, fallback.y),
  };
}

export function sanitizeLayout(raw: unknown, fallback: LayoutProfile): LayoutProfile {
  const r = (raw ?? {}) as Partial<LayoutProfile>;
  return {
    joystick: readPoint(r.joystick, fallback.joystick),
    spray: readPoint(r.spray, fallback.spray),
    rescue: readPoint(r.rescue, fallback.rescue),
    minimap: readPoint(r.minimap, fallback.minimap),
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
        joystickMode: raw.joystickMode === "fixed" ? "fixed" : "free",
        beeSteer: raw.beeSteer === "touch" || raw.beeSteer === "tilt" ? raw.beeSteer : "drag",
        layout: {
          portrait: sanitizeLayout(storedLayout.portrait, DEFAULT_PORTRAIT_LAYOUT),
          landscape: sanitizeLayout(storedLayout.landscape, DEFAULT_LANDSCAPE_LAYOUT),
        },
        padSpeed: [0.6, 1, 1.6].includes(raw.padSpeed) ? raw.padSpeed : 1,
        fps: [60, 40, 30, 24].includes(raw.fps) ? raw.fps : DEFAULT_CONTROLS.fps,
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

export function keyLabel(code: string): string {
  if (code === "Space") return "Espacio";
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code.startsWith("Arrow")) return code.slice(5);
  return code;
}

/** Remappable controls, shared between the React menu and the engine. */

export interface ControlBindings {
  /** Action 2 — spray water (default Space). */
  spray: string;
  /** Action 1 — interact: calm conejitos, clear rubble; cycle extinguisher if near extinguisher (default E/B unified). */
  interact: string;
  /** Cycle extinguisher type when near an extinguisher (default B). Press interact next to extinguisher to change. */
  switchExtinguisher: string;
  joystick: boolean;
  joystickSide: "left" | "right";
  joystickSticky?: boolean;
  /** Joystick mode: "fixed" keeps joystick in joystickSide position. "free" lets you tap anywhere on left side to move; joystick appears where you touch and disappears when you lift. */
  joystickMode: "fixed" | "free";
  /** Target frame rate cap (60, 40, 30, 24). Lower values save battery. */
  fps: number;
}

export const DEFAULT_CONTROLS: ControlBindings = {
  spray: "Space",
  interact: "KeyE",
  switchExtinguisher: "KeyB",
  joystick: true,
  joystickSide: "left",
  joystickSticky: false,
  joystickMode: "fixed" as const,
  fps: 60,
};

/** Live copy the engine reads every frame. */
export const bindings: ControlBindings = { ...DEFAULT_CONTROLS };

const KEY = "raton-bombero:controls:v1";

export function loadControls(): ControlBindings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw && typeof raw.spray === "string" && typeof raw.interact === "string") {
      return {
        spray: raw.spray,
        interact: raw.interact,
        switchExtinguisher: typeof raw.switchExtinguisher === "string" ? raw.switchExtinguisher : DEFAULT_CONTROLS.switchExtinguisher,
        joystick: raw.joystick !== false,
        joystickSide: raw.joystickSide === "right" ? "right" : "left",
        joystickSticky: raw.joystickSticky === true,
        joystickMode: raw.joystickMode ?? "fixed",
        fps: [60, 40, 30, 24].includes(raw.fps) ? raw.fps : DEFAULT_CONTROLS.fps,
      };
    }
  } catch {
    /* fall through to defaults */
  }
  return { ...DEFAULT_CONTROLS };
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

export function keyLabel(code: string): string {
  if (code === "Space") return "Espacio";
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code.startsWith("Arrow")) return code.slice(5);
  return code;
}

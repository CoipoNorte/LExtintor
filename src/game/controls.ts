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
  /** Target frame rate cap (60, 40, 30, 24). Lower values save battery. */
  fps: number;
}

export const DEFAULT_CONTROLS: ControlBindings = {
  spray: "Space",
  interact: "KeyE",
  switchExtinguisher: "KeyB",
  joystick: true,
  joystickSide: "left",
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
    // Remove joystickMode and joystickSticky for compatibility
    const { joystickMode, joystickSticky, ...rest } = controls;
    localStorage.setItem(KEY, JSON.stringify(rest));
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

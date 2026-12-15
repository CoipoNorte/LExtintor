/** Remappable controls, shared between the React menu and the engine. */

export interface ControlBindings {
  /** Action 2 — spray water (default Space). */
  spray: string;
  /** Action 1 — interact: calm conejitos, clear rubble, take the stairs (default E). */
  interact: string;
  /** Secondary action — cycle extinguisher type (default B). */
  switchExtinguisher: string;
  joystick: boolean;
  joystickSide: "left" | "right";
}

export const DEFAULT_CONTROLS: ControlBindings = {
  spray: "Space",
  interact: "KeyE",
  switchExtinguisher: "KeyB",
  joystick: true,
  joystickSide: "left",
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

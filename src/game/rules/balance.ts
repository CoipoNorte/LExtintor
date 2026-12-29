/**
 * Tuning constants shared by the engine and the level validator so that
 * "can I actually hit this fire from a safe spot?" means the same thing
 * in gameplay and in procedural generation.
 */

/** Standing closer than this to a flame jams the extinguisher. */
export const DANGER_RADIUS = 1.7;
/** The extinguisher only reaches this far — the spray arc is short on purpose. */
export const SPRAY_RANGE = 3.4;
/** How close Momo must be to calm a conejito. */
export const RESCUE_RANGE = 1.85;
/** How close Momo must be to interact with rubble or the stairs. */
export const INTERACT_RANGE = 2.0;
/** How close Momo must be to the stairs for the SUBIR prompt. */
export const STAIRS_RANGE = 1.8;
/** Seconds of holding Action 1 to clear a rubble pile. */
export const DEBRIS_CLEAR_TIME = 1.6;

/** Segundos extra que da calmar un conejo en un escenario de supervivencia. */
export const SCENARIO_CALM_BONUS_TIME = 5;

/** Inner/outer bounds of a valid firing position around a burning object. */
export const SAFE_SHOT_MIN = DANGER_RADIUS + 0.5;
export const SAFE_SHOT_MAX = SPRAY_RANGE - 0.1;

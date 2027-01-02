import type { CareSet } from "../care";
import { ACT_SPOTS } from "./act1";
import { ACT3_SPOTS } from "./act3";
import { ACT4_SPOTS } from "./act4";
import { ACT5_SPOTS } from "./act5";
import { ACT6_SPOTS } from "./act6";

/** Todo lo que las misiones ponen en el mapa. Cada conjunto sale en la zona de su misión. */
export const STORY_SPOTS: readonly CareSet[] = [...ACT_SPOTS, ...ACT3_SPOTS, ...ACT4_SPOTS, ...ACT5_SPOTS, ...ACT6_SPOTS];

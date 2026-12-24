import { LAND_LOOKS } from "./rabbitCast";

/** La pandilla del agua, por orden de aparición en cada ronda. */
export const WATER_KIDS = ["Charco", "Remojo", "Gota", "Chubasco"].map((name) => ({ name, look: LAND_LOOKS[name] }));

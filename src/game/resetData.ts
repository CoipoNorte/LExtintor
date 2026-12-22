import { wipeModeProgress } from "./modeProgress";
import { wipeProgress } from "./progress";
import { clearGameKeys } from "./storage";

/**
 * Empieza de cero: turno, puntos, récords, personajes y Tipo X. Se conservan
 * sonido, controles y pantalla. Al terminar hay que recargar la página.
 */
export async function resetAllData() {
  await wipeProgress();
  await wipeModeProgress();
  clearGameKeys();
}

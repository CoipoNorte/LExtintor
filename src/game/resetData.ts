import { wipeModeProgress } from "./modeProgress";
import { keepProgress, wipeProgress } from "./progress";
import { clearGameKeys } from "./storage";

/**
 * Empieza de cero: turno, puntos, récords, personajes, monedas y Tipo X. Se
 * conservan sonido, controles y pantalla. Al terminar hay que recargar la página.
 */
export async function resetAllData() {
  // Sin IndexedDB no hay turno ni puntos que borrar, pero sí lo demás.
  if (typeof indexedDB !== "undefined") {
    await wipeProgress();
    try { await wipeModeProgress(); } catch (error) { keepProgress(); throw error; }
  }
  clearGameKeys();
  // Lo que el juego apunte mientras se cierra la página tampoco debe quedar.
  if (typeof window !== "undefined") window.addEventListener("pagehide", clearGameKeys);
}

type Gate = { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } };

/** Permiso del sensor de movimiento. Donde el navegador no lo pide, está concedido. */
export async function askMotion(): Promise<boolean> {
  const sensor = (window as unknown as Gate).DeviceOrientationEvent;
  if (!sensor) return false;
  if (typeof sensor.requestPermission !== "function") return true;
  try { return await sensor.requestPermission() === "granted"; } catch { return false; }
}

/**
 * Recupera un ajuste de movimiento al abrir el juego. Algunos navegadores solo
 * dan permiso desde un toque: entonces se vuelve a pedir con el primero.
 */
export function resumeMotion(start: () => void): () => void {
  let live = true;
  const retry = () => { void askMotion().then((ok) => { if (ok && live) start(); }); };
  void askMotion().then((ok) => {
    if (!live) return;
    if (ok) start();
    else window.addEventListener("click", retry, { once: true });
  });
  return () => { live = false; window.removeEventListener("click", retry); };
}

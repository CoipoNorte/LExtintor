import { useState } from "react";
import { resetAllData } from "@/game/save/resetData";

/** Borrado para pruebas, en dos pasos: pedirlo y confirmar BORRAR. */
export default function ResetData() {
  const [step, setStep] = useState<"idle" | "confirm" | "busy">("idle");
  const [error, setError] = useState<string | null>(null);
  const erase = async () => {
    setStep("busy");
    try {
      await resetAllData();
      window.location.reload();
    } catch {
      setStep("idle");
      setError("No se pudieron borrar los datos. Cierra otras pestañas del juego y prueba otra vez.");
    }
  };
  return (
    <div className="reset-data">
      {step === "idle" ? (
        <button type="button" className="pill" onClick={() => { setError(null); setStep("confirm"); }}>Borrar datos y empezar de cero</button>
      ) : (
        <>
          <p>Se borran el turno guardado, los puntos, los récords, los personajes y el Tipo X. Las fotos de la Polaroid se quedan. No se puede deshacer.</p>
          <div>
            <button type="button" className="pill" disabled={step === "busy"} onClick={() => setStep("idle")}>Cancelar</button>
            <button type="button" className="pill is-danger" disabled={step === "busy"} onClick={() => void erase()}>{step === "busy" ? "Borrando…" : "BORRAR"}</button>
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

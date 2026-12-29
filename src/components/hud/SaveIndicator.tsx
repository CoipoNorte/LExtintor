import type { SaveStatus } from "@/hooks/useProgress";
import { CheckIcon, SaveIcon } from "../ui/Icons";

export default function SaveIndicator({ status, error }: { status: SaveStatus; error?: string | null }) {
  const text = status === "loading" ? "Buscando tu turno..."
    : status === "saving" ? "Guardando en este dispositivo..."
    : status === "saved" ? "Progreso guardado en este dispositivo"
    : status === "error" ? error || "No se pudo guardar. Puedes reintentar desde la pausa."
    : "Guardado automático local activado";
  return (
    <p data-testid="save-status" data-status={status}
      className={`flex items-start gap-1.5 text-[12px] leading-relaxed ${status === "error" ? "text-fire-deep" : "text-ink-soft/65"}`}>
      {status === "saved"
        ? <CheckIcon className="mt-0.5 h-3 w-3 shrink-0 text-moss" />
        : <SaveIcon className={`mt-0.5 h-3 w-3 shrink-0 ${status === "saving" ? "animate-pulse" : ""}`} />}
      <span>{text}</span>
    </p>
  );
}
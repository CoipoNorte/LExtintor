import type { InstallState } from "@/pwa";

interface Props {
  state: InstallState;
  onInstall: () => void;
  onHelp: () => void;
}

export default function InstallButton({ state, onInstall, onHelp }: Props) {
  return (
    <div className="mt-2 rounded-xl border border-ink/15 bg-white/35 px-3 py-2" data-testid="install-state" data-state={state}>
      <button type="button" onClick={state === "ready" ? onInstall : onHelp} disabled={state === "installed" || state === "unsupported"}
        className="btn-chunky w-full border-ink/30 bg-ink px-3 py-2 text-[11px] uppercase tracking-[0.08em] text-cream disabled:opacity-60">
        <span className="mr-2 inline-grid h-4 w-4 place-items-center rounded border border-ember/70 bg-ember/20">
          <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor"><path d="M12 2 2 5v6c0 5.5 3.8 9.7 10 11 6.2-1.3 10-5.5 10-11V5l-10-3z" /></svg>
        </span>
        {state === "ready" ? "Instalar en tu teléfono (WebAPK)"
          : state === "installed" ? "Instalado en tu teléfono"
          : state === "unsupported" ? "Instalación no disponible aquí"
          : "Cómo añadir a la pantalla de inicio"}
      </button>
      <p className="mt-1.5 text-[9.5px] leading-relaxed text-ink-soft/65">
        {state === "ready" ? "Chrome generará un paquete WebAPK firmado. Funciona sin barra de navegador."
          : state === "installed" ? "Ya puedes abrirlo desde tu iniciador como una app."
          : state === "unsupported" ? "Necesitas HTTPS, service worker y un navegador compatible."
          : "Abre el menú del navegador y elige «Añadir a pantalla de inicio» / «Instalar aplicación»."}
      </p>
    </div>
  );
}

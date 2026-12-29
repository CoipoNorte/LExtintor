import type { InstallState } from "@/pwa";
import { MenuAction } from "../ui/Menu";

interface Props {
  state: InstallState;
  onInstall: () => void;
  onHelp: () => void;
}

export default function InstallButton({ state, onInstall, onHelp }: Props) {
  return (
    <div className="set-group mt-2" data-testid="install-state" data-state={state}>
      <MenuAction onClick={state === "ready" ? onInstall : onHelp} disabled={state === "installed" || state === "unsupported"}
        title={state === "ready" ? "Instalar en tu teléfono"
          : state === "installed" ? "Instalado en tu teléfono"
          : state === "unsupported" ? "Instalación no disponible aquí"
          : "Cómo añadir a la pantalla de inicio"} />
      <p className="set-note px-1">
        {state === "ready" ? "Se abre como una app, sin la barra del navegador."
          : state === "installed" ? "Ya puedes abrirlo desde tu iniciador como una app."
          : state === "unsupported" ? "Este navegador no permite instalarlo."
          : "Abre el menú del navegador y elige «Añadir a pantalla de inicio» / «Instalar aplicación»."}
      </p>
    </div>
  );
}

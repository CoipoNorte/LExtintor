import { MenuSection } from "../ui/Menu";

const CC = "https://creativecommons.org/licenses/by/3.0/deed.es";
/** Quién hizo qué. Las licencias de los instrumentos piden que se vea dentro del juego. */
export default function CreditsSection() {
  return (
    <div className="space-y-2 text-sm leading-relaxed">
      <MenuSection title="El juego">
        <p>Patitas al Rescate es una obra original. Historia, personajes, dibujos y música de fondo están hechos para este juego. Las piezas clásicas de los pianos son de dominio público.</p>
      </MenuSection>
      <MenuSection title="Instrumentos grabados">
        <p>Piano: Salamander Grand Piano, de Alexander Holm.</p>
        <p>Los demás: FluidR3 GM, de Frank Wen, vía midi-js-soundfonts.</p>
        <p>Recortados y con el volumen igualado. Licencia <a className="underline" href={CC} target="_blank" rel="noreferrer">Creative Commons BY 3.0</a>.</p>
      </MenuSection>
      <MenuSection title="Letras y programas">
        <p>Tipografías de Google Fonts, licencia SIL OFL 1.1. Con three.js, React, clsx y tailwind-merge, licencia MIT.</p>
      </MenuSection>
    </div>
  );
}

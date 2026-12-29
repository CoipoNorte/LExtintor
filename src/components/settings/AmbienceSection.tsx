import { EFFECTS, preset, presetOf, PRESETS, TONES, type Ambience } from "@/game/look/prefs";
import { loadClock, SKY_CLOCKS, type SkyClock } from "@/game/world/dayLight";
import { useState } from "react";
import { Choices, MenuSection, ToggleRow } from "../ui/Menu";

const GROUPS = [["model", "Modelado"], ["light", "Luz y sombra"], ["air", "Aire, agua y tinta"]] as const;

/** Los doce efectos de imagen: tres recetas, y cada uno por separado. */
export default function AmbienceSection({ value, onChange, onSky }: { value: Ambience; onChange: (value: Ambience) => void; onSky: (mode: SkyClock) => void }) {
  const [sky, setSky] = useState(loadClock);
  return (
    <div className="space-y-2">
      <MenuSection title="Receta">
        <Choices label="Receta" columns={2} value={presetOf(value)} options={PRESETS} onChange={(id) => onChange(preset(id, value.tone, value.contour))} />
        <p className="set-note px-1.5">{value.auto ? "Si el juego va lento, bajará solo a una más ligera." : "Si notas tirones, elige una más ligera."}</p>
      </MenuSection>
      <MenuSection title="Hora del cielo">
        <Choices label="Hora del cielo" columns={2} value={sky} options={SKY_CLOCKS} onChange={(mode) => { setSky(mode); onSky(mode); }} />
        <p className="set-note px-1.5">Con «Hora del juego», diez minutos son dos horas y el clima cambia con el día. Con «Hora real», amanece cuando en tu casa.</p>
      </MenuSection>
      {GROUPS.map(([group, title]) => (
        <MenuSection key={group} title={title}>
          {EFFECTS.filter((e) => e.group === group).map((e) => (
            <ToggleRow key={e.id} title={e.label} subtitle={"heavy" in e ? `${e.hint} Pide más equipo.` : e.hint} checked={value[e.id]} onChange={() => onChange({ ...value, [e.id]: !value[e.id], auto: false })} />
          ))}
        </MenuSection>
      ))}
      <MenuSection title="Tu personaje">
        <ToggleRow title="Contorno del personaje" subtitle="Una línea fina, solo por fuera de la silueta." checked={value.contour} onChange={() => onChange({ ...value, contour: !value.contour })} />
      </MenuSection>
      <MenuSection title="Mapeo tonal">
        <Choices label="Mapeo tonal" columns={2} value={value.tone} options={TONES} onChange={(tone) => onChange({ ...value, tone, auto: false })} />
      </MenuSection>
    </div>
  );
}

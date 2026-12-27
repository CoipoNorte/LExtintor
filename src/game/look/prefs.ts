/** Ambientación: los doce efectos de imagen y modelado, y sus tres recetas. */
export const EFFECTS = [
  { id: "sculpt", label: "Malla esculpida", hint: "Relieve suave en personajes y naturaleza.", group: "model" },
  { id: "bones", label: "Esqueleto", hint: "Cola y cuerpo siguen el movimiento.", group: "model" },
  { id: "grain", label: "Ruido procedural", hint: "Grano en personajes y naturaleza. Lo pintado queda liso.", group: "model" },
  { id: "sss", label: "Dispersión interna", hint: "La luz atraviesa hojas, orejas y pelaje.", group: "light" },
  { id: "rim", label: "Luz de borde", hint: "Un filo de luz separa cada figura del fondo.", group: "light" },
  { id: "shadows", label: "Sombras suaves", hint: "Bordes de sombra difuminados.", group: "light" },
  { id: "ao", label: "Oclusión ambiental", hint: "Oscurece rincones y juntas.", group: "light", heavy: true },
  { id: "bloom", label: "Resplandor", hint: "El fuego y las luces brillan.", group: "air", heavy: true },
  { id: "fog", label: "Niebla volumétrica", hint: "Bruma baja que se mueve al aire libre.", group: "air", heavy: true },
  { id: "mirror", label: "Reflejo plano", hint: "Ríos y lagunas reflejan la orilla.", group: "air", heavy: true },
  { id: "ink", label: "Contorno de tinta", hint: "Línea de dibujo en todo el mapa.", group: "air", heavy: true },
] as const;
export type EffectId = (typeof EFFECTS)[number]["id"];
export const TONES = [
  { id: "cine", label: "Cine", hint: "Contraste cálido" }, { id: "soft", label: "Suave", hint: "Luces delicadas" },
  { id: "vivid", label: "Vivo", hint: "Colores fieles" }, { id: "flat", label: "Sin mapeo", hint: "Sin corregir" },
] as const;
export type ToneId = (typeof TONES)[number]["id"];
export type Ambience = Record<EffectId, boolean> & { tone: ToneId; /** Nadie la ha tocado: puede aligerarse sola. */ auto: boolean; /** Línea alrededor de quien juega: cuestión de gusto, fuera de las recetas. */ contour: boolean };
export type PresetId = "off" | "light" | "nice" | "full";
export const PRESETS: ReadonlyArray<{ id: PresetId; label: string; hint: string }> = [
  { id: "off", label: "Sin extras", hint: "Lo mínimo" }, { id: "light", label: "Ligera", hint: "La más fluida" }, { id: "nice", label: "Bonita", hint: "Equilibrada" }, { id: "full", label: "Completa", hint: "Equipos potentes" },
];
const KEY = "raton-bombero:ambience:v1";
/** Marca de que ya se cambió el tono de serie: antes era «Cine», que apagaba los colores. */
const TONED = "raton-bombero:ambience:tone:v1";

export function preset(id: PresetId, tone: ToneId = "vivid", contour = false): Ambience {
  const heavy = id === "full" ? ["ao", "bloom", "fog", "mirror", "ink"] : id === "nice" ? ["ao", "bloom"] : [];
  const out = { tone, contour, auto: false } as Ambience;
  for (const effect of EFFECTS) out[effect.id] = id !== "off" && !("heavy" in effect) || heavy.includes(effect.id);
  return out;
}
export const presetOf = (a: Ambience): PresetId | null => PRESETS.find(({ id }) => { const p = preset(id); return EFFECTS.every((e) => p[e.id] === a[e.id]); })?.id ?? null;
/** En móviles y tabletas se empieza por la ligera. */
export const defaultAmbience = (mobile: boolean): Ambience => ({ ...preset(mobile ? "light" : "nice"), auto: true });

/** Un escalón menos, o nada si ya está en lo mínimo. */
export function lighter(a: Ambience): Ambience | null {
  const now = presetOf(a);
  return now === "off" ? null : { ...preset(now === "light" ? "off" : "light", a.tone, a.contour), auto: true };
}
export function loadAmbience(mobile: boolean): Ambience {
  const out = defaultAmbience(mobile);
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") return out;
    for (const { id } of EFFECTS) if (typeof raw[id] === "boolean") out[id] = raw[id] as boolean;
    if (TONES.some((t) => t.id === raw.tone) && (raw.tone !== "cine" || localStorage.getItem(TONED))) out.tone = raw.tone as ToneId;
    out.contour = raw.contour === true;
    out.auto = raw.auto === true;
  } catch { /* valores de fábrica */ }
  return out;
}
export function saveAmbience(a: Ambience) { try { localStorage.setItem(KEY, JSON.stringify(a)); localStorage.setItem(TONED, "1"); } catch { /* sin almacenamiento */ } }

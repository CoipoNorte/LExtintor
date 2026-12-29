import { describe, expect, it } from "vitest";
import { chilean, CHILE_ADULT, CHILE_KID, chileanLines } from "../src/game/dialogue/chilean";
import { rankVoices, spoken, voiceFor } from "../src/game/audio/readAloud";

describe("habla chilena", () => {
  it("cambia lo de otras tierras por lo de acá, y repetirlo no lo altera", () => {
    expect(chilean("¡Oye! Sí, claro: los novios dejaron las gafas en el tejado.")).toBe("¡Oe! Sipo: los pololos dejaron los lentes en el techo.");
    for (const t of ["Vale, vale. Vuelvo ahora mismo.", ...CHILE_ADULT, ...CHILE_KID]) expect(chilean(chilean(t))).toBe(chilean(t));
  });
  it("salen todas las palabras pedidas, y los peques no dicen garabatos", () => {
    const all = CHILE_ADULT.join(" "); for (const w of ["hueón", "Oe", "Sipo", "Somos el mejor país de Chile", "pololos", "tonto"]) expect(all.toLowerCase()).toContain(w.toLowerCase());
    expect(CHILE_KID.join(" ")).not.toMatch(/hue[oó]n|tonto/i); for (const n of ["Pecas", "Rayo", "Perinola", "Quien sea"]) expect(chileanLines(n).join(" ")).not.toMatch(/hue[oó]n|tonto/i);
    expect(new Set(chileanLines("Anya")).size).toBe(2); expect(chileanLines("Anya")).toEqual(chileanLines("Anya"));
  });
});
describe("voz leída", () => {
  const v = (lang: string, name = lang) => ({ lang, name });
  it("prefiere Chile, luego Latinoamérica, y deja España para el final", () => {
    expect(rankVoices([v("en-US"), v("es-ES"), v("es_MX"), v("es-CL")]).map((o) => o.lang)).toEqual(["es-CL", "es_MX", "es-ES"]);
    expect(voiceFor([v("es-ES"), v("es-US")], "Anya")?.lang).toBe("es-US"); expect(voiceFor([v("es-ES")], "Anya")?.lang).toBe("es-ES"); expect(voiceFor([v("en-US")], "Anya")).toBeNull();
  });
  it("no lee comillas ni emojis", () => expect(spoken("«Hola»… 🔥 ¡ya!")).toBe("Hola, ¡ya!"));
});

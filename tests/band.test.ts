import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { BAND_SONGS, chartOf, DRUMS } from "../src/game/audio/bandSongs";
import { drumHit } from "../src/game/audio/drums";
import { nearest, RECORDED, trim, type Recorded } from "../src/game/audio/samples";

it("cada grabación que se pide está en la carpeta", () => {
  for (const [name, midis] of Object.entries(RECORDED)) for (const midi of midis) expect(existsSync(`public/audio/${name}/${midi}.mp3`), `${name}/${midi}`).toBe(true);
  expect(nearest("piano", 61)).toBe(60);
});
it.each(BAND_SONGS)("«%s» tiene forma de canción y se puede tocar", (id) => {
  const song = chartOf(id), names = song.sections.map((s) => s.name);
  expect(names[0]).toBe("intro"); expect(names.at(-1)).toBe("outro");
  expect(names.filter((n) => n === "chorus" || n === "last").length).toBeGreaterThanOrEqual(3);
  expect(names).toContain("verse2");
  expect(names.includes("bridge") || names.includes("solo") || song.sections.find((s) => s.name === "verse")!.beats > 24).toBe(true);
  const seconds = song.beats * song.beat;
  expect(seconds).toBeGreaterThan(70); expect(seconds).toBeLessThan(260);
  let end = 0;
  for (const s of song.sections) { expect(s.from).toBeCloseTo(end); end = s.from + s.beats; }
  expect(end).toBeCloseTo(song.beats);
  // Nadie toca fuera de registro ni después del final, y la grabación no se estira de más.
  for (const h of song.hits) {
    expect(Number.isFinite(h.at + h.length + h.midi + h.loud)).toBe(true);
    expect(h.at).toBeLessThan(song.beats);
    if (!DRUMS.has(h.voice as never)) expect(Math.abs(h.midi - nearest(h.voice as Recorded, h.midi)), `${h.voice} ${h.midi}`).toBeLessThanOrEqual(8);
  }
  // El estribillo canta con coro y suena más lleno que la estrofa.
  const dense = (name: string) => { const s = song.sections.find((x) => x.name === name)!, inside = song.hits.filter((h) => h.at >= s.from - 0.05 && h.at < s.from + s.beats - 0.05); return { n: inside.reduce((a, h) => a + h.loud, 0) / s.beats, choir: inside.some((h) => h.voice === "choir") }; };
  expect(dense("chorus").choir).toBe(true); expect(dense("verse").choir).toBe(false);
  expect(dense("chorus").n).toBeGreaterThan(dense("verse").n * 1.3);
  // Un teléfono no debe hacer sonar demasiado a la vez.
  for (let t = 0; t < song.beats; t += 0.5) expect(song.hits.filter((h) => h.at <= t && h.at + h.length + 0.5 / song.beat > t).length).toBeLessThan(44);
});
it("los compases cuadran y los tiempos fuertes van con el acorde", async () => {
  const { BRIDGES } = await import("../src/game/audio/bandSongs");
  for (const { id, bar, bars } of BRIDGES()) {
    let good = 0, all = 0;
    for (const [n, b] of bars.entries()) {
      const last = b.tune.at(-1)!;
      expect(last[0] + last[2], `${id} compás ${n + 1}`).toBeLessThanOrEqual(bar);
      const chord = b.chords[0].map((c) => c % 12), [at, midi] = b.tune[0];
      if (at === 0) { all++; if (chord.includes(midi % 12)) good++; }
    }
    expect(good / all, id).toBeGreaterThanOrEqual(0.75);
  }
});
it("la percusión no satura y se apaga; el recorte iguala volúmenes", () => {
  for (const name of DRUMS) { const w = drumHit(name, 32000); expect(Math.max(...w)).toBeLessThanOrEqual(1); expect(Math.abs(w.at(-1)!)).toBeLessThan(0.01); }
  const wave = (loud: number) => Float32Array.from({ length: 32000 }, (_, i) => (i < 4000 ? 0 : Math.sin(i / 10) * loud));
  const a = trim([wave(0.1)], 32000, 3), b = trim([wave(0.4)], 32000, 3);
  expect(a.gain / b.gain).toBeCloseTo(4, 1); expect(a.data[0].length).toBeLessThan(28400);
});
it("cada clase de minijuego tiene su música, y todas las piezas existen con banda", async () => {
  const { partyOf } = await import("../src/game/audio/musicPlan");
  const { ARCADE_NAMES } = await import("../src/game/arcade");
  for (const id of Object.keys(ARCADE_NAMES)) { const list = partyOf(id); expect(new Set(list).size, id).toBeGreaterThanOrEqual(5); for (const song of list) expect(BAND_SONGS, song).toContain(song); }
  expect(partyOf("kart")).not.toEqual(partyOf("frenzy")); expect(partyOf("stars")).not.toEqual(partyOf("bow"));
});

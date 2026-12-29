import { expect, it } from "vitest";
import { openArcade, type ArcadeHost } from "../src/game/arcade";
import { keyX } from "../src/game/arcade/piano";
import { Builder } from "../src/game/render/builder";
import { OFFICE_CAST } from "../src/game/actors/rabbitCast";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { strike } from "../src/game/audio/pianoVoice";
import { arrange, midiOf, songbook, SONGS } from "../src/game/audio/songs";

const ZONES = ["forest", "gasolinera", "cocina", "servidores", "fundidora", "centro", "laboratorio", "playa", "represa"] as const;
it("cada mapa tiene su canción y su piano en la calle", () => {
  for (const zone of ZONES) {
    expect(SONGS.filter((s) => s.zone === zone), zone).toHaveLength(1);
    expect(songbook(zone)[0].zone).toBe(zone);
    expect(generateScenarioLevel(zone).furniture.some((f) => f.kind === "streetpiano"), zone).toBe(true);
  }
});
it("las partituras cuadran: compases llenos, notas dentro del teclado y letra para todos los versos", () => {
  for (const s of SONGS) {
    expect(s.chords, s.id).toHaveLength(s.melody.length);
    for (const line of s.melody) {
      expect(line.split(" ").reduce((n, w) => n + Number(w.split(":")[1]), 0), `${s.id}: ${line}`).toBe(s.bar);
      for (const w of line.split(" ")) { const name = w.split(":")[0]; if (name !== "-") { expect(midiOf(name), name).toBeGreaterThanOrEqual(60); expect(midiOf(name), name).toBeLessThanOrEqual(84); } }
    }
    if (s.words) expect(s.words.length, s.id).toBe(s.melody.length / 2);
    expect(arrange(s, true).tones.length, `${s.id} crece en compañía`).toBeGreaterThan(arrange(s, false).tones.length);
  }
  expect(keyX(64)).toBeGreaterThan(keyX(62));
});
it("el piano espera a quien toca, nunca se atasca y se suman voces", () => {
  const nothing = () => undefined;
  const run = (tap: boolean, crowd: boolean) => {
    let sung = 0, played = 0; const kept: Record<string, number> = {};
    const host = { mobile: true, builder: new Builder(true), heroId: "fox", heroKind: "fox", heroName: "Momo", pal: null, best: {}, keep: (k: string, v: number) => { kept[k] = v; return true; }, sfx: nothing, nature: nothing, bell: nothing, buzz: nothing, speak: nothing, zone: "forest",
      crowd: crowd ? [{ name: "Anya", look: OFFICE_CAST[1].look }] : [], music: { key: () => { played++; }, sing: () => { sung++; }, hush: nothing } } as unknown as ArcadeHost;
    const game = openArcade("piano", host);
    game.choose("araucaria");
    for (let t = 0; t < 600 && !game.over; t += 1 / 30) { if (tap && Math.floor(t * 30) % 12 === 0) game.input.pressed = true; game.update(1 / 30); }
    game.dispose();
    return { over: game.over, sung, played, kept };
  };
  const mine = run(true, true), idle = run(false, false);
  expect(mine.over).toBe(true); expect(mine.sung).toBeGreaterThan(5); expect(mine.kept.piano).toBeGreaterThan(80); expect(mine.kept["song-araucaria"]).toBe(1);
  expect(idle.over).toBe(true); expect(idle.sung).toBe(0); expect(idle.kept.piano).toBe(0); expect(idle.played).toBeGreaterThan(80);
});
it("cada nota del piano suena afinada, se apaga sola y no satura", () => {
  const rate = 32000;
  for (const midi of [36, 60, 84]) {
    const wave = strike(midi, rate), hz = 440 * 2 ** ((midi - 69) / 12);
    const power = (f: number) => { let a = 0, b = 0; for (let i = 0; i < rate / 2; i++) { a += wave[i + 800] * Math.cos(2 * Math.PI * f * i / rate); b += wave[i + 800] * Math.sin(2 * Math.PI * f * i / rate); } return Math.hypot(a, b); };
    expect(power(hz), String(midi)).toBeGreaterThan(power(hz * 2 ** (0.5 / 12)) * 4);
    expect(wave.reduce((m, v) => Math.max(m, Math.abs(v)), 0)).toBeLessThanOrEqual(1);
    const loud = (from: number) => Math.sqrt(wave.slice(from, from + 3200).reduce((s, v) => s + v * v, 0) / 3200);
    expect(loud(wave.length - 3300)).toBeLessThan(loud(300) * 0.25);
  }
});

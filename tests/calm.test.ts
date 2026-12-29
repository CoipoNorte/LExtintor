import { expect, it } from "vitest";
import type { Chart } from "../src/game/audio/bandSongs";
import { PAWS } from "../src/game/audio/calmBand";
import { CALM_SONGS } from "../src/game/audio/calmSongs";
import { TOWN_SONGS } from "../src/game/audio/townSongs";
import { NEW_TOWN_SONGS } from "../src/game/audio/newTownSongs";
import { SONG_BRIDGES } from "../src/game/audio/bridges";
import { MusicTransport } from "../src/game/audio/music";
import { cueFor, everyCue, PACE, scoreOf, SECTOR_SONGS, sectorAt, ZONE_THEME, type Zone } from "../src/game/audio/musicPlan";
import { nearest, type Recorded, type SampleBank } from "../src/game/audio/samples";
import { chordOf, midiOf, SONGS } from "../src/game/audio/songs";
import { siteOf } from "../src/game/sites";
import { LANDMARKS, MEADOW_MARKS } from "../src/game/world/campLands";

const marks = (zone: Zone) => zone === "forest" ? [...LANDMARKS, ...MEADOW_MARKS] : siteOf(zone)!.out!.marks;
it("las canciones nuevas cuadran: compases llenos y tiempos fuertes dentro del acorde", () => {
  for (const s of [...CALM_SONGS, ...TOWN_SONGS, ...NEW_TOWN_SONGS]) {
    expect(s.melody, s.id).toHaveLength(16); expect(s.chords, s.id).toHaveLength(16);
    let good = 0;
    s.melody.forEach((line, n) => {
      expect(line.split(" ").reduce((sum, w) => sum + Number(w.split(":")[1]), 0), `${s.id} ${n + 1}: ${line}`).toBe(s.bar);
      if (chordOf(s.chords[n].split(",")[0]).some((c) => (c - midiOf(line.split(":")[0])) % 12 === 0)) good++;
    });
    expect(good, s.id).toBeGreaterThanOrEqual(12);
  }
});
it("los puentes cuadran, salen de casa y terminan pidiendo volver", () => {
  const all = [...CALM_SONGS, ...TOWN_SONGS, ...NEW_TOWN_SONGS];
  for (const [id, [chords, ...lines]] of Object.entries(SONG_BRIDGES)) {
    const own = all.find((s) => s.id === id)!, list = chords.split(" "); expect(own, id).toBeTruthy();
    expect([list.length, lines.length], id).toEqual([8, 8]);
    lines.forEach((line, n) => {
      expect(line.split(" ").reduce((sum, w) => sum + Number(w.split(":")[1]), 0), `${id} ${n + 1}: ${line}`).toBe(own.bar);
      expect(chordOf(list[n]).some((c) => (c - midiOf(line.split(":")[0])) % 12 === 0), `${id} ${n + 1}: ${line} sobre ${list[n]}`).toBe(true);
    });
    expect(list[0], id).not.toBe(own.chords[0]); expect(list[7], id).toMatch(/7$/);
  }
  for (const s of [...TOWN_SONGS, ...NEW_TOWN_SONGS]) expect(SONG_BRIDGES[s.id], s.id).toBeTruthy();
});
it("ninguna escena con música depende de una sola pieza, y dan para rato", () => {
  for (const c of everyCue()) {
    if (c.theme === "calle:reserva") continue;
    expect(new Set(c.program.songs).size, c.theme).toBeGreaterThanOrEqual(2);
    if (c.program.songs[0].includes("~")) expect(c.program.songs.reduce((n, k) => n + scoreOf(k).beats * scoreOf(k).beat, 0), c.theme).toBeGreaterThan(240);
  }
});
it("cada mapa tiene su tema, cada sector su canción y la Reserva solo naturaleza", () => {
  const themes = Object.values(ZONE_THEME).filter(Boolean);
  expect(new Set(themes).size).toBe(themes.length);
  for (const [zone, list] of Object.entries(SECTOR_SONGS) as Array<[Zone, typeof SECTOR_SONGS.forest]>) {
    if (zone === "reserva") { expect(cueFor({ zone }).program.songs).toEqual([]); continue; }
    expect(list[0][1], zone).toBe(ZONE_THEME[zone]); expect(list.length, zone).toBeGreaterThan(3);
    for (const [name] of list) { const at = marks(zone).find((m) => m.name === name)!; expect(at, `${zone}: ${name}`).toBeTruthy(); expect(sectorAt(zone, marks(zone), at, null)).toBe(name); }
  }
});
it("todo lo que puede sonar es amable, dura lo suyo y cabe en un teléfono", () => {
  const keys = new Set(everyCue().flatMap((c) => c.program.songs)); expect(keys.size).toBeGreaterThan(60);
  for (const key of keys) {
    const c: Chart = scoreOf(key), long = c.beats * c.beat;
    expect(long, key).toBeGreaterThan(70); expect(long, key).toBeLessThan(330);
    if (!key.includes("~")) continue;
    // El metal desafinado es cosa del Basural y de la gerencia del Edificio X, y de nadie más.
    const rust = /~(estridente|trombones)$/.test(key);
    const LOUD = ["snare", "open", "crash", "clap", "trumpet", "strings", "cello", "choir"];
    const bad = c.hits.filter((h) => !Number.isFinite(h.at + h.length + h.midi + h.loud) || h.at >= c.beats || h.loud >= 0.85 || LOUD.includes(h.voice) && !(rust && h.voice === "trumpet") || !["bombo", "shaker", "kick", "rim", "hat", "tom"].includes(h.voice) && Math.abs(h.midi - nearest(h.voice as Recorded, h.midi)) > (rust ? 13 : 8));
    expect(bad.slice(0, 3), key).toEqual([]);
    // Cuántas voces suenan a la vez, contando entradas y salidas.
    const steps = c.hits.flatMap((h) => [[h.at, 1], [h.at + h.length + 0.5 / c.beat, -1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let now = 0, most = 0; for (const [, k] of steps) { now += k; most = Math.max(most, now); }
    expect(most, key).toBeLessThan(36);
  }
});
it("todas llevan el sello: las cuatro patitas al entrar y al despedirse, y nada ajeno de ambiente", () => {
  const foreign = SONGS.filter((s) => !s.by.startsWith("Patitas") && !s.zone && !s.shelf).map((s) => s.id).concat("condor");
  for (const key of new Set(everyCue().flatMap((c) => c.program.songs))) {
    expect(foreign, key).not.toContain(key.split("~")[0]);
    if (!key.includes("~")) continue;
    const c = scoreOf(key);
    for (const name of ["intro", "outro"]) { const s = c.sections.find((x) => x.name === name)!, notes = c.hits.filter((h) => h.voice === "vibes" && h.length === 2.4 && h.at >= s.from).slice(0, 4).map((h) => h.midi); expect(notes.map((m) => m - notes[0]), `${key} ${name}`).toEqual(PAWS.map(([, up]) => up - PAWS[0][1])); }
  }
});
/** Reproductor con reloj de mentira y sin altavoces. */
function player() {
  const clock = { t: 0 }, param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = () => ({ gain: param(), pan: param(), frequency: param(), delayTime: param(), playbackRate: param(), detune: param(), connect: (n: unknown) => n, disconnect() {}, start() {}, stop() {}, copyToChannel() {}, getChannelData: () => new Float32Array(8), type: "", buffer: null });
  const ctx = new Proxy({}, { get: (_, k) => k === "currentTime" ? clock.t : k === "state" ? "running" : node });
  const bank = { load: () => Promise.resolve(), ready: () => true, failed: () => false, take: () => ({ buffer: {}, gain: 1, rate: 1 }) } as unknown as SampleBank;
  let tick = () => {};
  (globalThis as Record<string, unknown>).window = { setInterval: (f: () => void) => { tick = f; return 1; }, clearInterval: () => { tick = () => {}; } };
  const music = new MusicTransport(ctx as never, node() as never, bank); music.setScene("playing"); music.configure(true, 0.5);
  const log: Array<{ at: number; song: string | null }> = [];
  const run = (seconds: number) => { for (let n = 0; n < seconds * 10; n++) { clock.t += 0.1; tick(); const song = music.playing; if (song !== log.at(-1)?.song) log.push({ at: clock.t, song }); } };
  return { music, run, log };
}
it("pasear nunca corta una canción; una escena nueva o un incendio sí", () => {
  const { music, run, log } = player(), city = (sector: string) => cueFor({ zone: "centro", sector });
  // Un paseo inquieto: un sector distinto cada veinte segundos, durante quince minutos.
  for (let n = 0; n < 45; n++) { music.setCue(city(["Plaza de la Fuente", "Plaza de los Juegos", "Plaza de la Lectura"][n % 3])); run(20); }
  const long = new Map(SECTOR_SONGS.centro.flatMap(([sector]) => city(sector).program.songs.map(scoreOf)).map((c) => [c.title, c.beats * c.beat]));
  const turns = log.slice(0, -1).map((l, i) => ({ ...l, lasted: log[i + 1].at - l.at })).filter((l) => l.song);
  expect(turns.length).toBeGreaterThan(3);
  for (const [i, t] of turns.entries()) { expect(t.lasted, t.song!).toBeGreaterThan(Math.min(long.get(t.song!)!, 90)); if (i) expect(t.song).not.toBe(turns[i - 1].song); }
  // Al Metro: cambia ya. Y al volver, sigue lo que quedó a medias.
  music.setCue(city("Plaza de la Fuente")); run(200); while (music.playing) run(1); while (!music.playing) run(1); run(5);
  const before = music.playing; music.setCue(cueFor({ zone: "centro", arcade: "metro" })); run(4); expect(music.playing).toBe("Próxima estación"); run(30);
  music.setCue(city("Plaza de la Fuente")); run(4); expect(music.playing).toBe(before);
  music.setCue(cueFor({ zone: "centro", fire: true })); run(2); expect(music.playing).toBe("Todos a la manguera"); run(20); music.setCue(city("Plaza de la Fuente")); run(4); expect(music.playing).toBe(before);
  music.setCue(cueFor({ zone: "reserva" })); run(60); expect(music.playing).toBeNull();
  music.setCue(city("Plaza de la Fuente")); run(5); expect(music.playing).not.toBeNull();
});
it("sin moverse, al acabar una canción viene otra", () => {
  const { music, run, log } = player(); music.setCue(cueFor({ zone: "centro", sector: "Plaza de la Fuente" })); run(650);
  expect(new Set(log.map((l) => l.song).filter(Boolean))).toEqual(new Set(["Donde se cruzan todos", "Semáforo en verde", "Treinta pisos"]));
});
it("cada lugar suena a lo suyo y la pena se queda en lo silvestre", () => {
  const style = (cue: ReturnType<typeof cueFor>) => new Set(cue.program.songs.map((k) => k.split("~")[1]));
  expect((["classic", "corporate", "executive"] as const).map((era) => [...style(cueFor({ zone: null, era }))])).toEqual([["jugueton"], ["apurado"], ["trombones"]]);
  expect([...style(cueFor({ zone: null, tutorial: true }))]).toEqual(["ciencia"]);
  const zones = ["gasolinera", "cocina", "servidores", "fundidora", "centro", "laboratorio", "playa", "represa", "basural"] as const;
  expect(new Set(zones.flatMap((zone) => [...style(cueFor({ zone }))])).size).toBe(zones.length);
  for (const key of new Set(everyCue().flatMap((c) => c.program.songs))) if (/~(?!paseo|casa|foco)/.test(key)) expect(60 / scoreOf(key).beat, key).toBeGreaterThanOrEqual(92);
});

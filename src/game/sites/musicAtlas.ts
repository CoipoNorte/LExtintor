import { ARCADE_NAMES, type ArcadeId } from "../arcade";
import { songCard } from "../audio/calmBand";
import { SONGS } from "../audio/songs";
import { cueFor, partyOf, scoreOf, SECTOR_SONGS, type Whereabouts, type Zone } from "../audio/musicPlan";
import { SCENARIOS } from "../world/scenarios";
import { siteOf } from "./index";

/** Dónde suena cada pista: sector por sector y situación por situación. Sale del mismo plan que usa el juego. */
export interface MusicSpot { id: string; label: string; note: string; songs: readonly string[] }
export interface MusicSector { id: string; label: string; spots: MusicSpot[] }
const at = (id: string, label: string, note: string, where: Whereabouts): MusicSpot => ({ id, label, note, songs: cueFor(where).program.songs });

function zoneSpots(zone: Zone): MusicSpot[] {
  const rooms = Object.entries(siteOf(zone)?.wings ?? {});
  // Los locales que comparten programa van juntos.
  const shared = new Map<string, { names: string[]; songs: readonly string[] }>();
  for (const [room, { name }] of rooms) { const { songs } = cueFor({ zone, room }).program, key = songs.join(); const row = shared.get(key); if (row) row.names.push(name); else shared.set(key, { names: [name], songs }); }
  return [
    ...SECTOR_SONGS[zone].map(([sector]) => at(`${zone}-${sector}`, sector, "Al aire libre, cuando es el lugar con nombre más cercano.", { zone, sector })),
    at(`${zone}-casa`, "Casas", "Dentro de una casa del vecindario.", { zone, home: true }),
    at(`${zone}-salon`, "Casa de Juegos", "Dentro de la Casa de Juegos de la zona.", { zone, games: true }),
    ...(zone === "reserva" ? [at("antiguo", "Bosque antiguo", "Al otro lado del aro de piedra.", { zone, ancient: true })] : []),
    ...[...shared.values()].map(({ names, songs }): MusicSpot => ({ id: `${zone}-${names[0]}`, label: names.length > 2 ? `${names[0]}, ${names[1]} y ${names.length - 2} más` : names.join(" y "), note: `Suena dentro de: ${names.join(", ")}.`, songs })),
  ].filter((spot) => spot.songs.length);
}
let kept: MusicSector[] | null = null;
export function musicAtlas(): MusicSector[] {
  if (kept) return kept;
  const games = new Map<string, { names: string[]; songs: readonly string[] }>();
  for (const id of Object.keys(ARCADE_NAMES) as ArcadeId[]) if (id !== "metro") { const key = [...partyOf(id)].sort().join(), row = games.get(key); if (row) row.names.push(ARCADE_NAMES[id]); else games.set(key, { names: [ARCADE_NAMES[id]], songs: partyOf(id) }); }
  return kept = [
    { id: "momentos", label: "Situaciones", spots: [
      at("portada", "Portada", "En el menú principal.", { menu: true, zone: null }), at("simulacro", "Tutorial", "En las salas del Profesor Mara.", { tutorial: true, zone: null }),
      at("foco", "Incendio", "En una oleada, o con más de dos focos encendidos.", { zone: "centro", fire: true }), at("metro", "Metro", "Durante el viaje entre estaciones.", { zone: "centro", arcade: "metro" }),
    ] },
    { id: "torre", label: "Edificio X", spots: [at("era1", "Pisos clásicos", "En los pisos de abajo.", { zone: null, era: "classic" }), at("era2", "Pisos corporativos", "En los pisos del medio.", { zone: null, era: "corporate" }), at("era3", "Planta noble", "En los pisos de arriba.", { zone: null, era: "executive" })] },
    ...SCENARIOS.map(({ id, name }) => ({ id, label: name, spots: zoneSpots(id) })).filter((s) => s.spots.length),
    { id: "juegos", label: "Minijuegos", spots: [...games.values()].map(({ names, songs }) => ({ id: `juego-${names[0]}`, label: `${names[0]} y ${names.length - 1} más`, note: `La banda entera, en: ${names.join(", ")}.`, songs })) },
    { id: "pianos", label: "Pianos", spots: [
      { id: "propias", label: "Canciones del juego", note: "En cualquier piano, y con quien quiera cantar.", songs: SONGS.filter((s) => s.shelf || s.zone).map((s) => `${s.id}~paseo`) },
      { id: "clasicos", label: "Clásicos", note: "De dominio público. Solo en los pianos: nunca suenan de fondo.", songs: SONGS.filter((s) => !s.shelf && !s.zone).map((s) => `${s.id}~paseo`) },
    ] },
  ];
}
const VOICES: Readonly<Record<string, string>> = { piano: "piano", nylon: "guitarra", steel: "guitarra acústica", flute: "flauta", marimba: "marimba", vibes: "vibráfono", accordion: "acordeón", bass: "contrabajo", ebass: "bajo", strings: "cuerdas", trumpet: "trompeta", trombone: "trombón", clarinet: "clarinete", choir: "coro", harp: "arpa", charango: "charango", quena: "quena", tuba: "tuba", oboe: "oboe", cello: "chelo", violin: "violín", celesta: "celesta", organ: "órgano", glock: "campanitas" };
export interface TrackCard { key: string; title: string; by: string; mood: string; manner: string; seconds: number; voices: string; places: string[] }
/** La ficha de una pista: quién la firma, cómo se toca, con qué y en qué lugares suena. */
export function trackCard(key: string): TrackCard {
  const [id, manner] = key.split("~"), chart = scoreOf(key), { by, mood } = songCard(id);
  return {
    key, title: chart.title, by, mood, manner: manner ? `Arreglo «${manner}»` : "Banda entera", seconds: chart.beats * chart.beat, voices: chart.voices.map((v) => VOICES[v] ?? v).join(", "),
    places: musicAtlas().flatMap((s) => s.spots.filter((spot) => spot.songs.includes(key)).map((spot) => `${s.label}: ${spot.label}`)),
  };
}

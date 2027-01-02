import { levelOf } from "../rules/zoneLevel";
import type { GameEngine } from ".";
import type { ScenarioId } from "../world/scenarios";
import { ERRANDS } from "../sites/errands";
import { ESTATES, estates } from "../rules/estate";
import { FRIENDS, TALKS } from "../rules/friends";
import { GEAR, GEAR_PRICES, type GearId } from "../rules/brigade";
import { GOALS, MEDALS, TOKENS, TOKEN_IDS, medal } from "../rules/tokens";
import { DECOR, PARTS, REP_GOAL, home } from "../rules/home";
import { BOTTLES, BOTTLE_TOP, BRANCHES, BRANCH_TOP, CRAFTS, CRAFT_TOP } from "../rules/skills";
import { TRADES } from "../rules/trades";
import { CHORES, chores } from "../rules/homeChores";
import { knowledge, QUESTIONS } from "../rules/knowledge";
import { KIT, PIECES } from "../rules/picnicKit";
import { STATUES } from "../furniture/haloStatues";
import { ACT_LIST } from "../dialogue/acts";
import { QUESTS, quests } from "../rules/quests";
import { ALL_KEYS, KEYS, giverOf, has, setKey, worldWide } from "../rules/unlocks";
import { RING_TRIALS, stoneRing } from "../rules/stoneRing";
import { SUITS, wardrobe } from "../actors/wardrobe";
import { ZONES, ZONE_LABEL, agenda } from "../rules/agenda";
import { forgetZone, markZone, zoneSeen } from "../save/storage";
import { ARCADE_NAMES, type ArcadeId } from "../arcade";
import { storeTrail } from "../save/trailSave";
import type { Condition } from "../rules/finds";

/**
 * Las perillas del panel de pruebas: cada cosa del progreso es un número entre
 * 0 y su tope, que se lee y se fija por separado. Para controlar algo nuevo
 * basta con añadir aquí una línea.
 */
export interface Knob { id: string; label: string; top: number; /** De cuánto en cuánto se mueve. */ step?: number; at: () => number; set: (n: number) => void; /** Cómo se lee; si no, «n de tope». */ show?: (n: number) => string }
export interface KnobGroup { id: string; title: string; knobs: Knob[]; /** Cambia lo que hay puesto en el mapa: conviene montarlo de nuevo. */ stage?: boolean }

const HOME_STAGES = ["Nadie sabe de ella", "Anya quiere verte", "En reparación", "Tuya"];
const STATES: readonly Condition[] = ["none", "broken", "ready"];
const STATE_NAMES = ["Sin encontrar", "Rota", "Lista"];
const yes = (n: number) => n ? "Sí" : "No";

export function progressKnobs(g: GameEngine): KnobGroup[] {
  const { squad } = g.missions, { skills } = g.upgrades, { friends } = g.chats, { finds } = g.gadgets, { purse } = g, { save } = g.quests, care = g.cares.care;
  const medalOf = (id: string) => save.best[id] === undefined ? 0 : medal(id, save.best[id]);
  const setMedal = (id: string, n: number) => { if (n) save.best[id] = GOALS[id].marks[n - 1]; else delete save.best[id]; storeTrail(save); };
  const find = (id: "scooter" | "duck" | "pet", label: string): Knob => ({ id, label, top: 2, at: () => STATES.indexOf(finds[id]), set: (n) => finds.set({ [id]: STATES[n] }), show: (n) => STATE_NAMES[n] });
  const zone = (id: ScenarioId): KnobGroup => ({ id: `zona-${id}`, title: ZONE_LABEL[id], knobs: [
    { id: "vista", label: "Descubierta", top: 1, at: () => Number(zoneSeen(id)), set: (n) => n ? markZone(id) : forgetZone(id), show: yes },
    { id: "ayuda", label: "Ayuda dada", top: 120, step: 5, at: () => Math.min(120, estates.deeds.get(id) ?? 0), set: (n) => estates.rig({ zone: id, deeds: n }), show: (n) => `${n} · nivel ${levelOf(n) + 1}` },
    { id: "brigada", label: "Misiones de brigada", top: 3, at: () => squad.finished(id), set: (n) => squad.rig({ zone: id, done: n }) },
    ...(id === "reserva" ? [{ id: "aro", label: "Aro: desafíos superados", top: RING_TRIALS, at: () => stoneRing.trials, set: (n: number) => stoneRing.rig(n) }] : []),
    ...ESTATES.filter((e) => e.zone === id).map((e): Knob => ({ id: `casa-${e.id}`, label: e.name, top: e.steps.length + 1, at: () => estates.index(e) + 1, set: (n) => estates.rig({ estate: e, step: n - 1 }), show: (n) => !n ? "Sin aceptar" : n > e.steps.length ? "Tuya" : `Encargo ${n} de ${e.steps.length}` })),
  ] });
  return [
    { id: "historia", title: "Historia y curso", knobs: [
      { id: "acto", label: "Acto", top: ACT_LIST.length + 1, at: () => QUESTS[quests.index]?.act ?? ACT_LIST.length + 1, set: (n) => quests.jump(n > ACT_LIST.length ? QUESTS.length : QUESTS.findIndex((q) => q.act === Math.max(1, n))), show: (n) => n > ACT_LIST.length ? "Mundo abierto" : `Acto ${n}` },
      { id: "mision", label: "Misión", top: QUESTS.length, at: () => quests.index, set: (n) => quests.jump(n), show: (n) => QUESTS[n] ? `${n + 1}. ${QUESTS[n].title}` : "Todas hechas" },
      { id: "hoy", label: "Encargos de hoy", top: agenda.daily.length, at: () => agenda.daily.filter((j) => j.done).length, set: (n) => agenda.rig("day", n) },
      { id: "semana", label: "Encargos de la semana", top: agenda.weekly.length, at: () => agenda.weekly.filter((j) => j.done).length, set: (n) => agenda.rig("week", n) },
      { id: "saberes", label: "Preguntas sabidas", top: QUESTIONS.length, step: 5, at: () => knowledge.board.reduce((n, t) => n + t.known, 0), set: (n) => knowledge.rig(n) },
      { id: "recados", label: "Recados entregados", top: ERRANDS.length, at: () => g.cares.errands.done.size, set: (n) => g.cares.errands.rig(n) },
    ] },
    { id: "llaves", title: "Llaves", knobs: [
      { id: "todo", label: "Llave maestra", top: 1, at: () => Number(worldWide()), set: (n) => setKey(null, !!n), show: yes },
      ...ALL_KEYS.map((key): Knob => ({ id: `llave-${key}`, label: KEYS[key], top: 1, at: () => Number(has(key)), set: (n) => setKey(key, !!n), show: (n) => `${yes(n)} · la da «${giverOf(key)?.title ?? "nadie"}»` })),
    ] },
    ...(care?.sets.length ? [{ id: "cuidados", title: "Cuidados de este mapa", stage: true, knobs: care.sets.map((set): Knob => ({ id: set.id, label: set.title, top: set.spots.length + 1, at: () => g.cares.careBook.count(set) + Number(g.cares.careBook.thanked.has(set.id)), set: (n) => g.cares.careBook.rig(set, n), show: (n) => n > set.spots.length ? "Agradecido" : `${n} de ${set.spots.length}` })) }] : []),
    { id: "mochila", title: "Mochila y hallazgos", stage: true, knobs: [
      { id: "picnic", label: "Pícnic", top: PIECES.length, at: () => g.picnicKit.kit.held.size, set: (n) => g.picnicKit.kit.rig(n), show: (n) => n === PIECES.length ? "Completo" : n ? PIECES.slice(0, n).map((p) => KIT[p].name.split(" ")[0]).join(" y ") : "Sin piezas" },
      find("scooter", "Escúter"), find("duck", "Patito"), find("pet", "MiPudu"),
      { id: "sol", label: "Escúter: panel solar", top: 1, at: () => Number(finds.sun), set: (n) => finds.set({ sun: !!n }), show: yes },
      { id: "viento", label: "Escúter: molinillo", top: 1, at: () => Number(finds.wind), set: (n) => finds.set({ wind: !!n }), show: yes },
      { id: "buceo", label: "Equipos de buceo", top: 3, at: () => finds.kits, set: (n) => finds.set({ kits: n }) },
      { id: "tallas", label: "Tallas del Halo", top: STATUES.length, at: () => save.statues.size, set: (n) => { save.statues = new Set(Array.from({ length: n }, (_, i) => i)); save.told = Math.min(save.told, n); storeTrail(save); } },
      { id: "huerto", label: "Huerto de Flora", top: 3, at: () => save.garden, set: (n) => { save.garden = n; storeTrail(save); } },
    ] },
    { id: "casa", title: "Cabaña", stage: true, knobs: [
      { id: "etapa", label: "La cabaña", top: 3, at: () => ["wait", "call", "repair", "home"].indexOf(home.stage), show: (n) => HOME_STAGES[n], set: (n) => {
        home.rep = n ? Math.max(REP_GOAL, home.rep) : 0; home.asked = n > 1; home.fixed = n > 2;
        home.parts.clear(); if (n > 2) for (const p of PARTS) home.parts.add(p.id);
        home.store();
      } },
      { id: "labores", label: "Labores de hoy", top: CHORES.length, at: () => chores.count, set: (n) => chores.rig(n) },
      { id: "piezas", label: "Piezas compradas", top: PARTS.length, at: () => home.parts.size, set: (n) => { home.parts.clear(); for (const p of PARTS.slice(0, n)) home.parts.add(p.id); home.store(); } },
      { id: "muebles", label: "Clases de mueble", top: DECOR.length, step: 5, at: () => home.owned.size, set: (n) => {
        const keep = new Set([...home.owned.keys()].slice(0, n)); for (const d of DECOR) if (keep.size < n) keep.add(d.id);
        for (const id of [...home.owned.keys()]) if (!keep.has(id)) home.owned.delete(id);
        for (const id of keep) if (!home.owned.has(id)) home.owned.set(id, 1);
        home.placed = home.placed.filter((p) => keep.has(p.piece)); home.store();
      } },
    ] },
    { id: "equipo", title: "Equipo y mejoras", knobs: [
      ...(Object.keys(GEAR) as GearId[]).map((id): Knob => ({ id, label: GEAR[id].label, top: GEAR_PRICES.length, at: () => squad.level(id), set: (n) => squad.rig({ gear: id, level: n }) })),
      ...(["control", "heat"] as const).map((id): Knob => ({ id, label: CRAFTS[id].label, top: CRAFT_TOP, at: () => skills.craft(id), set: (n) => skills.rig(id, n) })),
      ...BOTTLES.map((id): Knob => ({ id: `ext-${id}`, label: `Extintor ${id}`, top: BOTTLE_TOP, at: () => skills.level(id), set: (n) => skills.rig(id, n) })),
      ...BRANCHES.map((id): Knob => ({ id, label: TRADES[id].label, top: BRANCH_TOP[id], at: () => skills.branch(id), set: (n) => { skills.rig(id, n); g.shops.usePerks(); } })),
    ] },
    { id: "bolsa", title: "Monedas, confianza y trajes", knobs: [
      { id: "monedas", label: "Monedas", top: 9999, step: 50, at: () => g.coins.left, set: (n) => { const more = n - g.coins.left; if (more > 0) g.coins.add(more); else g.coins.spend(-more); }, show: String },
      { id: "trajes", label: "Trajes", top: SUITS.length, at: () => SUITS.filter((s) => wardrobe.owned.has(s.id)).length, set: (n) => {
        const have = SUITS.filter((s) => wardrobe.owned.has(s.id)).map((s) => s.id);
        for (const id of have.slice(n)) wardrobe.lose(id);
        for (const s of SUITS.filter((s) => !have.includes(s.id)).slice(0, Math.max(0, n - have.length))) wardrobe.gain(s.id);
        g.redress();
      } },
      ...TOKEN_IDS.map((id): Knob => ({ id: `emblema-${id}`, label: `Confianza: ${TOKENS[id].from}`, top: 999, step: 5, at: () => purse.of(id), set: (n) => purse.rig(id, n), show: String })),
    ] },
    { id: "amistad", title: "Amistades", knobs: FRIENDS.map((f): Knob => ({ id: f.name, label: f.name, top: TALKS, at: () => friends.of(f.name), set: (n) => friends.rig(f.name, n), show: (n) => n >= TALKS ? "Recuerdo dado" : `${n} de ${TALKS} charlas` })) },
    { id: "medallas", title: "Medallas", knobs: [
      { id: "todas", label: "Todos los juegos", top: 3, at: () => Math.min(...Object.keys(GOALS).map(medalOf)), set: (n) => { for (const id of Object.keys(GOALS)) setMedal(id, n); }, show: (n) => MEDALS[n] || "Sin medalla" },
      ...Object.keys(GOALS).map((id): Knob => ({ id: `medalla-${id}`, label: ARCADE_NAMES[id as ArcadeId] ?? id, top: 3, at: () => medalOf(id), set: (n) => setMedal(id, n), show: (n) => MEDALS[n] || "Sin medalla" })),
    ] },
    ...ZONES.map(zone),
  ];
}
/** Mueve una perilla sin salirse de su recorrido. */
export function turnKnob(knob: Knob, way: -1 | 0 | 1) { knob.set(way ? Math.max(0, Math.min(knob.top, knob.at() + way * (knob.step ?? 1))) : 0); }

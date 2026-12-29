import { readdirSync, readFileSync } from "node:fs";
import * as THREE from "three";
import { expect, it } from "vitest";
import { MOVES, verbOf } from "../src/game/actors/actions";
import { Builder } from "../src/game/render/builder";
import { INDOOR_SCENES, sceneOf, ScenePlayer, SCENES, THING_IDS, type Scene } from "../src/game/furniture/scenes";
import { SCENARIOS } from "../src/game/world/scenarios";
import { siteOf } from "../src/game/sites";

it("cada mueble que se toca responde con algo que se ve", () => {
  const mute = new Set<string>();
  for (const { id } of SCENARIOS) {
    const site = siteOf(id);
    for (const plan of [site?.plan, ...Object.values(site?.wings ?? {}).map((w) => w!.plan)]) for (const kind of Object.keys(plan?.uses ?? {})) if (!SCENES[kind]) mute.add(kind);
  }
  expect([...mute]).toEqual([]);
  for (const [kind, scenes] of Object.entries(SCENES)) for (const scene of scenes) { expect(scene.fx ?? scene.thing, kind).toBeTruthy(); expect(!!scene.thing, kind).toBe(!!scene.move); }
  expect(sceneOf("fountain", 0)).not.toBe(sceneOf("fountain", 1));
});

it("ningún botón se queda con el gesto genérico", () => {
  const engine = readdirSync("src/game/engine").map((f) => `engine/${f.replace(/\.ts$/, "")}`);
  const files = [...engine, "rules/fieldwork", "rules/trailQuests", "rules/larder", "world/secretLab", "sites/incidents", "sites/care", "sites/spill", "sites/windFarm", "sites/delivery", "sites/reserveBlaze", "sites/siteLife"];
  const plain = new Set<string>();
  for (const f of files) {
    const text = readFileSync(`src/game/${f}.ts`, "utf8");
    // Solo las opciones con sitio: las respuestas de un diálogo no llevan gesto.
    for (const line of text.split("\n")) if (/\bx[:,]|target:|spot|\.\.\.p\b|prop: "/.test(line)) for (const m of line.matchAll(/label: "([^"]{3,})"/g)) if (verbOf(m[1]) === "use") plain.add(`${f}: ${m[1]}`);
  }
  expect([...plain]).toEqual([]);
});

it("las escenas empiezan, sueltan lo suyo y no dejan nada atrás", () => {
  const group = new THREE.Group(), sounds: string[] = []; let bits = 0;
  const pool = { spawn: (...n: number[]) => { bits++; expect(n.every(Number.isFinite)).toBe(true); } };
  const player = { x: 0, z: 1.2 };
  const show = new ScenePlayer({ group, builder: new Builder(true), player, water: pool, puffs: pool, confetti: pool, embers: pool, glow: () => { bits++; }, sound: (s) => { sounds.push(s); } });
  const used = new Set<string>();
  const all: Scene[] = [...Object.values(SCENES), ...Object.values(INDOOR_SCENES)].flat();
  for (const scene of all) for (const h of [0.8, 2.6]) {
    if (scene.thing) used.add(scene.thing);
    if (scene.verb) expect(MOVES[scene.verb]).toBeTruthy();
    bits = 0; sounds.length = 0;
    show.play(scene, { x: 0, z: 0, w: 1.2, d: 0.8, h, rot: 0 });
    let seen = 0;
    for (let t = 0; t < 6; t += 1 / 30) { show.update(1 / 30); for (const o of group.children) { expect(Number.isFinite(o.position.y + o.rotation.y)).toBe(true); seen = Math.max(seen, o.scale.x); expect(Math.hypot(o.position.x - player.x, o.position.z - player.z)).toBeLessThan(5); } }
    if (scene.thing) expect(seen).toBeGreaterThan(1);
    if (scene.fx) expect(bits).toBeGreaterThan(4);
    expect(sounds.length).toBe(scene.sound ? 1 : 0);
    expect(group.children.length).toBe(0); expect(show.playing).toBe(false);
  }
  expect(THING_IDS.filter((id) => !used.has(id))).toEqual([]);
});

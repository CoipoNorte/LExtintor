import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { expect, it } from "vitest";

// Las reglas de ARQUITECTURA.md. Los topes heredados solo pueden bajar.
const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : /\.tsx?$/.test(f) ? [join(dir, f)] : []);
const files = walk("src"), text = new Map(files.map((f) => [f, readFileSync(f, "utf8")]));
const resolve = (from: string, to: string) => {
  const base = to.startsWith("@/") ? join("src", to.slice(2)) : normalize(join(dirname(from), to));
  return ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].map((end) => base + end).find((f) => /\.tsx?$/.test(f) && existsSync(f));
};
/** Importaciones de código; las de solo tipos no cuentan. */
const graph = new Map(files.map((f) => {
  const out = new Set<string>();
  for (const m of text.get(f)!.matchAll(/^(?:import|export)(?:(\s+type)?\b([^;"=]*?)from)? *"([^"]+)"/gm)) {
    const names = /^\s*\{([^}]*)\}\s*$/.exec(m[2] ?? "")?.[1].split(",").map((n) => n.trim()).filter(Boolean);
    if (m[1] || names?.length && names.every((n) => n.startsWith("type "))) continue;
    const to = /^(\.|@\/)/.test(m[3]) ? resolve(f, m[3]) : undefined;
    if (to) out.add(to);
  }
  return [f, out] as const;
}));

it("el juego no conoce la interfaz, y nadie más que ella crea el motor", () => {
  const bad: string[] = [];
  for (const [f, out] of graph) {
    if (!f.startsWith("src/game/")) continue;
    if (/from "react/.test(text.get(f)!)) bad.push(`${f} usa React`);
    for (const to of out) {
      if (/^src\/(components|hooks|App)/.test(to)) bad.push(`${f} importa ${to}`);
      if (to.startsWith("src/game/engine/") && !f.startsWith("src/game/engine/")) bad.push(`${f} importa ${to}`);
    }
  }
  expect(bad).toEqual([]);
});

it("los sistemas del motor solo conocen los tipos del motor", () => {
  const bad = files.filter((f) => /^src\/game\/engine\/(?!index)/.test(f) && [...graph.get(f)!].some((to) => to === "src/game/engine/index.ts"));
  expect(bad).toEqual([]);
});

it("no hay ciclos nuevos", () => {
  const index = new Map<string, number>(), low = new Map<string, number>(), stack: string[] = [], rings: string[][] = [];
  const visit = (f: string) => {
    index.set(f, index.size); low.set(f, index.get(f)!); stack.push(f);
    for (const to of graph.get(f) ?? []) {
      if (!index.has(to)) { visit(to); low.set(f, Math.min(low.get(f)!, low.get(to)!)); } else if (stack.includes(to)) low.set(f, Math.min(low.get(f)!, index.get(to)!));
    }
    if (low.get(f) === index.get(f)) { const ring = stack.splice(stack.indexOf(f)); if (ring.length > 1) rings.push(ring); }
  };
  for (const f of files) if (!index.has(f)) visit(f);
  // Heredado: los mapas de `sites/` y los generadores de `world/`.
  expect(rings.map((r) => r.length).sort((a, b) => b - a).filter((n, i) => n > ([30][i] ?? 0)), JSON.stringify(rings)).toEqual([]);
});

it("ningún archivo crece sin control", () => {
  const LIMIT = 900, OLD: Record<string, number> = {
    "src/game/engine/index.ts": 2650, "src/game/rules/campActivities.ts": 1680, "src/game/world/level.ts": 1300, "src/App.tsx": 1300, "src/game/render/cinematics3d.ts": 1240,
    "src/game/furniture/furniture.ts": 1100, "src/game/actors/rat.ts": 1000, "src/game/actors/npc.ts": 950, "src/game/furniture/officeFurniture.ts": 940,
  };
  const big = files.map((f) => [f, text.get(f)!.split("\n").length] as const).filter(([f, n]) => n > (OLD[f] ?? LIMIT)).map(([f, n]) => `${f}: ${n}`);
  expect(big).toEqual([]);
});

// Dibuja mapa-ciudad.png con las posiciones reales de cada mapa: node scripts/mapa-ciudad.mjs
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { build } from "vite";

const root = resolve(dirname(fileURLToPath(import.meta.url)), ".."), tmp = mkdtempSync(join(tmpdir(), "mapa-")), version = readFileSync(join(root, "Version"), "utf8").trim();
const entry = join(tmp, "datos.ts");
writeFileSync(entry, `import { generateScenarioLevel } from "@/game/world/scenarioLevel"; import { siteOf } from "@/game/sites"; import { mapPlan } from "@/game/world/mapPlan"; import { BROOKS, LAND_PATHS, LANDMARKS, MEADOW_MARKS } from "@/game/world/campLands"; import { STATIONS } from "@/game/arcade/metro";
export const ring = STATIONS.map((s) => s.id);
export const read = (id) => { const l = generateScenarioLevel(id), s = siteOf(id), t = s?.traffic?.road, o = l.outside, m = l.meadow, forest = id === "forest";
  return { id, w: l.width, d: l.depth, cz: l.centerZ ?? 0, relief: !!l.relief, ...mapPlan(l, s?.out?.marks ?? [], t ? { ...t, zebras: s.traffic.zebras } : null), marks: forest ? [...LANDMARKS, ...MEADOW_MARKS] : s?.out?.marks ?? [], paths: forest ? [...LAND_PATHS, ...(m?.paths ?? [])] : o?.paths ?? [], streams: forest ? [...BROOKS, ...(m?.streams ?? [])] : o?.streams ?? [], ponds: forest ? [m?.lake].filter(Boolean) : [o?.lake, ...(o?.ponds ?? [])].filter(Boolean), sea: o?.sea ?? null, stops: l.furniture.filter((f) => f.kind === "busstop" || f.kind === "metro").map((f) => [f.kind, f.x, f.z]) }; };`);
globalThis.localStorage ??= { getItem: () => null, setItem() {} };
await build({ configFile: false, root: tmp, logLevel: "error", resolve: { alias: { "@": join(root, "src"), three: join(root, "node_modules/three") } }, build: { outDir: join(tmp, "out"), minify: false, lib: { entry, formats: ["es"], fileName: () => "datos.mjs" } } });
const { read, ring } = await import(pathToFileURL(join(tmp, "out/datos.mjs")).href);

/** Tres columnas; la fila sale del agua y de las calles. Coordenadas del centro y borde de arriba. */
const ZONES = {
  playa: ["PLAYA PILPILÉN", 177, 0, "#2f8fa8", "#e9deb0"], represa: ["REPRESA", 177, 104, "#5f8a3f", "#c3d497"], cocina: ["RESTAURANTE", 177, 260, "#c9473a", "#cfe09a"], fundidora: ["FUNDIDORA", 177, 384, "#b0532f", "#dcc49c"], reserva: ["RESERVA", 177, 512, "#2f7f5f", "#a9cb94"],
  centro: ["CENTRO", 0, 200, "#5d5a78", "#e4ddcf"], laboratorio: ["LABORATORIO", 0, 300, "#6a55b8", "#cbe3b4"], forest: ["BOSQUE FORESTAL", 0, 430, "#4f7a38", "#a9cb7c"],
  gasolinera: ["GASOLINERA", -175, 183, "#d0342f", "#d9d096"], servidores: ["CENTRO DE DATOS", -175, 310, "#4f7fae", "#ccd3ad"],
};
const X0 = -262, Z0 = -46, X1 = 268, Z1 = 706, K = 6, W = (X1 - X0) * K, H = (Z1 - Z0) * K, o = [], A = (s) => o.push(s);
const px = (x) => +((x - X0) * K).toFixed(1), pz = (z) => +((z - Z0) * K).toFixed(1), esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const poly = (pts, c, w, extra = "") => A(`<path d="M${pts.map(([x, z]) => `${px(x)} ${pz(z)}`).join(" L")}" fill="none" stroke="${c}" stroke-width="${w * K}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`);
const smooth = (pts, c, w, extra = "") => { const p = pts.map(([x, z]) => [px(x), pz(z)]); let s = `M${p[0]}`; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] ?? p[0], b = p[i], d = p[i + 1], e = p[i + 2] ?? d; s += ` C${b[0] + (d[0] - a[0]) / 6} ${b[1] + (d[1] - a[1]) / 6} ${d[0] - (e[0] - b[0]) / 6} ${d[1] - (e[1] - b[1]) / 6} ${d}`; } A(`<path d="${s}" fill="none" stroke="${c}" stroke-width="${w * K}" stroke-linecap="round" ${extra}/>`); };
const text = (x, z, t, size, { c = "#2f2a24", halo = "#fffaf0", hw = 5, anchor = "middle", weight = 700 } = {}) => A(`<text x="${px(x)}" y="${pz(z)}" font-size="${size}" font-weight="${weight}" fill="${c}" text-anchor="${anchor}" dominant-baseline="central" ${halo ? `stroke="${halo}" stroke-width="${hw}" paint-order="stroke" stroke-linejoin="round"` : ""}>${esc(t)}</text>`);
const rect = (x, z, w, d, c, { r = 0.7, line = "#3a2c21", lw = 2.5, extra = "" } = {}) => A(`<rect x="${px(x - w / 2)}" y="${pz(z - d / 2)}" width="${w * K}" height="${d * K}" rx="${r * K}" fill="${c}" ${line ? `stroke="${line}" stroke-width="${lw}"` : ""} ${extra}/>`);
const WATER = "#5fb0cc", maps = {};
for (const [id, [name, cx, top, edge, land]] of Object.entries(ZONES)) {
  const m = read(id), flip = m.relief ? -1 : 1; // La Represa se dibuja con el mar arriba, como las demás.
  const at = (x, z) => [cx + x * flip, top + m.d / 2 + (z - m.cz) * flip];
  maps[id] = { ...m, name, cx, top, edge, land, at, metro: m.stops.filter((s) => s[0] === "metro").map((s) => at(s[1], s[2]))[0], bus: m.stops.filter((s) => s[0] === "busstop").map((s) => at(s[1], s[2])) };
}
// --- fondo: mar, cerros y cordillera
A(`<rect width="${W}" height="${H}" fill="#cfe0ae"/>`);
const coast = [[X0 - 5, 8], [-190, 12], [-110, 7], [-40, 11], [60, 9], [105, 11], [250, 12], [X1 + 5, 10]];
for (const [dz, c, s] of [[0, "#8fcfe0", 7], [-9, "#6fbcd4", 0]]) A(`<path d="M${px(X0 - 5)} ${pz(Z0 - 5)} L${coast.map(([x, z]) => `${px(x)} ${pz(z + dz)}`).join(" L")} L${px(X1 + 5)} ${pz(Z0 - 5)}Z" fill="${c}" ${s ? `stroke="#f3dca6" stroke-width="${s * K}" stroke-linejoin="round"` : ""}/>`);
for (const [x, z, k] of [[-190, 60, 1], [-140, 84, 1.2], [-215, 104, 1.1], [-120, 132, 1], [-60, 50, 1.1], [-10, 76, 1.3], [44, 48, 1], [-44, 118, 1.2], [28, 128, 1.1], [-180, 146, 0.9]]) { A(`<path d="M${px(x - 13 * k)} ${pz(z + 6 * k)} Q${px(x)} ${pz(z - 14 * k)} ${px(x + 13 * k)} ${pz(z + 6 * k)}Z" fill="#b3cb84"/>`); A(`<path d="M${px(x - 2 * k)} ${pz(z - 3 * k)} Q${px(x + 5 * k)} ${pz(z - 3 * k)} ${px(x + 13 * k)} ${pz(z + 6 * k)} L${px(x + 3 * k)} ${pz(z + 6 * k)}Z" fill="#a3bd74"/>`); }
const peaks = []; for (let i = 0; i < 27; i++) peaks.push([X0 + i * 21 + (i % 3) * 3, 662 + (i * 37 % 19)]);
for (const [dz, c] of [[0, "#a9a396"], [16, "#8f8a78"]]) for (const [i, [x, z]] of peaks.entries()) { const y = z + dz + (i % 2) * 6; A(`<path d="M${px(x - 19)} ${pz(Z1 + 4)} L${px(x)} ${pz(y)} L${px(x + 19)} ${pz(Z1 + 4)}Z" fill="${c}"/>`); if (!dz) A(`<path d="M${px(x)} ${pz(y)} L${px(x + 4.6)} ${pz(y + 10)} L${px(x + 1.6)} ${pz(y + 8)} L${px(x - 1)} ${pz(y + 11)} L${px(x - 4.4)} ${pz(y + 10)}Z" fill="#fff"/>`); }
// --- ríos entre mapas: cada uno se une con el más cercano del mapa de más al mar
/** Por dónde cruza cada río el borde del mapa (los trazos siguen un trecho más allá). */
const ends = (id, up) => { const m = maps[id], edge = up ? m.top : m.top + m.d, out = []; for (const { points } of m.streams) { const line = points.map(([x, z]) => m.at(x, z)); for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]]; if ((a[1] - edge) * (b[1] - edge) <= 0 && a[1] !== b[1]) { const x = a[0] + (b[0] - a[0]) * (edge - a[1]) / (b[1] - a[1]); if (Math.abs(x - m.cx) < m.w / 2) out.push([x, edge + (up ? 3 : -3)]); } } } return out; };
const join2 = (a, b) => smooth([a, [a[0], (a[1] * 2 + b[1]) / 3], [b[0], (a[1] + b[1] * 2) / 3], b], WATER, 2);
for (const col of [["playa", "represa", "cocina", "fundidora", "reserva"], ["centro", "laboratorio", "forest"], ["gasolinera", "servidores"]]) {
  col.forEach((id, i) => { for (const a of ends(id, true)) { const up = col[i - 1], list = up ? ends(up, false) : []; const b = list.sort((p, q) => Math.abs(p[0] - a[0]) - Math.abs(q[0] - a[0]))[0]; if (b) join2(a, b); else if (!up) smooth([a, [a[0] + 8, a[1] * 0.6], [a[0] - 6, a[1] * 0.25 + 4], [a[0], 4]], WATER, 2); } });
  const last = col[col.length - 1]; for (const a of ends(last, false)) smooth([a, [a[0] + 5, (a[1] + 660) / 2], [a[0] - 4, 668]], WATER, 2);
}
// --- calle que une el Centro con la Gasolinera
const roadZ = maps.centro.at(0, (maps.centro.road.z0 + maps.centro.road.z1) / 2)[1]; poly([[X0 - 4, roadZ], [98, roadZ]], "#8d8a86", 5.4); 
// --- cada mapa
const taken = []; const clash = (x, z, w, h) => taken.some(([a, b, c, d]) => Math.abs(a - x) < (w + c) / 2 && Math.abs(b - z) < (h + d) / 2);
const labels = [];
for (const m of Object.values(maps)) {
  const id = m.id, x = m.cx - m.w / 2, clip = `clip-path="url(#c-${id})"`;
  A(`<clipPath id="c-${id}"><rect x="${px(x)}" y="${pz(m.top)}" width="${m.w * K}" height="${m.d * K}" rx="${4 * K}"/></clipPath><g ${clip}>`);
  rect(m.cx, m.top + m.d / 2, m.w, m.d, m.land, { line: null, r: 4 });
  if (m.sea) { const [, z] = m.at(0, m.sea.z); rect(m.cx, (m.top + z) / 2, m.w, z - m.top, "#f3dca6", { line: null, r: 0 }); rect(m.cx, (m.top + z - 4) / 2, m.w, z - m.top - 4, WATER, { line: null, r: 0 }); }
  if (m.road) { const [, z] = m.at(0, (m.road.z0 + m.road.z1) / 2); rect(m.cx, z, m.w, 5.2, "#8d8a86", { line: null, r: 0 }); poly([[x, z], [x + m.w, z]], "#f4e9c8", 0.35, 'stroke-dasharray="16 12"'); for (const s of m.road.zebras) { const [sx] = m.at(s.x, s.z); for (let i = -2; i <= 2; i++) rect(sx, z + i * 1.05, s.w, 0.5, "#fff", { line: null, r: 0 }); } }
  for (const p of m.paths) smooth(p.map(([a, b]) => m.at(a, b)), "#f0dfb4", 1.7);
  for (const s of m.streams) smooth(s.points.map(([a, b]) => m.at(a, b)), WATER, Math.max(1.6, s.width));
  for (const p of m.ponds) { const [a, b] = m.at(p.x, p.z); A(`<circle cx="${px(a)}" cy="${pz(b)}" r="${p.r * K}" fill="${WATER}" stroke="#f0dfb4" stroke-width="4"/>`); }
  for (const [tx, tz, r, tone] of m.trees) { const [a, b] = m.at(tx, tz); A(`<circle cx="${px(a)}" cy="${pz(b)}" r="${r * K * 0.72}" fill="${["#6f9c55", "#86b05e", "#9cbf62"][tone]}"/>`); }
  for (const b of m.builds) { const [a, z] = m.at(b.x, b.z); rect(a, z, Math.max(1.4, b.w), Math.max(1.2, b.d), b.color, { lw: b.name ? 3.5 : 2 }); if (b.name && b.name !== "Parada de bus") { const w = Math.max(9, b.w), words = b.name.split(" "), lines = [""]; for (const t of words) { if (lines.at(-1) && lines.at(-1).length + t.length > 11) lines.push(t); else lines[lines.length - 1] = `${lines.at(-1)} ${t}`.trim(); } labels.push([1, a, z, lines, Math.min(15, (id === "centro" ? 10.4 : 16) * K / (Math.max(...lines.map((t) => t.length)) * 0.6))]); taken.push([a, z, w, Math.max(b.d, lines.length * 2.7)]); } }
  A("</g>"); A(`<rect x="${px(x)}" y="${pz(m.top)}" width="${m.w * K}" height="${m.d * K}" rx="${4 * K}" fill="none" stroke="${m.edge}" stroke-width="8"/>`);
}
// --- metro y buses
const M = (id) => maps[id].metro, G = 91, legs = [];
const [f, fu, c, l, ce, g, s] = ring.map(M);
legs.push([f, [G, f[1]], [G, fu[1]], fu], [fu, [fu[0], 372], [c[0], 372], c], [c, [G + 5, c[1]], [G + 5, l[1]], l], [l, [l[0], 284], [ce[0], 284], ce], [ce, [ce[0], roadZ + 5], [-G - 2, roadZ + 5], [-G - 2, g[1]], g], [g, [g[0], 298], [s[0], 298], s], [s, [-G, s[1]], [-G, f[1]], f]);
for (const leg of legs) poly(leg, "#fffaf0", 2.4); for (const leg of legs) poly(leg, "#d8261c", 1.5);
const T = 101, B = (id) => maps[id].bus[0], bus = [[[T, B("playa")[1]], [T, B("reserva")[1]]], [B("gasolinera"), [-98, B("gasolinera")[1]], [-98, roadZ - 4], [T, roadZ - 4]], [B("servidores"), [-98, B("servidores")[1]], [-98, roadZ - 4]], ...["playa", "represa", "fundidora", "reserva"].map((id) => [[T, B(id)[1]], B(id)])];
for (const p of bus) poly(p, "#fffaf0", 1.7); for (const p of bus) poly(p, "#1f7ac0", 1, 'stroke-dasharray="20 13"');
for (const m of Object.values(maps)) { for (const [bx, bz] of m.bus) { rect(bx, bz, 4, 4, "#1f7ac0", { line: "#fff", lw: 4, r: 1 }); text(bx, bz, "B", 19, { c: "#fff", halo: null, weight: 900 }); taken.push([bx, bz, 5, 5]); } if (m.metro) { const [mx, mz] = m.metro; A(`<circle cx="${px(mx)}" cy="${pz(mz)}" r="17" fill="#fff" stroke="#d8261c" stroke-width="6"/>`); text(mx, mz, "M", 20, { c: "#d8261c", halo: null, weight: 900 }); taken.push([mx, mz, 6.5, 6.5]); } }
for (const [, a, z, lines, size] of labels) lines.forEach((t, i) => text(a, z + (i - (lines.length - 1) / 2) * size * 0.18, t, size, { c: "#fff", halo: "#2a211a", hw: 4 }));
// Nombres de los rincones: se corren un poco si pisan a otro; si no cabe, no se pone.
let lost = 0; for (const m of Object.values(maps)) for (const k of m.marks) { const [a, z] = m.at(k.x, k.z), w = k.name.length * 1.52 + 1, half = m.w / 2 - w / 2 - 1, x = Math.max(m.cx - half, Math.min(m.cx + half, a)); if (labels.some(([, , , lines]) => lines.join(" ") === k.name)) continue; const dz = [0, 3.6, -3.6, 6.4, -6.4, 9].find((d) => z + d > m.top + 5 && z + d < m.top + m.d - 2 && !clash(x, z + d, w, 3)); if (dz === undefined) { lost++; continue; } taken.push([x, z + dz, w, 3]); text(x, z + dz, k.name, 17); }
for (const m of Object.values(maps)) { const w = m.name.length * 3.1 + 8; A(`<rect x="${px(m.cx - m.w / 2 + 3)}" y="${pz(m.top - 4)}" width="${w * K}" height="${8 * K}" rx="${4 * K}" fill="${m.edge}" stroke="#fffaf0" stroke-width="5"/>`); text(m.cx - m.w / 2 + 3 + w / 2, m.top, m.name, 31, { c: "#fff", halo: null, weight: 800 }); }
text(-60, -28, "MAR · OESTE", 74, { c: "#fff", halo: "#4d9ab8", hw: 10, weight: 800 }); text(0, 696, "CORDILLERA DE LOS ANDES · ESTE", 58, { c: "#fff", halo: "#5d5748", hw: 11, weight: 800 });
// --- leyenda
const lx = -255, lz = 446; A(`<rect x="${px(lx)}" y="${pz(lz)}" width="${152 * K}" height="${190 * K}" rx="${4 * K}" fill="#fffaf0" stroke="#3a2c21" stroke-width="7"/>`);
const T2 = (z, t, size, opt = {}) => text(lx + 8, lz + z, t, size, { halo: null, anchor: "start", ...opt });
T2(12, "PATITAS AL RESCATE", 54, { c: "#c0392b", weight: 800 }); T2(22, `Mapa general de la ciudad · versión ${version}`, 27); T2(29, "Dentro de cada mapa, posiciones reales del juego.", 20); T2(33.500, "La distancia entre mapas es aproximada.", 20);
const items = [["Metro, línea única en anillo", (z) => poly([[lx + 8, z], [lx + 24, z]], "#d8261c", 1.5)], ["Bus: ciudad, Playa, Represa y Reserva", (z) => poly([[lx + 8, z], [lx + 24, z]], "#1f7ac0", 1, 'stroke-dasharray="20 13"')], ["Calle con autos", (z) => poly([[lx + 9, z], [lx + 23, z]], "#8d8a86", 3)], ["Ríos: nacen en los Andes y bajan al mar", (z) => poly([[lx + 8, z], [lx + 24, z]], WATER, 2)], ["Local en el que se entra", (z) => rect(lx + 16, z, 9, 5, "#c0523f", { lw: 3.5 })], ["Casas y edificios del barrio", (z) => rect(lx + 16, z, 6, 4, "#d98a5a", { lw: 2 })]];
items.forEach(([t, draw], i) => { const z = lz + 45 + i * 9.5; draw(z); text(lx + 30, z, t, 23, { halo: null, anchor: "start" }); });
T2(106, "Recorrido del Metro", 28, { c: "#c0392b", weight: 800 }); ring.forEach((id, i) => T2(114 + i * 6, `${i + 1}. ${ZONES[id][0][0]}${ZONES[id][0].slice(1).toLowerCase()}`, 21));
T2(162, "Barrios nuevos", 28, { c: "#c0392b", weight: 800 }); ["Reciclaje (Fundidora) · Planta de agua (Represa)", "Caleta y Puerto (Playa) · Los Bajitos (Gasolinera)", "Dragón de Jade y Monono (Centro de datos)"].forEach((t, i) => T2(170 + i * 6, t, 20));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Quicksand, Nunito, 'DejaVu Sans', sans-serif">${o.join("\n")}</svg>`;
const fonts = [["Quicksand", process.env.MAPA_FUENTE]].filter(([, p]) => p).map(([n, p]) => `@font-face{font-family:${n};font-weight:300 900;src:url(data:font/woff2;base64,${readFileSync(p).toString("base64")})}`).join("");
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1.4 });
await page.setContent(`<style>${fonts}body{margin:0}</style>${svg}`); await page.evaluate(() => document.fonts.ready);
const file = process.argv[2] ?? join(root, "mapa-ciudad.png"); await page.screenshot({ path: file }); await browser.close(); rmSync(tmp, { recursive: true, force: true });
console.log(`${file}: ${W}x${H}, versión ${version}, ${labels.length} locales; rincones sin sitio para su nombre: ${lost}`);

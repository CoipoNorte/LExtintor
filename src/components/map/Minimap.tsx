import { memo } from "react";
import type { HudState, LevelInfo } from "@/game/engine";
import { EXTINGUISHER_NAMES } from "@/game/rules/extinguishers";
import ExtinguisherMark from "../ui/ExtinguisherMark";
import { TREE_TONES } from "@/game/world/mapPlan";
import { FolkFace, GROUP_COLOR, KeyFace, MapGlyph } from "./MapGlyph";
import { declutter, nameless, type MapItem, type Pin } from "./mapItems";

const INK = "#3a2c21";

/** Lo que no se mueve: tierra, agua, senderos, calles, árboles y techos. Se dibuja una sola vez por mapa. */
const Ground = memo(function Ground({ level, k, H }: { level: LevelInfo; k: number; H: number }) {
  const { plan } = level;
  const X = (x: number) => (x + level.width / 2) * k;
  const Y = (z: number) => (z - (level.centerZ ?? 0) + level.depth / 2) * k;
  const path = (points: ReadonlyArray<{ x: number; z: number }>) => points.map((p) => `${X(p.x).toFixed(1)},${Y(p.z).toFixed(1)}`).join(" ");
  const trail = (line: ReadonlyArray<readonly [number, number]>) => path(line.map(([x, z]) => ({ x, z })));
  const crown = (x: number, z: number, r: number) => `M${(X(x) - r * k).toFixed(1)} ${Y(z).toFixed(1)}a${(r * k).toFixed(2)} ${(r * k).toFixed(2)} 0 1 0 ${(r * k * 2).toFixed(2)} 0a${(r * k).toFixed(2)} ${(r * k).toFixed(2)} 0 1 0 ${(-r * k * 2).toFixed(2)} 0`;
  const line = { fill: "none", strokeLinejoin: "round", strokeLinecap: "round" } as const;
  const road = plan?.road;
  return (
    <g>
      <clipPath id="map-land"><rect x="0" y="0" width="200" height={H} rx="6" /></clipPath>
      <rect x="0" y="0" width="200" height={H} rx="6" fill={plan?.paper ?? "#c9dca2"} />
      <g clipPath="url(#map-land)">
        {level.paved?.map((r, i) => <rect key={i} x={X(r.x - r.w / 2)} y={Y(r.z - r.d / 2)} width={r.w * k} height={r.d * k} rx="2" fill="#ddd6c4" />)}
        {level.waters?.map(({ points, width }, i) => <polyline key={i} points={path(points)} {...line} stroke="#8cc7d8" strokeWidth={Math.max(1.3, width * k) + 1.4} />)}
        {plan?.ponds.map((p, i) => <circle key={i} cx={X(p.x)} cy={Y(p.z)} r={p.r * k} fill="#5fb0cc" stroke="#8cc7d8" strokeWidth="1.4" />)}
        {level.waters?.map(({ points, width }, i) => <polyline key={i} points={path(points)} {...line} stroke="#5fb0cc" strokeWidth={Math.max(1.3, width * k)} />)}
        {plan && TREE_TONES.map((tone, i) => <path key={tone} d={plan.trees.filter((t) => t[3] === i).map(([x, z, r]) => crown(x, z, r)).join("")} fill={tone} opacity="0.9" />)}
        {level.trails?.map((t, i) => <polyline key={i} points={trail(t)} {...line} stroke="#c9ab6c" strokeWidth={1.9 * k + 1} />)}
        {level.trails?.map((t, i) => <polyline key={i} points={trail(t)} {...line} stroke="#f4e4b8" strokeWidth={1.9 * k} />)}
        {level.zoned && level.rooms.map((r) => <rect key={r.id} x={X(r.x0)} y={Y(r.z0)} width={(r.x1 - r.x0) * k} height={(r.z1 - r.z0) * k} rx="1.5" fill={r.rug} opacity="0.4" />)}
        {road && <g>
          <rect x="0" y={Y(road.z0)} width={road.x1 === undefined ? 200 : X(road.x1)} height={(road.z1 - road.z0) * k} fill="#80838c" />
          <line x1="0" x2={road.x1 === undefined ? 200 : X(road.x1)} y1={Y((road.z0 + road.z1) / 2)} y2={Y((road.z0 + road.z1) / 2)} stroke="#f8dd84" strokeWidth="0.7" strokeDasharray="5 4" />
          {road.zebras.map((c, i) => <g key={i} fill="#fff">{[0, 1, 2, 3].map((n) => <rect key={n} x={X(c.x - c.w / 2)} y={Y(road.z0) + (road.z1 - road.z0) * k * (0.06 + n * 0.25)} width={c.w * k} height={(road.z1 - road.z0) * k * 0.13} />)}</g>)}
        </g>}
        {plan?.builds.map((b, i) => {
          const [x, y, w, h] = [X(b.x - b.w / 2), Y(b.z - b.d / 2), b.w * k, b.d * k];
          return (
            <g key={i}>
              <rect x={x + 0.9} y={y + 1.1} width={w} height={h} rx="1.1" fill="#3a2c21" opacity="0.22" />
              <rect x={x} y={y} width={w} height={h} rx="1.1" fill={b.color} stroke={INK} strokeWidth={b.name ? 0.8 : 0.45} />
              {w > 4 && h > 4 && <path d={w >= h ? `M${x + 0.8} ${y + h / 2}H${x + w - 0.8}` : `M${x + w / 2} ${y + 0.8}V${y + h - 0.8}`} stroke="#fff" strokeWidth="0.8" opacity="0.4" />}
              {b.door !== undefined && <rect x={X(b.door) - 1.5} y={y + h - 1.1} width="3" height="2.2" rx="0.6" fill="#fff6dc" stroke={INK} strokeWidth="0.5" />}
            </g>
          );
        })}
      </g>
    </g>
  );
});

/** La cordillera, dibujada siempre en el borde del este: así se sabe hacia dónde queda. */
function AndesEdge({ y, up }: { y: number; up: boolean }) {
  const peaks = [0, 17, 31, 48, 62, 81, 97, 113, 131, 146, 165, 181, 200], tall = [5, 9, 6, 11, 7, 12, 8, 11, 6, 10, 7, 9, 5], s = up ? 1 : -1;
  return (
    <g aria-hidden="true">
      <path d={`M0 ${y}${peaks.map((x, i) => `${i ? `L${(peaks[i - 1] + x) / 2} ${y + s * 2.6}` : ""}L${x} ${y + s * tall[i]}`).join("")}L200 ${y}Z`} fill="#8b93a3" stroke={INK} strokeWidth="0.5" strokeLinejoin="round" />
      {peaks.slice(1, -1).map((x, i) => { const h = tall[i + 1], tip = y + s * h; return <path key={x} d={`M${x} ${tip}l${-h * 0.32} ${-s * h * 0.34}l${h * 0.2} ${s * h * 0.09}l${h * 0.13} ${-s * h * 0.12}l${h * 0.13} ${s * h * 0.12}l${h * 0.18} ${-s * h * 0.09}Z`} fill="#fffdf8" />; })}
    </g>
  );
}

/**
 * Plano del piso. En pequeño solo enseña lo urgente (fuego, conejos, escalera, tú y
 * los extintores); ampliado añade nombres de sala y muebles.
 */
export default function Minimap({ hud, level, heroColor, expanded = false, items = [], chosen, spot, view }: {
  hud: HudState;
  level: LevelInfo | null;
  heroColor: string;
  expanded?: boolean;
  /** Lo que se puede tocar en el mapa grande, y lo elegido. */
  items?: readonly MapItem[];
  chosen?: string;
  spot?: { x: number; z: number };
  /** Trozo a la vista: centro, tamaño y píxeles por unidad. Sin él, el plano entero. */
  view?: { x: number; y: number; w: number; h: number; px: number };
}) {
  const width = level?.width ?? 26;
  const depth = level?.depth ?? 19.5;
  const W = 200;
  const k = W / width;
  const H = depth * k;
  const X = (x: number) => (x + width / 2) * k;
  const Y = (z: number) => (z - (level?.centerZ ?? 0) + depth / 2) * k;
  // En el mapa grande los símbolos miden lo mismo en píxeles, sea cual sea el aumento.
  const dot = 1 / (view?.px ?? 1);
  const u = expanded ? 2.5 * dot : 1.5;
  const size = expanded ? 2.3 * dot : 1.85;
  const icon = Math.min(17, 10 + (view?.px ?? 1) * 1.6);
  /** Una etiqueta junto al muro no debe cortarse con el borde del plano. */
  const inside = (v: number, half: number, max: number) => Math.min(max - half, Math.max(half, v));
  const here = level?.rooms.find((r) => hud.playerX >= r.x0 && hud.playerX < r.x1 && hud.playerZ >= r.z0 && hud.playerZ < r.z1);
  const hall = level?.rooms.filter((r) => r.hall) ?? [];
  const mid = (r: { x0: number; x1: number; z0: number; z1: number }) => ({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 });
  const links = hall.flatMap((a) => hall.filter((b) => a.z0 === b.z0 && Math.abs(a.x1 - b.x0) < 0.01 || a.x0 === b.x0 && Math.abs(a.z1 - b.z0) < 0.01).map((b) => [a, b] as const));
  // Un solo rótulo, en el tramo más céntrico.
  const sign = hall.filter((r) => r.name === "Pasillo").sort((a, b) => Math.hypot(mid(a).x, mid(a).z) - Math.hypot(mid(b).x, mid(b).z))[0];
  /** Al aire libre: hierba, caminos y ríos en vez de salas y muebles. */
  const outdoors = !!level?.landmarks;
  // El plano pequeño de un mapa alto sigue a quien juega en vez de encogerse.
  const tall = 172;
  const slide = !expanded && H > tall ? Math.min(H - tall, Math.max(0, Y(hud.playerZ) - tall / 2)) : null;
  const at = (x: number, z: number, scale = u) => `translate(${X(x).toFixed(1)} ${Y(z).toFixed(1)}) scale(${scale})`;

  // Solo se dibuja lo que cabe sin amontonarse; al acercar va apareciendo el resto.
  const pins = items.filter((item) => item.icon || item.folk).map((item): Pin => ({ key: item.key, x: X(item.x) / dot, y: Y(item.z) / dot, r: item.who ? icon * 1.05 : item.folk ? icon * 0.9 : icon * 0.86, label: nameless(item.name) ? undefined : item.name, always: item.key === chosen, soft: item.key !== chosen }));
  // Mandan lo elegido, quien juega y quien tiene algo que pedir; lo que no cabe está en la lista y sale al acercar.
  const urgent = new Set(items.filter((item) => item.who && item.who.role !== "trade").map((item) => item.key));
  pins.sort((a, b) => Number(b.key === chosen) - Number(a.key === chosen) || Number(urgent.has(b.key)) - Number(urgent.has(a.key)));
  if (view) pins.splice(pins[0]?.key === chosen && chosen ? 1 : 0, 0, { key: "me", x: X(hud.playerX) / dot, y: Y(hud.playerZ) / dot, r: icon, always: true });
  const zones = view ? items.filter((item) => item.layer === "zone" && item.key !== "spot") : [];
  // De los nombres de zona que se pisan queda el primero.
  const roof = (item: { name: string; built?: number }) => {
    // El nombre se parte y se encoge hasta caber en su techo.
    const lines = item.name.split(" ").reduce<string[]>((all, word) => { const last = all.at(-1); if (last && (last.length + word.length < 10 || last.length < 3 || /^(de|y|del|la)$/.test(last))) all[all.length - 1] = `${last} ${word}`; else all.push(word); return all; }, []);
    const long = Math.max(...lines.map((l) => l.length));
    return { lines, size: Math.max(8.5, Math.min(13.5, (item.built! * k / dot) * 1.5 / long)) };
  };
  const wide = (item: (typeof zones)[number]) => { if (!item.built) return item.name.length * 9; const { lines, size: px } = roof(item); return Math.max(...lines.map((l) => l.length)) * px * 0.62; };
  const high = (item: (typeof zones)[number]) => (item.built ? roof(item).lines.length * roof(item).size : 17);
  const named = zones.filter((item, i) => !zones.slice(0, i).some((other) => Math.abs(X(other.x) - X(item.x)) / dot < (wide(other) + wide(item)) / 2 && Math.abs(Y(other.z) - Y(item.z)) / dot < (high(other) + high(item)) / 2));
  const free = declutter(pins, outdoors ? [...named.map((item) => ({ x: X(item.x) / dot, y: Y(item.z) / dot - (item.built ? 0 : 5), w: wide(item), h: high(item) + 1 })), { x: X(hud.playerX) / dot, y: Y(hud.playerZ) / dot + 12, w: 86, h: 52 }] : []);
  // El nombre de una zona cede ante quien juega y ante quien tiene algo que decir.
  const faces = pins.filter((pin) => free.icons.has(pin.key) && (pin.key === "me" || pin.key === chosen || urgent.has(pin.key)));
  const signs = named.filter((item) => item.built || !faces.some((pin) => Math.abs(pin.x - X(item.x) / dot) < wide(item) / 2 + pin.r && Math.abs(pin.y - (Y(item.z) / dot - 5)) < pin.r + 8));
  const words = (text: string, y: number) => <text y={y} textAnchor="middle" fontSize={12 * dot} fontWeight="800" fill={INK} stroke="#fbf3e0" strokeWidth={4 * dot} strokeLinejoin="round" paintOrder="stroke">{text}</text>;

  return (
    <svg viewBox={view ? `${view.x - view.w / 2} ${view.y - view.h / 2} ${view.w} ${view.h}` : slide === null ? `-4 -4 ${W + 8} ${H + 8}` : `-4 ${slide - 4} ${W + 8} ${tall + 8}`} className={view ? "block h-full w-full" : "block h-auto w-full"} role="img" aria-label="Plano de la planta">
      <rect x="-3" y="-3" width={W + 6} height={H + 6} rx="8" fill="#fbf3e0" className="map-paper" />
      {outdoors && level && <Ground level={level} k={k} H={H} />}
      {outdoors && level?.plan && (() => { const top = level.plan.edges[0] !== "Mar", from = view || slide === null ? 0 : slide, to = view || slide === null ? H : slide + tall; return <AndesEdge y={top ? from : to} up={top} />; })()}
      {outdoors && view && level?.plan && level.plan.edges.map((name, i) => <text key={name} x={W / 2} y={i ? H + 5 + 16 * dot : -5 - 7 * dot} textAnchor="middle" fontSize={15 * dot} fontWeight="800" letterSpacing={1.5 * dot} fill="#fffaf0" stroke={name === "Mar" ? "#3f8fae" : "#6a6656"} strokeWidth={4 * dot} strokeLinejoin="round" paintOrder="stroke">{i ? "↓" : "↑"} {name}</text>)}
      {!outdoors && level?.rooms.filter((room) => !room.hall).map((room) => (
        <rect key={room.id} x={X(room.x0) + 0.8} y={Y(room.z0) + 0.8} width={(room.x1 - room.x0) * k - 1.6} height={(room.z1 - room.z0) * k - 1.6} rx="3"
          fill={room.rug} className="map-paper" fillOpacity={room === here ? 1 : 0.5} />
      ))}
      {/* El pasillo es uno solo: sus tramos se funden en una forma, con su línea de paso. */}
      {hall.length > 0 && <g className="map-paper">
        <g fill={hall[0].rug} opacity={hall.some((room) => room === here) ? 1 : 0.8}>
          {hall.map((a) => <rect key={a.id} x={X(a.x0) + 0.8} y={Y(a.z0) + 0.8} width={(a.x1 - a.x0) * k - 1.6} height={(a.z1 - a.z0) * k - 1.6} rx="2" />)}
          {links.map(([a, b]) => { const [x, y] = [Math.min(X(mid(a).x), X(mid(b).x)), Math.min(Y(mid(a).z), Y(mid(b).z))]; const flat = a.z0 === b.z0;
            return <rect key={`${a.id}-${b.id}`} x={flat ? x : X(a.x0) + 0.8} y={flat ? Y(a.z0) + 0.8 : y} width={(a.x1 - a.x0) * k - (flat ? 0 : 1.6)} height={(a.z1 - a.z0) * k - (flat ? 1.6 : 0)} />; })}
        </g>
        {links.map(([a, b]) => <line key={`${a.id}-${b.id}`} x1={X(mid(a).x)} y1={Y(mid(a).z)} x2={X(mid(b).x)} y2={Y(mid(b).z)} stroke="#fff6dc" strokeWidth="2.4" strokeDasharray="5 3.5" strokeLinecap="round" opacity="0.75" />)}
      </g>}
      {expanded && !outdoors && level?.obstacles.map((o, i) => (
        <rect key={i} x={X(o.x - o.w / 2)} y={Y(o.z - o.d / 2)} width={o.w * k} height={o.d * k} rx="1.2" fill="#fffaf0" opacity="0.6" />
      ))}
      {!outdoors && level?.waters?.map(({ points, width: wide }, i) => (
        <polyline key={i} points={points.map((p) => `${X(p.x).toFixed(1)},${Y(p.z).toFixed(1)}`).join(" ")} fill="none" stroke="#4b9cbd" strokeWidth={Math.max(1.3, wide * k)} strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {!outdoors && level?.walls.map((wall, i) => (
        <rect key={i} x={X(wall.x - wall.w / 2)} y={Y(wall.z - wall.d / 2)} width={Math.max(1.8, wall.w * k)} height={Math.max(1.8, wall.d * k)} rx="0.9" fill={INK} opacity="0.75" />
      ))}
      {expanded && level?.portals.filter((p) => p.shortcut).map((p) => (
        <rect key={p.id} x={X(p.x - p.w / 2)} y={Y(p.z - p.d / 2)} width={p.w * k} height={p.d * k} rx="1.5" fill="#4fb8a4" />
      ))}
      {expanded && !outdoors && level?.rooms.filter((room) => !room.hall || room.name !== "Pasillo" || room === sign).map((room) => (
        <text key={room.id} x={X((room.x0 + room.x1) / 2)} y={level.zoned ? Y((room.z0 + room.z1) / 2) + 4 * dot : Y(room.z1) - 9 * dot} textAnchor="middle" fontSize={Math.min(14 * dot, ((room.x1 - room.x0) * k * 1.7) / room.name.length)} fontWeight="700" fill={INK} stroke="#fbf3e0" strokeWidth={4.5 * dot} strokeLinejoin="round" paintOrder="stroke">{room.name}</text>
      ))}
      {level?.debris.map((d, i) => (
        <g key={i} transform={at(d.x, d.z)}>
          <title>Escombros</title>
          <path d="M-3 2.4 L-1.4 -1.6 L0.4 0.4 L1.8 -2.2 L3.2 2.4 Z" fill="#a87a4b" stroke={INK} strokeWidth="0.8" strokeLinejoin="round" />
        </g>
      ))}
      {/* Los extintores se ven siempre: su silueta de verdad y su letra. */}
      {!outdoors && level?.stations.map((st, i) => {
        const w = st.extinguisher.length > 2 ? 24 : st.extinguisher.length > 1 ? 20 : 16;
        return (
          <g key={i} transform={`translate(${inside(X(st.x), (w * size) / 2, W).toFixed(1)} ${inside(Y(st.z), 6.4 * size, H).toFixed(1)}) scale(${size})`}>
            <title>{`Extintor ${EXTINGUISHER_NAMES[st.extinguisher]}`}</title>
            <rect x={-w / 2} y="-6.4" width={w} height="12.8" rx="4" fill="#fffaf0" stroke={INK} strokeWidth="0.9" />
            <g transform={`translate(${-w / 2 + 5} 0) scale(0.92)`}><ExtinguisherMark type={st.extinguisher} /></g>
            <text textAnchor="middle" x={4.6} y="0.4" dominantBaseline="central" fontSize="7.4" fontWeight="800" letterSpacing="-0.4" fill="#1c150f">{st.extinguisher}</text>
          </g>
        );
      })}
      {!hud.tutorial && !hud.scenario && (
        <g transform={at(hud.stairs.x, hud.stairs.z)}>
          <title>{hud.cleared ? "Escalera abierta" : "Escalera cerrada"}</title>
          {hud.cleared && <circle r="8" fill="#f3b04a" opacity="0.4"><animate attributeName="r" values="6;10;6" dur="1.4s" repeatCount="indefinite" /></circle>}
          <rect x="-5.5" y="-5.5" width="11" height="11" rx="3" fill={hud.cleared ? "#f3b04a" : "#cbbfa8"} stroke={INK} strokeWidth="1.1" />
          <path d="M-3.2 3 H-1 V1 H1 V-1 H3.2" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {(hud.scenario && !hud.scenario.waveActive ? [] : hud.npcs).filter((n) => expanded || n.state !== "safe").map((npc, i) => (
        <g key={i} transform={at(npc.x, npc.z)}>
          <title>{npc.state === "panic" ? "Conejo asustado" : npc.state === "safe" ? "Conejo a salvo" : "Conejo en camino"}</title>
          <g fill={npc.state === "panic" ? "#fffdf6" : "#9ed3a2"} stroke={INK} strokeWidth="0.9">
            <ellipse cx="-1.5" cy="-3.6" rx="1.1" ry="2.6" />
            <ellipse cx="1.5" cy="-3.6" rx="1.1" ry="2.6" />
            <circle r="3" />
          </g>
        </g>
      ))}
      {hud.fires.map((fire, i) => (
        <g key={i} transform={at(fire.x, fire.z)}>
          <title>{`Fuego ${fire.fireType}`}</title>
          <circle r="6" fill="#ed6a36" opacity="0.28"><animate attributeName="r" values="5;8;5" dur="1.1s" repeatCount="indefinite" /></circle>
          <path d="M0.3 -5.2 C2.2 -2.6 3.7 -1.3 3.7 1 A3.7 3.7 0 0 1 -3.7 1 C-3.7 -1 -2 -2.3 -0.8 -4.2 C-0.3 -3 0.2 -2.4 0.8 -2.1 C1 -3.2 0.9 -4.4 0.3 -5.2 Z" fill="#ed6a36" stroke={INK} strokeWidth="0.9" strokeLinejoin="round" />
        </g>
      ))}
      {hud.waypoint && hud.waypoint.path.length > 0 && <polyline points={[{ x: hud.playerX, z: hud.playerZ }, ...hud.waypoint.path].map((p) => `${X(p.x).toFixed(1)},${Y(p.z).toFixed(1)}`).join(" ")} fill="none" stroke="#c94a21" strokeWidth={expanded ? 5 * dot : 2.4} strokeDasharray={expanded ? `${10 * dot} ${8 * dot}` : "4 3.4"} strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />}
      {!expanded && hud.picnics.filter((p) => !p.muted).map((p) => <g key={p.id} transform={at(p.x, p.z, 0.9)}><title>Pícnic servido</title><MapGlyph icon="picnic" color="#fff" /></g>)}
      {items.filter((item) => item.icon || item.folk).map((item) => (
        <g key={item.key} transform={`translate(${X(item.x).toFixed(1)} ${Y(item.z).toFixed(1)})`} opacity={item.picnic?.muted ? 0.45 : 1}>
          <title>{item.name}</title>
          {free.icons.has(item.key) && <>
            {item.key === chosen && <circle r={(icon + 6) * dot} fill="#fff" stroke="#c94a21" strokeWidth={3.5 * dot} />}
            <g transform={`scale(${((item.folk ? 2.1 : 1.85) * icon * dot / 16).toFixed(4)})`}>{item.who ? <g transform="scale(0.86)"><KeyFace who={item.who} /></g> : item.folk ? <FolkFace {...item.folk} /> : <MapGlyph icon={item.icon!} color={item.layer === "picnic" ? "#fff" : GROUP_COLOR[item.layer as keyof typeof GROUP_COLOR]} />}</g>
            {free.labels.has(item.key) && words(item.name, (icon + 13) * dot)}
          </>}
        </g>
      ))}
      {outdoors && signs.map((item) => item.built ? (() => { const { lines, size: px } = roof(item); return (
        <text key={item.key} textAnchor="middle" fontSize={px * dot} fontWeight="800" fill={INK} stroke="#fbf3e0" strokeWidth={3.4 * dot} strokeLinejoin="round" paintOrder="stroke">
          {lines.map((l, i) => <tspan key={i} x={X(item.x)} y={Y(item.z) + ((i - (lines.length - 1) / 2) * 1.02 + 0.34) * px * dot}>{l}</tspan>)}
        </text>); })() : (
        <text key={item.key} x={X(item.x)} y={Y(item.z)} textAnchor="middle" fontSize={15 * dot} fontWeight="800" fontStyle="italic" fill="#3f5c2a" stroke="#fbf3e0" strokeWidth={5 * dot} strokeLinejoin="round" paintOrder="stroke">{item.name}</text>
      ))}
      {[spot && { ...spot, key: "spot" }, hud.waypoint && { ...hud.waypoint, key: "way" }].map((flag) => flag && (
        <g key={flag.key} transform={`translate(${X(flag.x).toFixed(1)} ${Y(flag.z).toFixed(1)}) scale(${expanded ? 2.4 * dot : 1.4})`}><title>{flag.key === "way" ? "Tu señal" : "Punto elegido"}</title><path d="M0 0C-5-6-6-8.600-6-11a6 6 0 0 1 12 0C6-8.600 5-6 0 0Z" fill="#ed6a36" stroke={INK} strokeWidth="1" /><circle cy="-11" r="2.200" fill="#fff" /></g>
      ))}
      {hud.goal && <g transform={at(hud.goal.x, hud.goal.z, expanded ? 2.2 * dot : 1.3)}><title>Tu encargo</title><circle r="6" fill="none" stroke="#3f8f5a" strokeWidth="2.4"><animate attributeName="r" values="4;8;4" dur="1.4s" repeatCount="indefinite" /></circle><circle r="2.4" fill="#3f8f5a" /></g>}
      {!expanded && outdoors && hud.people.filter((p) => p.role !== "trade" && p.role !== "guide").map((p) => <g key={p.name} transform={at(p.x, p.z, 0.75)}><title>{p.name}</title><KeyFace who={p} /></g>)}
      {/* El abanico es lo que enseña la cámara; la punta, hacia dónde camina el cuerpo. */}
      <g transform={at(hud.playerX, hud.playerZ, view ? 2.7 * dot : undefined)}>
        <title>Tú</title>
        {outdoors && <path d="M0 0 L-11 -20 A23 23 0 0 1 11 -20 Z" transform={`rotate(${180 - hud.viewFacing * 180 / Math.PI})`} fill="#ed6a36" opacity="0.3" />}
        <path d="M0 -9.4 L4.300 -3.600 H-4.300 Z" transform={`rotate(${180 - hud.playerFacing * 180 / Math.PI})`} fill="#ed6a36" stroke="#fff" strokeWidth="1.1" strokeLinejoin="round" />
        <circle r="5.4" fill="#fff" />
        <circle r="3.9" fill={heroColor} stroke={INK} strokeWidth="1.3" />
        <circle cx="-1.2" cy="-0.2" r="0.65" fill={INK} /><circle cx="1.2" cy="-0.2" r="0.65" fill={INK} />
        {view && <text y="12.500" textAnchor="middle" fontSize="5.400" fontWeight="800" fill="#c94a21" stroke="#fffaf0" strokeWidth="1.900" strokeLinejoin="round" paintOrder="stroke">Estás aquí</text>}
      </g>
    </svg>
  );
}

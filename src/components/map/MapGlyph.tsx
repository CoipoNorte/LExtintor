import type { ReactNode } from "react";
import type { MapGroup, MapIconId } from "@/game/world/worldMap";

const INK = "#3a2c21";
export const GROUP_COLOR: Record<MapGroup, string> = { play: "#ffd27a", food: "#f3b7a0", place: "#e8dcc0" };
const line = { fill: "none", stroke: INK, strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Dibujos en un cuadro de −6 a 6. */
const GLYPH: Record<MapIconId, ReactNode> = {
  fire: <path d="M0 -5 C2.4 -2 4 -0.6 4 1.6 A4 4 0 0 1 -4 1.6 C-4 0 -2.4 -1.2 -1.4 -2.8 C-0.8 -1.6 0 -2.8 0 -5 Z" fill="#ed6a36" stroke={INK} strokeWidth="1" strokeLinejoin="round" />,
  grill: <g {...line}><path d="M-4.4 -1 H4.4 A4.4 3.6 0 0 1 -4.4 -1 Z" fill="#8d99a3" /><path d="M-2 2.4 L-3.2 5 M2 2.4 L3.2 5 M-2 -3 V-4.8 M0.8 -3 V-4.8" /></g>,
  bow: <g {...line}><circle r="4.6" fill="#fff6e4" /><circle r="2.2" fill="#d9483b" /></g>,
  fish: <g {...line}><path d="M-4.8 0 C-2.4 -3.4 1.4 -3.2 3 0 C1.4 3.2 -2.4 3.4 -4.8 0 Z M3 0 L5 -2.4 V2.4 Z" fill="#7fc0d8" /><circle cx="-2.4" cy="-0.6" r="0.5" fill={INK} /></g>,
  tower: <g {...line}><path d="M-3.4 -4.6 H3.4 L2.8 -0.8 H-2.8 Z" fill="#c9a070" /><path d="M-2.4 -0.8 L-3.4 5 M2.4 -0.8 L3.4 5 M-2.9 2 H2.9" /></g>,
  canoe: <g {...line}><path d="M-5 0 C-3.6 3 3.6 3 5 0 Z" fill="#c9854f" /><path d="M-2.6 -4 L2.6 3.6" /></g>,
  tent: <path d="M0 -4.4 L5 4 H1.6 L0 0.6 L-1.6 4 H-5 Z" fill="#7ba352" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />,
  snail: <g {...line}><path d="M-5 3.6 H4 C5.2 3.6 5 0.6 4 -1.6" /><circle cx="-0.4" cy="0" r="3.4" fill="#e6a35c" /><path d="M-0.4 0 A1.4 1.4 0 1 1 0.8 1.2" /></g>,
  bird: <g {...line}><path d="M-5 1 C-2 -4 2.6 -4 3.4 -0.6 L5.2 0 L3.4 0.8 C2.6 3.6 -2 3.8 -5 1 Z" fill="#8fc0e0" /><circle cx="1.8" cy="-0.8" r="0.5" fill={INK} /></g>,
  bee: <g {...line}><ellipse cx="0" cy="1" rx="4.2" ry="2.8" fill="#f7c64f" /><path d="M-1.2 -1.6 V3.6 M1.4 -1.6 V3.6 M-1 -2 C-3 -5 0 -6 0.4 -2 M0.8 -2 C1.4 -5.4 4 -4.4 2 -1.6" /></g>,
  picnic: <g {...line}><path d="M-4.6 -0.4 H4.6 L3.4 4.4 H-3.4 Z" fill="#d9a05a" /><path d="M-3.2 -0.4 C-3.2 -5.8 3.2 -5.8 3.2 -0.4 M-1.4 -0.4 V4.4 M1.4 -0.4 V4.4" /></g>,
  paddles: <g {...line}><circle cx="-1" cy="-1.4" r="3.2" fill="#e2643f" /><path d="M1 1 L4 4.4" strokeWidth="2.2" /><circle cx="3.6" cy="-3.6" r="1" fill="#fff6e4" /></g>,
  clouds: <path d="M-4.8 2.6 A2.4 2.4 0 0 1 -3 -1.4 A3.2 3.2 0 0 1 2.8 -1.8 A2.3 2.3 0 0 1 4 2.6 Z" fill="#fff" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />,
  carrot: <g {...line}><path d="M-2.6 -1.6 H2.6 L0 5.2 Z" fill="#ef8a33" /><path d="M0 -1.6 V-5 M-1 -1.8 L-2.6 -4.4 M1 -1.8 L2.6 -4.4" stroke="#5f8f3f" /></g>,
  grape: <g fill="#7a5ea8" stroke={INK} strokeWidth="0.8">{[[-2.2, -1.4], [0, -1.4], [2.2, -1.4], [-1.1, 0.9], [1.1, 0.9], [0, 3.2]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.5" />)}<path d="M0 -2.8 V-5" /></g>,
  fruit: <g {...line}><path d="M0 -2 C-5.4 -4.4 -5.2 4.6 0 4.4 C5.2 4.6 5.4 -4.4 0 -2 Z" fill="#d9483b" /><path d="M0 -2 V-4.8" /></g>,
  food: <g {...line}><path d="M-4.6 -0.4 C-4.6 -4.6 4.6 -4.6 4.6 -0.4 Z" fill="#e0b070" /><path d="M-4.8 1 H4.8" stroke="#6f9c4e" /><path d="M-4.6 2.6 H4.6 V4 H-4.6 Z" fill="#e0b070" /></g>,
  well: <g {...line}><path d="M-3.6 0.6 H3.6 V4.4 H-3.6 Z" fill="#a9b3b6" /><path d="M-3.2 0.6 V-2.4 M3.2 0.6 V-2.4 M-4.8 -2.2 L0 -5 L4.8 -2.2" /></g>,
  stall: <g {...line}><path d="M-4.8 -4 H4.8 V-1 H-4.8 Z" fill="#e2643f" /><path d="M-4 -1 V4.4 M4 -1 V4.4 M-4 1.8 H4" /></g>,
  ants: <g fill={INK}><circle cx="-3" cy="0.6" r="1.6" /><circle cx="0" cy="0" r="1.2" /><circle cx="3" cy="0.6" r="2" /><path d="M-1 1 L-2.4 4 M0.4 1 V4 M1.4 1 L3 4" stroke={INK} strokeWidth="1" /></g>,
  house: <g {...line}><path d="M-5 -0.4 L0 -5 L5 -0.4" /><path d="M-3.6 -0.8 V4.4 H3.6 V-0.8 L0 -4 Z" fill="#c9854f" /></g>,
  exit: <g {...line}><path d="M-3.4 -4.6 H1.6 V4.6 H-3.4 Z" fill="#8fbf7f" /><path d="M0 0 H5 M3.2 -1.8 L5 0 L3.2 1.8" /></g>,
  bridge: <g {...line}><path d="M-5 2.4 C-2 -2.6 2 -2.6 5 2.4" strokeWidth="2.4" /><path d="M-2.4 0 V4 M2.4 0 V4" /></g>,
  water: <g {...line}><path d="M-5 -2.6 H2.4 L5 -1.6 V0 H0.6 L-0.2 3.6 H-2.4 L-2 0 H-5 Z" fill="#5fb7dd" /><path d="M-3.2 -2.6 V-4.4 H0 V-2.6" /></g>,
};

export function MapGlyph({ icon, color }: { icon: MapIconId; color: string }) {
  return <><circle r="8" fill={color} stroke={INK} strokeWidth="1.1" />{GLYPH[icon]}</>;
}
export const ROLE_COLOR = { mission: "#e8a21c", active: "#3f8f5a", mate: "#3b7fb5", guide: "#d2442f", trade: "#8a55b0" } as const;
/** Personaje importante: su cara en un disco del color de su papel, con su seña. */
export function KeyFace({ who }: { who: { fur: string; mark: string; species: string; role: keyof typeof ROLE_COLOR } }) {
  const color = ROLE_COLOR[who.role];
  return (
    <g>
      <circle r="8.6" fill="#fffaf0" stroke={color} strokeWidth="2.2" />
      <g transform="translate(0 1.6) scale(0.92)"><FolkFace {...who} /></g>
      <circle cx="6.6" cy="-6.6" r="4" fill={color} stroke="#fffaf0" strokeWidth="1" />
      {who.role === "mission" ? <path d="M6.6 -9 V-6.4 M6.6 -4.7 V-4.6" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
        : who.role === "active" ? <path d="M4.9 -6.6 L6.2 -5.2 L8.4 -8" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          : who.role === "mate" ? <path d="M6.6 -4.6 C3.4 -6.8 5 -9.400 6.600 -7.800 C8.200 -9.400 9.800 -6.800 6.600 -4.600 Z" fill="#fff" />
            : who.role === "guide" ? <path d="M6.6 -8.800 V-4.400 M4.400 -6.600 H8.800" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" />
              : <circle cx="6.600" cy="-6.600" r="1.500" fill="#fff" />}
    </g>
  );
}
/** Cara de un vecino, con su pelaje y las orejas de su especie. */
export function FolkFace({ fur, mark, species }: { fur: string; mark: string; species: string }) {
  const tall = species === "rabbit" || species === "vizcacha" || species === "mara";
  const pointed = species === "fox" || species === "cat" || species === "dog";
  const bare = species === "owl" || species === "otaria" || species === "austral";
  const wide = species === "koala" || species === "chinchilla" || species === "mouse";
  return (
    <g stroke={INK} strokeWidth="1.1" strokeLinejoin="round">
      {tall ? [-2, 2].map((x) => <ellipse key={x} cx={x} cy="-6" rx="1.5" ry="3.8" fill={fur} />)
        : pointed ? <path d="M-4.6 -2 L-4 -7.4 L-0.6 -4 M4.6 -2 L4 -7.4 L0.6 -4" fill={mark} />
          : bare ? null : [-3.6, 3.6].map((x) => <circle key={x} cx={x} cy="-3.8" r={wide ? 2.8 : 1.9} fill={wide ? fur : mark} />)}
      <circle r="4.8" fill={fur} />
      <circle cx="-1.6" cy="-0.2" r="0.6" fill={INK} stroke="none" /><circle cx="1.6" cy="-0.2" r="0.6" fill={INK} stroke="none" />
      <path d="M-0.8 1.5 H0.8 L0 2.4 Z" fill={INK} stroke="none" />
    </g>
  );
}

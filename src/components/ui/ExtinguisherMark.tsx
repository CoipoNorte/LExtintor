import { EXTINGUISHER_VISUALS, type ExtinguisherType } from "@/game/rules/extinguishers";

const INK = "#2c2118";

/** El mismo extintor de la sala, en miniatura: cuerpo, banda y boquilla. Mide 9 × 12 y va centrado. */
export default function ExtinguisherMark({ type }: { type: ExtinguisherType }) {
  const { body, band } = EXTINGUISHER_VISUALS[type];
  const w = type === "BC" ? 4.4 : type === "D" || type === "K" ? 6 : 5.2;
  const side = w / 2 - 0.6;
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${side - 1.2} -4.1 H${side + 1.6} V${type === "D" ? 3.6 : 0.4}`} fill="none" stroke={INK} strokeWidth="0.9" />
      {type === "BC" && <path d={`M${side + 1.2} 0 h0.8 l1 3.8 h-2.8z`} fill="#1b1b1d" stroke={INK} strokeWidth="0.5" />}
      {type === "B" && <path d={`M${side + 1.1} 0 h1 l0.5 2 h-2z`} fill="#4a4a4e" stroke={INK} strokeWidth="0.4" />}
      {type === "D" && <path d={`M${side + 1.2} 3.4 h0.8 l0.7 1.6 h-2.2z`} fill="#3b3832" stroke={INK} strokeWidth="0.4" />}
      <path d={`M${-w / 2} 5.4 V-1.2 Q${-w / 2} -3.2 0 -3.2 Q${w / 2} -3.2 ${w / 2} -1.2 V5.4z`} fill={body} stroke={INK} strokeWidth="0.9" />
      <rect x={-w / 2 + 0.4} y="-0.8" width={w - 0.8} height="2.6" fill={band} />
      <path d="M0 -3.2 V-4.3 M-2.4 -5.4 L1 -4.4" fill="none" stroke={INK} strokeWidth="1.1" />
    </g>
  );
}

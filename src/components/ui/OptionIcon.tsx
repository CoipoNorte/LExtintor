import type { ReactNode } from "react";
import { OPTION_NAMES, type OptionKind } from "@/game/dialogue/optionKinds";

/** Un dibujo por tipo de respuesta, sobre un cuadro de 24. */
const PATHS: Record<OptionKind, ReactNode> = {
  join: <><circle cx="8" cy="8" r="3" /><circle cx="17" cy="9" r="2.400" /><path d="M2.500 20c0-7 11-7 11 0M15 14.500c4-1 6.500 1.500 6.500 5.500" /></>,
  bye: <path d="M7 12V6.500a1.500 1.500 0 0 1 3 0V11 4.500a1.500 1.500 0 0 1 3 0V11 5.500a1.500 1.500 0 0 1 3 0V13l1.500-2a1.500 1.500 0 0 1 2.500 1.700L17 18.500C15 22 8 22 7 16Z" />,
  chat: <path d="M4 5h16v11h-9l-5 4v-4H4ZM8 9h8M8 12h5" />,
  help: <path d="M9 18h6M10 21h4M8.500 15C3.500 11 6 3 12 3s8.500 8 3.500 12Z" />,
  shop: <path d="M4 9h13l-3-4M20 15H7l3 4" />,
  buy: <path d="M5 8h14l1 13H4ZM8.500 10V7a3.500 3.500 0 0 1 7 0v3" />,
  play: <path d="M7 8h10a5 5 0 0 1 4.500 7c-1 3-3.500 2.500-5 0h-9c-1.500 2.500-4 3-5 0A5 5 0 0 1 7 8ZM7 10v3.500M5.300 11.700h3.500M16 11.700h.1M18.500 11.700h.1" />,
  task: <path d="M6 4h12v17H6ZM9 2.500h6v3H9ZM9 11l1.500 1.500L14 9M9 17h6" />,
  train: <path d="M4 20V14M10 20V10M16 20V5M12.500 8 16 4.500 19.500 8" />,
  fire: <path d="M12.500 3c.8 4-4.500 5.500-4.500 10a4.500 4.500 0 0 0 9 0c0-1.500-.7-3-1.600-4-.2 1.200-.9 2-1.700 2.200C14.500 8 14 5 12.500 3ZM6 21h12" />,
  gear: <path d="M8 9h7v12H8ZM9.500 9V5.500h4V9M13.500 6.500H18l2 3M9.500 5.500 6 7" />,
  use: <path d="M9 11V5a1.500 1.500 0 0 1 3 0v6l5 1.500c1.500.5 2 1.500 1.700 3L18 21H10l-4.500-6c1-1.500 2.500-1 3.500 0ZM5 5l-2-1M6 2.500V1M16 5l2-1" />,
  enter: <path d="M12 3h7v18h-7M3 12h11M10 8l4 4-4 4" />,
  rest: <path d="M19 14.500A8 8 0 1 1 10 4a6.500 6.500 0 0 0 9 10.500ZM15 4h5l-5 5h5" />,
  ok: <path d="m4.500 12.500 5 5L20 7" />,
  back: <path d="M9 6 4 11l5 5M4 11h10a5 5 0 0 1 0 9h-2" />,
  close: <path d="M6.500 6.500l11 11M17.500 6.500l-11 11" />,
};
export default function OptionIcon({ kind }: { kind: OptionKind }) {
  return <i className="talk-icon" title={OPTION_NAMES[kind]} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round">{PATHS[kind]}</svg></i>;
}

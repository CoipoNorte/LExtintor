import { useCallback, useEffect, useMemo, useRef } from "react";
import { MomoMark } from "./Icons";

const INTRO_MS = 6400;

function MomoPicture({ src, className }: { src?: string; className?: string }) {
  if (src) {
    return <img src={src} alt="" className={className} draggable={false} />;
  }
  return (
    <div className={className}>
      <MomoMark className="h-full w-full" />
    </div>
  );
}

const TOWER_ROWS = 15;
const TOWER_COLS = 5;
/** Ventanas ardiendo: [fila desde arriba, columna]. */
const BURNING_WINDOWS = new Set([
  "0-1", "1-4", "3-2", "4-0", "6-3",
  "7-1", "9-4", "10-2", "12-0", "13-3",
]);
const SMOKE_WINDOWS = new Set(["0-1", "3-2", "7-1", "10-2", "12-0"]);

function IntroTower() {
  const cells: Array<{ row: number; col: number; burning: boolean; lit: boolean; smoke: boolean; key: string }> = [];
  for (let row = 0; row < TOWER_ROWS; row++) {
    for (let col = 0; col < TOWER_COLS; col++) {
      const key = `${row}-${col}`;
      const burning = BURNING_WINDOWS.has(key);
      const lit = !burning && (row * 7 + col * 11) % 5 === 0;
      cells.push({ row, col, burning, lit, smoke: SMOKE_WINDOWS.has(key), key });
    }
  }
  return (
    <div className="cine-tower">
      <div className="cine-roof-cap" aria-hidden="true">
        <span className="cine-roof-tank" />
        <span className="cine-roof-fire" />
        <span className="cine-roof-smoke">
          {Array.from({ length: 5 }, (_, i) => <i key={i} />)}
        </span>
      </div>
      <div className="cine-tower-sign">EDIFICIO X</div>
      <div className="cine-windows" aria-hidden="true">
        {cells.map((cell) => (
          <span
            key={cell.key}
            className={`cine-win${cell.burning ? " burning" : cell.lit ? " lit" : ""}`}
          >
            {cell.smoke && (
              <span className="cine-win-smoke">
                <i />
                <i />
                <i />
              </span>
            )}
          </span>
        ))}
      </div>
      <div className="cine-entrance">
        <span className="cine-entrance-sign">ENTRADA</span>
        <div className="cine-mouse-door">
          <span className="cine-door-arch" />
          <span className="cine-door-glow" />
        </div>
      </div>
    </div>
  );
}

/** Cinemática de apertura: torre gris en llamas y Momo entrando por la puerta de ratón. */
export function IntroCinematic({
  portraitSrc,
  onDone,
}: {
  portraitSrc?: string;
  onDone: () => void;
}) {
  const doneRef = useRef(false);
  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  }, [onDone]);

  useEffect(() => {
    const timer = window.setTimeout(finish, INTRO_MS);
    return () => window.clearTimeout(timer);
  }, [finish]);

  return (
    <div className="cine cine-intro" role="dialog" aria-label="Introducción">
      <div className="cine-sky" aria-hidden="true" />
      <div className="cine-stars" aria-hidden="true" />
      <div className="cine-moon" aria-hidden="true" />
      <div className="cine-world" aria-hidden="true">
        <div className="cine-ground">
          <div className="cine-sidewalk" />
          <div className="cine-road" />
        </div>
        <IntroTower />
        <div className="cine-momo-run">
          <MomoPicture src={portraitSrc} className="cine-momo-img" />
        </div>
      </div>
      <div className="cine-intro-head">
        <span className="cine-chip"><i /> EDIFICIO X · 99 PISOS</span>
      </div>
      <div className="cine-intro-caption">Hay fuego arriba. Momo entra a apagarlo.</div>
      <div className="cine-flash" aria-hidden="true" />
      <button type="button" className="cine-skip" onClick={finish}>
        Saltar ›
      </button>
    </div>
  );
}

const CONFETTI_COLORS = ["#f3b04a", "#ed6a36", "#96a78e", "#f5ecda", "#e86f8a", "#ffd45e"];
const CONFETTI = Array.from({ length: 26 }, (_, i) => ({
  left: `${4 + ((i * 37) % 92)}%`,
  delay: `${1.5 + ((i * 13) % 20) / 10}s`,
  duration: `${2.4 + (i % 5) * 0.35}s`,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  round: i % 3 === 0,
}));

const NOTES = [
  { left: "22%", bottom: "42%", delay: "2.1s", char: "♪" },
  { left: "66%", bottom: "46%", delay: "2.5s", char: "♫" },
  { left: "34%", bottom: "52%", delay: "2.9s", char: "♥" },
  { left: "72%", bottom: "38%", delay: "3.3s", char: "♪" },
];

function Cheese({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 190" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cineCheeseTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe07a" />
          <stop offset="1" stopColor="#f7b83f" />
        </linearGradient>
        <linearGradient id="cineCheeseSide" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e8a02c" />
          <stop offset="1" stopColor="#c87c18" />
        </linearGradient>
      </defs>
      <path d="M28 118 L190 48 L214 94 L52 162 Z" fill="url(#cineCheeseTop)" stroke="#7d4c13" strokeWidth="7" strokeLinejoin="round" />
      <path d="M52 162 L214 94 L214 126 L52 188 Z" fill="url(#cineCheeseSide)" stroke="#7d4c13" strokeWidth="7" strokeLinejoin="round" />
      <path d="M28 118 L52 162 L52 188 L28 140 Z" fill="#b9711a" stroke="#7d4c13" strokeWidth="7" strokeLinejoin="round" />
      <ellipse cx="112" cy="106" rx="18" ry="12" fill="#d08a1f" transform="rotate(-23 112 106)" />
      <ellipse cx="164" cy="82" rx="11" ry="8" fill="#d08a1f" transform="rotate(-23 164 82)" />
      <ellipse cx="72" cy="136" rx="9" ry="7" fill="#d08a1f" transform="rotate(-23 72 136)" />
      <ellipse cx="128" cy="144" rx="17" ry="10" fill="#b9711a" transform="rotate(-23 128 144)" />
      <ellipse cx="178" cy="118" rx="10" ry="7" fill="#b9711a" transform="rotate(-23 178 118)" />
      <ellipse cx="90" cy="170" rx="8" ry="5" fill="#a86414" transform="rotate(-23 90 170)" />
      <ellipse cx="198" cy="102" rx="6" ry="5" fill="#8f5510" transform="rotate(-23 198 102)" />
      <path d="M84 95 L146 68" stroke="#fff3b8" strokeWidth="5" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

/** Final en la azotea: Momo encuentra el queso gigante y baila feliz. */
export function RoofFinale({
  portraitSrc,
  onRestart,
  onMenu,
}: {
  portraitSrc?: string;
  onRestart: () => void;
  onMenu: () => void;
}) {
  const confetti = useMemo(() => CONFETTI, []);
  return (
    <div className="cine cine-roof" role="dialog" aria-label="Final en la azotea">
      <div className="cine-roof-sky" aria-hidden="true" />
      <div className="cine-roof-stars" aria-hidden="true" />
      <div className="cine-skyline" aria-hidden="true">
        {[8, 16, 27, 38, 56, 68, 78, 88].map((left, i) => (
          <span key={i} style={{ left: `${left}%`, height: `${12 + ((i * 7) % 17)}%` }} />
        ))}
      </div>
      <div className="cine-roof-lights" aria-hidden="true" />
      <div className="cine-roof-wall" aria-hidden="true" />
      <div className="cine-roof-floor" aria-hidden="true" />
      <div className="cine-confetti" aria-hidden="true">
        {confetti.map((piece, i) => (
          <i
            key={i}
            style={{
              left: piece.left,
              background: piece.color,
              borderRadius: piece.round ? "999px" : "2px",
              animationDelay: piece.delay,
              animationDuration: piece.duration,
            }}
          />
        ))}
      </div>
      <div className="cine-roof-title">
        <p className="cine-roof-eyebrow">PISO 99 · AZOTEA</p>
        <h2>¡EL QUESO GIGANTE!</h2>
        <p>Momo llegó a la cima del Edificio X. ¡Misión cumplida!</p>
      </div>
      <div className="cine-cheese-wrap" aria-hidden="true">
        <span className="cine-cheese-glow" />
        <Cheese className="cine-cheese" />
      </div>
      <div className="cine-roof-momo">
        <div className="cine-roof-momo-move">
          <MomoPicture src={portraitSrc} className="cine-roof-momo-img" />
        </div>
        <span className="cine-roof-shadow" aria-hidden="true" />
        {NOTES.map((note, i) => (
          <span
            key={i}
            className="cine-note"
            style={{ left: note.left, bottom: note.bottom, animationDelay: note.delay }}
          >
            {note.char}
          </span>
        ))}
      </div>
      <div className="cine-roof-actions">
        <button type="button" className="cine-btn cine-btn--primary" onClick={onRestart}>
          Jugar otro turno
        </button>
        <button type="button" className="cine-btn" onClick={onMenu}>
          Menú principal
        </button>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useRef } from "react";
import { MomoMark } from "./Icons";

const INTRO_MS = 5600;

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

const TOWER_ROWS = 10;
const TOWER_COLS = 3;
/** Focos: [fila desde arriba, columna]. */
const BURNING_WINDOWS = new Set(["1-1", "3-0", "4-2", "6-1", "8-0", "8-2"]);

const STARS = [
  { left: "12%", top: "14%", size: 7 },
  { left: "26%", top: "26%", size: 4 },
  { left: "78%", top: "22%", size: 6 },
  { left: "88%", top: "40%", size: 4 },
  { left: "8%", top: "44%", size: 5 },
];

function IntroTower() {
  const windows = [];
  for (let row = 0; row < TOWER_ROWS; row++) {
    for (let col = 0; col < TOWER_COLS; col++) {
      const key = `${row}-${col}`;
      const burning = BURNING_WINDOWS.has(key);
      const lit = !burning && (row + col) % 4 === 0;
      windows.push(
        <span
          key={key}
          className={`cine-win${burning ? " burning" : lit ? " lit" : ""}`}
        >
          {burning && (
            <>
              <i className="cine-flame" />
              <i className="cine-wisp" />
            </>
          )}
        </span>,
      );
    }
  }
  return (
    <div className="cine-tower">
      <div className="cine-chimney">
        <i className="cine-puff" />
        <i className="cine-puff" />
        <i className="cine-puff" />
      </div>
      <div className="cine-windows" aria-hidden="true">{windows}</div>
      <div className="cine-door" aria-hidden="true">
        <span className="cine-door-tag">ENTRADA</span>
        <span className="cine-door-hole" />
      </div>
    </div>
  );
}

/** Intro simple: torre gris con focos y Momo entrando por la puerta de ratón. */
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
      <div className="cine-sky" aria-hidden="true">
        <span className="cine-moon" />
        {STARS.map((star, i) => (
          <span
            key={i}
            className="cine-star"
            style={{ left: star.left, top: star.top, width: star.size, height: star.size }}
          />
        ))}
      </div>
      <div className="cine-world" aria-hidden="true">
        <div className="cine-ground" />
        <IntroTower />
        <div className="cine-momo">
          <MomoPicture src={portraitSrc} className="cine-momo-img" />
        </div>
      </div>
      <span className="cine-chip">EDIFICIO X</span>
      <p className="cine-caption">Momo va a apagar el fuego</p>
      <div className="cine-flash" aria-hidden="true" />
      <button type="button" className="cine-skip" onClick={finish}>
        Saltar ›
      </button>
    </div>
  );
}

function Cheese({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 190" className={className} aria-hidden="true">
      <path
        d="M24 122 L186 52 L214 96 L52 166 Z"
        fill="#ffd35a"
        stroke="#241b14"
        strokeWidth="9"
        strokeLinejoin="round"
      />
      <path
        d="M52 166 L214 96 L214 132 L52 190 Z"
        fill="#eba331"
        stroke="#241b14"
        strokeWidth="9"
        strokeLinejoin="round"
      />
      <path
        d="M24 122 L52 166 L52 190 L24 144 Z"
        fill="#cf8422"
        stroke="#241b14"
        strokeWidth="9"
        strokeLinejoin="round"
      />
      <ellipse cx="112" cy="106" rx="19" ry="13" fill="#eba331" transform="rotate(-23 112 106)" />
      <ellipse cx="164" cy="82" rx="11" ry="8" fill="#eba331" transform="rotate(-23 164 82)" />
      <ellipse cx="64" cy="140" rx="10" ry="7" fill="#cf8422" transform="rotate(-23 64 140)" />
      <ellipse cx="144" cy="144" rx="17" ry="10" fill="#cf8422" transform="rotate(-23 144 144)" />
    </svg>
  );
}

const SPARKLES = [
  { left: "24%", top: "42%", delay: "1.8s" },
  { left: "72%", top: "38%", delay: "2.3s" },
  { left: "64%", top: "58%", delay: "2.8s" },
  { left: "33%", top: "62%", delay: "3.1s" },
];

/** Final simple: Momo encuentra el queso gigante en la azotea y baila. */
export function RoofFinale({
  portraitSrc,
  onRestart,
  onMenu,
}: {
  portraitSrc?: string;
  onRestart: () => void;
  onMenu: () => void;
}) {
  return (
    <div className="cine cine-roof" role="dialog" aria-label="Final en la azotea">
      <div className="cine-roof-sky" aria-hidden="true">
        <span className="cine-roof-sun" />
      </div>
      <div className="cine-roof-wall" aria-hidden="true" />
      <div className="cine-roof-floor" aria-hidden="true" />
      <div className="cine-sparkles" aria-hidden="true">
        {SPARKLES.map((sparkle, i) => (
          <span key={i} style={{ left: sparkle.left, top: sparkle.top, animationDelay: sparkle.delay }}>
            ✦
          </span>
        ))}
      </div>
      <div className="cine-cheese-wrap" aria-hidden="true">
        <Cheese className="cine-cheese" />
      </div>
      <div className="cine-roof-momo" aria-hidden="true">
        <div className="cine-roof-momo-move">
          <MomoPicture src={portraitSrc} className="cine-roof-momo-img" />
        </div>
        <span className="cine-roof-shadow" />
        <i className="cine-heart cine-heart--a">♥</i>
        <i className="cine-heart cine-heart--b">♥</i>
        <i className="cine-heart cine-heart--c">♥</i>
      </div>
      <div className="cine-roof-title">
        <p>PISO 99 · AZOTEA</p>
        <h2>¡QUESO GIGANTE!</h2>
        <span>Momo llegó a la cima y encontró su premio.</span>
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

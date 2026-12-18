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

const TOWER_ROWS = 13;
const TOWER_COLS = 3;

/** Humo que sale desde atrás del edificio. */
function Smoke() {
  const puffs = [
    "roof-a", "roof-b", "roof-c", "roof-d",
    "left-1", "left-2", "left-3", "left-4", "left-5",
    "right-1", "right-2", "right-3", "right-4", "right-5",
  ];
  return (
    <div className="cine-smoke" aria-hidden="true">
      {puffs.map((name) => (
        <i key={name} className={`cine-smoke-puff cine-sp--${name}`} />
      ))}
    </div>
  );
}

function IntroTower() {
  const windows = [];
  for (let row = 0; row < TOWER_ROWS; row++) {
    for (let col = 0; col < TOWER_COLS; col++) {
      const alt = (row * TOWER_COLS + col) % 4 === 0;
      windows.push(<span key={`${row}-${col}`} className={`cine-win${alt ? " alt" : ""}`} />);
    }
  }
  return (
    <div className="cine-tower">
      <div className="cine-roofgear" aria-hidden="true">
        <span className="cine-tank" />
        <span className="cine-antenna" />
      </div>
      <div className="cine-windows" aria-hidden="true">{windows}</div>
      <div className="cine-door" aria-hidden="true">
        <span className="cine-door-tag">ENTRADA</span>
        <span className="cine-door-awning" />
        <span className="cine-door-hole" />
      </div>
    </div>
  );
}

/** Intro: torre de oficinas gris, humo detrás y Momo entrando por la puerta de abajo. */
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
        <span className="cine-sun" />
        <span className="cine-cloud cine-cloud--a" />
        <span className="cine-cloud cine-cloud--b" />
        <span className="cine-cloud cine-cloud--c" />
      </div>
      <div className="cine-world" aria-hidden="true">
        <Smoke />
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
        fill="#f8c65e"
        stroke="#241b14"
        strokeWidth="9"
        strokeLinejoin="round"
      />
      <path
        d="M52 166 L214 96 L214 132 L52 190 Z"
        fill="#e8a13a"
        stroke="#241b14"
        strokeWidth="9"
        strokeLinejoin="round"
      />
      <path
        d="M24 122 L52 166 L52 190 L24 144 Z"
        fill="#cc7f24"
        stroke="#241b14"
        strokeWidth="9"
        strokeLinejoin="round"
      />
      <path
        d="M70 112 L132 84"
        fill="none"
        stroke="#ffe3a1"
        strokeWidth="10"
        strokeLinecap="round"
        opacity=".8"
      />
      <ellipse cx="112" cy="106" rx="19" ry="13" fill="#e8a13a" transform="rotate(-23 112 106)" />
      <ellipse cx="164" cy="82" rx="11" ry="8" fill="#e8a13a" transform="rotate(-23 164 82)" />
      <ellipse cx="64" cy="140" rx="10" ry="7" fill="#cc7f24" transform="rotate(-23 64 140)" />
      <ellipse cx="144" cy="144" rx="17" ry="10" fill="#cc7f24" transform="rotate(-23 144 144)" />
    </svg>
  );
}

const SPARKLES = [
  { left: "22%", top: "40%", delay: "1.8s" },
  { left: "76%", top: "36%", delay: "2.3s" },
  { left: "66%", top: "56%", delay: "2.8s" },
  { left: "31%", top: "60%", delay: "3.1s" },
];

/** Final: Momo encuentra el queso gigante en la azotea y baila. */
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
        <span className="cine-sun cine-sun--roof" />
        <span className="cine-cloud cine-cloud--a" />
        <span className="cine-cloud cine-cloud--d" />
        <span className="cine-cloud cine-cloud--e" />
        <div className="cine-skyline">
          <span className="cine-bldg cine-bldg--1" />
          <span className="cine-bldg cine-bldg--2" />
          <span className="cine-bldg cine-bldg--3" />
          <span className="cine-bldg cine-bldg--4" />
          <span className="cine-bldg cine-bldg--5" />
          <span className="cine-bldg cine-bldg--6" />
        </div>
      </div>
      <div className="cine-roof-wall" aria-hidden="true" />
      <div className="cine-roof-floor" aria-hidden="true" />
      <span className="cine-bush cine-bush--l" aria-hidden="true" />
      <span className="cine-bush cine-bush--r" aria-hidden="true" />
      <span className="cine-vent" aria-hidden="true" />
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
        <div className="cine-roof-card">
          <p>PISO 99 · AZOTEA</p>
          <h2>¡QUESO <span>GIGANTE!</span></h2>
          <b className="cine-roof-sub">Momo llegó a la cima y encontró su premio.</b>
        </div>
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

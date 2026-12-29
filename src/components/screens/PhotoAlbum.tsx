import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { BIRD_KINDS } from "@/game/dialogue/fieldLines";
import { loadField } from "@/game/save/fieldSave";
import { autoCopy, dropPolaroid, keepPolaroid, loadAuto, loadPolaroids, photoDate, saveAuto, type Polaroid } from "@/game/rules/polaroids";
import { cn } from "@/utils/cn";
import { ArrowRightIcon, CameraIcon, CloseIcon } from "../ui/Icons";
import { useEscape } from "../ui/Menu";
import { PhoneButton, usePicture } from "../hud/Polaroid";

const TILT = [-2.4, 1.6, 1.2, -1.8, 2.2, -1.1];

function Print({ photo, tilt, onOpen }: { photo: Polaroid; tilt: number; onOpen: () => void }) {
  const url = usePicture(photo);
  return (
    <button type="button" className="polaroid is-stuck" style={{ rotate: `${tilt}deg` }} onClick={onOpen} aria-label={`Ver la foto: ${photo.caption}`}>
      <img src={url} alt="" draggable={false} />
      <span>{photo.caption}</span>
    </button>
  );
}
/** Hueco del álbum de aves: con su nombre, y vacío hasta tener la foto. */
function Slot({ index, photo, seen, onOpen }: { index: number; photo?: Polaroid; seen: boolean; onOpen: (photo: Polaroid) => void }) {
  const { name, latin, cm } = BIRD_KINDS[index];
  return (
    <div className="album-slot">
      {photo ? <Print photo={photo} tilt={TILT[index % 6] * 0.6} onOpen={() => onOpen(photo)} /> : <div className="album-gap"><b>{seen ? "Vista" : "?"}</b><span>{name}</span></div>}
      <small><i>{latin}</i>, {cm} cm</small>
    </div>
  );
}

/** La foto fuera del álbum: se escribe en el marco, se manda al celular o se quita. */
function Loose({ photo, onChange, onDrop, onClose }: { photo: Polaroid; onChange: (photo: Polaroid) => void; onDrop: () => void; onClose: () => void }) {
  const [sure, setSure] = useState(false);
  const url = usePicture(photo);
  useEscape(true, onClose);
  return (
    <div className="album-loose" role="dialog" aria-modal="true" aria-label={photo.caption} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <figure className="polaroid">
        <img src={url} alt={photo.caption} draggable={false} />
        <input value={photo.caption} maxLength={32} aria-label="Escribir en la foto" onChange={(event) => onChange({ ...photo, caption: event.target.value })} onKeyDown={(event) => { event.stopPropagation(); if (event.key === "Enter") event.currentTarget.blur(); }} />
        <figcaption>{[photo.place, photoDate(photo.at)].filter(Boolean).join(" · ")}</figcaption>
      </figure>
      <div className="snap-after">
        <PhoneButton photo={photo} className="is-main" />
        <button type="button" className="snap-pill" onClick={onClose}>Volver al álbum</button>
        <button type="button" className={cn("snap-pill", sure && "is-danger")} onClick={() => (sure ? onDrop() : setSure(true))}>{sure ? "Sí, tirarla" : "Quitar la foto"}</button>
      </div>
    </div>
  );
}

/** Álbum de tapas duras con las Polaroid pegadas. Se pasa la hoja con el dedo, las flechas o el mando. */
export default function PhotoAlbum({ onClose, onCamera }: { onClose: () => void; onCamera?: () => void }) {
  const [photos, setPhotos] = useState<Polaroid[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  const [turn, setTurn] = useState<{ way: 1 | -1; key: number } | null>(null);
  const [auto, setAuto] = useState(loadAuto);
  const [wide, setWide] = useState(() => window.innerWidth > window.innerHeight);
  const [low, setLow] = useState(() => window.innerHeight <= 480);
  // Hoja ancha: dos por dos; en el teléfono de pie caben tres filas y tumbado, una.
  const rows = low ? 1 : wide ? 2 : 3;
  const PER_PAGE = rows * 2;
  const seen = useMemo(() => loadField().birds, []);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  useEscape(!open, onClose);
  useEffect(() => { loadPolaroids().then(setPhotos, () => { setPhotos([]); setFailed(true); }); }, []);
  useEffect(() => { const size = () => { setWide(window.innerWidth > window.innerHeight); setLow(window.innerHeight <= 480); }; window.addEventListener("resize", size); return () => window.removeEventListener("resize", size); }, []);

  const free = (photos ?? []).filter((p) => p.species === undefined).reverse();
  const birds = new Map((photos ?? []).filter((p) => p.species !== undefined).map((p) => [p.species!, p]));
  const look = (photo: Polaroid) => setOpen(photo.id);
  const pages: Array<{ title: string; body: ReactNode }> = [];
  for (let i = 0; i < Math.max(1, Math.ceil(free.length / PER_PAGE)); i++) pages.push({
    title: i ? "" : "Mis fotos",
    body: free.length
      ? <div className="album-grid">{free.slice(i * PER_PAGE, (i + 1) * PER_PAGE).map((photo, n) => <Print key={photo.id} photo={photo} tilt={TILT[(i * PER_PAGE + n) % 6]} onOpen={() => look(photo)} />)}</div>
      : <p className="album-empty">{photos ? failed ? "Este navegador no deja guardar fotos." : "Todavía no hay fotos tuyas. Saca la Polaroid de la mochila y estrena esta hoja." : "Abriendo el álbum…"}</p>,
  });
  // Las aves empiezan siempre en hoja nueva.
  if (wide && pages.length % 2) pages.push({ title: "", body: <p className="album-empty">Queda sitio para más.</p> });
  const birdPage = pages.length;
  for (let i = 0; i < BIRD_KINDS.length; i += PER_PAGE) pages.push({
    title: i ? "" : `Aves de Chile: ${seen.size} de ${BIRD_KINDS.length}`,
    body: <div className="album-grid">{BIRD_KINDS.slice(i, i + PER_PAGE).map((_, n) => <Slot key={n} index={i + n} photo={birds.get(i + n)} seen={seen.has(i + n)} onOpen={look} />)}</div>,
  });
  const step = wide ? 2 : 1;
  const spots = Math.ceil(pages.length / step);
  const here = Math.min(at, spots - 1);
  const flip = (to: number) => { const goal = Math.max(0, Math.min(spots - 1, to)); if (goal === here) return; setTurn((old) => ({ way: goal > here ? 1 : -1, key: (old?.key ?? 0) + 1 })); setAt(goal); };
  const chosen = photos?.find((p) => p.id === open);
  const change = (photo: Polaroid) => { setPhotos((old) => old!.map((p) => (p.id === photo.id ? photo : p))); };
  const shut = () => { if (chosen) void keepPolaroid(chosen).catch(() => undefined); setOpen(null); };
  const keys = (event: KeyboardEvent) => { if (open || event.key !== "ArrowRight" && event.key !== "ArrowLeft") return; event.preventDefault(); event.stopPropagation(); flip(here + (event.key === "ArrowRight" ? 1 : -1)); };
  const page = (i: number) => pages[i] && <section className="album-page" key={i}>{pages[i].title && <h3>{pages[i].title}</h3>}{pages[i].body}<em>{i + 1}</em></section>;

  return (
    <div className="album overlay-in" role="dialog" aria-modal="true" aria-label="Álbum de fotos" onKeyDown={keys}>
      <header className="album-bar">
        <div role="group" aria-label="Secciones del álbum">
          <button type="button" className={cn("snap-pill", here * step < birdPage && "is-main")} onClick={() => flip(0)}>Mis fotos</button>
          <button type="button" className={cn("snap-pill", here * step >= birdPage && "is-main")} onClick={() => flip(Math.floor(birdPage / step))}>Aves de Chile</button>
        </div>
        {onCamera && <button type="button" className="map-round" aria-label="Sacar fotos" onClick={onCamera}><CameraIcon className="h-5 w-5" /></button>}
        <button type="button" className="map-round" aria-label="Cerrar el álbum" onClick={onClose}><CloseIcon className="h-5 w-5" /></button>
      </header>
      <div className={cn("album-book", wide && "is-wide")} style={{ "--rows": rows } as CSSProperties}
        onPointerDown={(event: PointerEvent) => { swipe.current = { x: event.clientX, y: event.clientY }; }}
        onPointerUp={(event: PointerEvent) => { const from = swipe.current; swipe.current = null; if (!from) return; const dx = event.clientX - from.x; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(event.clientY - from.y) * 1.5) flip(here + (dx < 0 ? 1 : -1)); }}>
        <div className="album-paper">{page(here * step)}{wide && (page(here * step + 1) ?? <section className="album-page" />)}</div>
        {turn && <div key={turn.key} className={cn("album-leaf", turn.way > 0 ? "is-next" : "is-back")} aria-hidden="true" />}
      </div>
      <footer className="album-foot">
        <button type="button" className="map-round" aria-label="Hoja anterior" disabled={!here} onClick={() => flip(here - 1)}><ArrowRightIcon className="h-5 w-5 rotate-180" /></button>
        <span>Hoja {here + 1} de {spots}</span>
        <button type="button" className="map-round" aria-label="Hoja siguiente" disabled={here >= spots - 1} onClick={() => flip(here + 1)}><ArrowRightIcon className="h-5 w-5" /></button>
        {autoCopy && <label className="album-auto"><input type="checkbox" checked={auto} onChange={(event) => { setAuto(event.target.checked); saveAuto(event.target.checked); }} /> Copiar cada foto al celular</label>}
      </footer>
      {chosen && <Loose photo={chosen} onChange={change} onClose={shut} onDrop={() => { void dropPolaroid(chosen.id); setPhotos((old) => old!.filter((p) => p.id !== chosen.id)); setOpen(null); }} />}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Snapshot } from "@/game/engine";
import { autoCopy, countPolaroids, download, framed, keepPolaroid, loadAuto, makePolaroid, photoDate, ROLL, toPhone, type Polaroid } from "@/game/polaroids";
import { ZOOM, type SnapCam } from "@/game/snapCam";
import { cn } from "@/utils/cn";
import { CloseIcon } from "./Icons";
import { useEscape } from "./Menu";

/** Dirección de la imagen mientras se ve; al quitarla se libera. */
export function usePicture(photo: Polaroid | null | undefined): string | undefined {
  const url = useMemo(() => photo ? URL.createObjectURL(new Blob([photo.bytes], { type: photo.type })) : undefined, [photo?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return url;
}

/** Botón que lleva la foto al celular. El archivo se prepara antes: Safari exige abrir el menú justo al tocar. */
export function PhoneButton({ photo, className }: { photo: Polaroid; className?: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setFile(null);
    // Se espera a que se termine de escribir el pie.
    const wait = window.setTimeout(() => framed(photo).then((made) => { if (live) setFile(made); }, () => { if (live) setSaid("No se pudo preparar la foto."); }), 250);
    return () => { live = false; window.clearTimeout(wait); };
  }, [photo.id, photo.caption]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <button type="button" className={cn("snap-pill", className)} disabled={!file} onClick={() => file && void toPhone(file).then(setSaid)}>Guardar en el celular</button>
      {said && <small className="snap-said" role="status">{said}</small>}
    </>
  );
}

/**
 * La Polaroid de la mochila: visor cuadrado sobre el juego, y la foto que sale por
 * abajo y se revela. Todas van al álbum; en Android, además, a la galería.
 */
export default function PolaroidCamera({ camera, shoot, onAlbum, onClose }: { camera: SnapCam; shoot: () => Snapshot | null; onAlbum: () => void; onClose: () => void }) {
  useEscape(true, onClose);
  const view = useRef<HTMLDivElement>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const [zoom, setZoom] = useState(camera.zoom);
  const [selfie, setSelfie] = useState(camera.selfie);
  const [photo, setPhoto] = useState<Polaroid | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const picture = usePicture(photo);

  useEffect(() => {
    const el = view.current!;
    const measure = () => { camera.frame = Math.min(1, el.clientHeight / window.innerHeight); };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    window.addEventListener("resize", measure);
    const layer = el.parentElement!;
    const wheel = (event: WheelEvent) => { event.preventDefault(); near(Math.exp(-event.deltaY * 0.0016)); };
    const pad = (event: Event) => { const { x, y } = (event as CustomEvent<{ x: number; y: number }>).detail; camera.look(-x * 0.012, -y * 0.012); };
    layer.addEventListener("wheel", wheel, { passive: false });
    layer.addEventListener("map-pan", pad);
    return () => { watch.disconnect(); window.removeEventListener("resize", measure); layer.removeEventListener("wheel", wheel); layer.removeEventListener("map-pan", pad); };
  }, [camera]);
  const near = (factor: number) => { camera.zoomBy(factor); setZoom(camera.zoom); };

  const down = (event: PointerEvent) => { if (event.button || photo) return; fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY }); event.currentTarget.setPointerCapture(event.pointerId); };
  const drag = (event: PointerEvent) => {
    const last = fingers.current.get(event.pointerId);
    if (!last) return;
    const now = { x: event.clientX, y: event.clientY };
    const other = [...fingers.current].find(([id]) => id !== event.pointerId)?.[1];
    fingers.current.set(event.pointerId, now);
    if (other) near(Math.hypot(now.x - other.x, now.y - other.y) / Math.max(12, Math.hypot(last.x - other.x, last.y - other.y)));
    else camera.look((now.x - last.x) / window.innerHeight, (now.y - last.y) / window.innerHeight);
  };
  const up = (event: PointerEvent) => { fingers.current.delete(event.pointerId); };

  const fire = async () => {
    if (busy || photo) return;
    setBusy(true);
    setError(null);
    try {
      if (await countPolaroids() >= ROLL) { setError(`El álbum está lleno: ${ROLL} fotos. Quita alguna para seguir.`); return; }
      const snap = shoot();
      if (!snap) return;
      const made = await makePolaroid(snap.shot, snap);
      await keepPolaroid(made);
      setPhoto(made);
      if (autoCopy && loadAuto()) download(await framed(made));
    } catch { setError("No se pudo guardar la foto en este dispositivo."); }
    finally { setBusy(false); }
  };
  const keys = (event: KeyboardEvent) => {
    if (photo) return;
    const way = ({ ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[event.key];
    if (way) camera.look(way[0] * 0.05, way[1] * 0.05);
    else if (event.key === "+") near(1.25);
    else if (event.key === "-") near(0.8);
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  const write = (caption: string) => { if (photo) setPhoto({ ...photo, caption }); };
  const next = () => { if (photo) void keepPolaroid(photo); setPhoto(null); };

  return (
    <div className="snap" role="dialog" aria-modal="true" aria-label="Cámara Polaroid" onKeyDown={keys}>
      <div className="snap-look" data-map tabIndex={-1} onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up}>
        <div ref={view} className={cn("snap-view", photo && "is-done")}><i /><i /><i /><i /></div>
      </div>
      <button type="button" className="map-round snap-close" aria-label="Cerrar la cámara" onClick={() => { next(); onClose(); }}><CloseIcon className="h-5 w-5" /></button>
      {!photo && (
        <>
          <div className="snap-tools">
            <button type="button" className="snap-pill" onClick={() => { camera.flip(); setSelfie(camera.selfie); setZoom(camera.zoom); }}>{selfie ? "Al frente" : "Salir yo"}</button>
            <button type="button" className="snap-shot" data-pad-first aria-label="Sacar la foto" disabled={busy} onClick={() => void fire()} autoFocus><span /></button>
            <button type="button" className="snap-pill" onClick={onAlbum}>Álbum</button>
          </div>
          <label className="snap-zoom"><span>{zoom.toFixed(1)}×</span><input type="range" min={ZOOM.min} max={selfie ? 2 : ZOOM.max} step="0.1" value={zoom} aria-label="Acercar" onChange={(event) => near(Number(event.target.value) / camera.zoom)} /></label>
        </>
      )}
      {error && <p className="snap-error" role="alert">{error}</p>}
      {photo && (
        <div className="snap-print">
          <div className="snap-flash" />
          <figure className="polaroid is-fresh">
            <img src={picture} alt={photo.caption} draggable={false} />
            <input value={photo.caption} maxLength={32} aria-label="Escribir en la foto" onChange={(event) => write(event.target.value)} onKeyDown={(event) => { event.stopPropagation(); if (event.key === "Enter") event.currentTarget.blur(); }} />
            <figcaption>{[photo.place, photoDate(photo.at)].filter(Boolean).join(" · ")}</figcaption>
          </figure>
          <div className="snap-after">
            <PhoneButton photo={photo} className="is-main" />
            <button type="button" className="snap-pill" onClick={next}>Otra foto</button>
            <button type="button" className="snap-pill" onClick={() => { next(); onAlbum(); }}>Ver el álbum</button>
          </div>
        </div>
      )}
    </div>
  );
}

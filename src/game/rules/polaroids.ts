import { Store } from "../save/idb";

/** Fotos de la Polaroid. Se guardan en el dispositivo y no se borran al empezar de cero. */
export interface Polaroid { id: string; at: number; caption: string; place: string; /** Ave del álbum de Chile, si lo es. */ species?: number; type: string; bytes: ArrayBuffer }
export const ROLL = 160;
const store = new Store("patitas-fotos", "fotos", { keyPath: "id" });

export async function loadPolaroids(): Promise<Polaroid[]> {
  const list = await store.read<Polaroid[]>((s) => s.getAll() as IDBRequest<Polaroid[]>);
  return list.sort((a, b) => a.at - b.at);
}
export const keepPolaroid = (photo: Polaroid) => store.write((s) => s.put(photo));
/** De cada ave del álbum de Chile queda la última foto. */
export async function keepBird(photo: Polaroid) {
  const old = (await loadPolaroids()).filter((p) => p.species === photo.species);
  await keepPolaroid(photo);
  for (const { id } of old) await dropPolaroid(id);
}
export const dropPolaroid = (id: string) => store.write((s) => s.delete(id));
export const countPolaroids = () => store.read<number>((s) => s.count());

/** El revelado: colores cálidos, negros lavados y esquinas algo oscuras. */
export function develop(shot: HTMLCanvasElement) {
  const g = shot.getContext("2d")!;
  const { width: w, height: h } = shot;
  const wash = (mode: GlobalCompositeOperation, fill: string | CanvasGradient) => { g.globalCompositeOperation = mode; g.fillStyle = fill; g.fillRect(0, 0, w, h); };
  wash("soft-light", "rgba(255, 205, 140, 0.3)");
  wash("lighten", "rgba(52, 44, 58, 0.55)");
  const edge = g.createRadialGradient(w / 2, h / 2, w * 0.36, w / 2, h / 2, w * 0.76);
  edge.addColorStop(0, "rgba(60, 38, 24, 0)");
  edge.addColorStop(1, "rgba(60, 38, 24, 0.36)");
  wash("multiply", edge);
  g.globalCompositeOperation = "source-over";
  return shot;
}
export async function makePolaroid(shot: HTMLCanvasElement, { caption, place, species }: Pick<Polaroid, "caption" | "place" | "species">): Promise<Polaroid> {
  const blob = await new Promise<Blob | null>((done) => develop(shot).toBlob(done, "image/jpeg", 0.9));
  if (!blob) throw new Error("No se pudo revelar la foto.");
  const at = Date.now();
  return { id: `${at}-${Math.random().toString(36).slice(2, 7)}`, at, type: blob.type, bytes: await blob.arrayBuffer(), caption, place, ...(species !== undefined && { species }) };
}
export const HAND = "'Bradley Hand', 'Segoe Print', 'Marker Felt', 'Comic Sans MS', cursive";
export const photoDate = (at: number) => new Date(at).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });

/** La foto con su marco blanco, tal como queda en el celular. */
export async function framed(photo: Polaroid): Promise<File> {
  const image = new Image();
  const url = URL.createObjectURL(new Blob([photo.bytes], { type: photo.type }));
  try {
    await new Promise((done, fail) => { image.onload = done; image.onerror = fail; image.src = url; });
    const [W, H, side, edge] = [1080, 1300, 960, 60];
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#fdfbf5"; g.fillRect(0, 0, W, H);
    g.drawImage(image, edge, edge, side, side);
    g.strokeStyle = "rgba(40, 28, 19, 0.16)"; g.lineWidth = 3; g.strokeRect(edge, edge, side, side);
    g.fillStyle = "#3a2c21"; g.textAlign = "center";
    g.font = `600 62px ${HAND}`; g.fillText(photo.caption, W / 2, 1140, side);
    g.fillStyle = "#8a7666"; g.font = `400 34px ${HAND}`; g.fillText([photo.place, photoDate(photo.at)].filter(Boolean).join(" · "), W / 2, 1214, side);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.93));
    if (!blob) throw new Error("No se pudo preparar la foto.");
    return new File([blob], `patitas-${photo.id}.jpg`, { type: "image/jpeg" });
  } finally { URL.revokeObjectURL(url); }
}

const ANDROID = typeof navigator !== "undefined" && /android/i.test(navigator.userAgent);
/** En Android una descarga ya aparece en la galería. El iPhone exige pasar por su menú de compartir. */
export const autoCopy = ANDROID;
const AUTO = "raton-bombero:foto-auto:v1";
export const loadAuto = () => { try { return localStorage.getItem(AUTO) !== "0"; } catch { return true; } };
export const saveAuto = (on: boolean) => { try { localStorage.setItem(AUTO, on ? "1" : "0"); } catch { /* sin almacenamiento */ } };

export function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url; link.download = file.name;
  document.body.append(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 20000);
}
/**
 * Copia la foto al celular. El archivo ya tiene que estar hecho: Safari solo deja
 * abrir el menú justo al tocar. Devuelve qué contar, o null si no hace falta.
 */
export async function toPhone(file: File): Promise<string | null> {
  const phone = window.matchMedia("(pointer: coarse)").matches;
  if (phone && !ANDROID && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return null; }
    catch (error) { if (error instanceof DOMException && error.name === "AbortError") return null; }
  }
  download(file);
  return phone ? "Guardada: búscala en la galería, en «Descargas»." : "Guardada en tus descargas.";
}

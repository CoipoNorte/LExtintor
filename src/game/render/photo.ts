/** Foto de recuerdo de la azotea: la escena, un pie con el título y a compartir. */
function compose(scene: HTMLCanvasElement, title: string, caption: string): HTMLCanvasElement {
  const W = 1080;
  const H = 1350;
  const margin = 44;
  const foot = 210;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff9ec";
  g.fillRect(0, 0, W, H);
  // Recorte centrado que llena el marco sin deformar.
  const w = W - margin * 2;
  const h = H - margin - foot;
  const k = Math.max(w / scene.width, h / scene.height);
  const sw = w / k;
  const sh = h / k;
  g.save();
  g.beginPath();
  g.roundRect(margin, margin, w, h, 40);
  g.clip();
  g.drawImage(scene, (scene.width - sw) / 2, (scene.height - sh) / 2, sw, sh, margin, margin, w, h);
  g.restore();
  g.textAlign = "center";
  g.fillStyle = "#c9481f";
  g.font = "800 66px 'Baloo 2', 'Trebuchet MS', sans-serif";
  g.fillText(title, W / 2, H - foot + 86, w);
  g.fillStyle = "#4a3729";
  g.font = "600 34px 'Trebuchet MS', sans-serif";
  g.fillText(caption, W / 2, H - foot + 136, w);
  g.font = "700 26px 'Trebuchet MS', sans-serif";
  g.fillStyle = "#8a6f58";
  g.fillText("PATITAS AL RESCATE", W / 2, H - foot + 178);
  return canvas;
}

export const savePhoto = (scene: HTMLCanvasElement, title: string, caption: string) => shareCanvas(compose(scene, title, caption), "patitas-al-rescate-azotea.png", caption, "Foto");
/** Abre el menú de compartir del teléfono; si no existe, descarga la imagen. */
export async function shareCanvas(canvas: HTMLCanvasElement, name: string, caption: string, what: string): Promise<string | null> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) return "No se pudo hacer la imagen.";
  const file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Patitas al Rescate", text: caption });
      return null;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return null;
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
  return `${what} guardada en tus descargas.`;
}

import { useEffect } from "react";
import { bindings } from "../../game/input/controls";
import { emptyPad, readPad, type PadButton, type PadState } from "../../game/input/pad";

/**
 * Menús con mando: la palanca o la cruceta saltan al botón más cercano en esa
 * dirección, A pulsa, B vuelve, Start pausa y la palanca derecha desplaza.
 */
const TARGETS = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), summary, [tabindex="0"]';
const FIRST = 420;
const REPEAT = 130;

const shown = (el: HTMLElement) => {
  const box = el.getBoundingClientRect();
  if (box.width < 2 || box.height < 2 || el.closest('[inert], [aria-hidden="true"]')) return false;
  const style = getComputedStyle(el);
  return style.visibility !== "hidden" && style.pointerEvents !== "none";
};

/** La ventana de más arriba; si no hay ninguna, toda la interfaz. */
function layer(): HTMLElement {
  const sheets = [...document.querySelectorAll<HTMLElement>('[role="dialog"]')].filter((el) => !el.closest(".peeling") && !el.classList.contains("talk-layer") && shown(el));
  return sheets.at(-1) ?? document.querySelector<HTMLElement>("main") ?? document.body;
}

export function nearest(from: DOMRect, boxes: DOMRect[], dx: number, dy: number): number {
  const [cx, cy] = [from.left + from.width / 2, from.top + from.height / 2];
  let [best, score] = [-1, Infinity];
  boxes.forEach((box, i) => {
    // Distancia entre bordes en el sentido pedido; ir torcido cuesta más.
    const [x, y] = [box.left + box.width / 2 - cx, box.top + box.height / 2 - cy];
    const along = x * dx + y * dy;
    if (along < 4) return;
    const gap = dx
      ? Math.max(0, box.top - from.bottom, from.top - box.bottom) * 3 + Math.abs(y) * 0.35
      : Math.max(0, box.left - from.right, from.left - box.right) * 3 + Math.abs(x) * 0.35;
    if (along + gap < score) [best, score] = [i, along + gap];
  });
  return best;
}

const key = (code: string, target: EventTarget = window) => target.dispatchEvent(new KeyboardEvent("keydown", { code, key: code, bubbles: true, cancelable: true }));

/** `playing`: el motor manda y aquí solo cuentan Start y Atrás. */
export function usePadMenu(playing: boolean) {
  useEffect(() => {
    let before: PadState = readPad() ?? emptyPad();
    let [held, since, next] = ["", 0, 0];
    let frame = 0;
    let linked = false;
    const move = (dx: number, dy: number) => {
      const root = layer();
      const items = [...root.querySelectorAll<HTMLElement>(TARGETS)].filter(shown);
      const at = document.activeElement as HTMLElement | null;
      if (at instanceof HTMLInputElement && at.type === "range" && root.contains(at) && dx) {
        const step = (Number(at.max || 100) - Number(at.min || 0)) / 20;
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(at, String(Number(at.value) + dx * step));
        at.dispatchEvent(new Event("input", { bubbles: true }));
        at.dispatchEvent(new Event("change", { bubbles: true }));
        return;
      }
      const inside = !!at && at !== root && root.contains(at) && shown(at);
      const others = items.filter((el) => el !== at);
      const pick = inside ? others[nearest(at!.getBoundingClientRect(), others.map((el) => el.getBoundingClientRect()), dx, dy)] : preferred(items);
      if (!pick) return;
      pick.focus({ preventScroll: true });
      pick.scrollIntoView({ block: "nearest", inline: "nearest" });
    };
    const preferred = (items: HTMLElement[]) => items.find((el) => el.matches("[data-pad-first]")) ?? items.find((el) => !/cerrar/i.test(el.getAttribute("aria-label") ?? "")) ?? items[0];
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const pad = readPad();
      if (!pad) {
        // Se quedó sin pila o se soltó el cable a media partida: pausa.
        if (linked && playing && bindings.pad) key("Escape");
        linked = false;
        return;
      }
      linked = true;
      // También cuenta en los menús: así la ayuda nombra los botones del mando.
      if (!bindings.pad && (pad.move.x || pad.move.y || pad.a || pad.b || pad.x || pad.y || pad.start)) bindings.pad = true;
      const hit = (name: PadButton) => pad[name] && !before[name];
      // Con el telón cerrado no se pulsa nada; un botón salta la tarjeta de capítulo.
      if (document.querySelector(".scene-veil.on")) {
        if (hit("a") || hit("b") || hit("start")) key("Pad");
        before = pad;
        return;
      }
      if (hit("start")) key("Escape");
      if (playing) {
        if (hit("back")) key("Tab");
        before = pad;
        return;
      }
      // Con la cámara en la mano, la palanca camina en vez de saltar entre botones.
      const walker = layer().querySelector("[data-walk]");
      if (walker) {
        walker.dispatchEvent(new CustomEvent("pad-walk", { detail: pad.move }));
        for (const name of ["x", "y"] as const) if (hit(name)) layer().querySelector<HTMLElement>(`[data-pad="${name}"]:not([disabled])`)?.click();
      }
      const { x, y } = walker ? { x: 0, y: 0 } : pad.move;
      const way = Math.hypot(x, y) < 0.5 ? "" : Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : y > 0 ? "up" : "down";
      if (way !== held) [held, since, next] = [way, now, now];
      if (way && now >= next) {
        document.documentElement.classList.add("pad-on");
        move(way === "right" ? 1 : way === "left" ? -1 : 0, way === "down" ? 1 : way === "up" ? -1 : 0);
        next = since === next ? now + FIRST : now + REPEAT;
      }
      if (hit("a")) {
        const at = document.activeElement as HTMLElement | null;
        const root = layer();
        document.documentElement.classList.add("pad-on");
        if (at && at !== root && root.contains(at) && at.matches(TARGETS) && shown(at)) at.click();
        else move(0, 1);
      }
      if (hit("b")) {
        const root = layer();
        const close = root.matches('[role="dialog"]') ? [...root.querySelectorAll<HTMLElement>("button")].find((el) => /^(cerrar|volver|cancelar)/i.test(el.getAttribute("aria-label") ?? el.textContent?.trim() ?? "") && shown(el)) : undefined;
        if (close) close.click(); else key("Escape");
      }
      if (pad.look.x || pad.look.y) {
        const root = layer();
        const box = [root, ...root.querySelectorAll<HTMLElement>("*")].find((el) => el.scrollHeight > el.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(el).overflowY));
        // Con el mapa delante, la palanca derecha lo recorre.
        const map = root.querySelector("[data-map]");
        if (map) map.dispatchEvent(new CustomEvent("map-pan", { detail: pad.look }));
        else box?.scrollBy(0, pad.look.y * 16);
      }
      before = pad;
    };
    frame = requestAnimationFrame(tick);
    const mouse = () => document.documentElement.classList.remove("pad-on");
    // Con el teclado o el dedo, otra vez sus nombres. Escribir en el buscador no cuenta.
    const typed = (event: KeyboardEvent) => { if (!event.isTrusted || event.target instanceof HTMLInputElement) return; bindings.pad = false; if (/^(Key[WASD]|Arrow)/.test(event.code)) bindings.touch = false; };
    const touched = (event: PointerEvent) => { if (event.isTrusted && event.pointerType === "touch") { bindings.touch = true; bindings.pad = false; } };
    window.addEventListener("keydown", typed, true); window.addEventListener("pointerdown", touched, true);
    window.addEventListener("pointermove", mouse);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("pointermove", mouse); window.removeEventListener("keydown", typed, true); window.removeEventListener("pointerdown", touched, true); };
  }, [playing]);
}

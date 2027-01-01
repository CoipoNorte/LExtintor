import { clamp } from "./constants";
import { System } from "./system";

/** Gestos sobre el lienzo: pellizcar acerca, tocar el suelo lleva, arrastrar gira la vista e inclinar el teléfono camina. */
export class CanvasGestures extends System {
  /** Acercamiento elegido con los dedos o la rueda. */
  pinchScale = 1;
  pinchPointers = new Map<number, { x: number; y: number }>();
  private pinchDistance = 0;
  private pinchAbort = new AbortController();
  private dragAt: { id: number; x: number; y: number } | null = null;
  tiltEnabled = false;
  tilt = { x: 0, y: 0 };
  private tiltBase: { beta: number; gamma: number } | null = null;
  private tiltHandler: ((e: DeviceOrientationEvent) => void) | null = null;

  listen(canvas: HTMLCanvasElement) {
    canvas.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "touch") return;
      this.pinchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pinchPointers.size === 2) {
        const [a, b] = Array.from(this.pinchPointers.values());
        this.pinchDistance = Math.hypot(a.x - b.x, a.y - b.y);
      }
    }, { signal: this.pinchAbort.signal });
    canvas.addEventListener("pointermove", (e) => {
      if (!this.pinchPointers.has(e.pointerId)) return;
      this.pinchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pinchPointers.size === 2 && this.pinchDistance > 0) {
        const [a, b] = Array.from(this.pinchPointers.values());
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const ratio = d / this.pinchDistance;
        const zoomIn = ratio > 1.02;
        const zoomOut = ratio < 0.98;
        if (zoomIn) this.pinchScale = Math.max(0.4, this.pinchScale / 1.06);
        else if (zoomOut) this.pinchScale = Math.min(2.2, this.pinchScale * 1.06);
        this.pinchDistance = d;
      }
    }, { signal: this.pinchAbort.signal });
    // Tocar el suelo camina hasta ahí; con el dedo apoyado, se va detrás.
    canvas.addEventListener("pointerdown", (e) => { this.g.touch.tapDown = e.isPrimary && e.button === 0 && this.g.touch.tapReady ? { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, at: performance.now() } : null; }, { signal: this.pinchAbort.signal });
    canvas.addEventListener("pointermove", (e) => {
      const from = this.g.touch.tapDown;
      if (from?.id === e.pointerId) { from.cx = e.clientX; from.cy = e.clientY; }
    }, { signal: this.pinchAbort.signal });
    canvas.addEventListener("pointercancel", (e) => { if (this.g.touch.tapDown?.id === e.pointerId) this.g.touch.tapDown = null; }, { signal: this.pinchAbort.signal });
    canvas.addEventListener("pointerup", (e) => {
      const from = this.g.touch.tapDown;
      this.g.touch.tapDown = null;
      if (from?.id === e.pointerId && this.g.touch.tapReady && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 14 && performance.now() - from.at < 500) this.g.touch.tapTo(e.clientX, e.clientY, false);
    }, { signal: this.pinchAbort.signal });
    // Arrastrar gira la vista cuando no es la isométrica.
    canvas.addEventListener("pointerdown", (e) => { if (this.g.camera3d.chasing) this.dragAt = { id: e.pointerId, x: e.clientX, y: e.clientY }; }, { signal: this.pinchAbort.signal });
    window.addEventListener("pointermove", (e) => {
      const at = this.dragAt;
      if (!at || at.id !== e.pointerId) return;
      if (this.g.camera3d.chasing && this.pinchPointers.size < 2 && !this.g.paused) this.g.viewCam.look(((e.clientX - at.x) / this.g.viewH) * 3.2, ((e.clientY - at.y) / this.g.viewH) * 2.2);
      at.x = e.clientX;
      at.y = e.clientY;
    }, { signal: this.pinchAbort.signal });
    for (const end of ["pointerup", "pointercancel"] as const) window.addEventListener(end, (e) => { if (this.dragAt?.id === e.pointerId) this.dragAt = null; }, { signal: this.pinchAbort.signal });
    const pinchEnd = (e: PointerEvent) => { this.pinchPointers.delete(e.pointerId); if (this.pinchPointers.size < 2) this.pinchDistance = 0; };
    canvas.addEventListener("pointerup", pinchEnd, { signal: this.pinchAbort.signal });
    canvas.addEventListener("pointercancel", pinchEnd, { signal: this.pinchAbort.signal });
    canvas.addEventListener("wheel", (e) => {
      if (e.deltaY < 0) this.pinchScale = Math.max(0.4, this.pinchScale * 0.92);
      else if (e.deltaY > 0) this.pinchScale = Math.min(2.2, this.pinchScale * 1.08);
    }, { passive: true, signal: this.pinchAbort.signal });
  }

  enableTilt() {
    if (this.tiltEnabled) return;
    this.tiltEnabled = true;
    this.tiltBase = null;
    this.tiltHandler = (event: DeviceOrientationEvent) => {
      if (event.beta == null || event.gamma == null) return;
      if (!this.tiltBase) this.tiltBase = { beta: event.beta, gamma: event.gamma };
      const beta = clamp((event.beta - this.tiltBase.beta) / 20, -1, 1);
      const gamma = clamp((event.gamma - this.tiltBase.gamma) / 20, -1, 1);
      this.tilt.x = Math.abs(gamma) < 0.1 ? 0 : gamma;
      this.tilt.y = Math.abs(beta) < 0.1 ? 0 : -beta;
    };
    window.addEventListener("deviceorientation", this.tiltHandler, true);
  }

  disableTilt() {
    this.tiltEnabled = false;
    this.tilt.x = 0;
    this.tilt.y = 0;
    if (this.tiltHandler) window.removeEventListener("deviceorientation", this.tiltHandler, true);
    this.tiltHandler = null;
  }

  dispose() {
    this.pinchAbort.abort();
    this.disableTilt();
  }
}

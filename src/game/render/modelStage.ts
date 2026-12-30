import * as THREE from "three";
import type { StageAction, StageModel } from "./modelCatalog";

/** Escaparate 3D del vestuario y del inspector: un modelo, luz cálida y giro con el dedo. */
export class ModelStage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(27, 1, 0.1, 400);
  private model: StageModel | null = null;
  private pivot = new THREE.Group();
  private action: StageAction = "idle";
  private raf = 0;
  private last = 0;
  private time = 0;
  private yaw = 0.42;
  private pitch = 0.24;
  private zoom = 1;
  private idle = 0;
  private size = { height: 1.3, radius: 0.6 };
  private pointers = new Map<number, { x: number; y: number }>();
  private pinch = 0;
  private observer: ResizeObserver;
  private mobile = window.matchMedia("(pointer: coarse)").matches;

  constructor(private container: HTMLElement, private inspect: boolean) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setClearColor(0x000000, 0);
    const canvas = this.renderer.domElement;
    canvas.className = "stage-canvas";
    container.appendChild(canvas);
    this.scene.add(new THREE.HemisphereLight(0xfff4df, 0x4a3527, 1.7), new THREE.AmbientLight(0xffe9cd, 0.5));
    const key = new THREE.DirectionalLight(0xffe4bd, 2.4);
    key.position.set(2.2, 3.4, 2.6);
    const rim = new THREE.DirectionalLight(0xffc98a, 0.9);
    rim.position.set(-2.4, 1.6, -1.8);
    this.scene.add(key, rim, this.pivot);
    canvas.addEventListener("pointerdown", this.down);
    canvas.addEventListener("pointermove", this.move);
    canvas.addEventListener("pointerup", this.up);
    canvas.addEventListener("pointercancel", this.up);
    canvas.addEventListener("wheel", this.wheel, { passive: false });
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(container);
    this.resize();
    this.raf = requestAnimationFrame(this.tick);
  }

  show(build: (mobile: boolean) => StageModel, locked = false) {
    this.model?.object.removeFromParent();
    this.model?.dispose();
    const model = build(this.mobile);
    this.model = model;
    for (let i = 0; i < 10; i++) model.update("idle", this.time, 0.05);
    this.pivot.add(model.object);
    model.object.updateWorldMatrix(true, true);
    const bounds = new THREE.Box3();
    // Lo oculto (marcas del suelo, avisos) no cuenta para el encuadre.
    model.object.traverseVisible((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.boundingBox ?? object.geometry.computeBoundingBox();
        bounds.union(new THREE.Box3().copy(object.geometry.boundingBox!).applyMatrix4(object.matrixWorld));
      }
    });
    if (bounds.isEmpty()) bounds.set(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 1, 0.5));
    const size = bounds.getSize(new THREE.Vector3());
    this.size = { height: Math.max(0.5, bounds.max.y), radius: Math.max(0.35, Math.hypot(size.x, size.z) / 2) };
    this.zoom = 1;
    this.yaw = 0.42;
    this.pitch = model.pitch ?? 0.24;
    this.idle = 0;
    // Sin conseguir todavía: solo la silueta.
    this.container.classList.toggle("is-locked", locked);
    this.draw();
  }

  setAction(action: StageAction) {
    this.action = action;
  }

  zoomBy(factor: number) {
    this.zoom = Math.min(6, Math.max(0.6, this.zoom * factor));
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.observer.disconnect();
    this.model?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  private down = (event: PointerEvent) => {
    this.renderer.domElement.setPointerCapture(event.pointerId);
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    this.pinch = 0;
  };

  private move = (event: PointerEvent) => {
    const before = this.pointers.get(event.pointerId);
    if (!before) return;
    const dx = event.clientX - before.x;
    const dy = event.clientY - before.y;
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    this.idle = 0;
    if (this.pointers.size === 1) {
      this.yaw += dx * 0.011;
      if (this.inspect) this.pitch = Math.min(1.3, Math.max(-0.12, this.pitch + dy * 0.008));
    } else if (this.inspect) {
      const [a, b] = [...this.pointers.values()];
      const gap = Math.hypot(a.x - b.x, a.y - b.y);
      if (this.pinch) this.zoomBy(gap / this.pinch);
      this.pinch = gap;
    }
  };

  private up = (event: PointerEvent) => {
    this.pointers.delete(event.pointerId);
    this.pinch = 0;
  };

  private wheel = (event: WheelEvent) => {
    if (!this.inspect) return;
    event.preventDefault();
    this.zoomBy(Math.exp(-event.deltaY * 0.0012));
  };

  private resize() {
    const { width, height } = this.container.getBoundingClientRect();
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.draw();
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    if (dt < 0.012) return;
    this.last = now;
    this.time += dt;
    this.idle += dt;
    // Tras un rato sin tocarlo, se da la vuelta él solo.
    if (this.idle > 4 && !this.pointers.size) this.yaw += dt * 0.35;
    this.model?.update(this.action, this.time, dt);
    this.draw();
  };

  private draw() {
    this.pivot.rotation.y = this.yaw;
    const { height, radius } = this.size;
    const tan = Math.tan((this.camera.fov * Math.PI) / 360);
    const fit = Math.max((height * 0.62) / tan, (radius * 1.12) / (tan * this.camera.aspect));
    const distance = fit / this.zoom + radius * 0.35;
    const middle = height * 0.5;
    this.camera.position.set(0, middle + Math.sin(this.pitch) * distance, Math.cos(this.pitch) * distance);
    this.camera.lookAt(0, middle, 0);
    this.renderer.render(this.scene, this.camera);
  }
}

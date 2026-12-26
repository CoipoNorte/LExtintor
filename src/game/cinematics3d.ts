import * as THREE from "three";
import { createHero, HERO_CLOSE_UP, heroInfo, type HeroId, type HeroKind, type HeroRig } from "./hero";
import type { RatPose } from "./rat";

export type CinematicKind = "intro" | "roof";

const COL = {
  ink: 0x241b14,
  inkSoft: 0x4a3b2d,
  cream: 0xf5ecda,
  paper: 0xfbf5e8,
  fire: 0xed6a36,
  ember: 0xf3b04a,
  sage: 0x96a78e,
  moss: 0x4f6554,
  clay: 0xc9b28d,
  wall: 0xaea9a0,
  glass: 0x556066,
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeInOut = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function fitDistance(fovDeg: number, aspect: number, width: number, height: number) {
  const vFov = THREE.MathUtils.degToRad(fovDeg);
  const tanV = Math.tan(vFov / 2);
  const tanH = tanV * aspect;
  return Math.max(width / 2 / tanH, height / 2 / tanV);
}

interface SmokePuff {
  mesh: THREE.Mesh;
  x0: number;
  y: number;
  speed: number;
  dir: number;
  baseScale: number;
  phase: number;
  spin: number;
}

interface CloudItem {
  group: THREE.Group;
  x: number;
  y: number;
  z: number;
  phase: number;
  drift: number;
}

interface HeartItem {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  phase: number;
  x: number;
  z: number;
}

interface SparkleItem {
  mesh: THREE.Mesh;
  base: THREE.Vector3;
  phase: number;
}

interface BulbItem {
  mesh: THREE.Mesh;
  baseY: number;
  phase: number;
}

/**
 * Cinemáticas 3D breves dentro del mismo estilo del juego (toon/lambda cálido,
 * contornos oscuros, papel y ember). Usa el modelo real de cada protagonista.
 */
export class Cinematic3D {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private container: HTMLElement;
  private kind: CinematicKind;
  private mobile: boolean;
  private rig: HeroRig;
  /** Especie del protagonista: decide su entrada, su baile y su premio. */
  private hero: HeroKind;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private raf = 0;
  private disposed = false;
  private aspect = 1;
  private resizeObserver: ResizeObserver | null = null;

  private geos = new Set<THREE.BufferGeometry>();
  private mats = new Set<THREE.Material>();
  private texs = new Set<THREE.Texture>();
  private facadeCache = new Map<string, THREE.Texture>();

  private smoke: SmokePuff[] = [];
  private clouds: CloudItem[] = [];
  private hearts: HeartItem[] = [];
  private sparkles: SparkleItem[] = [];
  private bulbs: BulbItem[] = [];

  private camTarget = new THREE.Vector3();
  private camDir = new THREE.Vector3();
  private tmpA = new THREE.Vector3();
  private tmpB = new THREE.Vector3();

  constructor(container: HTMLElement, kind: CinematicKind, skin: HeroId) {
    this.container = container;
    this.kind = kind;
    this.mobile = window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.mobile,
      alpha: false,
      powerPreference: "high-performance",
      stencil: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobile ? 1.75 : 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.mobile;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    const canvas = this.renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.touchAction = "none";
    container.appendChild(canvas);

    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 320);
    this.rig = createHero(this.mobile, skin);
    this.rig.root.scale.setScalar(HERO_CLOSE_UP);
    this.hero = heroInfo(skin).kind;
    this.rig.marker.visible = false;
    this.rig.root.visible = false;
    this.scene.add(this.rig.root);

    if (kind === "intro") this.buildIntro();
    else this.buildRoof();

    this.resize();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);

    this.clock.start();
    this.tick();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObserver?.disconnect();
    this.rig.dispose();
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
    for (const t of this.texs) t.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  // --------------------------------------------------------------- helpers
  private geo<T extends THREE.BufferGeometry>(g: T): T {
    this.geos.add(g);
    return g;
  }

  private mat<T extends THREE.Material>(m: T): T {
    this.mats.add(m);
    return m;
  }

  private tex<T extends THREE.Texture>(t: T): T {
    this.texs.add(t);
    return t;
  }

  private lambert(color: number, opts: THREE.MeshLambertMaterialParameters = {}) {
    return this.mat(new THREE.MeshLambertMaterial({ color, ...opts }));
  }

  private basic(color: number, opts: THREE.MeshBasicMaterialParameters = {}) {
    return this.mat(new THREE.MeshBasicMaterial({ color, ...opts }));
  }

  private addBox(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    material: THREE.Material | THREE.Material[],
    x: number,
    y: number,
    z: number,
    cast = false,
    receive = false,
  ) {
    const mesh = new THREE.Mesh(this.geo(new THREE.BoxGeometry(w, h, d)), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast && !this.mobile;
    mesh.receiveShadow = receive && !this.mobile;
    parent.add(mesh);
    return mesh;
  }

  private addCylinder(
    parent: THREE.Object3D,
    rTop: number,
    rBottom: number,
    h: number,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    segments = 16,
  ) {
    const mesh = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(rTop, rBottom, h, segments)), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = !this.mobile;
    parent.add(mesh);
    return mesh;
  }

  private addSphere(
    parent: THREE.Object3D,
    radius: number,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    widthSeg = 14,
    heightSeg = 10,
  ) {
    const mesh = new THREE.Mesh(this.geo(new THREE.SphereGeometry(radius, widthSeg, heightSeg)), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = !this.mobile;
    parent.add(mesh);
    return mesh;
  }

  private resize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.aspect = w / h;
    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    // Sin esto, el lienzo recién redimensionado se ve negro un instante.
    if (this.elapsed > 0) this.renderer.render(this.scene, this.camera);
  }

  // ------------------------------------------------------------- textures
  private canvasTexture(canvas: HTMLCanvasElement) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return this.tex(t);
  }

  private roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  /** Fachada de oficina gris con ventanas opacas. */
  private facadeTexture(cols: number, floors: number, seed: number) {
    const key = `${cols}-${floors}-${seed}`;
    const cached = this.facadeCache.get(key);
    if (cached) return cached;
    const W = 256;
    const floorH = 96;
    const H = floorH * floors;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!; // por software: acelerado, a veces se perdía el muro

    ctx.fillStyle = "#aaa59c";
    ctx.fillRect(0, 0, W, H);

    const margin = 20;
    const gap = 11;
    const wW = (W - margin * 2 - gap * (cols - 1)) / cols;

    for (let f = 0; f < floors; f++) {
      const y0 = f * floorH;
      // Muro ligeramente distinto por piso
      ctx.fillStyle = f % 2 === 0 ? "#aaa59c" : "#a4a097";
      ctx.fillRect(0, y0, W, floorH);
      // Losa / banda horizontal
      ctx.fillStyle = "#8c877f";
      ctx.fillRect(0, y0, W, 12);
      ctx.fillStyle = "#bdb8ae";
      ctx.fillRect(0, y0, W, 2);
      // Pilastras laterales
      ctx.fillStyle = "#99948c";
      ctx.fillRect(0, y0 + 12, 9, floorH - 12);
      ctx.fillRect(W - 9, y0 + 12, 9, floorH - 12);

      const top = y0 + 27;
      const h = floorH - 45;
      for (let c = 0; c < cols; c++) {
        const x = margin + c * (wW + gap);
        const tone = (f * 5 + c * 3 + seed * 7) % 6;
        const glassTop = tone === 0 ? "#6d767b" : tone === 1 ? "#636c71" : "#5d656a";
        const glassBottom = tone === 0 ? "#535b60" : tone === 1 ? "#4b5358" : "#464d51";

        const grad = ctx.createLinearGradient(0, top, 0, top + h);
        grad.addColorStop(0, glassTop);
        grad.addColorStop(1, glassBottom);
        this.roundRect(ctx, x, top, wW, h, 5);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#39332d";
        ctx.stroke();

        // Reflejo diagonal suave (vidrio opaco)
        ctx.save();
        this.roundRect(ctx, x, top, wW, h, 5);
        ctx.clip();
        ctx.fillStyle = "rgba(255,255,255,0.10)";
        ctx.beginPath();
        ctx.moveTo(x + wW * 0.12, top);
        ctx.lineTo(x + wW * 0.46, top);
        ctx.lineTo(x + wW * 0.16, top + h);
        ctx.lineTo(x - wW * 0.18, top + h);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Alféizar
        ctx.fillStyle = "#7d7870";
        ctx.fillRect(x - 2, top + h + 4, wW + 4, 5);
      }
    }

    const tex = this.canvasTexture(canvas);
    this.facadeCache.set(key, tex);
    return tex;
  }

  private addBuilding(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    yBase: number,
    z: number,
    colsFront: number,
    colsSide: number,
    floors: number,
    seed: number,
  ) {
    const front = this.facadeTexture(colsFront, floors, seed);
    const side = this.facadeTexture(colsSide, floors, seed + 3);
    const frontMat = this.lambert(0xffffff, { map: front });
    const sideMat = this.lambert(0xffffff, { map: side });
    const roofMat = this.lambert(0x8f8a81);
    const geo = this.geo(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, [sideMat, sideMat, roofMat, roofMat, frontMat, frontMat]);
    mesh.position.set(x, yBase + h / 2, z);
    parent.add(mesh);
    return mesh;
  }

  private addSky(stops: Array<[number, string]>) {
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 512;
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    for (const [pos, color] of stops) grad.addColorStop(pos, color);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 512);
    const tex = this.canvasTexture(canvas);
    const geo = this.geo(new THREE.SphereGeometry(150, 24, 16));
    const mat = this.basic(0xffffff, { map: tex, side: THREE.BackSide, fog: false, depthWrite: false });
    const dome = new THREE.Mesh(geo, mat);
    dome.renderOrder = -10;
    this.scene.add(dome);
  }

  private addClouds(items: Array<{ x: number; y: number; z: number; s: number; drift: number }>) {
    const geo = this.geo(new THREE.SphereGeometry(1, 10, 8));
    const mat = this.lambert(0xf7e7d2, { fog: false });
    for (const it of items) {
      const group = new THREE.Group();
      const specs: Array<[number, number, number, number, number, number]> = [
        [0, 0, 0, 1.9, 0.62, 0.85],
        [-1.25, -0.12, 0.05, 1.1, 0.5, 0.7],
        [1.3, -0.1, -0.05, 1.15, 0.52, 0.72],
      ];
      for (const [dx, dy, dz, sx, sy, sz] of specs) {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(dx, dy, dz);
        m.scale.set(sx, sy, sz);
        group.add(m);
      }
      group.position.set(it.x, it.y, it.z);
      group.scale.setScalar(it.s);
      this.scene.add(group);
      this.clouds.push({ group, x: it.x, y: it.y, z: it.z, phase: Math.random() * Math.PI * 2, drift: it.drift });
    }
  }

  private addSun(x: number, y: number, z: number, radius: number, halo = true) {
    if (halo) {
      const haloMat = this.basic(0xf7c27a, { transparent: true, opacity: 0.22, fog: false, depthWrite: false });
      const haloMesh = new THREE.Mesh(this.geo(new THREE.SphereGeometry(radius * 1.55, 18, 12)), haloMat);
      haloMesh.position.set(x, y, z - 0.5);
      this.scene.add(haloMesh);
    }
    const mat = this.basic(0xf39a4f, { fog: false });
    const sun = new THREE.Mesh(this.geo(new THREE.SphereGeometry(radius, 20, 14)), mat);
    sun.position.set(x, y, z);
    this.scene.add(sun);
    return sun;
  }

  private addPottedPlant(parent: THREE.Object3D, x: number, y: number, z: number, scale = 1) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.scale.setScalar(scale);
    const potMat = this.lambert(0xc48256);
    const rimMat = this.lambert(0xd59668);
    const sageMat = this.lambert(COL.sage);
    const mossMat = this.lambert(COL.moss);
    this.addCylinder(group, 0.27, 0.2, 0.42, potMat, 0, 0.21, 0, 14);
    this.addCylinder(group, 0.31, 0.31, 0.1, rimMat, 0, 0.43, 0, 14);
    const b1 = this.addSphere(group, 0.34, sageMat, 0, 0.72, 0, 12, 9);
    b1.scale.set(1.05, 0.88, 1);
    const b2 = this.addSphere(group, 0.24, mossMat, -0.22, 0.62, 0.08, 10, 8);
    b2.scale.set(1, 0.9, 1);
    const b3 = this.addSphere(group, 0.22, sageMat, 0.23, 0.64, -0.05, 10, 8);
    b3.scale.set(1, 0.9, 1);
    parent.add(group);
    return group;
  }

  // ------------------------------------------------------------------ INTRO
  private buildIntro() {
    this.scene.fog = new THREE.Fog(0xdfc4a2, 46, 125);
    this.addSky([
      [0, "#9d959c"],
      [0.32, "#cbb5a6"],
      [0.44, "#ecd0ad"],
      [0.485, "#f6d3a1"],
      [0.505, "#f0b97a"],
      [0.58, "#d49a6c"],
      [1, "#c18a5f"],
    ]);
    this.addSun(17, 24, -58, 5.5);
    this.addClouds([
      { x: -17, y: 26, z: -34, s: 3.1, drift: 0.6 },
      { x: 13, y: 33, z: -40, s: 2.8, drift: 0.45 },
      { x: 22, y: 18, z: -38, s: 2.4, drift: 0.5 },
      { x: -9, y: 42, z: -42, s: 2.6, drift: 0.55 },
      { x: 2, y: 21, z: -46, s: 2.2, drift: 0.4 },
    ]);

    const hemi = new THREE.HemisphereLight(0xfff1dc, 0x4a382c, 1.15);
    const amb = new THREE.AmbientLight(0xffe8cf, 0.4);
    this.scene.add(hemi, amb);

    const sunLight = new THREE.DirectionalLight(0xffdfb4, 2.2);
    sunLight.position.set(9, 20, 16);
    sunLight.target.position.set(0, 2, 2.5);
    sunLight.castShadow = !this.mobile;
    if (sunLight.castShadow) {
      sunLight.shadow.mapSize.set(1024, 1024);
      const cam = sunLight.shadow.camera;
      cam.left = -9;
      cam.right = 9;
      cam.top = 9;
      cam.bottom = -9;
      cam.near = 1;
      cam.far = 70;
      sunLight.shadow.bias = -0.0008;
      sunLight.shadow.normalBias = 0.02;
    }
    this.scene.add(sunLight, sunLight.target);

    const city = new THREE.Group();
    this.scene.add(city);

    // Calle y acera
    this.addBox(city, 64, 0.4, 36, this.lambert(0x463a30), 0, -0.2, 8, false, true);
    this.addBox(city, 38, 0.3, 5.2, this.lambert(0xcbb794), 0, 0.15, 5.5, false, true);
    this.addBox(city, 38, 0.16, 0.28, this.lambert(0x8b765b), 0, 0.12, 8.12);
    this.addBox(city, 38, 0.1, 0.2, this.lambert(0xa38d6f), 0, 0.31, 2.95);
    // Paso de cebra
    for (let i = 0; i < 4; i++) {
      this.addBox(city, 4.6, 0.03, 0.42, this.lambert(0xd9ccb5), 0, 0.02, 9.7 + i * 0.95);
    }

    // Torre principal de oficinas
    const towerH = 38;
    const tower = this.addBuilding(city, 9, towerH, 6, 0, 0.3, 0, 4, 2, 14, 1);
    tower.receiveShadow = !this.mobile;

    // Edificios vecinos
    this.addBuilding(city, 8, 25, 7, -10.5, 0.3, -1, 3, 2, 9, 2);
    this.addBuilding(city, 8.5, 29, 7, 11.2, 0.3, 0, 3, 2, 10, 3);
    this.addBuilding(city, 7, 48, 6, 7.5, 0.3, -10.5, 3, 2, 17, 4);
    this.addBuilding(city, 9, 34, 8, -19.5, 0.3, -5, 4, 2, 12, 5);

    // Detalles de azotea
    const roofY = 0.3 + towerH;
    const parapetMat = this.lambert(0x97928a);
    this.addBox(city, 9.3, 0.55, 0.35, parapetMat, 0, roofY + 0.22, 2.85);
    this.addBox(city, 9.3, 0.55, 0.35, parapetMat, 0, roofY + 0.22, -2.85);
    this.addBox(city, 0.35, 0.55, 6.1, parapetMat, 4.48, roofY + 0.22, 0);
    this.addBox(city, 0.35, 0.55, 6.1, parapetMat, -4.48, roofY + 0.22, 0);

    const tank = new THREE.Group();
    tank.position.set(-2.2, roofY, -1.1);
    const legMat = this.lambert(0x4c443c);
    for (const [lx, lz] of [[-0.62, -0.5], [0.62, -0.5], [-0.62, 0.5], [0.62, 0.5]]) {
      this.addCylinder(tank, 0.07, 0.07, 0.9, legMat, lx, 0.45, lz, 8);
    }
    const tankMat = this.lambert(0xc9b28d);
    this.addCylinder(tank, 0.82, 0.82, 1.8, tankMat, 0, 1.8, 0, 18);
    const roofCap = this.addCylinder(tank, 0.9, 0.86, 0.18, this.lambert(0xb29b76), 0, 2.79, 0, 18);
    void roofCap;
    this.addCylinder(tank, 0.84, 0.84, 0.12, this.lambert(0x8a7a62), 0, 1.25, 0, 18);
    this.addCylinder(tank, 0.84, 0.84, 0.12, this.lambert(0x8a7a62), 0, 2.3, 0, 18);
    city.add(tank);

    const acMat = this.lambert(0xa8a196);
    const acDark = this.lambert(0x6f6a62);
    this.addBox(city, 1.5, 0.85, 1.0, acMat, 2.6, roofY + 0.43, -1.3, true);
    this.addCylinder(city, 0.32, 0.32, 0.08, acDark, 2.6, roofY + 0.9, -1.3, 14);
    this.addBox(city, 1.1, 0.6, 0.9, acMat, 0.9, roofY + 0.3, -2.0, true);

    const mast = new THREE.Group();
    mast.position.set(3.4, roofY, -2.1);
    const mastMat = this.lambert(0x3a332d);
    this.addCylinder(mast, 0.05, 0.07, 5.2, mastMat, 0, 2.6, 0, 8);
    this.addBox(mast, 1.5, 0.06, 0.06, mastMat, 0, 4.0, 0);
    this.addBox(mast, 1.0, 0.06, 0.06, mastMat, 0, 4.6, 0);
    this.addBox(mast, 0.66, 0.06, 0.06, mastMat, 0, 5.1, 0);
    const beacon = this.addSphere(mast, 0.11, this.basic(COL.fire), 0, 5.25, 0, 10, 8);
    beacon.castShadow = false;
    city.add(mast);

    // Plinto y entrada
    this.addBox(city, 9.1, 0.55, 0.16, this.lambert(0x7c776f), 0, 0.58, 3.04);
    this.buildEntrance(city);

    // Farola
    const lamp = new THREE.Group();
    lamp.position.set(-4.9, 0.3, 6.3);
    const darkMetal = this.lambert(0x322b26);
    this.addCylinder(lamp, 0.2, 0.26, 0.24, darkMetal, 0, 0.12, 0, 12);
    this.addCylinder(lamp, 0.07, 0.1, 4.0, darkMetal, 0, 2.1, 0, 10);
    this.addBox(lamp, 0.95, 0.08, 0.08, darkMetal, 0.42, 4.06, 0);
    this.addBox(lamp, 0.45, 0.16, 0.32, darkMetal, 0.84, 3.99, 0);
    const bulb = this.addBox(lamp, 0.3, 0.07, 0.22, this.basic(0xffe3ad), 0.84, 3.88, 0);
    bulb.castShadow = false;
    city.add(lamp);

    // Bolardos
    for (const bx of [-3.1, 3.1]) {
      this.addCylinder(city, 0.11, 0.13, 0.8, this.lambert(0x463d35), bx, 0.7, 7.55, 10);
      this.addCylinder(city, 0.12, 0.12, 0.12, this.lambert(COL.ember), bx, 0.92, 7.55, 10);
    }

    // Humo saliendo desde atrás del edificio
    const puffGeo = this.geo(new THREE.SphereGeometry(1, 10, 8));
    const smokeMats = [
      this.lambert(0xbdb6ac),
      this.lambert(0xa8a198),
      this.lambert(0xcfc8bd),
      this.lambert(0x8f8980),
    ];
    const count = this.mobile ? 28 : 40;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(puffGeo, smokeMats[i % smokeMats.length]);
      const baseScale = 0.55 + Math.random() * 0.75;
      mesh.scale.setScalar(baseScale);
      mesh.castShadow = false;
      this.scene.add(mesh);
      this.smoke.push({
        mesh,
        x0: (Math.random() - 0.5) * 6.4,
        y: 5 + Math.random() * 54,
        speed: 1.9 + Math.random() * 1.4,
        dir: Math.random() < 0.5 ? -1 : 1,
        baseScale,
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.4,
      });
    }

    // Momo
    this.rig.root.scale.setScalar(1.35);
    this.rig.root.visible = false;
    this.rig.root.position.set(-3.1, 0.3, 4.9);
  }

  private buildEntrance(parent: THREE.Object3D) {
    const doorGroup = new THREE.Group();
    doorGroup.position.set(0, 0.3, 3.16);
    parent.add(doorGroup);

    const arch = (halfW: number, straightH: number) => {
      const shape = new THREE.Shape();
      shape.moveTo(-halfW, 0);
      shape.lineTo(halfW, 0);
      shape.lineTo(halfW, straightH);
      shape.absarc(0, straightH, halfW, 0, Math.PI, false);
      shape.lineTo(-halfW, 0);
      return shape;
    };

    // Marco oscuro de fondo (contorno + hueco)
    const backShape = arch(1.12, 1.18);
    const backGeo = this.geo(new THREE.ExtrudeGeometry(backShape, { depth: 0.12, bevelEnabled: false, curveSegments: 24 }));
    const backMesh = new THREE.Mesh(backGeo, this.lambert(0x2a1e17));
    doorGroup.add(backMesh);

    // Marco ember
    const frameShape = arch(1.02, 1.14);
    const hole = new THREE.Path();
    const hw = 0.78;
    const hs = 1.0;
    hole.moveTo(hw, 0);
    hole.lineTo(hw, hs);
    hole.absarc(0, hs, hw, 0, Math.PI, false);
    hole.lineTo(-hw, 0);
    hole.closePath();
    frameShape.holes.push(hole);
    const frameGeo = this.geo(
      new THREE.ExtrudeGeometry(frameShape, {
        depth: 0.2,
        bevelEnabled: true,
        bevelSize: 0.025,
        bevelThickness: 0.025,
        bevelSegments: 2,
        curveSegments: 24,
      }),
    );
    const frameMesh = new THREE.Mesh(frameGeo, this.lambert(COL.ember));
    frameMesh.position.z = 0.07;
    frameMesh.castShadow = !this.mobile;
    doorGroup.add(frameMesh);

    // Escalón y felpudo
    this.addBox(parent, 2.5, 0.14, 0.62, this.lambert(0xb8a382), 0, 0.36, 3.62, false, true);
    this.addBox(parent, 1.55, 0.035, 0.62, this.lambert(0x8e6a4b), 0, 0.45, 4.08, false, true);

    // Toldo a rayas
    const stripeCanvas = document.createElement("canvas");
    stripeCanvas.width = 256;
    stripeCanvas.height = 64;
    const sctx = stripeCanvas.getContext("2d")!;
    sctx.fillStyle = "#fbf5e8";
    sctx.fillRect(0, 0, 256, 64);
    sctx.fillStyle = "#f3b04a";
    for (let i = 0; i < 8; i++) sctx.fillRect(i * 32, 0, 16, 64);
    sctx.strokeStyle = "#241b14";
    sctx.lineWidth = 8;
    sctx.strokeRect(4, 4, 248, 56);
    const stripeTex = this.canvasTexture(stripeCanvas);
    const awningMat = this.mat(new THREE.MeshLambertMaterial({ map: stripeTex, side: THREE.DoubleSide }));
    const awning = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(3.1, 1.14)), awningMat);
    awning.position.set(0, 3.12, 3.55);
    awning.rotation.x = -1.05;
    awning.castShadow = !this.mobile;
    parent.add(awning);

    // Cartel ENTRADA
    const signCanvas = document.createElement("canvas");
    signCanvas.width = 512;
    signCanvas.height = 160;
    const gctx = signCanvas.getContext("2d")!;
    gctx.clearRect(0, 0, 512, 160);
    this.roundRect(gctx, 8, 8, 496, 144, 34);
    gctx.fillStyle = "#fbf5e8";
    gctx.fill();
    gctx.lineWidth = 12;
    gctx.strokeStyle = "#241b14";
    gctx.stroke();
    gctx.fillStyle = "#ed6a36";
    gctx.beginPath();
    gctx.arc(74, 80, 15, 0, Math.PI * 2);
    gctx.fill();
    gctx.fillStyle = "#241b14";
    gctx.font = "800 86px 'Bricolage Grotesque', 'Trebuchet MS', sans-serif";
    gctx.textAlign = "center";
    gctx.textBaseline = "middle";
    gctx.fillText("ENTRADA", 286, 86);
    const signTex = this.canvasTexture(signCanvas);
    const signMat = this.meshSignMaterial(signTex);
    const sign = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(2.0, 0.64)), signMat);
    sign.position.set(0, 3.82, 3.12);
    parent.add(sign);
    this.addBox(parent, 2.1, 0.74, 0.1, this.lambert(0x3a2c21), 0, 3.82, 3.06);

    // Macetas junto a la puerta
    this.addPottedPlant(parent, -1.85, 0.3, 3.86, 0.95);
    this.addPottedPlant(parent, 1.85, 0.3, 3.86, 0.95);
  }

  private meshSignMaterial(tex: THREE.Texture) {
    return this.mat(new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  }

  private updateIntro(t: number, dt: number) {
    this.updateAmbient(t, dt);

    const pan = easeInOut(clamp01(t / 2.8));
    const dStart = fitDistance(34, this.aspect, 11, 14);
    const dFinal = fitDistance(34, this.aspect, 7.4, 6.6);
    const push = 1 - 0.06 * easeInOut(clamp01((t - 4.05) / 1.35));
    this.tmpA.set(0, 34, 0).lerp(this.tmpB.set(0, 2.0, 2.3), pan);
    this.camTarget.copy(this.tmpA);
    this.tmpA.set(0.18, 1.12, 0.85).normalize();
    this.tmpB.set(0.2, 0.2, 1).normalize();
    this.camDir.copy(this.tmpA).lerp(this.tmpB, pan).normalize();
    const dist = lerp(dStart, dFinal, pan) * push;
    this.camera.position.copy(this.camTarget).addScaledVector(this.camDir, dist);
    this.camera.lookAt(this.camTarget);

    this.enterBuilding(t, dt);
  }

  private pose(t: number, dt: number, part: Partial<RatPose>) {
    this.rig.animate({ speed: 0, spraying: false, heat: false, cheer: false, blocked: false, dancing: false, ...part }, t, dt);
  }

  /**
   * Cada uno llega a su manera: Momo corre, el Científico va a grandes saltos y
   * se para a mirar el edificio, y Nickolai entra deslizándose y se gira a cámara.
   */
  private enterBuilding(t: number, dt: number) {
    const { root } = this.rig;
    const runStart = 2.35;
    const runEnd = 4.0;
    const enterEnd = 4.85;
    root.visible = t >= runStart && t < enterEnd;
    if (!root.visible) return;
    if (t < runEnd) {
      const p = (t - runStart) / (runEnd - runStart);
      root.scale.setScalar(1.35);
      if (this.hero === "mouse") {
        root.position.set(lerp(-3.15, -0.06, p), 0.3, lerp(5.05, 4.05, p));
        root.rotation.set(0, Math.atan2(3.09, -1.0), 0);
        this.pose(t, dt, { speed: 1 });
      } else if (this.hero === "rabbit") {
        const go = clamp01(p / 0.78);
        const hop = Math.abs(Math.sin(go * Math.PI * 3));
        root.position.set(lerp(-3.15, -0.06, go), 0.3 + hop * 0.55, lerp(5.05, 4.05, go));
        root.rotation.set(-hop * 0.12, lerp(Math.atan2(3.09, -1.0), Math.PI, clamp01((p - 0.78) / 0.15)), 0);
        this.pose(t, dt, go < 1 ? { speed: 0.35 } : { heat: true });
      } else {
        const go = clamp01(p / 0.6);
        const slide = 1 - (1 - go) ** 3;
        root.position.set(lerp(3.3, 0.05, slide), 0.3, lerp(4.75, 4.05, slide));
        root.rotation.set(0, lerp(-Math.PI / 2 - 0.2, 0.12, easeInOut(clamp01((p - 0.5) / 0.22))), (1 - go) * -0.16);
        this.pose(t, dt, go < 0.8 ? { speed: 1 } : {});
      }
      return;
    }
    const q = (t - runEnd) / (enterEnd - runEnd);
    root.position.set(lerp(-0.06, 0, q), 0.3 + Math.sin(q * Math.PI) * (this.hero === "fox" ? 0.12 : 0.3), lerp(4.05, 3.36, q));
    const from = this.hero === "mouse" ? 1.88 : this.hero === "fox" ? 0.12 : Math.PI;
    root.rotation.set(0, lerp(from, Math.PI, clamp01(q / 0.28)), 0);
    root.scale.setScalar(1.35 * (1 - 0.66 * easeInOut(q)));
    this.pose(t, dt, { speed: 0.55 });
  }

  // ------------------------------------------------------------------- ROOF
  private buildRoof() {
    this.scene.fog = new THREE.Fog(0xe2b98d, 46, 118);
    this.addSky([
      [0, "#8f8a97"],
      [0.28, "#c4ada2"],
      [0.41, "#eac6a4"],
      [0.47, "#f6ca93"],
      [0.5, "#f3ab69"],
      [0.56, "#e18b55"],
      [1, "#b36f4d"],
    ]);
    this.addSun(3.6, 5.0, -56, 4.4);
    this.addClouds([
      { x: -17, y: 15, z: -34, s: 3.0, drift: 0.55 },
      { x: -6, y: 21, z: -42, s: 2.4, drift: 0.4 },
      { x: 17, y: 19, z: -38, s: 2.7, drift: 0.5 },
      { x: 4, y: 27, z: -46, s: 2.2, drift: 0.35 },
    ]);

    this.scene.add(new THREE.HemisphereLight(0xffe3c4, 0x4a3328, 1.15));
    this.scene.add(new THREE.AmbientLight(0xffdcc0, 0.34));
    const sunset = new THREE.DirectionalLight(0xffbd82, 2.35);
    sunset.position.set(-7, 10, 9);
    sunset.target.position.set(0, 0.5, 0);
    sunset.castShadow = !this.mobile;
    if (sunset.castShadow) {
      sunset.shadow.mapSize.set(1024, 1024);
      const cam = sunset.shadow.camera;
      cam.left = -9;
      cam.right = 9;
      cam.top = 9;
      cam.bottom = -9;
      cam.near = 1;
      cam.far = 45;
      sunset.shadow.bias = -0.0008;
      sunset.shadow.normalBias = 0.02;
    }
    this.scene.add(sunset, sunset.target);

    // Skyline lejano de oficinas
    const skyline = new THREE.Group();
    this.scene.add(skyline);
    const bldgs: Array<[number, number, number, number, number]> = [
      [-24, -27, 7, 2.4, 4],
      [-16, -25, 6, 3.4, 4],
      [-9, -30, 7, 4.0, 5],
      [-1, -31, 6, 2.7, 4],
      [6, -28, 7, 4.2, 5],
      [14, -26, 6, 3.2, 4],
      [21, -29, 7, 3.8, 5],
      [28, -27, 8, 2.5, 4],
      [-31, -30, 8, 3.6, 5],
    ];
    bldgs.forEach(([x, z, w, topH, floors], i) => {
      const h = topH + 8;
      this.addBuilding(skyline, w, h, 6, x, -8, z, 3, 2, floors, 11 + i * 2);
    });

    // Suelo de la azotea con losas
    const tileCanvas = document.createElement("canvas");
    tileCanvas.width = 256;
    tileCanvas.height = 256;
    const tctx = tileCanvas.getContext("2d")!;
    const shades = ["#c9b28d", "#c3ab85", "#cdb792", "#c5ad87"];
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        tctx.fillStyle = shades[i * 2 + j];
        tctx.fillRect(i * 128, j * 128, 128, 128);
      }
    }
    tctx.strokeStyle = "#a98f6c";
    tctx.lineWidth = 6;
    for (let i = 0; i <= 2; i++) {
      tctx.beginPath();
      tctx.moveTo(i * 128, 0);
      tctx.lineTo(i * 128, 256);
      tctx.stroke();
      tctx.beginPath();
      tctx.moveTo(0, i * 128);
      tctx.lineTo(256, i * 128);
      tctx.stroke();
    }
    const tileTex = this.canvasTexture(tileCanvas);
    tileTex.wrapS = THREE.RepeatWrapping;
    tileTex.wrapT = THREE.RepeatWrapping;
    tileTex.repeat.set(7, 5);
    this.addBox(this.scene, 26, 0.8, 18, this.lambert(0xb29a78), 0, -0.4, 0, false, true);
    const floor = new THREE.Mesh(
      this.geo(new THREE.PlaneGeometry(26, 18)),
      this.lambert(0xffffff, { map: tileTex }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.012;
    floor.receiveShadow = !this.mobile;
    this.scene.add(floor);

    // Pretil trasero y laterales
    const parapetMat = this.lambert(0xb3a082);
    const capMat = this.lambert(0xd2be9f);
    this.addBox(this.scene, 26, 1.15, 0.55, parapetMat, 0, 0.575, -8.72, true, true);
    this.addBox(this.scene, 26, 0.14, 0.76, capMat, 0, 1.22, -8.72, true, true);
    for (const sx of [-12.72, 12.72]) {
      this.addBox(this.scene, 0.55, 1.15, 18, parapetMat, sx, 0.575, 0, true, true);
      this.addBox(this.scene, 0.76, 0.14, 18, capMat, sx, 1.22, 0, true, true);
    }
    this.addBox(this.scene, 26, 0.08, 0.6, this.lambert(0x857158), 0, 0.04, -8.7);

    // Tanque de agua
    const tank = new THREE.Group();
    tank.position.set(-8.6, 0, -6.1);
    const legMat = this.lambert(0x4c443c);
    for (const [lx, lz] of [[-0.8, -0.65], [0.8, -0.65], [-0.8, 0.65], [0.8, 0.65]]) {
      this.addBox(tank, 0.14, 1.1, 0.14, legMat, lx, 0.55, lz, true);
    }
    this.addCylinder(tank, 1.3, 1.3, 2.5, this.lambert(COL.clay), 0, 2.35, 0, 20);
    this.addCylinder(tank, 1.34, 1.34, 0.16, this.lambert(0x8f7a5e), 0, 1.55, 0, 20);
    this.addCylinder(tank, 1.34, 1.34, 0.16, this.lambert(0x8f7a5e), 0, 3.1, 0, 20);
    this.addCylinder(tank, 0.1, 1.46, 0.75, this.lambert(0xa48d6b), 0, 3.98, 0, 20);
    this.scene.add(tank);

    // Aire acondicionado
    const ac = new THREE.Group();
    ac.position.set(8.2, 0, -6.0);
    this.addBox(ac, 2.5, 1.65, 1.7, this.lambert(0xa8a196), 0, 0.83, 0, true, true);
    this.addBox(ac, 2.7, 0.16, 1.9, this.lambert(0x8f8a81), 0, 1.72, 0, true);
    const fan = this.addCylinder(ac, 0.6, 0.6, 0.12, this.lambert(0x5d5850), 0, 1.85, 0, 18);
    void fan;
    for (let i = 0; i < 4; i++) {
      this.addBox(ac, 1.9, 0.08, 0.06, this.lambert(0x6f6a62), 0, 0.35 + i * 0.3, 0.87);
    }
    this.scene.add(ac);

    // Antena
    const mast = new THREE.Group();
    mast.position.set(11.0, 0, -7.1);
    const mastMat = this.lambert(0x3a332d);
    this.addCylinder(mast, 0.06, 0.09, 5.4, mastMat, 0, 2.7, 0, 8);
    this.addBox(mast, 1.7, 0.07, 0.07, mastMat, 0, 4.1, 0);
    this.addBox(mast, 1.1, 0.07, 0.07, mastMat, 0, 4.75, 0);
    this.addBox(mast, 0.7, 0.07, 0.07, mastMat, 0, 5.3, 0);
    const beacon = this.addSphere(mast, 0.12, this.basic(COL.ember), 0, 5.46, 0, 10, 8);
    beacon.castShadow = false;
    this.scene.add(mast);

    // Guirnalda de luces entre tanque y antena
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-8.4, 4.1, -6.1),
      new THREE.Vector3(1.2, 2.7, -7.2),
      new THREE.Vector3(10.9, 5.0, -7.1),
    );
    const wireGeo = this.geo(new THREE.BufferGeometry().setFromPoints(curve.getPoints(36)));
    const wireMat = this.mat(new THREE.LineBasicMaterial({ color: 0x3a3028, transparent: true, opacity: 0.7 }));
    this.scene.add(new THREE.Line(wireGeo, wireMat));
    const bulbGeo = this.geo(new THREE.SphereGeometry(0.095, 8, 6));
    const bulbMats = [this.basic(COL.ember), this.basic(COL.fire), this.basic(COL.cream)];
    for (let i = 0; i < 10; i++) {
      const p = curve.getPoint(0.07 + i * 0.095);
      const mesh = new THREE.Mesh(bulbGeo, bulbMats[i % bulbMats.length]);
      mesh.position.copy(p);
      this.scene.add(mesh);
      this.bulbs.push({ mesh, baseY: p.y, phase: i * 0.7 });
    }

    // Plantas y ventilación
    this.addPottedPlant(this.scene, -4.9, 0, -7.7, 1.25);
    this.addPottedPlant(this.scene, 4.6, 0, -7.7, 1.15);
    this.addBox(this.scene, 1.2, 0.85, 1.0, this.lambert(0x9d978d), -2.2, 0.43, -7.8, true);
    this.addBox(this.scene, 1.36, 0.12, 1.14, this.lambert(0x8a857c), -2.2, 0.9, -7.8, true);

    // Sombra suave del queso
    const shadowMat = this.basic(COL.ink, { transparent: true, opacity: 0.2, depthWrite: false });
    const shadow = new THREE.Mesh(this.geo(new THREE.CircleGeometry(2.45, 36)), shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(1.35, 0.025, -0.45);
    this.scene.add(shadow);

    if (this.hero === "rabbit") this.buildCarrots(1.35, -0.45);
    else if (this.hero === "fox") this.buildPopsicle(1.35, -0.45);
    else this.buildCheese(1.35, 0, -0.45);

    // Destellos alrededor del queso
    const sparkGeo = this.geo(new THREE.OctahedronGeometry(0.11, 0));
    const sparkMats = [this.basic(0xfff1d0), this.basic(COL.ember)];
    const sparkPos: Array<[number, number, number]> = [
      [-0.6, 2.4, 0.8], [3.2, 2.1, 0.2], [2.7, 3.2, -0.6], [0.2, 3.6, -0.4], [2.0, 2.7, 1.3], [-0.9, 3.0, -0.2],
    ];
    sparkPos.forEach(([x, y, z], i) => {
      const mesh = new THREE.Mesh(sparkGeo, sparkMats[i % sparkMats.length]);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.sparkles.push({ mesh, base: new THREE.Vector3(x, y, z), phase: i * 1.1 });
    });

    // Corazones
    const hShape = new THREE.Shape();
    hShape.moveTo(0, 0.5);
    hShape.bezierCurveTo(0, 0.92, 0.72, 0.92, 0.72, 0.36);
    hShape.bezierCurveTo(0.72, -0.08, 0, -0.4, 0, -0.85);
    hShape.bezierCurveTo(0, -0.4, -0.72, -0.08, -0.72, 0.36);
    hShape.bezierCurveTo(-0.72, 0.92, 0, 0.92, 0, 0.5);
    const heartGeo = this.geo(
      new THREE.ExtrudeGeometry(hShape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelSize: 0.05,
        bevelThickness: 0.05,
        bevelSegments: 2,
        curveSegments: 10,
      }),
    );
    const heartSpecs: Array<[number, number, number, number]> = [
      [-1.85, 1.95, COL.fire, 0],
      [-0.95, 2.1, 0xd9552c, 0.34],
      [-1.4, 2.0, COL.fire, 0.67],
    ];
    for (const [x, z, color, phase] of heartSpecs) {
      const mat = this.basic(color, { transparent: true, opacity: 0, depthWrite: false });
      const mesh = new THREE.Mesh(heartGeo, mat);
      mesh.visible = false;
      mesh.scale.setScalar(0.26);
      mesh.position.set(x, 1.9, z);
      this.scene.add(mesh);
      this.hearts.push({ mesh, mat, phase, x, z });
    }

    // Momo entra corriendo
    this.rig.root.scale.setScalar(1.7);
    this.rig.root.position.set(-4.4, 0.03, 1.85);
    this.rig.root.visible = true;
  }

  /** Cosecha gigante: tres zanahorias como troncos y una de pie. */
  private buildCarrots(x: number, z: number) {
    const pile = new THREE.Group();
    pile.position.set(x - 0.35, 0, z);
    pile.scale.setScalar(0.9);
    this.scene.add(pile);
    const skins = [this.lambert(0xee8434), this.lambert(0xf2954a), this.lambert(0xe2762a)];
    const groove = this.lambert(0xc9651f);
    const leaves = [this.lambert(0x6f9c4e), this.lambert(0x8dba63)];
    const carrot = (length: number, radius: number, skin: THREE.Material) => {
      const group = new THREE.Group();
      // Perfil torneado: hombros redondos y punta fina.
      const profile = [[0.02, 0], [0.2, 0.05], [0.5, 0.3], [0.78, 0.62], [0.95, 0.86], [0.97, 0.94], [0.8, 0.99], [0, 1]].map(([r, h]) => new THREE.Vector2(r * radius, h * length));
      const mesh = new THREE.Mesh(this.geo(new THREE.LatheGeometry(profile, 24)), skin);
      mesh.castShadow = mesh.receiveShadow = !this.mobile;
      group.add(mesh);
      [0.42, 0.6, 0.74, 0.86].forEach((h, i) => {
        const r = radius * [0.65, 0.78, 0.88, 0.955][i];
        const ring = new THREE.Mesh(this.geo(new THREE.TorusGeometry(r, 0.022, 6, 14, 1.5 + i * 0.3)), groove);
        ring.position.y = h * length;
        ring.rotation.set(Math.PI / 2, 0, i * 1.9);
        group.add(ring);
      });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const leaf = this.addSphere(group, 0.5, leaves[i % 2], Math.cos(a) * radius * 0.34, length + radius * 0.72, Math.sin(a) * radius * 0.34, 8, 6);
        leaf.scale.set(radius * 0.3, radius * 1.9, radius * 0.3);
        leaf.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
      }
      pile.add(group);
      return group;
    };
    const lay = (group: THREE.Group, px: number, py: number, pz: number, turn: number) => {
      group.position.set(px, py, pz);
      group.rotation.set(0, turn, -Math.PI / 2);
    };
    lay(carrot(3.5, 0.72, skins[0]), -1.55, 0.66, -0.85, 0.05);
    lay(carrot(3.3, 0.68, skins[1]), -1.35, 0.62, 0.55, -0.06);
    lay(carrot(3.2, 0.66, skins[2]), -1.4, 1.72, -0.15, 0.02);
    const up = carrot(2.1, 0.42, skins[1]);
    up.position.set(-1.62, 0.1, -1.35);
    up.rotation.z = 0.16;
  }

  /** Paleta helada roja en su cubo de hielo, con mordisco y goterones. */
  private buildPopsicle(x: number, z: number) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = -0.18;
    this.scene.add(group);
    const red = this.lambert(0xdf4338, { emissive: 0x5a0f0a });
    const deep = this.lambert(0xb92d2b);
    const shine = this.basic(0xffb3a3, { transparent: true, opacity: 0.6, depthWrite: false });
    const wood = this.lambert(0xe6c48f);
    const ice = this.lambert(0xcfeaf4, { transparent: true, opacity: 0.86 });
    // Cubo de madera con aros y hielo.
    this.addCylinder(group, 1.45, 1.2, 0.85, this.lambert(0xa87a4b), 0, 0.43, 0, 22);
    for (const y of [0.18, 0.68]) this.addCylinder(group, 1.27 + y * 0.29, 1.25 + y * 0.29, 0.1, this.lambert(0x5b5f63), 0, y, 0, 22);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4;
      const r = 0.3 + (i % 4) * 0.27;
      const cube = this.addBox(group, 0.42, 0.42, 0.42, ice, Math.cos(a) * r, 0.92 + (i % 3) * 0.08, Math.sin(a) * r, true);
      cube.rotation.set(i, i * 1.7, i * 0.6);
    }
    const pop = new THREE.Group();
    pop.position.y = 0.6;
    pop.rotation.z = -0.09;
    group.add(pop);
    this.addBox(pop, 0.36, 1.5, 0.16, wood, 0, 0.6, 0, true);
    const body = new THREE.Mesh(this.geo(new THREE.CapsuleGeometry(0.92, 1.15, 8, 26)), red);
    body.position.y = 2.25;
    body.scale.z = 0.42;
    body.castShadow = body.receiveShadow = !this.mobile;
    pop.add(body);
    for (const sx of [-0.4, 0, 0.4]) {
      const rib = new THREE.Mesh(this.geo(new THREE.CapsuleGeometry(0.085, 1.2, 4, 10)), deep);
      rib.position.set(sx, 2.15, 0.36 - Math.abs(sx) * 0.08);
      rib.scale.z = 0.45;
      pop.add(rib);
    }
    const glint = new THREE.Mesh(this.geo(new THREE.CapsuleGeometry(0.07, 0.75, 4, 10)), shine);
    glint.position.set(-0.64, 2.5, 0.3);
    glint.scale.z = 0.3;
    pop.add(glint);
    // Goterones del borde inferior.
    for (const [dx, len] of [[-0.55, 0.3], [-0.15, 0.48], [0.42, 0.36]] as const) {
      const drip = new THREE.Mesh(this.geo(new THREE.CapsuleGeometry(0.1, len, 4, 10)), red);
      drip.position.set(dx, 1.42 - len / 2, 0.14);
      pop.add(drip);
    }
  }

  private buildCheese(x: number, y: number, z: number) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    this.scene.add(group);

    const radius = 2.0;
    const height = 1.85;
    const cutStart = -1.72;
    const cutLen = 1.0;
    const a0 = cutStart + cutLen;
    const a1 = cutStart + Math.PI * 2;
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(Math.cos(a0) * radius, Math.sin(a0) * radius);
    shape.absarc(0, 0, radius, a0, a1, false);
    shape.lineTo(0, 0);

    const geo = this.geo(
      new THREE.ExtrudeGeometry(shape, {
        depth: height,
        bevelEnabled: true,
        bevelSize: 0.07,
        bevelThickness: 0.07,
        bevelSegments: 3,
        curveSegments: 32,
      }),
    );
    const cheeseMat = this.lambert(0xf4c158);
    const body = new THREE.Mesh(geo, cheeseMat);
    body.rotation.x = -Math.PI / 2;
    body.castShadow = !this.mobile;
    body.receiveShadow = !this.mobile;
    group.add(body);

    // Agujeros en la tapa (coordenadas mundo x,z)
    const holeMat = this.lambert(0xcf8f2f);
    const holeInnerMat = this.lambert(0xa86a1e);
    const topHoles: Array<[number, number, number]> = [
      [-0.82, 0.32, 0.3],
      [-0.38, -0.78, 0.24],
      [0.52, -0.52, 0.26],
      [-1.18, -0.2, 0.17],
      [0.12, 0.3, 0.14],
    ];
    for (const [hx, hz, hr] of topHoles) {
      const rim = new THREE.Mesh(
        this.geo(new THREE.CylinderGeometry(hr, hr * 0.9, 0.02, 18)),
        holeMat,
      );
      rim.position.set(hx, height + 0.075, hz);
      group.add(rim);
      const inner = new THREE.Mesh(
        this.geo(new THREE.CylinderGeometry(hr * 0.55, hr * 0.45, 0.02, 14)),
        holeInnerMat,
      );
      inner.position.set(hx + hr * 0.16, height + 0.082, hz + hr * 0.12);
      group.add(inner);
    }

    // Agujeros laterales (discos oscuros pegados al muro curvo)
    const sideHoleGeo = this.geo(new THREE.SphereGeometry(1, 12, 10));
    const sideHoles: Array<[number, number, number, number]> = [
      [-85, 0.62, 0.42, 0.32],
      [-48, 1.22, 0.35, 0.26],
      [-18, 0.58, 0.38, 0.3],
      [18, 1.25, 0.32, 0.25],
      [165, 0.75, 0.36, 0.28],
      [-118, 1.22, 0.28, 0.22],
    ];
    for (const [deg, hy, sx, sy] of sideHoles) {
      const a = THREE.MathUtils.degToRad(deg);
      const nx = Math.cos(a);
      const nz = Math.sin(a);
      const disc = new THREE.Mesh(sideHoleGeo, holeMat);
      disc.position.set(nx * (radius - 0.01), hy, nz * (radius - 0.01));
      disc.scale.set(sx, sy, 0.09);
      disc.rotation.y = Math.atan2(nx, nz);
      group.add(disc);
    }

    // Brillo en la tapa
    const shine = new THREE.Mesh(
      this.geo(new THREE.CircleGeometry(0.34, 20)),
      this.basic(0xffe9b0, { transparent: true, opacity: 0.5, depthWrite: false }),
    );
    shine.rotation.x = -Math.PI / 2;
    shine.scale.set(1.7, 0.55, 1);
    shine.position.set(-0.35, height + 0.095, -0.05);
    group.add(shine);
  }

  private updateRoof(t: number, dt: number) {
    this.updateAmbient(t, dt);

    // Cámara con leve acercamiento
    const move = easeInOut(clamp01(t / 9));
    this.camTarget.set(0.25, 2.5, 0.25);
    this.tmpA.set(0.18 - 0.07 * move, 0.23, 1).normalize();
    this.camDir.copy(this.tmpA);
    const baseDist = fitDistance(34, this.aspect, 6.9, 6.8);
    const dist = baseDist * (1.13 - 0.15 * move);
    this.camera.position.copy(this.camTarget).addScaledVector(this.camDir, dist);
    this.camera.lookAt(this.camTarget);

    // Llega, descubre su premio y lo celebra con su propio baile.
    const { root } = this.rig;
    const runEnd = this.hero === "fox" ? 1.7 : 1.45;
    const cheerEnd = runEnd + 0.6;
    root.visible = true;
    root.scale.setScalar(1.7);
    if (t < runEnd) {
      const p = clamp01(t / runEnd);
      const hop = this.hero === "rabbit" ? Math.abs(Math.sin(p * Math.PI * 4)) * 0.5 : 0;
      root.rotation.set(-hop * 0.15, Math.PI / 2, 0);
      root.position.set(lerp(-4.4, -1.4, easeInOut(p)), 0.03 + hop, 1.85);
      this.pose(t, dt, { speed: this.hero === "rabbit" ? 0.35 : this.hero === "fox" ? 0.6 : 1 });
    } else if (t < cheerEnd) {
      const p = clamp01((t - runEnd) / (cheerEnd - runEnd));
      root.rotation.set(0, lerp(Math.PI / 2, 0.22, easeInOut(p)), 0);
      root.position.set(-1.4, 0.03 + Math.sin(p * Math.PI) * (this.hero === "fox" ? 0.08 : 0.35), 1.85);
      this.pose(t, dt, this.hero === "fox" ? {} : { cheer: true });
    } else if (this.hero === "fox") {
      // Nickolai no salta: se balancea, da una vuelta y sigue como si nada.
      const beat = t - cheerEnd;
      const spin = easeInOut(clamp01((beat % 5 - 3.6) / 0.9)) * Math.PI * 2;
      root.rotation.set(0, 0.22 + Math.sin(beat * 1.7) * 0.3 + spin, 0);
      root.position.set(-1.4 + Math.sin(beat * 1.7) * 0.2, 0.03, 1.85);
      this.pose(t, dt, { dancing: true });
    } else {
      const high = this.hero === "rabbit" ? 0.42 : 0.12;
      root.rotation.set(0, 0.22 + Math.sin(t * 3.1) * 0.26, this.hero === "rabbit" ? Math.sin(t * 5.2) * 0.1 : 0);
      root.position.set(-1.4 + Math.sin(t * 1.9) * 0.1, 0.03 + Math.abs(Math.sin(t * 5.2)) * high, 1.85);
      this.pose(t, dt, { cheer: true });
    }

    // Corazones
    for (const h of this.hearts) {
      if (t < 1.95) {
        h.mesh.visible = false;
        continue;
      }
      const age = t - 1.95;
      const cycle = (age / 2.4 + h.phase) % 1;
      const fadeIn = clamp01(cycle / 0.18);
      const fadeOut = clamp01((1 - cycle) / 0.3);
      h.mesh.visible = true;
      h.mesh.position.set(
        h.x + Math.sin(age * 2 + h.phase * 6) * 0.18,
        1.7 + cycle * 2.15,
        h.z,
      );
      h.mesh.rotation.y = Math.sin(age * 2.4 + h.phase * 5) * 0.5;
      h.mesh.rotation.z = Math.sin(age * 3 + h.phase * 4) * 0.16;
      const sc = 0.24 + Math.sin(cycle * Math.PI) * 0.09;
      h.mesh.scale.setScalar(sc);
      h.mat.opacity = Math.min(fadeIn, fadeOut);
    }

    // Destellos
    for (const s of this.sparkles) {
      s.mesh.position.y = s.base.y + Math.sin(t * 2.2 + s.phase) * 0.22;
      s.mesh.rotation.y = t * 1.6 + s.phase;
      s.mesh.rotation.x = t * 1.1 + s.phase;
      const sc = 0.72 + 0.36 * Math.sin(t * 3.1 + s.phase * 2);
      s.mesh.scale.setScalar(sc);
    }

    // Guirnalda
    for (const b of this.bulbs) {
      b.mesh.position.y = b.baseY + Math.sin(t * 1.8 + b.phase) * 0.035;
    }
  }

  // ---------------------------------------------------------------- ambient
  private updateAmbient(t: number, dt: number) {
    for (const c of this.clouds) {
      c.group.position.x = c.x + Math.sin(t * c.drift * 0.35 + c.phase) * 1.4;
    }

    for (const p of this.smoke) {
      p.y += p.speed * dt;
      if (p.y > 60) {
        p.y = 5 + Math.random() * 2.5;
        p.x0 = (Math.random() - 0.5) * 6.4;
        p.dir = Math.random() < 0.5 ? -1 : 1;
        p.speed = 1.9 + Math.random() * 1.4;
      }
      const h = Math.max(0, p.y - 5);
      const rise = h / 55;
      const spread = Math.pow(h, 1.22) * 0.052;
      p.mesh.position.set(
        p.x0 + p.dir * spread + Math.sin(t * 0.55 + p.phase) * 0.35,
        p.y,
        -6.3 + Math.sin(t * 0.4 + p.phase) * 0.3,
      );
      p.mesh.scale.setScalar(p.baseScale * (0.72 + rise * 1.45));
      p.mesh.rotation.y = t * p.spin + p.phase;
      p.mesh.rotation.x = Math.sin(t * 0.3 + p.phase) * 0.25;
    }
  }

  /** Foto del momento. Se dibuja y se copia seguido: después el lienzo se vacía. */
  snapshot(): HTMLCanvasElement {
    this.renderer.render(this.scene, this.camera);
    const source = this.renderer.domElement;
    const copy = document.createElement("canvas");
    copy.width = source.width;
    copy.height = source.height;
    copy.getContext("2d")!.drawImage(source, 0, 0);
    return copy;
  }

  // ------------------------------------------------------------------- loop
  private tick = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.tick);
    const rawDt = this.clock.getDelta();
    const dt = Math.min(0.05, rawDt);
    this.elapsed += Math.min(0.5, rawDt);
    const t = this.elapsed;
    if (this.kind === "intro") this.updateIntro(t, dt);
    else this.updateRoof(t, dt);
    this.renderer.render(this.scene, this.camera);
  };
}

import { mergeSolid, settleFaces } from "./mergeSolid";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { roundBox } from "./roundBox";
import { ball, dish, tube } from "./thrift";

/** Radio, en metros, por debajo del cual una pieza se ve chica. */
const SMALL = 0.12;

/**
 * Tiny helper for building the office out of primitive shapes.
 * Every mesh it creates is later baked into a single vertex-coloured batch,
 * so these helpers favour simplicity over draw-call economy.
 */
export class Builder {
  readonly mobile: boolean;
  readonly unitBox = new THREE.BoxGeometry(1, 1, 1);
  readonly unitSphere: THREE.BufferGeometry;
  /** Versiones ligeras para piezas diminutas (tiradores, luces, pétalos). */
  private readonly tinySphere: THREE.BufferGeometry;
  private readonly tinyCylinder: THREE.BufferGeometry;
  /** En el teléfono, lo más chico ocupa pocos píxeles: le bastan diez lados. */
  private readonly smallSphere: THREE.BufferGeometry;
  private readonly smallCylinder: THREE.BufferGeometry;
  readonly unitCylinder: THREE.BufferGeometry;
  readonly unitCone = new THREE.ConeGeometry(0.5, 1, 12);
  readonly unitPlane = new THREE.PlaneGeometry(1, 1);
  readonly unitGable: THREE.BufferGeometry;
  private cache = new Map<string, THREE.Material>();
  private shapes = new Map<string, THREE.BufferGeometry>();
  private stamps = new Map<string, THREE.BufferGeometry>();
  private inked: THREE.MeshLambertMaterial | null = null;

  /** `fine`: curvas más lisas, para los minijuegos, que se ven de muy cerca. */
  constructor(mobile: boolean, readonly fine = false) {
    this.unitBox.userData.flat = true;
    this.mobile = mobile;
    const n = !fine ? 14 : mobile ? 20 : 28;
    this.unitSphere = ball(0.5, n, fine ? Math.round(n * 0.7) : 10);
    this.unitCylinder = tube(0.5, 0.5, 1, n);
    this.tinySphere = ball(0.5, fine ? 10 : 7, fine ? 8 : 5);
    this.tinyCylinder = tube(0.5, 0.5, 1, fine ? 12 : 8);
    const thrifty = mobile && !fine;
    this.smallSphere = thrifty ? ball(0.5, 10, 7) : this.unitSphere;
    this.smallCylinder = thrifty ? tube(0.5, 0.5, 1, 10) : this.unitCylinder;
    const shape = new THREE.Shape();
    shape.moveTo(-0.5, 0);
    shape.lineTo(0.5, 0);
    shape.lineTo(0, 1);
    shape.closePath();
    this.unitGable = mergeVertices(new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }));
    this.unitGable.translate(0, 0, -0.5);
  }

  private slim: Builder | null = null;
  /** El mismo constructor con piezas de pocas caras: para flores y hojas, que son miles y se ven chicas. */
  /** Algo que se repite mucho: se construye y funde una vez, y cada copia es una sola pieza. */
  stamp(parent: THREE.Object3D, key: string, build: (into: THREE.Group) => void): THREE.Mesh {
    let geometry = this.stamps.get(key);
    if (!geometry) {
      const loose = new THREE.Group(), parts: THREE.Mesh[] = [];
      build(loose); loose.updateMatrixWorld(true);
      loose.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
      settleFaces(parts);
      this.stamps.set(key, geometry = mergeSolid(parts) ?? new THREE.BufferGeometry());
      // Copa y tronco por separado: es lo que se mira para saber si tapa a quien juega.
      geometry.userData.parts = parts.map((part) => { if (!part.geometry.boundingBox) part.geometry.computeBoundingBox(); return part.geometry.boundingBox!.clone().applyMatrix4(part.matrixWorld); });
    }
    const mesh = new THREE.Mesh(geometry, this.inked ??= new THREE.MeshLambertMaterial({ vertexColors: true }));
    mesh.castShadow = mesh.receiveShadow = !this.mobile;
    mesh.userData.stamp = true;
    parent.add(mesh);
    return mesh;
  }

  lean(): Builder {
    if (this.slim) return this.slim;
    const slim: Builder = Object.create(this), few = this.mobile && !this.fine, leaf = few ? ball(0.5, 6, 3) : ball(0.5, 7, 4), bud = few ? ball(0.5, 4, 2) : ball(0.5, 5, 3), stem = tube(0.5, 0.5, 1, few ? 4 : 5);
    Object.assign(slim, { unitSphere: leaf, smallSphere: leaf, tinySphere: bud, unitCylinder: stem, smallCylinder: stem, tinyCylinder: stem });
    slim.taper = (parent, x, y, z, bottom, top, height, color, sides = 6) => {
      // Un tallo fino no enseña las tapas.
      const thin = Math.max(bottom, top) < 0.03, n = Math.min(sides, thin ? few ? 3 : 4 : few ? 5 : 7);
      return this.place(parent, this.shape(`lean|${bottom.toFixed(3)}|${top.toFixed(3)}|${height.toFixed(3)}|${n}`, () => tube(top, bottom, height, n, thin)), x, y, z, color);
    };
    return this.slim = slim;
  }

  mat(color: string, opts: { basic?: boolean; transparent?: boolean; opacity?: number } = {}) {
    const key = `${color}|${opts.basic ? 1 : 0}|${opts.transparent ? 1 : 0}|${opts.opacity ?? 1}`;
    const cached = this.cache.get(key);
    if (cached) return cached;
    const material = opts.basic || opts.transparent
      ? new THREE.MeshBasicMaterial({
          color,
          transparent: opts.transparent ?? false,
          opacity: opts.opacity ?? 1,
          depthWrite: !opts.transparent,
        })
      : new THREE.MeshLambertMaterial({ color });
    this.cache.set(key, material);
    return material;
  }

  box(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    shadow = true
  ) {
    const mesh = new THREE.Mesh(this.unitBox, this.mat(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  cylinder(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
    color: string,
    shadow = true
  ) {
    const mesh = new THREE.Mesh(radius < 0.05 ? this.tinyCylinder : radius < SMALL ? this.smallCylinder : this.unitCylinder, this.mat(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(radius * 2, height, radius * 2);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  sphere(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    radius: number,
    color: string,
    scaleY = 1
  ) {
    const mesh = new THREE.Mesh(radius < 0.065 ? this.tinySphere : radius < SMALL ? this.smallSphere : this.unitSphere, this.mat(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(radius * 2, radius * 2 * scaleY, radius * 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  private shape(key: string, make: () => THREE.BufferGeometry) {
    let geometry = this.shapes.get(key);
    if (!geometry) {
      geometry = make();
      this.shapes.set(key, geometry);
    }
    return geometry;
  }

  private place(parent: THREE.Object3D, geometry: THREE.BufferGeometry, x: number, y: number, z: number, color: string) {
    const mesh = new THREE.Mesh(geometry, this.mat(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  /** Caja de cantos redondeados: el acabado blando de los muebles. */
  soft(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    radius = 0.05
  ) {
    const r = Math.min(radius, w / 2.01, h / 2.01, d / 2.01);
    const key = `soft|${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${r.toFixed(3)}`;
    const geometry = this.shape(key, () => {
      const box = roundBox(w, h, d, this.fine ? 3 : 1, r);
      box.userData.flat = true;
      return box;
    });
    return this.place(parent, geometry, x, y, z, color);
  }

  /** Cilindro de radios distintos abajo y arriba (macetas, pantallas, vasos). */
  taper(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    bottom: number,
    top: number,
    height: number,
    color: string,
    sides = this.fine ? 26 : this.mobile && Math.max(bottom, top) < SMALL ? 10 : 14
  ) {
    const key = `taper|${bottom.toFixed(3)}|${top.toFixed(3)}|${height.toFixed(3)}|${sides}`;
    return this.place(parent, this.shape(key, () => tube(top, bottom, height, sides)), x, y, z, color);
  }

  /** Mancha redonda que se dobla con la ladera. */
  spread(parent: THREE.Object3D, x: number, y: number, z: number, w: number, d: number, color: string) {
    const rings = Math.max(1, Math.ceil(Math.max(w, d) / 1.1)), mesh = this.place(parent, this.shape(`spread|${rings}`, () => dish(rings, rings > 3 ? 48 : 20)), x, y, z, color);
    mesh.scale.set(w, 1, d); mesh.castShadow = false;
  }

  /** Aro de grosor fijo, tumbado sobre el plano XY. */
  hoop(parent: THREE.Object3D, x: number, y: number, z: number, radius: number, tube: number, color: string, arc = Math.PI * 2) {
    const key = `hoop|${radius.toFixed(3)}|${tube.toFixed(3)}|${arc.toFixed(2)}`;
    return this.place(parent, this.shape(key, () => new THREE.TorusGeometry(radius, tube, this.fine ? 10 : 6, this.fine ? 30 : 14, arc)), x, y, z, color);
  }

  /** Pieza de torno: perfil de [radio, altura] de abajo arriba. Tazas, teteras, cuencos. */
  lathe(parent: THREE.Object3D, x: number, y: number, z: number, profile: Array<[number, number]>, color: string, sides = this.fine ? 36 : 18) {
    const key = `lathe|${profile.map((p) => p.map((n) => n.toFixed(3)).join()).join(";")}|${sides}`;
    return this.place(parent, this.shape(key, () => new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), sides)), x, y, z, color);
  }

  /** Tubo curvo que pasa por los puntos: asas, mangueras, cuerdas. */
  tube(parent: THREE.Object3D, points: Array<[number, number, number]>, radius: number, color: string) {
    const key = `tube|${points.flat().map((n) => n.toFixed(3)).join()}|${radius.toFixed(3)}`;
    return this.place(parent, this.shape(key, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), this.fine ? 28 : 12, radius, this.fine ? 10 : 6)), 0, 0, 0, color);
  }

  /** Triángulo vertical (faldón frontal de una tienda de campaña). */
  gable(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    thickness: number,
    color: string
  ) {
    const mesh = new THREE.Mesh(this.unitGable, this.mat(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, thickness);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  flat(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    color: string,
    opacity = 1
  ) {
    const mesh = new THREE.Mesh(
      this.unitPlane,
      this.mat(color, opacity < 1 ? { transparent: true, opacity } : {})
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.scale.set(w, d, 1);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  dispose() {
    for (const material of this.cache.values()) material.dispose();
    this.cache.clear();
    for (const g of this.stamps.values()) g.dispose();
    this.stamps.clear(); this.inked?.dispose(); this.inked = null;
    for (const geometry of this.shapes.values()) geometry.dispose();
    this.shapes.clear();
    this.unitBox.dispose();
    this.unitSphere.dispose();
    this.unitCylinder.dispose();
    this.smallSphere.dispose();
    this.smallCylinder.dispose();
    this.tinySphere.dispose();
    this.tinyCylinder.dispose();
    this.unitCone.dispose();
    this.unitPlane.dispose();
    this.unitGable.dispose();
  }
}

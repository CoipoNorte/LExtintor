import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * Tiny helper for building the office out of primitive shapes.
 * Every mesh it creates is later baked into a single vertex-coloured batch,
 * so these helpers favour simplicity over draw-call economy.
 */
export class Builder {
  readonly mobile: boolean;
  readonly unitBox = new THREE.BoxGeometry(1, 1, 1);
  readonly unitSphere = new THREE.SphereGeometry(0.5, 14, 10);
  /** Versiones ligeras para piezas diminutas (tiradores, luces, pétalos). */
  private readonly tinySphere = new THREE.SphereGeometry(0.5, 7, 5);
  private readonly tinyCylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
  readonly unitCylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
  readonly unitCone = new THREE.ConeGeometry(0.5, 1, 12);
  readonly unitPlane = new THREE.PlaneGeometry(1, 1);
  readonly unitGable: THREE.BufferGeometry;
  private cache = new Map<string, THREE.Material>();
  private shapes = new Map<string, THREE.BufferGeometry>();

  constructor(mobile: boolean) {
    this.mobile = mobile;
    const shape = new THREE.Shape();
    shape.moveTo(-0.5, 0);
    shape.lineTo(0.5, 0);
    shape.lineTo(0, 1);
    shape.closePath();
    this.unitGable = mergeVertices(new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }));
    this.unitGable.translate(0, 0, -0.5);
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
    const mesh = new THREE.Mesh(radius < 0.05 ? this.tinyCylinder : this.unitCylinder, this.mat(color));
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
    const mesh = new THREE.Mesh(radius < 0.065 ? this.tinySphere : this.unitSphere, this.mat(color));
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
      const raw = new RoundedBoxGeometry(w, h, d, 1, r);
      raw.deleteAttribute("uv");
      const indexed = mergeVertices(raw);
      raw.dispose();
      return indexed;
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
    sides = 14
  ) {
    const key = `taper|${bottom.toFixed(3)}|${top.toFixed(3)}|${height.toFixed(3)}|${sides}`;
    return this.place(parent, this.shape(key, () => new THREE.CylinderGeometry(top, bottom, height, sides)), x, y, z, color);
  }

  /** Aro de grosor fijo, tumbado sobre el plano XY. */
  hoop(parent: THREE.Object3D, x: number, y: number, z: number, radius: number, tube: number, color: string, arc = Math.PI * 2) {
    const key = `hoop|${radius.toFixed(3)}|${tube.toFixed(3)}|${arc.toFixed(2)}`;
    return this.place(parent, this.shape(key, () => new THREE.TorusGeometry(radius, tube, 6, 14, arc)), x, y, z, color);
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
    for (const geometry of this.shapes.values()) geometry.dispose();
    this.shapes.clear();
    this.unitBox.dispose();
    this.unitSphere.dispose();
    this.unitCylinder.dispose();
    this.tinySphere.dispose();
    this.tinyCylinder.dispose();
    this.unitCone.dispose();
    this.unitPlane.dispose();
    this.unitGable.dispose();
  }
}

import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Tiny helper for building the office out of primitive shapes.
 * Every mesh it creates is later baked into a single vertex-coloured batch,
 * so these helpers favour simplicity over draw-call economy.
 */
export class Builder {
  readonly mobile: boolean;
  readonly unitBox = new THREE.BoxGeometry(1, 1, 1);
  readonly unitSphere = new THREE.SphereGeometry(0.5, 14, 10);
  readonly unitCylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
  readonly unitCone = new THREE.ConeGeometry(0.5, 1, 12);
  readonly unitPlane = new THREE.PlaneGeometry(1, 1);
  readonly unitGable: THREE.BufferGeometry;
  private cache = new Map<string, THREE.Material>();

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
    const mesh = new THREE.Mesh(this.unitCylinder, this.mat(color));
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
    const mesh = new THREE.Mesh(this.unitSphere, this.mat(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(radius * 2, radius * 2 * scaleY, radius * 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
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
    this.unitBox.dispose();
    this.unitSphere.dispose();
    this.unitCylinder.dispose();
    this.unitCone.dispose();
    this.unitPlane.dispose();
    this.unitGable.dispose();
  }
}

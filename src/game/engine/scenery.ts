import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { seat } from "../look/relief";
import { copyGeometry } from "../render/mergeSolid";
import { measure } from "../render/thrift";
import { System } from "./system";

/** Lo que no se mueve del mapa: cómo se agrupa, cómo se asienta en la ladera y qué deja de dibujarse a lo lejos. */
export class Scenery extends System {
  /** Todo lo añadido desde `from` es un mismo elemento: si tapa, se transparenta entero. */
  markElement(from: number, tree = false, kind?: string) {
    const id = `${from}`;
    for (const part of this.g.levelGroup.children.slice(from)) part.traverse((o) => { if (o instanceof THREE.Mesh) { o.userData.element = id; o.userData.tree = tree; o.userData.kind = kind; } });
  }

  /** En la ladera, a qué altura se asienta cada pieza: toda ella a la misma. */
  seatPieces(): ((mesh: THREE.Mesh) => number | null) | null {
    const { relief } = this.g.level;
    if (!relief) return null;
    const boxes = new Map<string, THREE.Box3>(), seats = new Map<string, number | null>();
    const boxOf = (mesh: THREE.Mesh) => { if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox(); return mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld); };
    this.g.levelGroup.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o.userData.dynamic || o.userData.element === undefined) return;
      const box = boxes.get(o.userData.element);
      if (box) box.union(boxOf(o)); else boxes.set(o.userData.element, boxOf(o));
    });
    return (mesh) => {
      const { element, kind, paint } = mesh.userData;
      if (paint !== undefined || element !== undefined && !kind) return null;
      if (element === undefined) return seat(relief, boxOf(mesh));
      if (!seats.has(element)) seats.set(element, seat(relief, boxes.get(element)!, kind));
      return seats.get(element)!;
    };
  }

  /**
   * Las matas repetidas no se funden: se dibujan como copias de su molde, por
   * parcelas. Eran cuatro de cada diez puntos del Forestal. Las más altas que
   * quien juega siguen el camino de siempre, para poder transparentarse.
   */
  plantStamps(solid: THREE.Mesh[]) {
    const TILE = 26, FEW = 1100, beds = new Map<string, THREE.Mesh[]>(), rest: THREE.Mesh[] = [], box = new THREE.Box3();
    for (const mesh of solid) {
      const { stamp, paint } = mesh.userData;
      if (stamp && paint === undefined) {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        const e = mesh.matrixWorld.elements, key = `${mesh.geometry.id}:${Math.floor(e[12] / TILE)},${Math.floor(e[14] / TILE)}`;
        if (box.copy(mesh.geometry.boundingBox!).applyMatrix4(mesh.matrixWorld).max.y < 1.05) { const bed = beds.get(key); if (bed) bed.push(mesh); else beds.set(key, [mesh]); continue; }
      }
      rest.push(mesh);
    }
    // Un puñado de matas no compensa una orden de dibujo propia: se funde con su parcela.
    for (const [key, bed] of beds) if (bed.length * bed[0].geometry.attributes.position.count < FEW) { rest.push(...bed); beds.delete(key); }
    if (!beds.size) { solid.length = 0; for (const mesh of rest) solid.push(mesh); return; }
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    material.defines = { ROOTED: "" };
    this.g.levelDisposables.push(material);
    // En la ladera, la sombra también sube con la mata entera.
    const shade = this.g.level.relief && !this.g.mobile ? new THREE.MeshDepthMaterial() : null;
    if (shade) { shade.defines = { ROOTED: "" }; this.g.levelDisposables.push(shade); }
    for (const bed of beds.values()) {
      const copies = new THREE.InstancedMesh(bed[0].geometry, material, bed.length);
      bed.forEach((mesh, i) => copies.setMatrixAt(i, mesh.matrixWorld));
      copies.computeBoundingSphere();
      if (shade) copies.customDepthMaterial = shade;
      copies.castShadow = copies.receiveShadow = !this.g.mobile;
      this.g.levelGroup.add(copies);
      this.distant.push({ mesh: copies, reach: 40 });
      this.g.levelDisposables.push(copies);
    }
    solid.length = 0;
    for (const mesh of rest) solid.push(mesh);
  }

  /** Bosque cerrado y con bruma: a sesenta metros ya no se ve nada. */
  get deepWoods() { return this.g.scenarioId === "reserva"; }
  /** Parcelas y matas del mapa, con la distancia a la que dejan de verse: lo que la bruma tapa no se dibuja. */
  distant: Array<{ mesh: THREE.Mesh; reach: number }> = [];
  private distantAt = 0;
  cullDistant(eye: THREE.Camera) {
    const now = performance.now(), wide = this.g.camera3d.chasing;
    if (now - this.distantAt < 160) return;
    this.distantAt = now;
    const fog = this.g.scene.fog instanceof THREE.Fog ? this.g.scene.fog.far : Infinity;
    for (const { mesh, reach } of this.distant) {
      const ball = (mesh as THREE.InstancedMesh).boundingSphere ?? mesh.geometry.boundingSphere;
      // Desde arriba ya decide el encuadre; los cortes son solo para las vistas a ras de suelo.
      mesh.visible = !wide || !ball || Math.hypot(ball.center.x - eye.position.x, ball.center.z - eye.position.z) - ball.radius < Math.min(reach, fog);
    }
  }

  /** Bake a group of primitive meshes into ONE vertex-coloured mesh. */
  bakeGroup(group: THREE.Group): THREE.Mesh | null {
    group.updateMatrixWorld(true);
    const parts: THREE.BufferGeometry[] = [];
    group.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const material = object.material as THREE.MeshLambertMaterial;
      const geometry = copyGeometry(object.geometry);
      geometry.applyMatrix4(object.matrix.clone().premultiply(new THREE.Matrix4()));
      geometry.deleteAttribute("uv");
      const count = geometry.attributes.position.count;
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        colors[i * 3] = material.color.r;
        colors[i * 3 + 1] = material.color.g;
        colors[i * 3 + 2] = material.color.b;
      }
      geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      parts.push(geometry);
    });
    const merged = parts.length ? mergeGeometries(parts, false) : null;
    parts.forEach((part) => part.dispose());
    if (!merged) return null;
    measure(merged);
    this.g.debrisMaterial ??= new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = new THREE.Mesh(merged, this.g.debrisMaterial);
    mesh.castShadow = !this.g.mobile;
    mesh.receiveShadow = !this.g.mobile;
    return mesh;
  }
}

import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { HeroRig } from "../actors/hero";

/** Equipo contra el calor, puesto sobre quien juega: se mueve con su cuerpo y sus brazos. */
export const GEAR = [
  { id: "boots", label: "Botas" }, { id: "apron", label: "Delantal" }, { id: "gloves", label: "Guantes" }, { id: "helmet", label: "Casco" }, { id: "mask", label: "Careta" },
] as const;
export type GearId = (typeof GEAR)[number]["id"];

export class Protection {
  private parts = new Map<GearId, THREE.Group[]>();
  private glass: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] = [];
  constructor(b: Builder, hero: HeroRig) {
    const make = (id: GearId, on: THREE.Object3D, build: (g: THREE.Group) => void) => { const g = new THREE.Group(); build(g); on.add(g); this.parts.set(id, [...(this.parts.get(id) ?? []), g]); };
    make("boots", hero.root, (g) => { for (const s of [-1, 1]) { b.soft(g, s * 0.1, 0.07, 0.03, 0.17, 0.14, 0.27, "#5a3f2c", 0.04); b.soft(g, s * 0.1, 0.02, 0.04, 0.18, 0.04, 0.29, "#2b2624", 0.015); b.soft(g, s * 0.1, 0.08, 0.165, 0.14, 0.06, 0.03, "#f0c419", 0.01); } });
    make("apron", hero.body, (g) => { b.soft(g, 0, 0.3, 0.215, 0.32, 0.34, 0.05, "#8a5a36", 0.025).rotation.x = -0.16; b.soft(g, 0, 0.25, 0.25, 0.17, 0.1, 0.03, "#a97a4a", 0.015).rotation.x = -0.16; for (const s of [-1, 1]) b.soft(g, s * 0.11, 0.47, 0.155, 0.04, 0.1, 0.03, "#5a3f2c", 0.01).rotation.x = -0.5; });
    // Cada especie lleva la mano en un sitio: el ratón, adelantada; el resto, al final del brazo.
    const mouse = hero.hand.position.x !== 0;
    const paws: Array<[THREE.Object3D, number, number, number]> = mouse ? [[hero.arm, 0.04, -0.1, 0.17], [hero.armL, -0.055, -0.18, 0.058]] : [[hero.arm, 0, -0.25, 0], [hero.armL, 0, -0.25, 0]];
    for (const [arm, x, y, z] of paws) make("gloves", arm, (g) => { b.sphere(g, x, y, z, 0.082, "#e07a2f", 1.02); b.sphere(g, x * 0.8, y * 0.76, z * 0.76, 0.074, "#f0c419", 0.8); });
    // Plateado, para no confundirlo con el casco de bombero que haya debajo.
    make("helmet", hero.body, (g) => { b.lathe(g, 0, 0.86, 0.01, [[0.35, 0], [0.345, 0.07], [0.31, 0.15], [0.23, 0.22], [0.12, 0.255], [0.001, 0.262]], "#cfd8df"); b.cylinder(g, 0, 0.85, 0.04, 0.375, 0.035, "#8f9aa5"); b.soft(g, 0, 1.12, 0, 0.07, 0.06, 0.42, "#e07a2f", 0.025); });
    make("mask", hero.body, (g) => { 
      // Visor curvo y transparente: detrás se sigue viendo la cara.
      const arc = 2.3, sheet = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.37, 0.34, 28, 1, true, -arc / 2, arc), new THREE.MeshBasicMaterial({ color: "#a8ecd6", transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }));
      const shine = new THREE.Mesh(new THREE.CylinderGeometry(0.403, 0.38, 0.24, 6, 1, true, 0.38, 0.2), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
      sheet.position.y = 0.67; shine.position.y = 0.68; shine.renderOrder = 1;
      for (const o of [sheet, shine]) { this.glass.push(o); g.add(o); }
      for (const [y, r, tube, color] of [[0.84, 0.4, 0.024, "#2f3338"], [0.5, 0.37, 0.013, "#f0c419"]] as const) { const rim = b.hoop(g, 0, y, 0, r, tube, color, arc); rim.rotation.set(Math.PI / 2, 0, Math.PI / 2 - arc / 2); }
      for (const s of [-1, 1]) b.cylinder(g, s * Math.sin(arc / 2) * 0.4, 0.82, Math.cos(arc / 2) * 0.4, 0.045, 0.05, "#f0c419").rotation.z = Math.PI / 2;
    });
    this.each((o) => { o.userData.dynamic = true; o.castShadow = !this.glass.includes(o as THREE.Mesh<THREE.BufferGeometry, THREE.Material>); });
  }
  private each(run: (o: THREE.Object3D) => void) { for (const list of this.parts.values()) for (const g of list) g.traverse(run); }
  show(id: GearId, on: boolean) { for (const g of this.parts.get(id) ?? []) g.visible = on; }
  pop(id: GearId, scale: number) { for (const g of this.parts.get(id) ?? []) g.scale.setScalar(scale); }
  dispose() { for (const o of this.glass) { o.geometry.dispose(); o.material.dispose(); } for (const list of this.parts.values()) for (const g of list) g.removeFromParent(); this.parts.clear(); }
}

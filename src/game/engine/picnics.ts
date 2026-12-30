import * as THREE from "three";
import { audio } from "../audio/audio";
import { buildFurniture } from "../furniture/furniture";
import type { Builder } from "../render/builder";
import { mergeSolid } from "../render/mergeSolid";
import { KIT, type KitPiece, PicnicKit } from "../rules/picnicKit";
import type { FurnitureDef } from "../world/levelTypes";
import { rand } from "./constants";
import { System } from "./system";

const BUILD: Record<KitPiece, (b: Builder, g: THREE.Object3D) => void> = {
  manta: (b, g) => { b.cylinder(g, 0, 0.16, 0, 0.16, 0.7, "#d9573f").rotation.z = Math.PI / 2; for (const x of [-0.2, 0.2]) b.cylinder(g, x, 0.16, 0, 0.168, 0.07, "#fff6e4").rotation.z = Math.PI / 2; for (const s of [-1, 1]) b.cylinder(g, s * 0.352, 0.16, 0, 0.09, 0.01, "#fff6e4").rotation.z = Math.PI / 2; },
  canasta: (b, g) => { b.taper(g, 0, 0.17, 0, 0.26, 0.32, 0.3, "#c9945a", 14); b.hoop(g, 0, 0.32, 0, 0.27, 0.025, "#a06f3f", Math.PI); b.soft(g, 0, 0.34, 0, 0.42, 0.06, 0.4, "#fff6e4", 0.03); b.sphere(g, 0.1, 0.4, 0.06, 0.09, "#e0503f"); b.sphere(g, -0.08, 0.4, -0.04, 0.09, "#8fb56b"); },
  termo: (b, g) => { b.cylinder(g, 0, 0.24, 0, 0.11, 0.46, "#4f8f9a"); b.cylinder(g, 0, 0.2, 0, 0.114, 0.08, "#fff6e4"); b.taper(g, 0, 0.53, 0, 0.1, 0.08, 0.13, "#f2b53a", 14); b.hoop(g, 0.13, 0.26, 0, 0.09, 0.018, "#3b6d76"); },
};
const LAID = "picnic-kit";
interface Loose { id: KitPiece; x: number; z: number; mesh: THREE.Mesh }

/** Pícnic para llevar: las piezas aparecen por el mapa, se juntan y se arma la manta donde se quiera. */
export class Picnics extends System {
  readonly kit = new PicnicKit();
  private loose: Loose[] = [];
  private paint = new THREE.MeshLambertMaterial({ vertexColors: true });
  private spread: { item: FurnitureDef; group: THREE.Group; used: boolean } | null = null;

  /** Solo al aire libre y en la calle: ahí es donde se come mirando el paisaje. */
  private get open() { const { g } = this; return !!g.scenarioId && !g.demo && !g.duel && g.place === g.home && !g.level.wing && !!g.camp; }
  build() { this.clear(); if (this.open) this.scatter(); }
  clear() {
    for (const { mesh } of this.loose) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    this.loose = [];
    if (this.spread) this.g.larder.clear(this.spread.item);
    this.spread = null;
  }
  /** Lo que falta por encontrar, repartido a un paseo de la entrada. */
  private scatter() {
    const { g } = this, from = g.level.playerStart;
    for (const id of this.kit.missing) {
      if (this.loose.some((l) => l.id === id)) continue;
      for (let i = 0; i < 40; i++) {
        const a = rand(0, Math.PI * 2), r = rand(7, 14 + i * 0.4), at = g.nav?.nearestFree(from.x + Math.cos(a) * r, from.z + Math.sin(a) * r);
        if (!at || g.blocked(at.x, at.z, 0.5) || this.loose.some((l) => Math.hypot(l.x - at.x, l.z - at.z) < 5) || g.npcs.some((n) => Math.hypot(n.x - at.x, n.z - at.z) < 1.6) || !g.nav!.path(from, at)) continue;
        const group = new THREE.Group(), parts: THREE.Mesh[] = [];
        BUILD[id](g.builder, group); group.updateMatrixWorld(true);
        group.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
        const mesh = new THREE.Mesh(mergeSolid(parts)!, this.paint);
        mesh.userData.dynamic = true; mesh.position.set(at.x, 0.03, at.z); mesh.rotation.y = rand(-0.5, 0.5); mesh.scale.setScalar(1.15);
        g.levelGroup.add(mesh);
        this.loose.push({ id, x: at.x, z: at.z, mesh });
        break;
      }
    }
  }
  update(_dt: number, t: number) {
    const { g, spread } = this;
    for (const { x, z, mesh } of this.loose) { mesh.position.y = 0.05 + Math.abs(Math.sin(t * 2 + x)) * 0.05; if (Math.hypot(x - g.player.x, z - g.player.z) < 22) g.fx.glow(x, 0.12, z, 0.95, 0.35 + Math.sin(t * 4) * 0.12, true); }
    // Al acabar de comer se recoge todo, y las piezas vuelven a aparecer por ahí.
    if (spread?.used && !g.camp?.active) {
      spread.group.removeFromParent();
      g.level.furniture = g.level.furniture.filter((f) => f !== spread.item);
      const spots = g.camp?.spots, at = spots?.findIndex((s) => s.item === spread.item) ?? -1;
      if (at >= 0) spots!.splice(at, 1);
      this.spread = null;
      this.scatter();
    }
  }
  /** La manta armada, si la hay. */
  get mat() { return this.spread?.item ?? null; }
  /** Se comió lo de esa manta. */
  eaten(item: FurnitureDef) { if (this.spread?.item === item) this.spread.used = true; }

  options() {
    const { x, z } = this.g.player, near = this.loose.find((l) => Math.hypot(l.x - x, l.z - z) < 1.5);
    return near ? [{ id: `kit-${near.id}`, label: `Recoger: ${KIT[near.id].name.toLowerCase()}`, name: KIT[near.id].name, x: near.x, z: near.z, run: () => this.pick(near) }] : [];
  }
  private pick(l: Loose) {
    if (!this.loose.includes(l)) return;
    l.mesh.removeFromParent(); l.mesh.geometry.dispose(); this.loose = this.loose.filter((o) => o !== l);
    this.kit.take(l.id);
    audio.sfx("pickup", 0.8);
    this.g.callbacks.onToast(this.kit.ready ? "¡Pícnic completo! Ármalo donde quieras desde la mochila." : `${KIT[l.id].found} Pícnic: ${this.kit.held.size} de 3.`, "good");
    this.g.report.emitHud();
  }

  /** Sitio llano al lado de quien juega, donde quepa la manta. */
  private room() {
    const { g } = this, { player } = g;
    for (const r of [1.7, 2.2, 2.8, 3.4]) for (let i = 0; i < 12; i++) {
      const a = Math.PI / 4 + i * Math.PI / 6, x = player.x + Math.sin(a) * r, z = player.z + Math.cos(a) * r;
      if ([-1, 0, 1].every((dx) => [-1, 0, 1].every((dz) => !g.blocked(x + dx * 0.95, z + dz * 0.85, 0.2)))) return { x, z };
    }
    return null;
  }
  /** Por qué no se puede armar aquí, o null si se puede. */
  refuses(): string | null {
    const { g } = this;
    if (!this.kit.ready) return `Faltan ${this.kit.missing.length}: búscalas por el mapa, brillan`;
    if (!this.open) return "Al aire libre se come mejor";
    if (g.scenarioWaveActive || g.scenarioTimedOut || g.fires.length) return "Primero, los focos";
    if (this.spread) return "Ya hay un pícnic armado aquí";
    return g.camp?.active || g.cares.bathing?.mode ? "Ahora no" : this.room() ? null : "Aquí no cabe la manta: busca un claro";
  }
  /** Arma la manta con su comida: queda lista para sentarse, a solas o con compañía. */
  lay(): boolean {
    const { g } = this, at = this.refuses() ? null : this.room();
    if (!at || !this.kit.spend()) return false;
    const item: FurnitureDef = { id: LAID, kind: "blanket", x: at.x, z: at.z, w: 2.2, d: 1.9, h: 0.1, rot: 0, room: 0, burnable: false, variant: Math.floor(rand(0, 3)) }, group = new THREE.Group();
    buildFurniture(g.builder, group, item, g.level.seed);
    group.position.y = 0.03; group.traverse((o) => { o.userData.dynamic = true; });
    g.levelGroup.add(group);
    // Lista nueva: quien guarda los muebles útiles la vuelve a mirar.
    g.level.furniture = [...g.level.furniture, item];
    g.camp!.spots.push({ kind: "picnic", x: item.x, z: item.z, reach: 1.6, item });
    g.larder.laid.set(g.larder.key(item), ["sandwich", "fruit"]);
    this.spread = { item, group, used: false };
    audio.sfx("clear", 0.5); g.burstConfetti(at.x, 0.6, at.z, 16);
    g.callbacks.onToast("Mesa puesta. Siéntate con el botón de acción, en soledad o con quien te acompañe.", "good");
    g.report.emitHud();
    return true;
  }
}

import { BENCH_TALK, MEND_PIECES, OLD_PIECES, type Piece } from "../dialogue/ashLines";
import { audio } from "../audio/audio";
import type { Builder } from "../render/builder";
import { quests } from "../rules/quests";
import { SECRET_WING } from "../sites/acts/act5";
import { SORT_SPOTS } from "../sites/pudooRoom";
import type * as THREE from "three";
import { System } from "./system";

/** Dónde quedan las cuatro piezas de cobre, cerca de la forja. */
export const MEND_SPOTS: ReadonlyArray<readonly [x: number, z: number]> = [[-10.4, 6.6], [-15.6, 6.6], [-10.4, 11.8], [-15.6, 11.8]];
const TABLES = { sort: { wing: SECRET_WING, pieces: OLD_PIECES, spots: SORT_SPOTS, after: "piezas" }, mend: { wing: "nave", pieces: MEND_PIECES, spots: MEND_SPOTS, after: "remendar" } } as const;
type Kind = keyof typeof TABLES;

const SHAPES: Record<Piece["shape"], (b: Builder, g: THREE.Object3D, c: string) => void> = {
  bowl: (b, g, c) => { b.taper(g, 0, 0.84, 0, 0.24, 0.13, 0.2, c, 16); b.cylinder(g, 0, 0.945, 0, 0.2, 0.02, "#6b4030", false); },
  comb: (b, g, c) => { b.soft(g, 0, 1.02, 0, 0.46, 0.1, 0.07, c, 0.02); for (let i = 0; i < 8; i++) b.box(g, -0.2 + i * 0.057, 0.88, 0, 0.026, 0.2, 0.05, c); },
  gear: (b, g, c) => { b.cylinder(g, 0, 0.82, 0, 0.18, 0.1, c); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.box(g, Math.cos(a) * 0.21, 0.82, Math.sin(a) * 0.21, 0.11, 0.1, 0.1, c).rotation.y = -a; } b.cylinder(g, 0, 0.88, 0, 0.06, 0.02, "#4a3328", false); },
  ladder: (b, g, c) => { for (const s of [-1, 1]) b.cylinder(g, s * 0.13, 1.04, 0, 0.022, 0.56, c); for (let i = 0; i < 6; i++) b.cylinder(g, 0, 0.82 + i * 0.088, 0, 0.016, 0.26, c).rotation.z = Math.PI / 2; },
  flute: (b, g, c) => { b.cylinder(g, 0, 0.84, 0, 0.055, 0.6, c).rotation.z = Math.PI / 2; for (const x of [-0.14, 0.02, 0.12]) b.cylinder(g, x, 0.9, 0, 0.022, 0.012, "#4a3328", false); },
  bell: (b, g, c) => { b.taper(g, 0, 0.94, 0, 0.21, 0.1, 0.28, c, 16); b.sphere(g, 0, 1.09, 0, 0.1, c); b.hoop(g, 0, 1.2, 0, 0.05, 0.018, c); b.sphere(g, 0, 0.8, 0, 0.055, "#8a5a38"); },
  helmet: (b, g, c) => { b.sphere(g, 0, 0.84, 0, 0.23, c, 0.85); b.cylinder(g, 0, 0.8, 0, 0.3, 0.04, c); b.soft(g, 0, 1, 0, 0.06, 0.14, 0.36, c, 0.02); },
  bridge: (b, g, c) => { for (const s of [-1, 1]) b.soft(g, s * 0.15, 0.86, 0, 0.3, 0.05, 0.24, c, 0.015).rotation.z = -s * 0.42; for (const x of [-0.26, 0, 0.26]) for (const z of [-0.1, 0.1]) b.cylinder(g, x, x ? 0.88 : 0.98, z, 0.015, 0.2, c); },
};

/** Las mesas de las piezas antiguas: se mira cada una y se decide. Equivocarse enseña y no cuesta nada. */
export class Bench extends System {
  private get kind(): Kind | null {
    const { wing } = this.g.level;
    return wing === SECRET_WING ? "sort" : wing === "nave" ? "mend" : null;
  }
  private active(kind: Kind) { return quests.current?.event === kind; }
  /** La pieza más a mano de las que faltan. */
  next(): { x: number; z: number } | null {
    const { kind } = this, { player } = this.g, q = quests.current;
    if (!kind || !q || !this.active(kind)) return null;
    return TABLES[kind].spots.map(([x, z], i) => ({ x, z, i })).filter(({ i }) => !quests.counted(q, TABLES[kind].pieces[i].id)).sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0] ?? null;
  }
  /** Cada pieza en su pedestal. Las restauradas se quedan a la vista. */
  raise(prop: (build: (g: THREE.Group) => void, x: number, z: number) => unknown): boolean {
    const { kind } = this, { builder: b } = this.g;
    if (!kind || !this.active(kind) && !quests.has(TABLES[kind].after)) return false;
    TABLES[kind].spots.forEach(([x, z], i) => {
      const { shape, tone } = TABLES[kind].pieces[i];
      prop((g) => { b.taper(g, 0, 0.34, 0, 0.2, 0.27, 0.64, "#8a5f3d", 12); b.cylinder(g, 0, 0.7, 0, 0.38, 0.07, "#f2e2c4"); SHAPES[shape](b, g, tone); }, x, z);
      this.g.colliders.push({ x, z, w: 0.5, d: 0.5 });
    });
    return true;
  }
  options() {
    const { kind } = this, { player } = this.g, q = quests.current;
    if (!kind || !q || !this.active(kind)) return [];
    const { pieces, spots } = TABLES[kind];
    return pieces.flatMap((piece, i) => {
      const [x, z] = spots[i];
      return quests.counted(q, piece.id) || Math.hypot(player.x - x, player.z - z) > 1.7 ? [] : [{ id: `act-pieza-${i}`, label: `Mirar: ${piece.name.toLowerCase()}`, name: "Mirar", x, z, run: () => this.look(kind, i) }];
    });
  }
  private show(kind: Kind, name: string, text: string, options: Array<{ id: string; label: string }>) {
    this.g.talk.openScenarioDialogue(null, name, text, options);
    this.g.talk.scenarioDialogue!.role = BENCH_TALK.role[kind];
    this.g.report.emitHud();
  }
  private look(kind: Kind, i: number) {
    const piece = TABLES[kind].pieces[i];
    this.g.controls.resetInput(); this.g.actionCooldown = 0.4;
    this.show(kind, piece.name, `${piece.text}\n${BENCH_TALK[kind]}`, piece.choices.map((c, k) => ({ id: `story:pieza-${i}-${k}`, label: c.label })));
  }
  /** `pieza-2-1`: segunda respuesta de la tercera pieza. */
  choose(what: string): boolean {
    const [, i, k] = /^pieza-(\d+)-(\d+|otra)$/.exec(what) ?? [], { kind } = this;
    if (i === undefined) return false;
    const piece = kind && TABLES[kind].pieces[Number(i)];
    if (!kind || !piece || !this.active(kind)) { this.g.talk.closeScenarioDialogue(); return true; }
    if (k === "otra") { this.look(kind, Number(i)); return true; }
    const choice = piece.choices[Number(k)], [x, z] = TABLES[kind].spots[Number(i)];
    if (!choice) return true;
    if (!choice.good) { audio.sfx("thud", 0.4); this.show(kind, piece.name, choice.why, [{ id: `story:pieza-${i}-otra`, label: BENCH_TALK.again }, { id: "close", label: "Lo pienso" }]); return true; }
    audio.sfx("pickup", 0.8);
    this.g.burstConfetti(x, 1.1, z, 16);
    this.show(kind, piece.name, choice.why, [{ id: "close", label: "¡Bien!" }]);
    this.g.course.note({ kind, id: piece.id });
    return true;
  }
}

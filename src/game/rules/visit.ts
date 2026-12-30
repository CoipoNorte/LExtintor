import type * as THREE from "three";
import type { Builder } from "../render/builder";
import type { LevelDef } from "../world/levelTypes";
import { freeWall } from "../world/levelShape";
import { TOP_FLOOR } from "../tower/tower";

/**
 * Visita de mantenimiento al Edificio X: treinta pisos en calma y, en cada uno,
 * dos cosas que revisar: la red húmeda y la red seca.
 */
export type RiserKind = "wet" | "dry";
export interface Riser { kind: RiserKind; x: number; z: number; side: 0 | 1 | 2 | 3 }
export interface Fault { see: string; right: string; wrong: readonly [string, string]; why: string }
export const RISER_NAMES: Record<RiserKind, string> = { wet: "Red húmeda", dry: "Red seca" };
export const FAULTS: Record<RiserKind, readonly Fault[]> = {
  wet: [
    { see: "La manguera está doblada sobre sí misma, como un fideo triste.", right: "Estirarla y enrollarla de nuevo", wrong: ["Cerrar el gabinete y seguir", "Cortar el trozo doblado"], why: "Un doblez corta el agua justo cuando hace falta." },
    { see: "Hay un perchero y dos cajas delante del gabinete.", right: "Despejar el frente", wrong: ["Colgar también el abrigo", "Mover el gabinete"], why: "El frente siempre va libre: en una emergencia nadie mueve cajas." },
    { see: "La válvula gotea: plic, plic. Ya hay un charquito.", right: "Cambiar la goma y ajustar", wrong: ["Poner un balde", "Cerrar el agua de todo el edificio"], why: "La red húmeda siempre tiene agua. Si gotea, pierde presión y moja el piso." },
    { see: "El manómetro marca cero. La aguja duerme.", right: "Avisar y revisar la bomba", wrong: ["Darle golpecitos hasta que suba", "Pintar la aguja en verde"], why: "Sin presión solo hay una manguera bonita. Se avisa y se arregla el mismo día." },
    { see: "Falta el pitón, la punta que da forma al chorro.", right: "Pedir el repuesto y colocarlo", wrong: ["Usar el dedo pulgar", "Dejar una nota y ya"], why: "Con el pitón se elige chorro o neblina, y se puede cerrar el agua desde la punta." },
    { see: "Todo en su sitio: manguera seca, válvula firme y presión en verde.", right: "Firmar la revisión", wrong: ["Desarmarla por si acaso", "Mojar la manguera para probarla y guardarla mojada"], why: "Lo que está bien también se anota. Así se sabe cuándo se miró." },
  ],
  dry: [
    { see: "A la boca le falta una tapa. Dentro hay un envoltorio de galleta.", right: "Sacar la basura y poner la tapa", wrong: ["Empujarla más adentro", "Llenarla de agua para limpiarla"], why: "Lo que se cuela en la boca tapa la salida pisos más arriba." },
    { see: "La válvula de este piso está abierta.", right: "Cerrarla", wrong: ["Dejarla así, total está seca", "Abrir también la de abajo"], why: "Cuando los bomberos la llenen desde la calle, el agua saldría aquí y no donde está el fuego." },
    { see: "Alguien colgó una bicicleta del tubo.", right: "Bajar la bicicleta y revisar el tubo", wrong: ["Colgar otra para equilibrar", "Atarla mejor"], why: "Un tubo forzado se suelta por las uniones. Y con agua pesa muchísimo." },
    { see: "La unión está oxidada y suelta polvo naranja.", right: "Marcarla y pedir el recambio", wrong: ["Taparla con pintura", "Rascarla y olvidarlo"], why: "Una unión débil aguanta el aire, pero no la presión del carro bomba." },
    { see: "El cartel dice «Red húmeda». Pero esta es la seca.", right: "Poner el cartel correcto", wrong: ["Mojarla, para que sea verdad", "Quitar los dos carteles"], why: "La húmeda siempre tiene agua. La seca está vacía hasta que llegan los bomberos. Confundirlas cuesta minutos." },
    { see: "Tapa puesta, válvula cerrada y tubo limpio. Suena hueco: está vacía.", right: "Firmar la revisión", wrong: ["Llenarla de agua por si acaso", "Abrir la válvula para que respire"], why: "La red seca tiene que estar vacía. Vacía y cerrada es perfecta." },
  ],
};
/** Siempre la misma avería en el mismo piso. */
export const faultOf = (floor: number, kind: RiserKind) => FAULTS[kind][(floor * (kind === "wet" ? 1 : 5) + (kind === "wet" ? 4 : 2)) % FAULTS[kind].length];
/** Respuestas en un orden que cambia con el piso. */
export function answersOf(floor: number, kind: RiserKind): Array<{ id: string; label: string }> {
  const { right, wrong } = faultOf(floor, kind);
  const list = [{ id: "right", label: right }, { id: "wrong", label: wrong[0] }, { id: "wrong2", label: wrong[1] }];
  const turn = (floor + (kind === "wet" ? 0 : 1)) % 3;
  return [...list.slice(turn), ...list.slice(0, turn)];
}

/** Las dos bocas del piso: en una pared que la cámara vea de frente, y lo más cerca posible de la escalera. */
export function risersOf(level: LevelDef): Riser[] {
  const windows = level.windows ?? [];
  const far = (p: { x: number; z: number; side: number }) => Math.hypot(p.x - level.stairs.x, p.z - level.stairs.z) + (p.side === 1 || p.side === 2 ? 100 : 0);
  const spots = ([0, 1, 2, 3] as const).flatMap((side) => freeWall(level, side).map(({ x, z }) => ({ x, z, side })))
    .filter((p) => windows.every((w) => Math.hypot(w.x - p.x, w.z - p.z) > 2))
    .sort((a, b) => far(a) - far(b));
  const wet = spots[0];
  const dry = wet && spots.find((p) => Math.hypot(p.x - wet.x, p.z - wet.z) > 2.4);
  return [...(wet ? [{ kind: "wet" as const, ...wet }] : []), ...(dry ? [{ kind: "dry" as const, ...dry }] : [])];
}

const KEY = "raton-bombero:visit:v1";
/** Lo revisado, piso a piso. Se guarda aparte del turno. */
export class Visit {
  private done = new Set<string>();
  risers: Riser[] = [];
  static load(): Visit {
    const visit = new Visit();
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(raw)) for (const id of raw) if (typeof id === "string" && /^(wet|dry):([1-9]|[12]\d|30)$/.test(id)) visit.done.add(id);
    } catch { /* sin almacenamiento o dañado: de cero */ }
    return visit;
  }
  has(floor: number, kind: RiserKind) { return this.done.has(`${kind}:${floor}`); }
  ready(floor: number) { return this.has(floor, "wet") && this.has(floor, "dry"); }
  get count() { return Array.from({ length: TOP_FLOOR }, (_, i) => i + 1).filter((f) => this.ready(f)).length; }
  mark(floor: number, kind: RiserKind) {
    this.done.add(`${kind}:${floor}`);
    try { localStorage.setItem(KEY, JSON.stringify([...this.done])); } catch { /* sin almacenamiento */ }
  }
  left(floor: number) { return this.risers.filter((r) => !this.has(floor, r.kind)); }
  text(floor: number): string {
    const left = this.left(floor);
    if (left.length === 2) return `Piso ${floor}: revisa la red húmeda y la red seca.`;
    if (left.length) return `Piso ${floor}: falta la ${RISER_NAMES[left[0].kind].toLowerCase()}.`;
    return this.count === TOP_FLOOR ? "Los treinta pisos, al día. Te mereces la azotea." : `Piso ${floor} al día. Pisos listos: ${this.count} de ${TOP_FLOOR}.`;
  }
}
/** Misma planta en cada visita. */
export const visitSeed = (floor: number) => 19000 + floor * 37;

/** Gabinete rojo con su manguera, o tubo con dos bocas tapadas. El frente mira a +Z. */
export function buildRiser(b: Builder, g: THREE.Object3D, kind: RiserKind) {
  const [red, steel, cream] = ["#d9402f", "#c3c9cd", "#fff6e4"];
  if (kind === "wet") {
    b.soft(g, 0, 1.05, 0.12, 1, 1.15, 0.24, red, 0.05); b.box(g, 0, 1.05, 0.25, 0.84, 0.98, 0.02, "#f4e3d0", false);
    for (const r of [0.33, 0.25, 0.17]) b.hoop(g, -0.04, 1.06, 0.28, r, 0.042, r === 0.25 ? "#efe6d2" : cream);
    b.cylinder(g, -0.04, 1.06, 0.29, 0.08, 0.08, red).rotation.x = Math.PI / 2; b.taper(g, 0.3, 0.74, 0.3, 0.05, 0.025, 0.24, "#c9973f");
    b.cylinder(g, 0.32, 1.42, 0.29, 0.07, 0.05, steel).rotation.x = Math.PI / 2; b.box(g, 0.32, 1.44, 0.325, 0.012, 0.05, 0.01, red, false);
    b.soft(g, 0, 1.78, 0.08, 0.86, 0.22, 0.05, "#2f7fb5", 0.03); b.sphere(g, -0.26, 1.78, 0.12, 0.06, cream); b.box(g, 0.08, 1.78, 0.115, 0.42, 0.05, 0.01, cream, false);
    return;
  }
  b.cylinder(g, 0, 1.2, 0.14, 0.1, 2.4, red); for (const y of [0.3, 1.5, 2.2]) b.cylinder(g, 0, y, 0.14, 0.135, 0.08, steel);
  b.soft(g, 0, 0.92, 0.2, 0.62, 0.24, 0.2, red, 0.05);
  for (const s of [-1, 1]) { b.cylinder(g, s * 0.2, 0.9, 0.36, 0.095, 0.16, "#c9973f").rotation.x = Math.PI / 2; b.cylinder(g, s * 0.2, 0.9, 0.46, 0.11, 0.05, steel).rotation.x = Math.PI / 2; }
  b.hoop(g, 0, 1.24, 0.28, 0.12, 0.025, "#f2c43f"); b.cylinder(g, 0, 1.24, 0.24, 0.03, 0.1, steel).rotation.x = Math.PI / 2;
  b.soft(g, 0, 1.78, 0.24, 0.86, 0.22, 0.05, "#e0a02f", 0.03); b.hoop(g, -0.26, 1.78, 0.275, 0.05, 0.014, cream); b.box(g, 0.08, 1.78, 0.275, 0.42, 0.05, 0.01, cream, false);
}

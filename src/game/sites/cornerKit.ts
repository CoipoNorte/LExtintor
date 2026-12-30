import { BASE_LOOK, type RabbitLook } from "../actors/rabbitCast";
import type { SiteFolk } from "./gasCast";
import type { OutPiece } from "./outskirts";
import type { SectorId } from "./venueLooks";

/** Barrios con plazuelas: los de tiendas, y además el Centro y el Basural. */
export type CornerZone = SectorId | "centro" | "basural";

/** Piezas comunes de las plazuelas: gente, farol, jardinera y banco. */
export type CornerFolk = Omit<SiteFolk, "x" | "z"> & { x: number; z: number };
export type CornerHabits = Array<[string, ...string[]]>;
export interface Corner {
  name: string; at: readonly [x: number, z: number];
  /** Suelo y borde del claro. */
  floor: string; ring: string;
  /** Sus cosas, medidas desde el centro. */
  pieces: OutPiece[];
  who: CornerFolk;
  habits: CornerHabits;
  /** Con quién conversa: siempre están juntos, y se les puede escuchar. */
  pal?: CornerFolk; palHabits?: CornerHabits;
  /** Conversaciones: habla quien atiende, contesta su compañía, y así. */
  tales?: readonly (readonly string[])[];
}
export const who = (name: string, job: string, x: number, z: number, look: Partial<RabbitLook>, ...lines: string[]): CornerFolk => ({ name, job, x, z, look: { ...BASE_LOOK, ...look }, lines });
export const lamp = (x: number, z: number, variant = 0): OutPiece => ["streetlamp", x, z, 0.4, 0.4, 2.8, { variant }];
export const bed = (x: number, z: number, variant: number): OutPiece => ["flowerbed", x, z, 1.5, 1.2, 0.7, { variant }];
export const seat = (x: number, z: number, rot = 0): OutPiece => ["seat", x, z, 1.6, 0.6, 0.8, { rot }];

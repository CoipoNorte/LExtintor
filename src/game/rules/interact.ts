import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";
import { FURNITURE_LABELS } from "../furniture/furnitureLabels";
import { ASK } from "../dialogue/interactText";

/**
 * Interacción en dos pasos, igual para todo lo que se puede tocar:
 *
 * 1. El botón de cambio elige con QUÉ: un objeto o un vecino (`Prompt`).
 * 2. Al interactuar, si ese objeto ofrece varias cosas, se pregunta QUÉ HACER.
 *
 * Quien ofrece algo solo declara sus acciones y de qué objeto son (`owner`).
 * Aquí se juntan; nadie más tiene que saber cuántas acciones tiene cada cosa.
 */
export interface Owner {
  id: string;
  /** Mueble, para sacar su nombre del catálogo. */
  kind: FurnitureKind;
}
export interface Prompt {
  id: string;
  label: string | null;
  /** Texto corto para el botón de cambio. */
  name: string;
  owner?: Owner;
  run?: () => void;
  /** Lo que ofrece un objeto con varias acciones. */
  actions?: readonly Prompt[];
}

export const thingName = (kind: FurnitureKind, fallback: string) => ASK.names[kind] ?? FURNITURE_LABELS[kind] ?? fallback;

/**
 * Una entrada por objeto, en el orden en que aparece su primera acción. Lo que
 * no tiene dueño, o se hace manteniendo pulsado (sin `run`), va siempre suelto.
 */
export function gatherThings<T extends Prompt>(options: readonly T[]): T[] {
  const byOwner = new Map<string, T[]>();
  const order: T[][] = [];
  for (const option of options) {
    const id = option.run && option.owner?.id;
    const mates = id ? byOwner.get(id) : undefined;
    if (mates) { if (!mates.some((o) => o.id === option.id)) mates.push(option); continue; }
    const group = [option];
    if (id) byOwner.set(id, group);
    order.push(group);
  }
  return order.map((actions) => {
    const [first] = actions;
    if (actions.length === 1) return first;
    const name = thingName(first.owner!.kind, first.name);
    return { ...first, id: `thing-${first.owner!.id}`, label: name, name, run: undefined, actions };
  });
}

const PREFIX = "do:";
/** Respuestas del diálogo: cada acción y la salida. */
export const actionAnswers = (actions: readonly Prompt[]) => [
  ...actions.map(({ id, label, name }) => ({ id: PREFIX + id, label: label ?? name })),
  { id: "close", label: ASK.nothing },
];
export const answeredAction = (actions: readonly Prompt[], answer: string) => actions.find(({ id }) => PREFIX + id === answer) ?? null;

/** Separación mínima entre dos cosas distintas con las que se puede interactuar. */
export const MIN_GAP = 1.8;
/** Los troncos que rodean una fogata son parte de ella: un solo objeto, un solo menú. */
export function spotOwner(spot: { kind: string; x: number; z: number; item: FurnitureDef }, all: ReadonlyArray<{ kind: string; x: number; z: number; item: FurnitureDef }>): FurnitureDef {
  if (spot.item.kind !== "log") return spot.item;
  return all.find((o) => o.kind === "fire" && Math.hypot(o.x - spot.x, o.z - spot.z) < 2.6)?.item ?? spot.item;
}
const HOSTS: ReadonlySet<FurnitureKind> = new Set<FurnitureKind>(["fishing", "birdhouse", "hive", "court", "telescope"]);
/** Mueble con el que se juega a un secreto: comparte menú con lo que ya ofrece. */
export const thingAt = (furniture: readonly FurnitureDef[], at: { x: number; z: number }) => furniture.find((f) => HOSTS.has(f.kind) && Math.hypot(f.x - at.x, f.z - at.z) < 2.3);

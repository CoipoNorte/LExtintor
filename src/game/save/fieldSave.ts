import { BIRD_KINDS, BUG_KINDS } from "../dialogue/fieldLines";

/** Álbum de aves y cuaderno de bichitos curados. */
export interface FieldSave { birds: Set<number>; bugs: Set<number>; /** Etapas del álbum ya celebradas. */ told: number }
export const FIELD_KEY = "raton-bombero:field:v1";
const ids = (value: unknown, max: number) => new Set(Array.isArray(value) ? value.filter((id): id is number => Number.isInteger(id) && id >= 0 && id < max) : []);

export function loadField(): FieldSave {
  try {
    const raw = JSON.parse(localStorage.getItem(FIELD_KEY) ?? "{}") as Record<string, unknown>;
    return { birds: ids(raw.birds, BIRD_KINDS.length), bugs: ids(raw.bugs, BUG_KINDS.length), told: Number.isInteger(raw.told) ? Math.max(0, Math.min(3, raw.told as number)) : 0 };
  } catch { return { birds: new Set(), bugs: new Set(), told: 0 }; }
}
export function storeField(save: FieldSave) {
  try { localStorage.setItem(FIELD_KEY, JSON.stringify({ birds: [...save.birds], bugs: [...save.bugs], told: save.told })); } catch { /* sin almacenamiento */ }
}

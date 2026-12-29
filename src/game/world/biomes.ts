import type { WildMap } from "./wildPlaces";

/**
 * El paisaje de cada zona según el agua que gastan sus instalaciones: donde
 * beben las máquinas, el estero baja flaco y manda la sierra; donde no falta,
 * hay prado; y junto a los hornos queda casi un desierto.
 */
export interface Biome {
  name: string;
  /** Suelo: fondo, manchas claras y oscuras, y tierra. */
  base: string; grass: string; shade: string; dirt: string;
  /** Lecho que deja el agua al bajar. */
  bed: string;
  /** Cuánta agua queda, de lo que cabe en el cauce y en las lagunas. */
  stream: number; lake: number;
  /** Lo que crece, respecto de lo que pide cada mapa. */
  tree: number; rock: number; undergrowth: number; flower: number;
  /** Cinturón de fuera de la cerca: de 0 a 1. */
  belt: number;
  /** Los árboles, solo en el borde: por dentro, pasto abierto. */
  open?: boolean;
  /** Color del plano. */
  paper: string;
}
const VALLEY: Biome = { name: "valle", base: "#74935a", grass: "#7a9650", shade: "#688544", dirt: "#7d6d48", bed: "#7d6a48", stream: 1, lake: 1, tree: 1, rock: 1, undergrowth: 1, flower: 1, belt: 0.8, paper: "#c9dca2" };
const SIERRA: Biome = { name: "sierra", base: "#a39a68", grass: "#aea36b", shade: "#8f8d5b", dirt: "#94794f", bed: "#b49a70", stream: 0.72, lake: 0.86, tree: 0.42, rock: 2.6, undergrowth: 0.8, flower: 0.4, belt: 0.34, paper: "#ddd3a0" };
const PRAIRIE: Biome = { name: "prado", base: "#80a852", grass: "#8bb558", shade: "#74a04a", dirt: "#7f9a50", bed: "#7d6a48", stream: 1.12, lake: 1, tree: 0.34, rock: 0.5, undergrowth: 1.25, flower: 1.2, belt: 0.3, open: true, paper: "#c4e29a" };
const DESERT: Biome = { name: "desierto", base: "#c79f70", grass: "#d1ab7b", shade: "#b98f61", dirt: "#a67c52", bed: "#d8bb8e", stream: 0.5, lake: 0.78, tree: 0.12, rock: 2.4, undergrowth: 0.24, flower: 0.08, belt: 0.1, paper: "#ecd2a4" };
const BIOMES: Readonly<Partial<Record<string, Biome>>> = {
  // Tierra apisonada y gris de tanto camión.
  gasolinera: { ...SIERRA, base: "#a1967a", grass: "#ada185", shade: "#8d8369", dirt: "#7f7668" },
  // Más alta y pelada: el agua se la llevan los equipos de frío.
  servidores: { ...SIERRA, base: "#8d9ba3", grass: "#9aa8af", shade: "#7d8b94", dirt: "#727f89", stream: 0.62, lake: 0.8, tree: 0.36, rock: 3 },
  playa: { ...SIERRA, base: "#dcc48e", grass: "#e6d09c", shade: "#cfb67e", dirt: "#c4a870", stream: 0.8, lake: 0.9, tree: 0.6, belt: 0.3 },
  cocina: PRAIRIE,
  laboratorio: { ...PRAIRIE, base: "#78a65a", grass: "#84b363", shade: "#6b9a50" },
  fundidora: DESERT,
  // Tierra negra de lo que se enterró; lo verde que queda es ralo y opaco.
  basural: { ...SIERRA, name: "basural", base: "#7d765c", grass: "#858060", shade: "#6b664c", dirt: "#5f5848", bed: "#4a4632", stream: 1, lake: 1, tree: 0.5, rock: 1, undergrowth: 0.7, flower: 0.4, belt: 0.16, paper: "#c4bd9a" },
};
export const biomeOf = (zone?: string | null): Biome => BIOMES[zone ?? ""] ?? VALLEY;

/** El mapa con el agua que le queda; lo que se secó se ve como lecho. */
export function drained(map: WildMap, biome: Biome): WildMap {
  if (biome.stream === 1 && biome.lake === 1) return map;
  const { streams, lake, ponds } = map, less = <T extends { r: number }>(l: T): T => ({ ...l, r: l.r * biome.lake });
  return { ...map, streams: streams.map((s) => ({ ...s, width: s.width * biome.stream })), lake: less(lake), ponds: ponds?.map(less), ...(biome.stream < 1 && { bed: { streams, lake, ponds } }) };
}

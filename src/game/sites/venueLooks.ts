import { cornerGround, withCorners } from "./corners";
import type { SiteFolk } from "./gasCast";
import { standFolk, standPieces } from "./vendors";
import type { Outskirts } from "./outskirts";
import type { Patch } from "./patch";
import { grown, quarterGround } from "./quarters";
/** Cómo se ve por fuera cada local del centro. El orden es la variante de `storefront`. */
export type Facade = "shop" | "civic" | "tall";
export interface VenueLook { id: string; name: string; sign: string; wall: string; board: string; floor: readonly [string, string]; style: Facade; /** Centro de su solar. */ at: readonly [x: number, z: number]; /** Barrio, si no es del centro. */ zone?: SectorId }
export type SectorId = "gasolinera" | "servidores" | "cocina" | "fundidora" | "laboratorio" | "playa" | "represa";
const [A, B, C] = [-17, 3.2, 23.4];
const v = (id: string, name: string, sign: string, wall: string, board: string, floor: readonly [string, string], at: readonly [number, number], style: Facade = "shop"): VenueLook => ({ id, name, sign, wall, board, floor, at, style });
export const VENUES: readonly VenueLook[] = [
  v("gimnasio", "Gimnasio y piscina", "GIMNASIO", "#cfe3ee", "#3f7fb5", ["#a9c9da", "#b9d6e4"], [-28.6, A]),
  v("cafeteria", "Cafetería", "CAFETERIA", "#f6dfbd", "#8f5a38", ["#d9a878", "#e2b487"], [-17.8, A]),
  v("pizzeria", "Pizzería", "PIZZERIA", "#fbe6c6", "#d64a3a", ["#f6ead0", "#e9907a"], [17.8, A]),
  v("burger", "Hamburguesería", "BURGER", "#fdeab2", "#e8892e", ["#fff4dc", "#f0705e"], [28.6, A]),
  v("lavanderia", "Lavandería", "LAVANDERIA", "#d4f0f2", "#3fa0ac", ["#eef8f8", "#bfe4e8"], [-28.6, B]),
  v("floreria", "Florería", "FLORERIA", "#ebf4d2", "#6aa04c", ["#ecd9b0", "#e2cc9e"], [-17.8, B]),
  v("joyeria", "Joyería", "JOYERIA", "#eee0f8", "#7d5aa8", ["#dccdec", "#e8dcf4"], [17.8, B]),
  v("tecno", "Electrónica", "TECNO", "#dbe4f8", "#3a63a8", ["#bccbe8", "#cad6ee"], [28.6, B]),
  v("repuestos", "Repuestos y taller", "MECANICO", "#ece4d4", "#5a6070", ["#bdb8ae", "#c8c4ba"], [-28.6, C]),
  v("ciber", "Cibercafé", "CIBERCAFE", "#e2d8f6", "#5f48b0", ["#8f84c4", "#9c92ce"], [-17.8, C]),
  v("bomberos19", "Compañía 19", "BOMBEROS 19", "#fbe2d2", "#cf3a2e", ["#d4cec2", "#e0dace"], [12, C]),
  v("fuego", "Sala de fuego", "SALA DE FUEGO", "#e2eaee", "#35607c", ["#a9b4bc", "#b5c0c7"], [22.8, C]),
  v("hospital", "Hospital", "HOSPITAL", "#f4fbf8", "#3fae94", ["#e4f4ee", "#d2ebe2"], [-50.2, A], "tall"),
  v("residencial", "Edificio Mirador", "MIRADOR", "#f8d9c0", "#c9744a", ["#e8caa4", "#efd4b0"], [-39.4, A], "tall"),
  v("colegio", "Colegio", "COLEGIO", "#fbeebc", "#d99a24", ["#e6c890", "#edd29e"], [39.4, A], "tall"),
  v("biblioteca", "Biblioteca y librería", "BIBLIOTECA", "#efdcc4", "#9a5230", ["#c98f60", "#d39a6b"], [50.2, A], "civic"),
  v("supermercado", "Supermercado", "SUPER", "#e6f4d0", "#5fa83c", ["#f8f6e8", "#e0eed0"], [-50.2, B], "civic"),
  v("grulla", "Casa Grulla", "CASA GRULLA", "#fbdfe0", "#c8566c", ["#e6c8a0", "#eed2ac"], [-39.4, B]),
  v("cine", "Cine Halo", "CINE HALO", "#e8d4ee", "#b8345e", ["#c04a66", "#cc5a75"], [39.4, B], "civic"),
  v("galeria", "Galería de la ropa", "GALERIA", "#fde4d8", "#e0708a", ["#f6e6d6", "#fbeee2"], [50.2, B], "civic"),
  v("autos", "Autos y lavado", "AUTOS", "#d6eaf6", "#2f86c0", ["#d8e2e8", "#e4ecf0"], [-50.2, C], "civic"),
  v("muebleria", "Mueblería", "MUEBLES", "#f4e2c4", "#a8743c", ["#dcae78", "#e4ba86"], [-39.4, C]),
  v("propiedades", "Llaves y Propiedades", "PROPIEDADES", "#dff0e6", "#3f8f78", ["#e8dcc0", "#f0e6cc"], [39.4, C]),
  v("bomberos33", "Compañía 33", "BOMBEROS 33", "#d8f0de", "#2f9460", ["#cfd8cc", "#dbe3d8"], [50.2, C], "civic"),
  // La ciudad crece: dos columnas más a cada lado.
  v("panaderia", "Panadería La Marraqueta", "PANADERIA", "#fbe6c0", "#c9803a", ["#e6bd86", "#eec894"], [-61, A]),
  v("veterinaria", "Veterinaria", "VETERINARIA", "#e2f2d8", "#6aa04c", ["#e4f0da", "#d2e4c4"], [-71.8, A]),
  v("jugueteria", "Juguetería", "JUGUETES", "#fdebb8", "#e0702f", ["#fbf0d0", "#f6d99a"], [61, A]),
  v("teatro", "Teatro Municipal", "TEATRO", "#f2dcd6", "#8a2f3f", ["#a86a4a", "#b57654"], [71.8, A], "civic"),
  v("farmacia", "Farmacia", "FARMACIA", "#e2f6ee", "#3fae94", ["#eef8f4", "#d4ece4"], [-61, B]),
  v("peluqueria", "Peluquería", "PELUQUERIA", "#fbe0ec", "#d0508a", ["#fdf0f5", "#f3cfe0"], [61, B]),
  v("correo", "Correo", "CORREO", "#f8e4cc", "#c9483a", ["#d3a273", "#dcae80"], [-61, C]),
  v("mercado", "Mercado Central", "MERCADO", "#eaf2d0", "#4f8a3f", ["#f4eed8", "#dfe6c0"], [61, C], "civic"),
];
export const PLOT = { w: 9, d: 6.4 };

const far = (zone: SectorId, look: VenueLook): VenueLook => ({ ...look, zone });
/** Las tiendas de cada barrio: menos que en el centro, pero más grandes por dentro y con lo suyo. */
export const SECTORS: readonly VenueLook[] = [
  far("gasolinera", v("karts", "Karts El Retén", "KARTS", "#fbe3c4", "#d0432f", ["#c9c4b8", "#d6d1c5"], [-6, -28], "civic")),
  far("gasolinera", v("posada", "Posada del Camino", "POSADA", "#f6e0c8", "#8a5a9a", ["#d9ac7c", "#e2b98c"], [25, -39], "civic")),
  far("servidores", v("arcadia", "Salón Arcadia", "ARCADIA", "#dcd6f6", "#5a48c0", ["#7f78c4", "#8d86d0"], [16, -23], "civic")),
  far("servidores", v("segunda", "Segunda Vida", "SEGUNDA VIDA", "#d6efe2", "#2f8f6f", ["#dcd3bc", "#e6decb"], [-19, -19], "civic")),
  far("cocina", v("helados", "Heladería Témpano", "HELADOS", "#e4f4fa", "#e07a9a", ["#fff4f6", "#f9cfdc"], [25, 7], "civic")),
  far("cocina", v("especias", "Casa de Especias", "ESPECIAS", "#fbe2b4", "#c9622a", ["#dca868", "#e6b67a"], [-17, -22], "civic")),
  far("fundidora", v("escudo", "Equipo y Escudo", "ESCUDO", "#dfe8f0", "#2f6fa8", ["#c4ccd2", "#d0d8dd"], [-16, -24], "civic")),
  far("fundidora", v("cobres", "Taller del Cobre", "COBRES", "#f8dcc2", "#b8662f", ["#d3a578", "#deb287"], [-34, 6], "civic")),
  far("laboratorio", v("quimica", "Sala de Química", "QUIMICA", "#e6f6ee", "#2fa58a", ["#eef6f2", "#d3ebe2"], [-20, -11], "civic")),
  far("laboratorio", v("ciencia", "Tienda de la Ciencia", "CIENCIA", "#fdeed0", "#e08a2f", ["#fbf3e2", "#f6dfb8"], [20, -11], "civic")),
  far("laboratorio", v("errores", "Museo de los Errores", "ERRORES", "#f8dcd8", "#c94a4a", ["#f3e6dc", "#e9d2c6"], [-25, 11.4], "civic")),
  far("laboratorio", v("conejario", "Casa de los Conejos", "CONEJOS", "#e8f3d0", "#7a9c3f", ["#e2c79a", "#ebd3aa"], [22, 11.4], "civic")),
  // Los edificios donde se puede tener casa propia. Al final: el orden es la variante de la fachada.
  far("gasolinera", v("bodegas", "Bodegas El Candado", "BODEGAS", "#e4e6ea", "#e8a53a", ["#c4c8cc", "#d0d4d8"], [-40, -39], "civic")),
  far("fundidora", v("pension", "Pensión Crisol", "PENSION", "#f6d8b8", "#a8542f", ["#c98f5c", "#d49c6a"], [27, -18], "civic")),
  far("cocina", v("miralagos", "Residencias Miralagos", "MIRALAGOS", "#efe4f6", "#6a4a8a", ["#e6dcf0", "#f4eefa"], [41, -36], "tall")),
  far("playa", v("museo", "Museo de la Marea", "MUSEO", "#fbe6c8", "#c98a4a", ["#ecd6ac", "#f4e4c4"], [-17, 16.4], "civic")),
  far("playa", v("rescate", "Rescate Marino", "RESCATE", "#dff2f6", "#2f8fb0", ["#d3ecf0", "#e8f7f8"], [17, 17.6], "civic")),
  far("gasolinera", v("corchea", "Casa de Música La Corchea", "MUSICA", "#fbe6ee", "#7a4ac0", ["#e6c092", "#eecda4"], [50, 10.6], "civic")),
  // Los barrios nuevos: ver quarters.ts.
  far("fundidora", v("reciclaje", "Planta de Reciclaje", "RECICLAJE", "#dcecc8", "#4f9a56", ["#cfd6c4", "#dbe1d0"], [-62, -4], "civic")),
  far("represa", v("potable", "Planta de Agua", "AGUA LIMPIA", "#d8eef6", "#3f8fb8", ["#d3e6ee", "#e2f0f5"], [-4, 5], "civic")),
  far("playa", v("caleta", "Caleta El Congrio", "LA CALETA", "#dff0ee", "#2f8fb0", ["#e2ecec", "#cfe0e2"], [-64, 16], "civic")),
  far("playa", v("puerto", "Terminal del Puerto", "PUERTO", "#f6e2c0", "#d08a2f", ["#cfcabc", "#dbd6c8"], [64, 16], "civic")),
  far("gasolinera", v("bajitos", "Garaje Los Bajitos", "BAJITOS", "#e4d6f2", "#8a3fc0", ["#5a5568", "#666076"], [62, -27], "civic")),
  far("servidores", v("dragon", "Ciber Dragón de Jade", "DRAGON", "#f6dcc8", "#c0302f", ["#8a4a3a", "#965644"], [62, -14], "civic")),
  far("servidores", v("monono", "Monono", "MONONO", "#fdeef0", "#e8647f", ["#ffffff", "#fbe3e8"], [62, 6.2], "civic")),
  far("cocina", v("semilla", "La Semilla", "LA SEMILLA", "#eaf2d0", "#7a9c3f", ["#d9b483", "#e2bf90"], [60, -22], "civic")),
  far("cocina", v("fideos", "Fideos Volcán", "FIDEOS", "#fbe0c4", "#b8402e", ["#b87a4c", "#c4875a"], [60, -6.4], "civic")),
];
/** Dentro del propio laboratorio: su fachada es el edificio entero. */
export const ATRIO: VenueLook = far("laboratorio", v("atrio", "Laboratorio Nube Oscura", "LABORATORIO", "#eae4f8", "#6a55b8", ["#f2effa", "#ddd6f0"], [0, -11.4], "tall"));
/** Todas las fachadas de local. El orden es la variante de `storefront`. */
export const LOOKS: readonly VenueLook[] = [...VENUES, ...SECTORS,
  // La misma en todas las zonas: ver gamesHouse.ts.
  v("juegos", "Casa de Juegos", "JUEGOS", "#fbe0b0", "#7a4ac0", ["#f0dcf4", "#d8bfe8"], [0, 0], "civic")];
export const PLOT_H = { shop: 3, civic: 4.4, tall: 6 } as const;
const shopsOf = (zone: SectorId) => SECTORS.filter((s) => s.zone === zone);
/** Puertas de las tiendas de un barrio. */
export const sectorDoors = (zone: SectorId) => shopsOf(zone).map(({ id, name, at: [x, z] }) => ({ x, z: z + PLOT.d / 2 + 0.65, label: `Entrar: ${name}`, to: id }));
/** Vereda clara y felpudo delante de cada una. */
export const sectorGround = (zone: SectorId) => quarterGround(zone).concat(shopsOf(zone).flatMap(({ at: [x, z], board }): Patch[] => [[x, z + 1, 10.6, 9.4, "#e9dcc0", true], [x, z + PLOT.d / 2 + 0.7, 2.6, 1.2, board]])).concat(cornerGround(zone));

type Spot = readonly [number, number];
interface Land { grow: Outskirts["grow"]; folk: SiteFolk[]; w: number; bare: Array<{ x: number; z: number; w: number; d: number }>; map: { paths: Array<Array<[number, number]>> }; pieces: unknown[]; marks: Array<{ name: string; x: number; z: number }> }
/** El punto de los senderos más cercano a una puerta. */
export function nearest(paths: ReadonlyArray<ReadonlyArray<Spot>>, x: number, z: number): [number, number] {
  let best: [number, number] = [x, z], far2 = Infinity;
  for (const path of paths) for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i], [dx, dz] = [bx - ax, bz - az];
    const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const [px, pz] = [ax + dx * k, az + dz * k], off = (px - x) ** 2 + (pz - z) ** 2;
    // Se llega por delante: lo que queda detrás de la fachada no sirve.
    if (off < far2 && pz > z - 1.2) { far2 = off; best = [px, pz]; }
  }
  return best;
}
/** Suma a un mapa las tiendas de su barrio: solar limpio, fachada, nombre en el mapa y sendero hasta la puerta. */
export function withShops<T extends Land>(land: T, zone: SectorId): T {
  const out = grown(land, zone);
  const shops = shopsOf(zone);
  const spurs = shops.map(({ at: [x, z] }): Array<[number, number]> => { const front = z + PLOT.d / 2 + 2; return [[x, front], nearest(out.map.paths, x, front)]; }).filter(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.8);
  return withCorners({
    ...out, bare: [...out.bare, ...shops.map(({ at: [x, z] }) => ({ x, z: z + 1, w: 11, d: 10 }))], map: { ...out.map, paths: [...out.map.paths, ...spurs] },
    folk: [...out.folk, ...standFolk(zone)], pieces: [...out.pieces, ...standPieces(zone), ...shops.map((s) => ["storefront", s.at[0], s.at[1], PLOT.w, PLOT.d, PLOT_H[s.style], { variant: LOOKS.indexOf(s) }])],
    marks: [...out.marks, ...shops.map(({ name, at: [x, z] }) => ({ name, x, z }))],
  } as T & Outskirts, zone, nearest);
}

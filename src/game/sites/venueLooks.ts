/** Cómo se ve por fuera cada local del centro. El orden es la variante de `storefront`. */
export type Facade = "shop" | "civic" | "tall";
export interface VenueLook { id: string; name: string; sign: string; wall: string; board: string; floor: readonly [string, string]; style: Facade; /** Centro de su solar. */ at: readonly [x: number, z: number] }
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
];
export const PLOT = { w: 9, d: 6.4 };

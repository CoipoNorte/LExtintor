/**
 * El casino de la planta noble y la bolsa de monedas. Son de mentira y no salen
 * del juego: se ganan apagando focos (más en los pisos 21 al 30), cuidando y
 * jugando, y pagan en las tiendas que no piden emblemas, la ruleta y las tragaperras.
 */
export const COINS_KEY = "raton-bombero:coins:v1";
export const STAKES = [1, 2, 5, 10] as const;
export const paysCoins = (floor: number) => floor >= 21 && floor <= 30;
/** De dos a cuatro monedas por foco. */
export const fireCoins = (roll = Math.random()) => 2 + Math.min(2, Math.floor(roll * 3));

export class CoinBag {
  private count = 0;
  static load(): CoinBag {
    const bag = new CoinBag();
    try {
      const n = Number(localStorage.getItem(COINS_KEY));
      if (Number.isInteger(n) && n > 0) bag.count = Math.min(9999, n);
    } catch { /* sin almacenamiento: bolsa vacía */ }
    return bag;
  }
  get left() { return this.count; }
  add(n: number) { this.count = Math.min(9999, this.count + Math.max(0, Math.floor(n))); this.store(); }
  spend(n: number): boolean {
    if (n <= 0 || this.count < n) return false;
    this.count -= n;
    this.store();
    return true;
  }
  private store() { try { localStorage.setItem(COINS_KEY, String(this.count)); } catch { /* sin almacenamiento */ } }
}

// ------------------------------------------------------------------ ruleta
/** Orden de las casillas en la rueda; el cero es la zanahoria. */
export const WHEEL = [0, 7, 18, 3, 22, 11, 14, 5, 20, 9, 16, 1, 24, 13, 2, 19, 8, 23, 12, 15, 4, 21, 10, 17, 6] as const;
/** Los colores se alternan alrededor de la rueda. */
export const isRed = (n: number) => n !== 0 && WHEEL.indexOf(n as (typeof WHEEL)[number]) % 2 === 1;
export interface Bet { id: string; label: string; pays: number; wins: (n: number) => boolean }
export const BETS: readonly Bet[] = [
  { id: "red", label: "Rojo", pays: 2, wins: isRed },
  { id: "black", label: "Negro", pays: 2, wins: (n) => n !== 0 && !isRed(n) },
  { id: "even", label: "Par", pays: 2, wins: (n) => n !== 0 && n % 2 === 0 },
  { id: "odd", label: "Impar", pays: 2, wins: (n) => n % 2 === 1 },
  { id: "low", label: "1 al 8", pays: 3, wins: (n) => n >= 1 && n <= 8 },
  { id: "mid", label: "9 al 16", pays: 3, wins: (n) => n >= 9 && n <= 16 },
  { id: "high", label: "17 al 24", pays: 3, wins: (n) => n >= 17 },
  { id: "carrot", label: "Zanahoria", pays: 24, wins: (n) => n === 0 },
];
export const spinWheel = (random = Math.random) => WHEEL[Math.floor(random() * WHEEL.length)];

// -------------------------------------------------------------- tragaperras
export type Fruit = "carrot" | "cheese" | "bell" | "clover" | "crown" | "flame";
/** Un rodillo: los tres son iguales. Lo que más sale, menos paga. */
export const REEL: readonly Fruit[] = ["carrot", "cheese", "bell", "carrot", "clover", "cheese", "carrot", "flame", "bell", "carrot", "cheese", "crown", "clover", "carrot", "cheese", "bell"];
export const TRIPLE: Record<Fruit, number> = { carrot: 8, cheese: 12, bell: 25, clover: 60, crown: 200, flame: 0 };
export const FRUIT_NAMES: Record<Fruit, string> = { carrot: "zanahorias", cheese: "quesos", bell: "campanas", clover: "tréboles", crown: "coronas", flame: "fuegos" };
/** Por cuánto se multiplica lo apostado. Dos zanahorias devuelven la moneda. */
export function slotPays(line: readonly Fruit[]): number {
  if (line[0] === line[1] && line[1] === line[2]) return TRIPLE[line[0]];
  return line.filter((f) => f === "carrot").length === 2 ? 1 : 0;
}
export const pullReels = (random = Math.random) => [0, 1, 2].map(() => Math.floor(random() * REEL.length));

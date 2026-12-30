// Variantes de muebles que los mapas colocan y los modelos dibujan.

/** Variantes propias del sendero: tronco tallado y carpa de Flora. */
export const CARVED = 9;
export const FLORAL = 5;
/** Aspecto del aro con `laid` piedras puestas; las siete, entero. */
export const brokenRing = (laid: number) => laid >= 7 ? 1 : 10 + laid;

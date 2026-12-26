/** Pintura del suelo. Con `round`, la mancha es redonda. */
export type Patch = readonly [x: number, z: number, w: number, d: number, color: string, round?: boolean];

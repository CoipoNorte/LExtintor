/**
 * Gestos que ocurren sin parar el juego: calmar a alguien con las patas en
 * los hombros * y cambiar de extintor. Aquí solo hay tiempos y curvas; el motor los dibuja.
 */

/** Segundos de botón para cambiar de extintor: lo justo para no hacerlo sin querer. */
export const SWAP_HOLD = 0.1;
/** Lo que dura el gesto de dejar un extintor y tomar el otro. El nuevo ya sirve desde el principio. */
export const SWAP_TIME = 0.42;
/** Lo que se tarda en calmar a alguien, y a qué distancia se le sujeta. Se puede seguir andando. */
export const SHAKE_TIME = 0.8;
export const GRIP = 0.62;
/** Lo que tarda en irse corriendo quien ya se ha calmado en un mapa abierto. */
export const LEAVE_TIME = 1.3;

/** Despedidas cortas, de quien ya se está yendo. */
export const QUICK_THANKS = ["Uf… gracias.", "Ya respiro. ¡Me voy!", "Inhalo… exhalo…", "Gracias. Ya puedo.", "Tienes razón, con calma.", "¡Eso haré!", "Qué patas tan tibias. ¡Gracias!", "A lo seguro, sin correr."];

export interface Point3 { x: number; y: number; z: number }
const ease = (k: number) => k * k * (3 - 2 * k);
/** Sube, se mantiene y baja: para entrar y salir del gesto sin saltos. */
export const envelope = (k: number) => (k <= 0 || k >= 1 ? 0 : Math.min(1, k / 0.18, (1 - k) / 0.18));

/** Vaivén suave en el momento `k` (0 a 1): un solo ir y venir, como quien mece. */
export const wobble = (k: number) => (k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI * 2) * Math.sin(k * Math.PI));
/** Una respiración honda: toma aire en la primera mitad y lo suelta en la segunda. */
export const breath = (k: number) => (k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI) ** 2);

/** Dónde está el extintor que viaja: en la primera mitad el viejo va al soporte; en la segunda, el nuevo viene. */
export function swapFlight(k: number, back: Point3, stand: Point3): Point3 & { fresh: boolean; scale: number } {
  const fresh = k >= 0.5;
  const out = ease(Math.min(1, fresh ? (1 - k) * 2 : k * 2));
  const arc = Math.sin(out * Math.PI) * 0.45;
  return {
    fresh, scale: 0.6 + out * 0.4,
    x: back.x + (stand.x - back.x) * out,
    y: back.y + (stand.y - back.y) * out + arc,
    z: back.z + (stand.z - back.z) * out,
  };
}

/** Velocidad que lleva a quien se sujeta justo delante del héroe, aunque este siga corriendo. */
export function gripPull(npc: { x: number; z: number }, hero: { x: number; z: number; facing: number }): { vx: number; vz: number } {
  const dx = npc.x - hero.x;
  const dz = npc.z - hero.z;
  const d = Math.hypot(dx, dz);
  const [ux, uz] = d > 0.05 ? [dx / d, dz / d] : [Math.sin(hero.facing), Math.cos(hero.facing)];
  const px = hero.x + ux * GRIP - npc.x;
  const pz = hero.z + uz * GRIP - npc.z;
  const gap = Math.hypot(px, pz);
  const speed = Math.min(7, gap * 14);
  return gap < 0.01 ? { vx: 0, vz: 0 } : { vx: px / gap * speed, vz: pz / gap * speed };
}

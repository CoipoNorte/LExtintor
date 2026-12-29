import type { GameEngine } from ".";

/**
 * Una parte del motor con una sola tarea. Guarda su propio estado y llega a lo
 * demás por `g`. Es clase base para que `g` exista antes que los campos.
 */
export abstract class System {
  constructor(readonly g: GameEngine) {}
}

import type { GameEngine } from ".";
import { System } from "./system";

/**
 * Solo para depurar y para las pruebas de navegador: el motor y todos sus
 * sistemas como si fueran un único objeto, sin saber en cuál vive cada cosa.
 */
export function flatView(engine: GameEngine): GameEngine {
  const systems = Object.values(engine).filter((part) => part instanceof System);
  const home = (key: PropertyKey): object => key in engine ? engine : systems.find((part) => key in part) ?? engine;
  return new Proxy(engine, {
    has: (_, key) => key in home(key),
    set: (_, key, value) => Reflect.set(home(key), key, value),
    get: (_, key) => {
      const owner = home(key), value: unknown = Reflect.get(owner, key);
      return typeof value === "function" && !Object.prototype.hasOwnProperty.call(owner, key) && key !== "constructor" ? value.bind(owner) : value;
    },
  });
}

import { expect, it, vi } from "vitest";
import { Builder } from "../src/game/render/builder";
import { openArcade, type ArcadeHost, type ArcadeId } from "../src/game/arcade";
import { EPILOGUES } from "../src/game/arcade/epilogue";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) });
interface Loose { [key: string]: any } // eslint-disable-line @typescript-eslint/no-explicit-any
const nothing = () => undefined;
const builder = new Builder(true);
const open = (id: ArcadeId, heard: string[]) => openArcade(id, { mobile: true, builder, heroId: "fox", heroKind: "fox", heroName: "Momo", pal: null, best: {}, keep: () => true, sfx: (name: string) => { heard.push(name); }, nature: nothing, bell: nothing, buzz: nothing, speak: nothing } as unknown as ArcadeHost) as unknown as Loose;

it.each(Object.keys(EPILOGUES) as ArcadeId[])("%s: la partida acaba en su epílogo, se gane o se pierda", (id) => {
  for (const good of [true, false]) {
    const heard: string[] = [], game = open(id, heard);
    for (let i = 0; i < 30; i++) game.update(1 / 30);
    game.finish("Fin.", good); heard.length = 0;
    for (let i = 0; i < 30; i++) game.update(1 / 30);
    // Primero se lee el resultado sobre la partida; luego cambia la escena.
    expect(game.epilogue).toBeNull();
    for (let i = 0; i < 210; i++) game.update(1 / 30);
    expect(game.epilogue.shown).toBe(true);
    expect(game.camera.position.y).toBeLessThan(-60);
    expect(game.epilogue.iris.visible).toBe(false);
    // Al perder, el objeto se cae y vuelve a quedar de pie.
    expect(Math.abs(game.epilogue.toy.rotation.z)).toBeLessThan(0.01);
    expect(heard.includes("thud")).toBe(!good);
    game.tap(); expect(game.again).toBe(true);
    game.dispose();
  }
});

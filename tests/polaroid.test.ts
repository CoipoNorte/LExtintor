import { expect, test } from "vitest";
import { MODELLED, sculptBird } from "../src/game/arcade/chileBirds";
import { BIRD_KINDS } from "../src/game/dialogue/fieldLines";
import { SnapCam, ZOOM } from "../src/game/render/snapCam";
import { declutter } from "../src/components/map/mapItems";

test("cada ave del álbum tiene su modelo, posa con las patas en el suelo y pliega las alas", () => {
  expect([...MODELLED].sort()).toEqual(BIRD_KINDS.map((b) => b.name).sort());
  for (const { name } of BIRD_KINDS) {
    const rig = sculptBird(name);
    expect(rig.stand, name).toBeGreaterThan(0.1);
    expect(Math.abs(rig.box.min.y + rig.stand), name).toBeLessThan(0.04);
    rig.flap(0.4);
    const open = rig.root.children.filter((o) => o.visible).length;
    rig.flap(null);
    expect(rig.root.children.filter((o) => o.visible).length, name).toBe(open - 1);
    rig.root.traverse((o) => { const g = (o as { geometry?: { attributes: { position: { array: ArrayLike<number> } } } }).geometry; if (g) expect(Array.from(g.attributes.position.array).every(Number.isFinite), name).toBe(true); });
    rig.dispose();
  }
});
test("la cámara mira al frente, se acerca con tope y al girarse enfoca a quien juega", () => {
  const cam = new SnapCam(0);
  const me = { x: 2, z: 3 };
  cam.place(me, 0, null);
  expect(cam.subject([{ name: "Pudú", x: 2, y: 0.9, z: 8 }, { name: "Detrás", x: 2, y: 0.9, z: -2 }])).toBe("Pudú");
  expect(cam.subject([{ name: "Lejos", x: 2, y: 0.9, z: 60 }])).toBeNull();
  cam.zoomBy(99);
  expect(cam.zoom).toBe(ZOOM.max);
  cam.flip();
  cam.place(me, 0, null);
  expect(cam.subject([{ name: "Momo", x: 2, y: 0.6, z: 3 }])).toBe("Momo");
});
test("en el mapa no se amontonan iconos ni rótulos, y lo elegido siempre se ve", () => {
  const pins = [{ key: "a", x: 100, y: 100, r: 15, label: "Fogata" }, { key: "b", x: 108, y: 100, r: 15, label: "Pesca" }, { key: "c", x: 200, y: 100, r: 15, label: "Mirador" }];
  const { icons, labels } = declutter(pins);
  expect([...icons]).toEqual(["a", "c"]);
  expect([...labels]).toEqual(["a", "c"]);
  expect(declutter([pins[0], { ...pins[1], always: true }]).icons.has("b")).toBe(true);
});

import * as THREE from "three";
import { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "./levelTypes";
import { mergeSolid } from "../render/mergeSolid";
import { LANDMARK_FURNITURE } from "../sites/landmarks";
import { PAINTS, vehicleGeometry, type VehicleKind } from "../sites/vehicles";
import { seeded } from "./wildPlaces";

/**
 * La ciudad entera a lo lejos, tal como se ve desde lo alto del Edificio X:
 * el Forestal al este con la cordillera detrás; río arriba, la Fundidora; a su
 * izquierda, el Centro de datos; debajo, el Restaurante; río abajo, al sur, la
 * Gasolinera. El norte es -z y el este, +x.
 */
export interface Sight { id: string; name: string; at: THREE.Vector3; line: string }
type P = readonly [x: number, z: number];
const RIVER: P[] = [[190, -150], [120, -122], [62, -116], [0, -120], [-62, -118], [-108, -84], [-122, -20], [-104, 44], [-58, 84], [-8, 98], [40, 104], [80, 140], [96, 210]];
export const PLACES = { forestal: [48, 4], fundidora: [54, -92], datos: [-46, -94], restaurante: [-27, -46], gasolinera: [12, 70] } as const satisfies Record<string, P>;
const ROADS: Array<{ along: "x" | "z"; at: number; from: number; to: number }> = [
  { along: "z", at: 13, from: -108, to: 90 }, { along: "x", at: 20, from: -112, to: 40 }, { along: "x", at: -24, from: -110, to: 44 }, { along: "z", at: -14, from: -108, to: 86 }, { along: "x", at: 60, from: -70, to: 60 }, { along: "x", at: -72, from: -100, to: 62 }, { along: "z", at: -62, from: -104, to: 70 },
];
const facing = ([x, z]: P) => Math.atan2(-x, -z);
const SIGHTS: Sight[] = [
  { id: "forestal", name: "Entrada del Forestal", at: new THREE.Vector3(48, 7, 4), line: "El Forestal, en plena ciudad. Desde aquí parece un jardín. Desde dentro, un mundo." },
  { id: "fundidora", name: "Humos de la Fundidora", at: new THREE.Vector3(54, 18, -92), line: "La Fundidora, río arriba. Humo blanco: turno tranquilo. Si sale negro, llama Felipe." },
  { id: "datos", name: "Centro de datos", at: new THREE.Vector3(-46, 11, -94), line: "Un cubo enorme que zumba. Toma agua del río y la devuelve tibia. Habría que hablar de eso." },
  { id: "restaurante", name: "Letrero del Restaurante", at: new THREE.Vector3(-27, 13, -46), line: "¡El letrero del restaurante! Desde aquí casi huele. Casi." },
  { id: "gasolinera", name: "Gasolinera", at: new THREE.Vector3(12, 6, 70), line: "La Gasolinera, río abajo. Los vehículos parecen de juguete y la micro, un poco más atrasada." },
  { id: "cordillera", name: "Cordillera de los Andes", at: new THREE.Vector3(200, 46, -34), line: "La cordillera. Siempre sabes dónde está el este. Con eso basta para no perderse." },
  { id: "costa", name: "Cerros de la costa", at: new THREE.Vector3(-190, 20, 10), line: "Detrás de esos cerros está el mar. Hoy se queda con el sol." },
  { id: "rio", name: "El río", at: new THREE.Vector3(-112, 0, -30), line: "El río pasa por todas partes: fundidora, servidores, barrio. Lo que se cuida arriba, se bebe abajo." },
];

/** Letrero pintado: tablero y texto en una sola textura. */
function board(text: string, back: string, ink: string, w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = Math.round(512 * h / w);
  const c = canvas.getContext("2d")!;
  c.fillStyle = back; c.fillRect(0, 0, canvas.width, canvas.height);
  c.strokeStyle = ink; c.lineWidth = 12; c.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);
  c.fillStyle = ink; c.textAlign = "center"; c.textBaseline = "middle";
  let size = canvas.height * 0.5; c.font = `800 ${size}px system-ui, sans-serif`;
  while (c.measureText(text).width > canvas.width - 80) c.font = `800 ${size -= 4}px system-ui, sans-serif`;
  c.fillText(text, canvas.width / 2, canvas.height / 2);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return map;
}
/** Fachada con ventanas, algunas encendidas; el color lo pone cada edificio. */
function windows() {
  const canvas = document.createElement("canvas"); canvas.width = 128; canvas.height = 256;
  const c = canvas.getContext("2d")!; const rng = seeded(41);
  c.fillStyle = "#fff"; c.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
    c.fillStyle = rng() < 0.3 ? "#ffd98a" : ["#5b7480", "#6d8894", "#4d626e"][Math.floor(rng() * 3)]; c.fillRect(8 + x * 30, 10 + y * 31, 20, 18);
    c.fillStyle = "rgba(60,45,35,.22)"; c.fillRect(6 + x * 30, 28 + y * 31, 24, 3);
  }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export class City {
  readonly group = new THREE.Group();
  readonly sights = SIGHTS;
  private trash: Array<{ dispose: () => void }> = [];
  private cars: Array<{ mesh: THREE.Mesh; road: (typeof ROADS)[number]; s: number; v: number }> = [];
  private smoke: THREE.InstancedMesh;
  private birds: THREE.Group[] = [];
  private m = new THREE.Matrix4();

  constructor(mobile: boolean) {
    const rng = seeded(1919);
    // De lejos bastan curvas sencillas.
    const b = new Builder(true);
    this.trash.push(b);
    const keep = <T extends { dispose: () => void }>(item: T) => { this.trash.push(item); return item; };
    const add = <T extends THREE.Object3D>(o: T) => { this.group.add(o); return o; };
    const river = new THREE.CatmullRomCurve3(RIVER.map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(110);
    const wet = (x: number, z: number, pad: number) => river.some((p) => Math.hypot(p.x - x, p.z - z) < pad);
    const wood = (x: number, z: number) => x > 40 && x < 150 && Math.abs(z - 8) < 62 - Math.max(0, x - 110) * 0.6;
    const busy = (x: number, z: number, pad: number) => Math.hypot(x, z) < 11 + pad || wood(x, z - 0) || wet(x, z, 9 + pad) || Object.values(PLACES).some(([px, pz]) => Math.hypot(px - x, pz - z) < 17 + pad) || ROADS.some((r) => { const [a, k] = r.along === "x" ? [z, x] : [x, z]; return Math.abs(a - r.at) < 2.6 + pad && k > r.from && k < r.to; });

    // --- cielo, suelo y agua
    const dome = keep(new THREE.SphereGeometry(300, 32, 18)); const tints = new Float32Array(dome.attributes.position.count * 3);
    const [high, east, west, c] = [new THREE.Color("#6fb0dc"), new THREE.Color("#dcebea"), new THREE.Color("#ffd09a"), new THREE.Color()];
    for (let i = 0; i < dome.attributes.position.count; i++) { const [x, y] = [dome.attributes.position.getX(i) / 300, dome.attributes.position.getY(i) / 300]; c.copy(east).lerp(west, THREE.MathUtils.smoothstep(-x, -0.3, 0.9)).lerp(high, THREE.MathUtils.smoothstep(y, 0.02, 0.62)).toArray(tints, i * 3); }
    dome.setAttribute("color", new THREE.BufferAttribute(tints, 3));
    add(new THREE.Mesh(dome, keep(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })))).renderOrder = -5;
    const flat = (geometry: THREE.BufferGeometry, color: string, y: number) => { const mesh = add(new THREE.Mesh(keep(geometry), keep(new THREE.MeshLambertMaterial({ color })))); mesh.position.y = y; return mesh; };
    flat(new THREE.CircleGeometry(290, 48).rotateX(-Math.PI / 2), "#a3b277", -0.3);
    flat(new THREE.CircleGeometry(118, 40).rotateX(-Math.PI / 2), "#c6bd9f", -0.16);
    const lawn = flat(new THREE.CircleGeometry(58, 36).rotateX(-Math.PI / 2), "#94ab63", -0.1); lawn.position.x = 100; lawn.position.z = 8;
    const ribbon = (half: number, color: string, y: number) => {
      const at: number[] = [], index: number[] = [];
      river.forEach((p, i) => { const q = river[Math.min(river.length - 1, i + 1)], o = river[Math.max(0, i - 1)]; const [dx, dz] = [q.x - o.x, q.z - o.z]; const l = Math.hypot(dx, dz) || 1; at.push(p.x - dz / l * half, 0, p.z + dx / l * half, p.x + dz / l * half, 0, p.z - dx / l * half); if (i) { const k = i * 2; index.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals();
      const mesh = flat(g, color, y); (mesh.material as THREE.Material).side = THREE.DoubleSide;
    };
    ribbon(8, "#8fa869", -0.06); ribbon(5.4, "#5fa9c4", 0.02); ribbon(2, "#8cc8d8", 0.06);

    // --- lo que no se mueve, en una sola malla
    const still = new THREE.Group(), clouds = new THREE.Group();
    for (const r of ROADS) {
      const [long, mid] = [r.to - r.from, (r.to + r.from) / 2];
      const lay = (across: number, wide: number, color: string, y: number, len = long, k = mid) => b.box(still, r.along === "x" ? k : r.at + across, y, r.along === "x" ? r.at + across : k, r.along === "x" ? len : wide, 0.04, r.along === "x" ? wide : len, color, false);
      lay(0, 5.8, "#d8cfb8", 0); lay(0, 4, "#5b5a5e", 0.05);
      for (let k = r.from + 2; k < r.to; k += 5) lay(0, 0.16, "#f4ead0", 0.09, 2.2, k);
    }
    const place = (kind: FurnitureKind, [x, z]: P, w: number, d: number, h: number, scale: number) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = facing([x, z]); g.scale.setScalar(scale); LANDMARK_FURNITURE[kind]?.(b, g, { w, d, h, variant: 0 } as FurnitureDef); still.add(g); return g; };
    place("forgefront", PLACES.fundidora, 13, 8, 7, 1.7);
    for (const [dx, h] of [[-9, 26], [-3, 31], [8, 23]] as const) { const [x, z] = [PLACES.fundidora[0] + dx, PLACES.fundidora[1] - 9]; b.taper(still, x, h / 2, z, 1.7, 1.1, h, "#a9583f"); for (const k of [0.72, 0.86]) b.cylinder(still, x, h * k, z, 1.42, 1.3, "#f3e6d0"); b.cylinder(still, x, h, z, 1.3, 0.6, "#4f4650"); }
    // El Centro de datos: un cubo que asoma sobre todo lo demás.
    { const [x, z] = PLACES.datos; b.soft(still, x, 10, z - 6, 21, 20, 18, "#e4ecf2", 1.2); b.soft(still, x, 20.4, z - 6, 21.6, 1, 18.6, "#4f7fae", 0.4); for (let i = 0; i < 7; i++) { b.box(still, x, 3 + i * 2.5, z + 3.1, 18, 0.9, 0.12, "#2f3f56", false); for (let k = 0; k < 14; k++) b.box(still, x - 8.4 + k * 1.3, 3 + i * 2.5, z + 3.2, 0.42, 0.4, 0.06, ["#8ff2ff", "#7fe08a", "#ffd86b"][(i * 5 + k * 3) % 3], false); } for (const s of [-1, 0, 1]) { b.cylinder(still, x + s * 6, 21.6, z - 6, 1.9, 1.8, "#cfd9e0"); b.cylinder(still, x + s * 6, 22.55, z - 6, 1.5, 0.12, "#3b4b5e"); } }
    place("dinerfront", PLACES.restaurante, 12, 7, 6.4, 1.35);
    place("shopfront", [PLACES.gasolinera[0] - 9, PLACES.gasolinera[1] + 6], 9, 5.6, 4.6, 1.1); place("garagefront", [PLACES.gasolinera[0] + 12, PLACES.gasolinera[1] + 6], 9, 5.6, 5, 1.1);
    { const [x, z] = PLACES.gasolinera; b.box(still, x, 0.04, z + 1, 30, 0.1, 15, "#8b929c", false); b.soft(still, x, 4.6, z - 1, 15, 0.7, 7.4, "#fff6e4", 0.2); b.box(still, x, 4.6, z - 1, 15.2, 0.24, 7.6, "#d0342f", false); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cylinder(still, x + sx * 6, 2.2, z - 1 + sz * 2.6, 0.22, 4.4, "#fff6e4"); for (const sx of [-1, 1]) { b.soft(still, x + sx * 3, 1, z - 1, 1.4, 1.9, 0.9, "#d0342f", 0.15); b.soft(still, x + sx * 3, 1.6, z - 1, 1.1, 0.5, 1, "#fff6e4", 0.1); } b.box(still, x - 14, 4, z - 6, 0.4, 8, 0.4, "#8b929c"); }
    // Portón del Forestal: troncos, tejadillo y cerca de madera.
    { const [x, z] = PLACES.forestal; for (const s of [-1, 1]) { b.taper(still, x, 4.4, z + s * 7, 0.8, 0.62, 8.8, "#8a5f3d"); b.sphere(still, x, 9.1, z + s * 7, 1.8, "#a5774a", 0.6); for (let i = 0; i < 9; i++) { b.box(still, x, 1, z + s * (10 + i * 3), 0.3, 2, 0.3, "#9a6d45"); b.box(still, x, 1.4, z + s * (11.5 + i * 3), 0.16, 0.24, 3, "#b98850"); } } b.soft(still, x, 9, z, 1.5, 0.8, 17, "#7a5236", 0.2); b.soft(still, x + 5, 0.05, z, 26, 0.1, 5, "#dcbf8c", 0.04); }
    // Cerros de la costa al oeste y cordillera nevada al este.
    for (let i = 0; i < 15; i++) { const a = Math.PI + (i - 7) * 0.17; const r = 205 + (i % 3) * 12; b.sphere(still, Math.cos(a) * r, -14 + (i * 7) % 9, Math.sin(a) * r, 74 + (i * 13) % 24, ["#8ba06c", "#7b9463", "#99a877"][i % 3], 0.5); }
    for (let i = 0; i < 19; i++) { const a = (i - 9) * 0.135; const r = 232 + (i % 3) * 14; const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]; const h = 58 + (i * 29) % 34, w = 38 + (i * 17) % 16; b.taper(still, x, h / 2 - 4, z, w, 0.6, h, ["#8794a6", "#7a889c", "#94a0ae"][i % 3], 7); b.taper(still, x, h * 0.79 - 3.6, z, w * 0.45, 0.6, h * 0.44, "#f6fafc", 7); b.sphere(still, Math.cos(a) * (r - 40), -9, Math.sin(a) * (r - 40), 46, i % 2 ? "#6f8f5c" : "#7c9a66", 0.62); }
    for (let i = 0; i < 16; i++) { const a = rng() * 6.28, r = 120 + rng() * 120, y = 58 + rng() * 40; for (let k = 0; k < 4; k++) b.sphere(clouds, Math.cos(a) * r + (k - 1.5) * 8, y + (k % 2) * 2.4, Math.sin(a) * r + (k % 2) * 4, 13 - Math.abs(k - 1.5) * 3, "#fffaf0", 0.5); }
    still.updateMatrixWorld(true);
    const parts: THREE.Mesh[] = []; still.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
    const baked = mergeSolid(parts);
    const paint = keep(new THREE.MeshLambertMaterial({ vertexColors: true }));
    if (baked) add(new THREE.Mesh(keep(baked), paint));
    clouds.updateMatrixWorld(true);
    const puffs = mergeSolid(clouds.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh));
    if (puffs) add(new THREE.Mesh(keep(puffs), keep(new THREE.MeshBasicMaterial({ color: "#fff6ea", transparent: true, opacity: 0.9, fog: false }))));

    // --- edificios
    const lots: Array<{ x: number; z: number; w: number; d: number; h: number; tint: string }> = [];
    const step = mobile ? 9.6 : 8.4;
    for (let x = -112; x <= 112; x += step) for (let z = -108; z <= 108; z += step) {
      const [px, pz] = [x + (rng() - 0.5) * 2, z + (rng() - 0.5) * 2]; const far = Math.hypot(px, pz);
      if (far > 114 || rng() < 0.1 + far / 380) continue;
      const [w, d] = [4.2 + rng() * 2.4, 4.2 + rng() * 2.4];
      if (busy(px, pz, Math.max(w, d) / 2)) continue;
      // Ante cada lugar señalado, casas bajas: nada tapa la vista.
      const open = Object.values(PLACES).some(([tx, tz]) => { const l = Math.hypot(tx, tz), k = (px * tx + pz * tz) / l; return k > 0 && k < l && Math.abs(px * tz - pz * tx) / l < 8; });
      const tall = open ? 2.2 + rng() * 1.6 : far < 60 ? 5 + rng() * 9 : 3 + rng() * 5;
      lots.push({ x: px, z: pz, w, d, h: tall, tint: ["#f0dcc0", "#e8b99a", "#c9d6cf", "#f3e7cf", "#d9a58c", "#b9cbd6", "#e9d08f", "#dfc7d0"][Math.floor(rng() * 8)] });
    }
    const side = new THREE.BoxGeometry(1, 1, 1); side.setIndex([...side.index!.array].filter((_, i) => i < 12 || i >= 24)); keep(side);
    // Las casas bajas llevan tres filas de ventanas; los edificios, ocho.
    const [towers, houses] = [lots.filter((o) => o.h > 4.4), lots.filter((o) => o.h <= 4.4)].map((list, low) => {
      const map = keep(windows()); map.wrapT = THREE.RepeatWrapping; map.repeat.set(1, low ? 0.375 : 1);
      const mesh = add(new THREE.InstancedMesh(side, keep(new THREE.MeshLambertMaterial({ map })), list.length));
      list.forEach((o, i) => { mesh.setMatrixAt(i, this.m.makeScale(o.w, o.h, o.d).setPosition(o.x, o.h / 2, o.z)); mesh.setColorAt(i, c.set(o.tint)); });
      return mesh;
    });
    const roofs = add(new THREE.InstancedMesh(keep(new THREE.BoxGeometry(1, 1, 1)), keep(new THREE.MeshLambertMaterial()), lots.length * 2));
    lots.forEach((o, i) => {
      roofs.setMatrixAt(i * 2, this.m.makeScale(o.w + 0.5, 0.5, o.d + 0.5).setPosition(o.x, o.h + 0.2, o.z)); roofs.setColorAt(i * 2, c.set(["#b9684c", "#8a9aa0", "#7f9a62", "#c98a5a"][i % 4]));
      roofs.setMatrixAt(i * 2 + 1, this.m.makeScale(o.w * 0.34, 1.1, o.d * 0.3).setPosition(o.x + o.w * 0.18, o.h + 0.9, o.z - o.d * 0.14)); roofs.setColorAt(i * 2 + 1, c.set(i % 3 ? "#e9e2d2" : "#9fb6bd"));
    });
    // --- árboles: el bosque entero y los de la calle
    const green: Array<{ x: number; z: number; s: number; pine: boolean }> = [];
    for (let i = 0; i < (mobile ? 1500 : 2600) && green.length < (mobile ? 420 : 760); i++) { const [x, z] = [42 + rng() * 108, -54 + rng() * 124]; if (wood(x, z) && !(Math.abs(z - 4) < 3.4 && x < 66)) green.push({ x, z, s: 1.5 + rng() * 1.7, pine: rng() < 0.4 }); }
    for (let i = 0; i < 1100 && green.length < (mobile ? 640 : 1100); i++) { const [x, z] = [-115 + rng() * 230, -112 + rng() * 224]; if (!busy(x, z, 0.4) && !lots.some((o) => Math.abs(o.x - x) < o.w / 2 + 1 && Math.abs(o.z - z) < o.d / 2 + 1)) green.push({ x, z, s: 0.8 + rng() * 0.8, pine: rng() < 0.2 }); }
    const leafy = green.filter((t) => !t.pine), pines = green.filter((t) => t.pine);
    const crowns = add(new THREE.InstancedMesh(keep(new THREE.IcosahedronGeometry(1, 1)), keep(new THREE.MeshLambertMaterial()), leafy.length));
    leafy.forEach((t, i) => { crowns.setMatrixAt(i, this.m.makeScale(t.s, t.s * 0.95, t.s).setPosition(t.x, t.s * 1.25, t.z)); crowns.setColorAt(i, c.set(["#6f9a4c", "#86ad58", "#5f8a45", "#9bb95f", "#c9a24f"][Math.floor(rng() * 4.25)])); });
    const spires = add(new THREE.InstancedMesh(keep(new THREE.ConeGeometry(0.8, 3, 7)), keep(new THREE.MeshLambertMaterial()), pines.length));
    pines.forEach((t, i) => { spires.setMatrixAt(i, this.m.makeScale(t.s, t.s, t.s).setPosition(t.x, t.s * 1.6, t.z)); spires.setColorAt(i, c.set(["#3f6845", "#4b7850", "#567f52"][i % 3])); });

    // --- letreros
    const sign = (text: string, [x, z]: P, y: number, w: number, h: number, back: string, ink: string) => { const mesh = add(new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), keep(new THREE.MeshBasicMaterial({ map: keep(board(text, back, ink, w, h)) })))); mesh.position.set(x, y, z); mesh.rotation.y = facing([x, z]); return mesh; };
    sign("FORESTAL", [PLACES.forestal[0] - 1.1, PLACES.forestal[1]], 6.9, 11, 2.9, "#6b4a30", "#ffe9b8");
    sign("LomitosAlpaso", [PLACES.restaurante[0], PLACES.restaurante[1]], 14, 13, 4, "#c9473a", "#fff3d6");
    sign("GASOLINERA", [PLACES.gasolinera[0] - 14, PLACES.gasolinera[1] - 6.4], 8.4, 7, 2.4, "#d0342f", "#fff6e4");
    sign("NUBE OSCURA", [PLACES.datos[0], PLACES.datos[1] + 3], 23.2, 15, 3, "#26364a", "#9fe8ff");
    for (const s of [-1, 1]) { const post = add(new THREE.Mesh(keep(new THREE.CylinderGeometry(0.28, 0.34, 13, 8)), keep(new THREE.MeshLambertMaterial({ color: "#7a4a36" })))); post.position.set(PLACES.restaurante[0] + s * 4.4, 6.5, PLACES.restaurante[1] - 0.6 - s * 2.4); }

    // --- lo que vive: vehículos, humo y aves
    const kinds: VehicleKind[] = ["city", "sedan", "colectivo", "micro", "van", "suv", "pickup", "truck"];
    for (let i = 0; i < (mobile ? 12 : 22); i++) { const road = ROADS[i % ROADS.length]; const mesh = add(new THREE.Mesh(vehicleGeometry(b, kinds[i % kinds.length], PAINTS[(i * 4) % PAINTS.length]), paint)); this.cars.push({ mesh, road, s: rng() * (road.to - road.from), v: (3 + rng() * 2.4) * (i % 2 ? 1 : -1) }); }
    this.smoke = add(new THREE.InstancedMesh(keep(new THREE.IcosahedronGeometry(1, 1)), keep(new THREE.MeshLambertMaterial({ color: "#fbf4ea", transparent: true, opacity: 0.72, depthWrite: false })), 36)); this.smoke.frustumCulled = false;
    const wing = keep(new THREE.BufferGeometry().setFromPoints([[0, 0, -0.18], [1.5, 0, 0.1], [0, 0, 0.26]].map((p) => new THREE.Vector3(...p)))); wing.computeVertexNormals();
    const dark = keep(new THREE.MeshBasicMaterial({ color: "#3b3a40", side: THREE.DoubleSide }));
    for (let i = 0; i < 7; i++) { const bird = add(new THREE.Group()); for (const s of [-1, 1]) { const w = new THREE.Mesh(wing, dark); w.scale.x = s; bird.add(w); } this.birds.push(bird); }
    for (const mesh of [towers, houses, roofs, crowns, spires]) keep(mesh); keep(this.smoke);
    this.update(0, 0);
  }

  update(t: number, dt: number) {
    for (const o of this.cars) {
      const long = o.road.to - o.road.from;
      o.s = (o.s + o.v * dt + long) % long;
      const k = o.road.from + o.s, way = Math.sign(o.v);
      // Cada sentido, por su derecha.
      if (o.road.along === "x") { o.mesh.position.set(k, 0.08, o.road.at + way); o.mesh.rotation.y = way > 0 ? 0 : Math.PI; } else { o.mesh.position.set(o.road.at - way, 0.08, k); o.mesh.rotation.y = way > 0 ? -Math.PI / 2 : Math.PI / 2; }
    }
    const [x, z] = PLACES.fundidora;
    for (let i = 0; i < 36; i++) { const [dx, h] = ([[-9, 26], [-3, 31], [8, 23]] as const)[i % 3]; const k = (t * 0.045 + i / 36 * 1 + (i % 3) * 0.1) % 1; const s = (1.1 + k * 5.4) * Math.min(1, k * 8) * Math.min(1, (1 - k) * 3); this.smoke.setMatrixAt(i, this.m.makeScale(s, s * 0.86, s).setPosition(x + dx - k * 26 + Math.sin(i * 2.3 + t * 0.3) * k * 2, h + 1 + k * 20, z - 9 + Math.sin(i * 1.7) * k * 4)); }
    this.smoke.instanceMatrix.needsUpdate = true;
    this.birds.forEach((bird, i) => { const a = t * 0.11 + i * 0.09 + (i > 4 ? 2.5 : 0); const r = 38 + (i % 3) * 4; bird.position.set(Math.cos(a) * r, 34 + Math.sin(t * 0.4 + i) * 2 + i, Math.sin(a) * r); bird.rotation.y = -a; const flap = Math.sin(t * 5 + i * 1.4) * 0.4; bird.children[0].rotation.z = -flap; bird.children[1].rotation.z = flap; });
  }
  dispose() { for (const item of this.trash) item.dispose(); this.group.removeFromParent(); }
}

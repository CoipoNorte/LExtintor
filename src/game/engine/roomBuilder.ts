import { TOP_FLOOR } from "../tower/tower";
import * as THREE from "three";
import type { LevelDef, RoomDef } from "../world/levelTypes";
import { CABIN_D, CABIN_W, CABIN_WINDOWS } from "../world/cabinLevel";
import { FIRE_VISUALS } from "../rules/extinguishers";
import { STAIRS_LAYOUT } from "../world/levelShape";
import { TENT_D, TENT_W } from "../world/tentLevel";
import { TUTORIAL_STAGES, tutorialStationSpots } from "../world/tutorial";
import { altarSlot, blossom } from "../furniture/trailFurniture";
import { buildRiser } from "../rules/visit";
import { buildStatue, shownStatues } from "../furniture/haloStatues";
import { eraOf } from "../tower/tower";
import { isEntry } from "../rules/home";
import { System } from "./system";

/** Interiores: paredes, ventanas, pisos, salas y escalera. */
export class RoomBuilder extends System {
  /** Framed pictures, hung only on wall segments the generator validated. */
  buildWallArt() {
    const g = this.g.levelGroup;
    for (const win of this.g.level.windows ?? []) {
      const group = new THREE.Group();
      group.position.set(win.x, 0, win.z);
      group.rotation.y = ((4 - win.side) % 4) * (Math.PI / 2);
      this.paintWindow(group, win.w);
      g.add(group);
    }
    for (const riser of this.g.trips.visit?.risers ?? []) {
      const group = new THREE.Group();
      group.position.set(riser.x, 0, riser.z);
      group.rotation.y = ((4 - riser.side) % 4) * (Math.PI / 2);
      buildRiser(this.g.builder, group, riser.kind);
      g.add(group);
    }
    for (const art of this.g.level.wallArt) {
      const orientation = art.orientation ?? 0;
      // Rotate so the poster's front (local +Z) points into the room:
      // 0=north wall -> +Z (south), 1=east wall -> -X (west),
      // 2=south wall -> -Z (north), 3=west wall -> +X (east).
      const rotY = ((4 - orientation) % 4) * (Math.PI / 2);
      const group = new THREE.Group();
      group.position.set(art.x, 0, art.z);
      group.rotation.y = rotY;
      this.paintWallArt(group, art);
      g.add(group);
    }
  }

  /** Ventana a la calle: marco, cielo con su ciudad, cortinas y una maceta en el alféizar. */
  private paintWindow(group: THREE.Group, w: number) {
    const b = this.g.builder;
    const y = 0.72, h = 0.72;
    b.box(group, 0, y, 0.02, w, h, 0.05, "#a9d8ec", false);
    b.box(group, 0, y - h * 0.3, 0.048, w * 0.98, h * 0.3, 0.008, "#8fb36a", false);
    for (const [x, hh, c] of [[-0.42, 0.26, "#e8b99a"], [-0.24, 0.36, "#f0dcc0"], [-0.05, 0.22, "#c9d6cf"], [0.15, 0.32, "#d9a58c"], [0.36, 0.24, "#f3e7cf"]] as const) b.box(group, x * w, y - h * 0.38 + hh / 2, 0.056, 0.17 * w, hh, 0.008, c, false);
    b.sphere(group, w * 0.3, y + h * 0.28, 0.05, 0.09, "#fff3c4", 1).scale.z = 0.01;
    for (const s of [-1, 1]) { b.soft(group, s * w / 2, y, 0.06, 0.08, h + 0.12, 0.13, "#fbf1dc", 0.02); b.soft(group, 0, y + s * h / 2, 0.06, w + 0.08, 0.08, 0.13, "#fbf1dc", 0.02); for (let i = 0; i < 3; i++) b.cylinder(group, s * (w / 2 - 0.05 - i * 0.055), y, 0.12, 0.034, h, i % 2 ? "#e9b48f" : "#f3cba8"); }
    b.box(group, 0, y, 0.065, 0.045, h, 0.04, "#fbf1dc");
    b.soft(group, 0, y - h / 2 - 0.05, 0.13, w + 0.24, 0.06, 0.24, "#c08a58", 0.02);
    b.taper(group, w * 0.3, y - h / 2 + 0.04, 0.16, 0.05, 0.065, 0.11, "#c9704a"); for (let i = 0; i < 5; i++) b.sphere(group, w * 0.3 + Math.cos(i * 1.3) * 0.05, y - h / 2 + 0.14, 0.16 + Math.sin(i * 1.3) * 0.05, 0.06, i % 2 ? "#6d9a4e" : "#f2a6b8");
  }

  /** Tablones anchos con juntas y una alfombra trenzada redonda. */
  buildCabinFloor() {
    const b = this.g.builder;
    const g = this.g.levelGroup;
    const { width, depth } = this.g.level;
    const tones = ["#c99a66", "#bf8f5b", "#d2a672", "#c4945f"];
    const rows = Math.round(depth / 0.5);
    for (let r = 0; r < rows; r++) {
      const z = -depth / 2 + (r + 0.5) * (depth / rows);
      const cut = -width / 2 + width * (0.3 + ((r * 37) % 40) / 100);
      const parts: Array<[number, number]> = [[-width / 2, cut], [cut, width / 2]];
      parts.forEach(([a, c], i) => b.flat(g, (a + c) / 2, 0.018, z, c - a - 0.03, depth / rows - 0.03, tones[(r * 2 + i * 3) % 4]));
    }
    const floor = this.g.homes.homeFloor;
    if (floor !== null) {
      // Cada habitación con su suelo: baldosa en cocina y baño, piedra abajo.
      for (const room of this.g.level.rooms) {
        const [tile, joint] = room.name === "Baño" ? ["#cfe6ea", "#9cc3cc"] : room.name === "Cocina" ? ["#f0dfc0", "#d98e6a"] : room.name === "Subterráneo" ? ["#a9a498", "#96917f"] : ["", ""];
        if (tile) for (let i = 0, x = room.x0 + 0.45; x < room.x1 - 0.1; x += 0.9, i++) for (let j = 0, z = room.z0 + 0.45; z < room.z1 - 0.1; z += 0.9, j++) b.flat(g, x, 0.021, z, 0.87, 0.87, (i + j) % 2 ? joint : tile);
      }
      if (isEntry(floor)) b.soft(g, 0, 0.025, depth / 2 - 0.65, 1.3, 0.03, 0.7, "#6f8a4a", 0.01);
      return;
    }
    ["#a8513a", "#f0dcb4", "#c9703f", "#f0dcb4", "#5f8a5a"].forEach((color, i) => {
      b.taper(g, 0.4, 0.022 + i * 0.003, -0.7, 1.65 - i * 0.3, 1.65 - i * 0.3, 0.006, color, 28);
    });
    b.soft(g, 0, 0.025, depth / 2 - 0.65, 1.3, 0.03, 0.7, "#6f8a4a", 0.01);
  }

  /** Las dos ventanas de la esquina: las mismas que se ven desde el campamento. */
  buildCabinWindows() {
    const b = this.g.builder;
    const g = this.g.levelGroup;
    const { sill, head, north, east } = CABIN_WINDOWS;
    const right = CABIN_W / 2;
    const back = -CABIN_D / 2;
    const tall = head - sill;
    const span = right - north.from;
    const cx = (right + north.from) / 2;
    const deep = east.to - back;
    const cz = (back + east.to) / 2;
    for (const [x, z] of [[north.from, back], [right, back], [right, east.to]]) b.soft(g, x, (head + 0.08) / 2, z, 0.2, head + 0.08, 0.2, "#7a5638", 0.03);
    b.soft(g, cx, head, back, span, 0.13, 0.2, "#8a5a38", 0.03);
    b.soft(g, right, head, cz, 0.2, 0.13, deep, "#8a5a38", 0.03);
    b.box(g, cx, sill + tall / 2, back, 0.06, tall, 0.06, "#8a5a38");
    b.box(g, cx, sill + tall * 0.55, back, span, 0.05, 0.05, "#8a5a38");
    b.box(g, right, sill + tall / 2, cz, 0.06, tall, 0.06, "#8a5a38");
    b.box(g, right, sill + tall * 0.55, cz, 0.05, 0.05, deep, "#8a5a38");
    // Pinos al otro lado del cristal y la claridad que entra por el suelo.
    for (const [x, h] of [[0.35, 0.95], [0.95, 1.15], [1.65, 0.85]]) b.taper(g, north.from + x, h / 2 - 0.02, back - 0.42, 0.34, 0.02, h, "#4f7a4c", 7);
    b.flat(g, cx, 0.03, back + 0.95, span * 0.8, 1.1, "#ffe9b0", 0.32);
    // Cortinas recogidas y las margaritas que alguien deja en el alféizar.
    for (const x of [north.from + 0.2, right - 0.24]) b.taper(g, x, head - 0.36, back + 0.16, 0.06, 0.12, 0.6, "#d9664a", 8);
    b.taper(g, cx + 0.4, sill + 0.16, back + 0.02, 0.07, 0.09, 0.14, "#c9703f", 10);
    for (let i = 0; i < 4; i++) {
      const x = cx + 0.33 + i * 0.05;
      const y = sill + 0.33 + (i % 2) * 0.06;
      b.cylinder(g, x, y - 0.06, back + 0.02, 0.008, 0.16, "#5d8a45");
      b.sphere(g, x, y + 0.03, back + 0.03, 0.045, "#fffaf0", 0.6);
      b.sphere(g, x, y + 0.045, back + 0.05, 0.018, "#f2b33d");
    }
  }

  /** Suelo de tierra apisonada, alfombra, postes y el arranque del techo de lona. */
  buildTentFloor() {
    const b = this.g.builder;
    const g = this.g.levelGroup;
    const { rooms: [room], palette } = this.g.level;
    for (let i = 0; i < 9; i++) b.taper(g, -2.6 + ((i * 1.7) % 5.2), 0.014, -2.1 + ((i * 1.13) % 4.2), 0.5, 0.5, 0.006, i % 2 ? "#a98a5c" : "#c0a577", 12);
    b.soft(g, 0.1, 0.022, 0.25, 3.3, 0.03, 2.3, room.rug, 0.012);
    for (const z of [-0.72, 0.25, 1.22]) b.box(g, 0.1, 0.041, z, 3.1, 0.008, 0.14, room.accent, false);
    b.soft(g, 0, 0.022, TENT_D / 2 - 0.4, 1.2, 0.03, 0.5, palette.wallTrim, 0.012);
    const back = -TENT_D / 2;
    const table = this.g.level.furniture.find((f) => f.kind === "altar");
    if (table) {
      // Flores por dentro: guirnaldas en la lona, pétalos en el suelo y las tallas en su mesa.
      const petals = ["#f4a6b8", "#fff3ea", "#f7cf6b", "#c9a7e4", "#f08a8a", "#8fc0e0"];
      for (let i = 0; i < 19; i++) { const k = i / 18; blossom(b, g, -TENT_W / 2 + 0.3 + k * (TENT_W - 0.6), 1.62 + Math.sin(k * Math.PI) * 0.72 - Math.abs(Math.sin(k * Math.PI * 4)) * 0.16, back + 0.2, 0.12 + (i % 3) * 0.02, petals[i % 6]); }
      for (let i = 0; i < 13; i++) { const flower = blossom(b, g, -TENT_W / 2 + 0.2, 1.02 - Math.abs(Math.sin(i * 0.8)) * 0.14, back + 0.4 + i * 0.36, 0.1, petals[(i * 2 + 1) % 6]); flower.rotation.set(0, Math.PI / 2, 0); }
      for (let i = 0; i < 26; i++) b.taper(g, -2.7 + ((i * 1.37) % 5.4), 0.045, -1.4 + ((i * 0.91) % 3.6), 0.055, 0.055, 0.008, petals[i % 6], 7);
      for (const [x, z] of [[-0.9, -1.2], [2.75, -1.35]]) { b.taper(g, x, 0.17, z, 0.13, 0.18, 0.34, "#c9703f", 14); for (let i = 0; i < 5; i++) { b.cylinder(g, x + Math.cos(i * 1.3) * 0.08, 0.5, z + Math.sin(i * 1.3) * 0.08, 0.01, 0.4, "#5f8f49"); blossom(b, g, x + Math.cos(i * 1.3) * 0.13, 0.7 + (i % 2) * 0.1, z + Math.sin(i * 1.3) * 0.13, 0.09, petals[(i + 2) % 6], -0.4); } }
      for (const id of shownStatues(this.g.quests.save.statues)) {
        const slot = altarSlot(id);
        const stand = new THREE.Group();
        stand.position.set(table.x + slot.x, slot.y, table.z + slot.z);
        buildStatue(b, stand, id);
        g.add(stand);
      }
    }
    // La lona del fondo termina en punta, con franjas, y el mástil la sostiene.
    b.gable(g, 0, 1.15, back - 0.02, TENT_W + 0.2, 1.35, 0.1, palette.wall);
    b.gable(g, 0, 1.2, back + 0.045, TENT_W * 0.5, 0.72, 0.03, palette.wallTrim);
    for (const x of [-TENT_W / 2 + 0.1, 0, TENT_W / 2 - 0.1]) b.cylinder(g, x, x ? 0.75 : 1.3, back + 0.2, 0.055, x ? 1.5 : 2.6, "#8a6242");
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      b.sphere(g, -2.4 + t * 4.8, 1.5 - Math.sin(t * Math.PI) * 0.22, back + 0.24, 0.05, ["#ffe08a", "#ffb46b", "#fff1c8"][i % 3]);
    }
  }

  /** Motivo de cada cuadro; los carteles enseñan una clase de fuego y su color. */
  private paintWallArt(group: THREE.Group, art: LevelDef["wallArt"][number]) {
    const b = this.g.builder;
    const pick = Math.abs(Math.floor(art.x * 37 + art.z * 53));
    const w = art.w - 0.12;
    const frame = ["#8a6242", "#fbf3e0", "#5f8a82", "#d9a14f"][pick % 4];
    b.soft(group, 0, 0.66, 0, art.w, 0.52, 0.045, frame, 0.015);
    b.box(group, 0, 0.66, 0.021, w, 0.4, 0.012, art.color, false);
    const y = 0.66;
    const disc = (x: number, dy: number, r: number, color: string, stretch = 1) => {
      b.sphere(group, x, y + dy, 0.03, r, color, stretch).scale.z = 0.014;
    };
    if (art.isPoster && art.posterType) {
      const v = FIRE_VISUALS[art.posterType];
      b.box(group, 0, y - 0.15, 0.029, w, 0.1, 0.006, v.background, false);
      disc(-w * 0.2, 0.03, 0.09, "#f08a3c", 1.25);
      disc(-w * 0.2, 0.0, 0.05, "#ffd86b", 1.2);
      b.soft(group, w * 0.18, y + 0.01, 0.034, 0.11, 0.2, 0.02, v.background, 0.008);
      b.box(group, w * 0.18, y + 0.13, 0.034, 0.05, 0.04, 0.012, "#2b2522", false);
      return;
    }
    switch (Math.floor(pick / 4) % 4) {
      case 0: // Montañas al atardecer.
        disc(w * 0.22, 0.08, 0.06, "#f2a04e");
        b.gable(group, -w * 0.16, y - 0.2, 0.03, w * 0.55, 0.28, 0.008, "#7f9fb0");
        b.gable(group, w * 0.2, y - 0.2, 0.036, w * 0.5, 0.19, 0.008, "#6f9a7c");
        break;
      case 1: // Retrato del conejo fundador.
        for (const s of [-1, 1]) disc(s * 0.05, 0.12, 0.035, "#fffaf0", 2.1);
        disc(0, 0.01, 0.105, "#fffaf0");
        for (const s of [-1, 1]) disc(s * 0.04, 0.02, 0.014, "#2b2522", 1.3);
        disc(0, -0.02, 0.016, "#e07f90");
        b.box(group, 0, y - 0.15, 0.032, 0.24, 0.1, 0.008, "#5f6fa0", false);
        break;
      case 2: { // Bodegón de zanahoria.
        const carrot = b.taper(group, 0, y - 0.03, 0.032, 0.008, 0.07, 0.25, "#ee8434", 8);
        carrot.scale.z = 0.12;
        for (const s of [-1, 0, 1]) disc(s * 0.05, 0.14, 0.032, "#7bab55", 1.5);
        break;
      }
      default: // Abstracto de colores.
        disc(-w * 0.2, 0.04, 0.12, "#e2806a");
        disc(w * 0.06, -0.05, 0.1, "#5f9c96");
        b.box(group, w * 0.27, y + 0.03, 0.03, 0.12, 0.2, 0.006, "#f0c25a", false);
    }
  }

  buildRoom(room: RoomDef) {
    const b = this.g.builder;
    const g = this.g.levelGroup;
    const palette = this.g.level.palette;
    const w = room.x1 - room.x0;
    const d = room.z1 - room.z0;
    const cx = (room.x0 + room.x1) / 2;
    const cz = (room.z0 + room.z1) / 2;
    const s = this.g.level.stairs;
    const isStairsRoom = !this.g.level.tutorial && s.x >= room.x0 && s.x <= room.x1 && s.z >= room.z0 && s.z <= room.z1;
    if (this.g.level.tutorial) { this.buildClassLab(room); return; }
    const noble = eraOf(this.g.level.floor) === "executive";
    if (room.hall) { this.buildHallFloor(room, noble); return; }
    b.flat(g, cx, 0.012, cz, w - 0.25, d - 0.25, palette.floor);
    if (noble) b.flat(g, cx, 0.0155, cz, w - 0.76, d - 0.76, "#d2a53c");
    b.flat(g, cx, 0.019, cz, w - 1.0, d - 1.0, room.rug);
    if (isStairsRoom) {
      // Vestíbulo de la escalera: suelo ajedrezado cálido y una alfombra
      // de seguridad con la huella exacta de la escalera.
      const tile = 0.62;
      const cols = Math.floor((w - 0.9) / tile);
      const rows = Math.floor((d - 0.9) / tile);
      const startX = room.x0 + (w - cols * tile) / 2 + tile / 2;
      const startZ = room.z0 + (d - rows * tile) / 2 + tile / 2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const shade = (r + c) % 2 === 0 ? (noble ? "#f6f1e6" : "#e3d3b5") : noble ? "#d9b75a" : "#d3c09d";
          b.flat(g, startX + c * tile, 0.023, startZ + r * tile, tile - 0.03, tile - 0.03, shade);
        }
      }
      const matX = s.x + STAIRS_LAYOUT.offsetX;
      b.flat(g, matX, 0.027, s.z, 3.5, 2.2, palette.stair);
      b.flat(g, matX, 0.031, s.z, 3.24, 1.94, noble ? "#7b1f30" : "#4f4336");
      // Flechas en el suelo señalando la subida.
      for (const offset of [1.92, 2.2]) {
        for (const side of [-1, 1]) {
          const chevron = b.box(g, s.x + offset, 0.035, s.z + side * 0.11, 0.36, 0.015, 0.075, "#e0a54c", false);
          chevron.rotation.y = side * Math.PI / 4;
        }
      }
      return;
    }
    // A perimeter track makes both sides of each furniture island readable.
    for (const side of [-1, 1]) {
      b.flat(g, cx, 0.024, cz + side * (d / 2 - 1.0), w - 1.9, 0.045, "#efe6d6");
      b.flat(g, cx + side * (w / 2 - 1.0), 0.024, cz, 0.045, d - 1.9, "#efe6d6");
    }
  }

  /** Sala de clase del tutorial: baldosa clara, tuberías, pantallas y tubos de muestras. */
  private buildClassLab(room: RoomDef) {
    const b = this.g.builder;
    const g = this.g.levelGroup;
    const w = room.x1 - room.x0;
    const d = room.z1 - room.z0;
    const cx = (room.x0 + room.x1) / 2;
    const cz = (room.z0 + room.z1) / 2;
    const stage = TUTORIAL_STAGES[room.id];
    const color = stage ? FIRE_VISUALS[stage.fireType].background : "#5fb0a6";
    const [cols, rows] = [10, 8];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      b.flat(g, room.x0 + (i + 0.5) * (w / cols), 0.018, room.z0 + (j + 0.5) * (d / rows), w / cols - 0.035, d / rows - 0.035, (i + j) % 2 ? "#e9f0ef" : "#dde8e8");
    }
    // Banda con el color de la clase y una base redonda bajo cada extintor.
    for (const side of [-1, 1]) b.flat(g, cx, 0.023, cz + side * (d / 2 - 0.62), w - 1.7, 0.09, color);
    if (stage) for (const spot of tutorialStationSpots(room, stage.covers.length)) {
      b.cylinder(g, spot.x, 0.02, spot.z, 0.62, 0.012, color, false);
      b.cylinder(g, spot.x, 0.024, spot.z, 0.52, 0.012, "#f7fbfa", false);
    }
    // Tuberías sobre el muro del fondo, con sus abrazaderas y una válvula.
    [["#d9674f", 1.16, 0.055], ["#5f9fb8", 1.29, 0.04]].forEach(([tint, y, r]) => {
      b.cylinder(g, cx, y as number, room.z0, r as number, w, tint as string).rotation.z = Math.PI / 2;
    });
    for (const dx of [-2.6, 0, 2.6]) b.box(g, cx + dx, 1.2, room.z0, 0.09, 0.3, 0.16, "#7f9ba1");
    const valve = b.hoop(g, cx - 1.7, 1.18, room.z0 + 0.12, 0.1, 0.022, "#e0b24c");
    valve.rotation.x = -0.4;
    // Pantalla con gráficas y dos tubos de muestras en la esquina.
    const sx = cx + 1.25;
    b.soft(g, sx, 0.7, room.z0 + 0.19, 0.62, 0.42, 0.06, "#33454d", 0.02);
    [0.12, 0.22, 0.16, 0.28].forEach((h, i) => b.box(g, sx - 0.2 + i * 0.13, 0.54 + h / 2, room.z0 + 0.225, 0.08, h, 0.012, i % 2 ? color : "#74e0c8", false));
    for (const [dx, h] of [[0.34, 0.74], [0.68, 0.54]]) {
      const x = room.x1 - dx;
      const z = room.z0 + 0.36;
      b.cylinder(g, x, 0.06, z, 0.14, 0.12, "#5b7680");
      const tube = new THREE.Mesh(b.unitCylinder, b.mat(color, { transparent: true, opacity: 0.66 }));
      tube.position.set(x, 0.12 + h / 2, z);
      tube.scale.set(0.21, h, 0.21);
      g.add(tube);
      b.cylinder(g, x, 0.15 + h, z, 0.12, 0.06, "#5b7680");
    }
  }

  buildPortalMarkings() {
    const b = this.g.builder;
    for (const portal of this.g.level.portals) {
      const color = portal.shortcut ? "#53b6a4" : "#e3b468";
      const alongX = portal.w < portal.d;
      b.flat(this.g.levelGroup, portal.x, 0.031, portal.z, portal.w, portal.d, color);
      for (const side of [-1, 1]) {
        const x = portal.x + (alongX ? side * 0.65 : 0);
        const z = portal.z + (alongX ? 0 : side * 0.65);
        for (const half of [-1, 1]) {
          const chevron = b.box(this.g.levelGroup,
            x + (alongX ? 0 : half * 0.12), 0.038,
            z + (alongX ? half * 0.12 : 0), 0.36, 0.015, 0.055,
            portal.shortcut ? "#3e8776" : "#a88756", false);
          chevron.rotation.y = (alongX ? Math.PI / 2 : 0) + side * half * Math.PI / 4;
        }
      }
    }
  }

  /** Pasillo: suelo corrido de pared a pared y una alfombra continua que marca el paso. */
  private buildHallFloor(room: RoomDef, noble: boolean) {
    const b = this.g.builder;
    const g = this.g.levelGroup;
    const cx = (room.x0 + room.x1) / 2;
    const cz = (room.z0 + room.z1) / 2;
    b.flat(g, cx, 0.0155, cz, room.x1 - room.x0, room.z1 - room.z0, noble ? "#efe7da" : "#a3a9a9");
    const half = Math.min(room.x1 - room.x0, room.z1 - room.z0) / 2 - 0.62;
    const edge = noble ? "#d2a53c" : "#d8c36a";
    const lanes: Array<[number, number, number, number]> = [[cx - half, cx + half, cz - half, cz + half]];
    for (const next of this.g.level.rooms) {
      if (!next.hall || next === room) continue;
      const beside = next.z0 === room.z0;
      if (beside && Math.abs(next.x0 - room.x1) < 0.01) lanes.push([cx, room.x1, cz - half, cz + half]);
      else if (beside && Math.abs(next.x1 - room.x0) < 0.01) lanes.push([room.x0, cx, cz - half, cz + half]);
      else if (next.x0 === room.x0 && Math.abs(next.z0 - room.z1) < 0.01) lanes.push([cx - half, cx + half, cz, room.z1]);
      else if (next.x0 === room.x0 && Math.abs(next.z1 - room.z0) < 0.01) lanes.push([cx - half, cx + half, room.z0, cz]);
    }
    for (const [x0, x1, z0, z1] of lanes) {
      // El ribete solo asoma por los costados: entre tramos la alfombra sigue sin corte.
      const trimX = x0 > room.x0 + 0.01 && x1 < room.x1 - 0.01 ? 0.12 : 0;
      const trimZ = z0 > room.z0 + 0.01 && z1 < room.z1 - 0.01 ? 0.12 : 0;
      b.flat(g, (x0 + x1) / 2, 0.02, (z0 + z1) / 2, x1 - x0 + trimX * 2, z1 - z0 + trimZ * 2, edge);
      b.flat(g, (x0 + x1) / 2, 0.0255, (z0 + z1) / 2, x1 - x0, z1 - z0, room.rug);
    }
  }

  buildStairs() {
    const b = this.g.builder;
    const g = this.g.levelGroup;
    const s = this.g.level.stairs;
    const palette = this.g.level.palette;
    const steps = 8;
    const rise = 0.24;
    const run = 0.27;
    const width = 1.5;
    const baseX = 1.08;
    const topY = steps * rise;
    const spanX = steps * run;
    // Arriba, mármol y dorados; en el resto, madera.
    const noble = eraOf(this.g.level.floor) === "executive";
    const tone = (wood: string, gilt: string) => (noble ? gilt : wood);

    // Escalera continua: 8 escalones macizos que suben en línea recta hacia -X.
    for (let i = 0; i < steps; i++) {
      const top = (i + 1) * rise;
      const cx = s.x + baseX - (i + 0.5) * run;
      b.box(g, cx, top / 2, s.z, run, top, width, i % 2 === 0 ? tone("#d9c7a5", "#f8f3e9") : tone("#cdb992", "#ebe1cf"), false);
      b.box(g, cx - run / 2 + 0.03, top + 0.012, s.z, 0.06, 0.028, width + 0.05, tone("#a98f68", "#e0b13c"), false);
      b.box(g, cx + 0.01, top + 0.008, s.z, run - 0.04, 0.02, width - 0.1, tone("#e6d6b6", "#8a1f35"), false);
    }
    // Desembarco superior.
    const landingDepth = 0.62;
    const landingFront = s.x + baseX - spanX;
    const landingBack = landingFront - landingDepth;
    const landingCX = (landingFront + landingBack) / 2;
    b.box(g, landingCX, topY / 2, s.z, landingDepth, topY, width, tone("#bfa77f", "#ece2d0"), false);
    b.box(g, landingCX, topY + 0.012, s.z, landingDepth - 0.03, 0.03, width + 0.04, tone("#e6d6b6", "#8a1f35"), false);

    // Zancas, pasamanos y barrotes a ambos lados.
    const diag = Math.hypot(spanX, topY);
    const slope = -Math.atan2(topY, spanX);
    const midX = s.x + baseX - spanX / 2;
    for (const side of [-1, 1]) {
      const z = s.z + side * 0.82;
      const stringer = b.box(g, midX, topY / 2 - 0.08, z, diag, 0.16, 0.1, tone("#8a6f4d", "#d2a02f"), false);
      stringer.rotation.z = slope;
      const rail = b.box(g, midX, topY / 2 + 0.78, z, diag, 0.08, 0.08, tone("#6e5a44", "#e0b13c"));
      rail.rotation.z = slope;
      for (let i = 0; i < steps; i++) {
        const top = (i + 1) * rise;
        const cx = s.x + baseX - (i + 0.5) * run;
        b.box(g, cx, top + 0.37, z, 0.05, 0.74, 0.05, tone("#6e5a44", "#e0b13c"), false);
      }
      // Postes: arranque bajo, esquina del desembarco alto.
      b.box(g, s.x + baseX + 0.06, 0.58, z, 0.12, 1.16, 0.12, tone("#6e5a44", "#e0b13c"), false);
      b.sphere(g, s.x + baseX + 0.06, 1.2, z, 0.095, tone("#d8a24a", "#fbe08a"));
      b.box(g, landingBack, 1.42, z, 0.13, 2.84, 0.13, tone("#6e5a44", "#e0b13c"), false);
      b.sphere(g, landingBack, 2.9, z, 0.1, tone("#d8a24a", "#fbe08a"));
      b.box(g, landingCX, topY + 0.78, z, landingDepth, 0.08, 0.08, tone("#6e5a44", "#e0b13c"), false);
      b.box(g, landingCX, topY + 0.38, z, 0.05, 0.72, 0.05, tone("#6e5a44", "#e0b13c"), false);
    }

    // Marco del portal en el desembarco.
    const doorX = landingBack - 0.02;
    const doorW = 1.06;
    const doorH = 0.96;
    for (const side of [-1, 1]) {
      b.box(g, doorX, topY + doorH / 2 + 0.04, s.z + side * (doorW / 2 + 0.05), 0.14, doorH + 0.08, 0.12, tone("#4a3a2b", "#c8962a"), false);
    }
    b.box(g, doorX, topY + doorH + 0.04, s.z, 0.14, 0.12, doorW + 0.22, tone("#4a3a2b", "#c8962a"), false);
    // Umbral iluminado.
    b.box(g, doorX + 0.1, topY + 0.04, s.z, 0.24, 0.08, doorW, "#f0b458", false);

    // Panel luminoso del portal: sube hacia el siguiente piso.
    const doorCanvas = document.createElement("canvas");
    doorCanvas.width = 128;
    doorCanvas.height = 128;
    const dctx = doorCanvas.getContext("2d")!;
    const grad = dctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, "#ffe3a1");
    grad.addColorStop(0.45, "#e8a34f");
    grad.addColorStop(1, "#3a2a1c");
    dctx.fillStyle = grad;
    dctx.fillRect(0, 0, 128, 128);
    dctx.fillStyle = "rgba(44,36,28,0.55)";
    for (let i = 0; i < 4; i++) dctx.fillRect(20 + i * 8, 118 - i * 22, 88 - i * 16, 20);
    dctx.strokeStyle = "#fff3d2";
    dctx.lineWidth = 10;
    dctx.lineCap = "round";
    dctx.lineJoin = "round";
    dctx.beginPath();
    dctx.moveTo(64, 88);
    dctx.lineTo(64, 36);
    dctx.moveTo(44, 56);
    dctx.lineTo(64, 34);
    dctx.lineTo(84, 56);
    dctx.stroke();
    const doorTex = new THREE.CanvasTexture(doorCanvas);
    doorTex.colorSpace = THREE.SRGBColorSpace;
    const doorMat = new THREE.MeshBasicMaterial({ map: doorTex });
    const door = new THREE.Mesh(this.g.builder.unitPlane, doorMat);
    door.position.set(doorX + 0.085, topY + doorH / 2 + 0.02, s.z);
    door.rotation.y = Math.PI / 2;
    door.scale.set(doorW, doorH, 1);
    door.userData.dynamic = true;
    g.add(door);
    this.g.levelDisposables.push(doorTex, doorMat);

    // Cartel SALIDA / PISO sobre el arco, de frente a la cámara isométrica.
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#2c241c";
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = palette.stair;
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 492, 172);
    ctx.fillStyle = palette.stair;
    ctx.font = "800 86px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SALIDA", 256, 78);
    ctx.fillStyle = "#eadfc9";
    ctx.font = "700 42px monospace";
    ctx.fillText(this.g.floor >= TOP_FLOOR ? "AZOTEA ↑" : `PISO ${String(this.g.floor + 1).padStart(2, "0")} ↑`, 256, 148);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const signMat = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
    const sign = new THREE.Mesh(this.g.builder.unitPlane, signMat);
    sign.position.set(landingBack + 0.32, topY + doorH + 0.48, s.z);
    sign.rotation.y = Math.PI / 4;
    sign.scale.set(1.5, 0.56, 1);
    sign.userData.dynamic = true;
    g.add(sign);
    this.g.levelDisposables.push(texture, signMat);

    // Halo dorado donde de verdad se sube: el descansillo, junto al botón.
    // En el tutorial la salida es una puerta a ras de suelo.
    const beaconX = this.g.tutorial ? s.x + baseX - 0.15 : s.x - 0.95;
    const beaconY = this.g.tutorial ? 0 : 1.92;
    const ringGeo = new THREE.RingGeometry(0.62, 0.8, 40);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffce6b, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
    this.g.stairsRing = new THREE.Mesh(ringGeo, ringMat);
    this.g.stairsRing.rotation.x = -Math.PI / 2;
    this.g.stairsRing.position.set(beaconX, beaconY + 0.065, s.z);
    this.g.stairsRing.userData.dynamic = true;
    g.add(this.g.stairsRing);
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0xf8c15e });
    this.g.stairsArrow = new THREE.Mesh(this.g.builder.unitCone, arrowMat);
    this.g.stairsArrow.position.set(beaconX, beaconY + 1.4, s.z);
    this.g.stairsArrow.userData.base = beaconY + 1.35;
    this.g.stairsArrow.rotation.x = Math.PI;
    this.g.stairsArrow.scale.set(0.36, 0.55, 0.36);
    this.g.stairsArrow.userData.dynamic = true;
    g.add(this.g.stairsArrow);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xf4c56a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    this.g.stairsBeam = new THREE.Mesh(this.g.builder.unitCylinder, beamMat);
    this.g.stairsBeam.position.set(beaconX, beaconY + 1.6, s.z);
    this.g.stairsBeam.scale.set(1.0, 3.2, 1.0);
    this.g.stairsBeam.userData.dynamic = true;
    g.add(this.g.stairsBeam);
    this.g.stairsMats = [ringMat, arrowMat, beamMat];
    this.g.levelDisposables.push(ringGeo, ringMat, arrowMat, beamMat);
    this.updateStairState();
  }

  updateStairState() {
    // Solo se enciende cuando ya se puede subir.
    for (const part of [this.g.stairsRing, this.g.stairsArrow, this.g.stairsBeam]) if (part) part.visible = this.g.cleared;
  }
}

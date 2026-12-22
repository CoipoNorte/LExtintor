import * as THREE from "three";
import type { Builder } from "./builder";
import type { FurnitureDef } from "./level";

/** Altura de la plataforma de la torre de observación (superficie superior). */
export const TOWER_PLATFORM_Y = 2.36;

export function buildFurniture(b: Builder, parent: THREE.Object3D, f: FurnitureDef) {
  const g = new THREE.Group();
  g.position.set(f.x, f.elevation ?? 0, f.z);
  g.rotation.y = f.rot;
  parent.add(g);
  const detail = true;
  const wood = f.variant % 2 === 0 ? "#b98f61" : "#a88157";
  const darkWood = "#6d5138";
  switch (f.kind) {
    case "desk": {
      b.box(g, 0, f.h - 0.05, 0, f.w, 0.1, f.d, wood);
      if (detail) {
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            b.box(g, sx * (f.w / 2 - 0.1), (f.h - 0.1) / 2, sz * (f.d / 2 - 0.08), 0.06, f.h - 0.1, 0.06, darkWood);
          }
        }
        b.box(g, 0.12, f.h + 0.18, -0.1, 0.5, 0.36, 0.06, "#2d2a26");
        b.box(g, 0.12, f.h + 0.05, -0.1, 0.16, 0.16, 0.1, "#3c3833");
        const screen = b.box(g, 0.12, f.h + 0.19, -0.066, 0.42, 0.27, 0.012, "#79b4a6");
        screen.receiveShadow = false;
        b.box(g, -0.62, f.h + 0.015, 0.16, 0.3, 0.026, 0.16, "#e8dfcf");
        b.cylinder(g, f.w * 0.29, f.h + 0.08, 0.12, 0.045, 0.12, "#e5d3bb");
        b.box(g, -1.06, f.h + 0.065, 0.02, 0.24, 0.12, 0.02, f.variant % 2 ? "#d67a54" : "#7d8f6b");
        b.box(g, 0.9, f.h + 0.1, 0.1, 0.03, 0.22, 0.03, "#34302a");
        b.sphere(g, 0.9, f.h + 0.24, 0.1, 0.06, "#f1d28b");
      }
      break;
    }
    case "chair": {
      // Assembled from flat pieces to avoid z-flicker in perspective projection
      // Fixed: leg now properly supports seat to avoid floating
      const seatY = f.h - 0.09;
      b.cylinder(g, 0, seatY / 2, 0.01, 0.05, seatY, "#5b5b55");  // leg from floor to seat
      if (detail) {
        b.cylinder(g, 0, 0.04, 0.01, 0.26, 0.05, "#3c3c37");  // base
      }
      b.box(g, 0, seatY, 0.01, 0.5, 0.09, 0.5, "#435a58");  // seat on top of leg
      b.box(g, 0, f.h + 0.2, -0.11, 0.48, 0.42, 0.08, "#516c69");  // back above seat
      break;
    }
    case "table": {
      b.cylinder(g, 0, f.h - 0.04, 0, Math.min(f.w, f.d) / 2, 0.1, wood);
      b.cylinder(g, 0, f.h / 2, 0, 0.09, f.h, darkWood);
      b.cylinder(g, 0, 0.04, 0, 0.35, 0.06, darkWood);
      b.box(g, 0.2, f.h + 0.05, 0, 0.22, 0.12, 0.16, "#e7ddca");
      b.cylinder(g, -0.2, f.h + 0.1, 0.06, 0.045, 0.14, "#d8e4dd");
      break;
    }
    case "sofa": {
      b.box(g, 0, 0.34, 0, f.w, 0.42, f.d, "#8da39a");
      // Ligeros retranqueos para que ninguna cara quede coplanar con la base
      // y cause parpadeo (z-fighting) entre superficies del mismo color/plano.
      b.box(g, 0, 0.68, -f.d / 2 + 0.1, f.w - 0.04, 0.5, 0.22, "#7c948b");
      for (const sx of [-1, 1]) b.box(g, sx * (f.w / 2 - 0.1), 0.58, 0, 0.22, 0.32, f.d - 0.02, "#71887f");
      if (detail) {
        b.box(g, -f.w / 4, 0.6, 0.06, 0.5, 0.12, 0.5, "#d5a878");
        b.box(g, f.w / 4, 0.6, 0.06, 0.45, 0.1, 0.45, "#d8c59f");
      }
      break;
    }
    case "shelf": {
      // Librero repleto: cuatro baldas con libros de varios colores y alturas.
      b.box(g, 0, f.h / 2, 0, f.w, f.h, f.d, "#8b7050");
      b.box(g, 0, f.h / 2, -f.d / 2 + 0.03, f.w - 0.08, f.h - 0.12, 0.05, "#6e5940");
      const rows = 4;
      const colors = ["#cf7650", "#6f9184", "#d9b666", "#7b7f9c", "#a8654f", "#5f7f6b"];
      for (let i = 0; i < rows; i++) {
        const shelfY = 0.12 + i * ((f.h - 0.2) / rows);
        b.box(g, 0, shelfY, 0.02, f.w - 0.12, 0.045, f.d - 0.06, "#cbb18b");
        if (detail) {
          const books = 7;
          const bw = (f.w - 0.24) / books;
          for (let k = 0; k < books; k++) {
            const bx = -f.w / 2 + 0.14 + k * bw + bw / 2;
            const bh = 0.2 + ((k * 3 + i) % 4) * 0.035;
            b.box(g, bx, shelfY + 0.03 + bh / 2, 0.06, bw * 0.82, bh, f.d * 0.55, colors[(k + i * 2) % colors.length]);
          }
        }
      }
      // Tapa 2 cm por encima del cuerpo: evita caras superiores coplanares.
      b.box(g, 0, f.h - 0.01, 0, f.w + 0.04, 0.06, f.d + 0.04, "#77603f");
      break;
    }
    case "cabinet": {
      // Variante 3 = metal plateado D (polvo especial); resto, mueble A metálico claro.
      const metalColor = f.variant === 3 ? "#c9ced3" : "#9a9c92";
      const doorColor = f.variant === 3 ? "#d7dce0" : "#aaaca2";
      b.box(g, 0, f.h / 2, 0, f.w, f.h, f.d, metalColor);
      for (let i = 0; i < 3; i++) {
        b.box(g, 0, 0.22 + i * (f.h / 3.3), f.d / 2 + 0.012, f.w - 0.1, f.h / 3.8, 0.03, doorColor);
        b.box(g, 0, 0.3 + i * (f.h / 3.3), f.d / 2 + 0.04, f.w * 0.3, 0.035, 0.03, f.variant === 3 ? "#8f979e" : "#5f625d");
      }
      if (detail) b.box(g, -f.w * 0.25, f.h + 0.06, 0, 0.22, 0.1, 0.16, "#d07a51");
      if (f.variant === 3) {
        // Pieza metálica plateada D: brillo plateado + remaches oscuros.
        b.cylinder(g, f.w * 0.32, f.h + 0.16, 0.1, 0.09, 0.3, "#e2e7ea");
        b.sphere(g, -f.w * 0.34, f.h + 0.1, 0.18, 0.08, "#b9c1c7");
      }
      break;
    }
    case "lamp": {
      b.cylinder(g, 0, 0.03, 0, 0.17, 0.06, "#4b4139");
      b.cylinder(g, 0, 0.6, 0, 0.022, 1.12, "#5a4e44");
      const shade = b.cylinder(g, 0, 1.13, 0, 0.19, 0.22, "#f2c66e");
      shade.scale.x = shade.scale.z = 0.36;
      b.sphere(g, 0, 1.08, 0, 0.07, "#fff1c2");
      b.flat(g, 0, 0.034, 0, 1.9, 1.9, "#ffd985", 0.13);
      break;
    }
    case "plant": {
      // variant 0 = planta pequeña de escritorio, 1 = mediana, 2/3 = grande.
      const size = f.variant % 4 < 2 ? f.variant % 4 : 2;
      const potColor = f.variant % 2 ? "#c48a6a" : "#b96f50";
      if (size === 0) {
        b.cylinder(g, 0, 0.11, 0, 0.17, 0.22, potColor);
        b.cylinder(g, 0, 0.225, 0, 0.14, 0.03, "#6b5139");
        b.sphere(g, 0, 0.36, 0, 0.19, "#5f7f52", 0.8);
        b.sphere(g, 0.09, 0.47, 0.03, 0.12, "#729360", 1.2);
        b.sphere(g, -0.1, 0.43, -0.03, 0.1, "#587a4d", 1);
        b.sphere(g, 0.02, 0.5, -0.08, 0.08, "#7da067", 1.3);
      } else if (size === 1) {
        b.cylinder(g, 0, 0.22, 0, f.w * 0.34, 0.44, potColor);
        b.cylinder(g, 0, 0.43, 0, f.w * 0.29, 0.05, "#6b5139");
        b.cylinder(g, 0, 0.72, 0, 0.035, 0.56, "#5c6b44");
        b.sphere(g, 0, 0.88, 0, f.w * 0.46, "#5f7f52", 0.8);
        b.sphere(g, 0.14, 1.12, 0.05, f.w * 0.3, "#729360", 1.1);
        b.sphere(g, -0.16, 1.0, -0.05, f.w * 0.24, "#587a4d", 1);
      } else {
        b.cylinder(g, 0, 0.28, 0, 0.3, 0.56, potColor);
        b.cylinder(g, 0, 0.555, 0, 0.26, 0.05, "#6b5139");
        b.cylinder(g, 0, 1.05, 0, 0.055, 1.0, "#5c6b44");
        b.sphere(g, 0, 1.55, 0, 0.46, "#587a4d", 0.85);
        b.sphere(g, 0.3, 1.4, 0.12, 0.3, "#5f7f52", 1.05);
        b.sphere(g, -0.3, 1.32, -0.08, 0.3, "#729360", 1);
        b.sphere(g, 0.08, 1.92, -0.06, 0.28, "#7da067", 1.15);
        b.sphere(g, -0.18, 1.76, 0.14, 0.24, "#4f7048", 0.95);
        b.sphere(g, 0.22, 1.7, -0.16, 0.22, "#6a8c5b", 1);
      }
      break;
    }
    case "mug": {
      // Taza de café con una zanahoria dentro (los conejitos son oficinistas).
      const cupColor = f.variant % 2 ? "#e8dcc6" : "#7d9384";
      b.cylinder(g, 0, 0.012, 0, 0.13, 0.024, "#d8cdb8");
      b.cylinder(g, 0, 0.085, 0, 0.085, 0.13, cupColor);
      b.cylinder(g, 0, 0.148, 0, 0.07, 0.012, "#5b3a24");
      b.box(g, 0.105, 0.085, 0, 0.045, 0.075, 0.022, cupColor);
      const carrot = b.cylinder(g, 0.015, 0.24, 0.01, 0.035, 0.2, "#e8822f");
      carrot.rotation.z = 0.32;
      carrot.rotation.x = -0.18;
      b.sphere(g, -0.028, 0.35, -0.005, 0.04, "#e8822f", 1.15);
      b.sphere(g, -0.055, 0.405, -0.01, 0.03, "#6f9c4e", 0.55);
      b.sphere(g, -0.02, 0.41, 0.03, 0.026, "#82ad5a", 0.55);
      break;
    }
    case "papers": {
      // Pila de documentos y una nota adhesiva.
      b.box(g, 0, 0.03, 0, 0.36, 0.05, 0.28, "#f1e8d6");
      const top = b.box(g, 0.02, 0.07, 0.01, 0.34, 0.035, 0.26, "#fbf6ea");
      top.rotation.y = 0.12;
      b.box(g, -0.08, 0.095, -0.03, 0.12, 0.012, 0.12, "#f2d06b");
      b.box(g, -0.17, 0.06, 0.06, 0.02, 0.1, 0.12, "#b98f61");
      break;
    }
    case "box": {
      // Caja de archivo de cartón con dos alturas.
      const boxColor = f.variant % 2 ? "#c29b6c" : "#b08a5e";
      b.box(g, 0, 0.2, 0, 0.52, 0.4, 0.42, boxColor);
      b.box(g, 0, 0.41, 0, 0.55, 0.04, 0.45, "#8f6d47");
      b.box(g, 0, 0.21, 0.215, 0.52, 0.06, 0.02, "#e3d3b5");
      b.box(g, 0, 0.33, 0.215, 0.14, 0.11, 0.018, "#f6efe0");
      b.box(g, 0.04, 0.58, -0.02, 0.44, 0.32, 0.36, "#c7a378");
      b.box(g, 0.04, 0.58, 0.165, 0.12, 0.09, 0.018, "#f2e8d4");
      break;
    }
    case "cooler": {
      // Dispensador de agua potable con bidón azul, grifos y pila de vasos.
      const bodyColor = f.variant % 2 ? "#dedacb" : "#cfd3cd";
      b.box(g, 0, 0.42, 0, f.w * 0.82, 0.84, f.d * 0.72, bodyColor);
      b.box(g, 0, 0.86, 0, f.w * 0.86, 0.07, f.d * 0.76, "#b9bdb4");
      b.cylinder(g, 0, 0.98, 0, 0.07, 0.18, "#8fb9bd");
      b.cylinder(g, 0, 1.3, 0, f.w * 0.3, 0.46, "#a9d4d6");
      b.cylinder(g, 0, 1.56, 0, f.w * 0.12, 0.06, "#7bb6bd");
      b.box(g, 0, 0.62, f.d * 0.37, 0.24, 0.1, 0.04, "#677f80");
      for (const sx of [-0.06, 0.06]) b.cylinder(g, sx, 0.5, f.d * 0.4, 0.022, 0.06, "#4d6263");
      b.cylinder(g, f.w * 0.32, 0.6, f.d * 0.3, 0.035, 0.28, "#e7e3d6");
      break;
    }
    case "printer": {
      b.box(g, 0, 0.44, 0, f.w, 0.7, f.d, "#d0cabb");
      b.box(g, 0, 0.82, -0.03, f.w * 0.82, 0.1, f.d * 0.75, "#e6dfd1");
      b.box(g, 0, 0.87, 0.24, f.w * 0.6, 0.05, 0.25, "#f4eee0");
      b.box(g, -f.w * 0.25, 0.65, f.d / 2 + 0.01, f.w * 0.28, 0.16, 0.02, "#4b5551");
      // Señal eléctrica C: cable oscuro + enchufe amarillo.
      b.box(g, f.w * 0.42, 0.55, f.d / 2 + 0.06, 0.05, 0.5, 0.05, "#2a2a2a");
      b.box(g, f.w * 0.42, 0.28, f.d / 2 + 0.08, 0.14, 0.1, 0.07, "#e3c84a");
      break;
    }
    case "rack": {
      b.box(g, 0, f.h / 2, 0, f.w, f.h, f.d, "#3d4347");
      for (let i = 0; i < 5; i++) {
        b.box(g, 0, 0.22 + i * (f.h / 5.4), f.d / 2 + 0.01, f.w - 0.14, 0.16, 0.02, "#4c5357");
        b.box(g, -f.w * 0.28, 0.22 + i * (f.h / 5.4), f.d / 2 + 0.025, 0.06, 0.05, 0.02, i % 2 ? "#d1864d" : "#7ea99a");
      }
      // Señal eléctrica C: cables laterales + luces de servidor.
      b.box(g, f.w / 2 + 0.03, f.h * 0.55, 0, 0.05, f.h * 0.7, 0.08, "#222222");
      b.box(g, -f.w / 2 - 0.03, f.h * 0.5, 0, 0.05, f.h * 0.6, 0.08, "#2f3a3a");
      for (let i = 0; i < 3; i++) {
        b.sphere(g, f.w * 0.28, 0.32 + i * (f.h / 4.5), f.d / 2 + 0.05, 0.045, i % 2 ? "#ffd34d" : "#79e0a5");
      }
      break;
    }
    case "counter": {
      b.box(g, 0, 0.45, 0, f.w, 0.86, f.d, "#9aa592");
      b.box(g, 0, f.h - 0.02, 0, f.w + 0.06, 0.1, f.d + 0.08, "#e2d6c1");
      for (let i = 0; i < 3; i++) {
        b.box(g, -f.w / 3 + i * (f.w / 3), 0.45, f.d / 2 + 0.01, f.w / 3 - 0.08, 0.7, 0.02, "#adb8a5");
        b.box(g, -f.w / 3 + i * (f.w / 3), 0.62, f.d / 2 + 0.03, 0.18, 0.03, 0.03, "#66705f");
      }
      if (detail) {
        b.cylinder(g, f.w * 0.28, f.h + 0.13, 0, 0.09, 0.24, "#c4cbbd");
        b.cylinder(g, -f.w * 0.2, f.h + 0.07, 0, 0.12, 0.08, "#d0d7c9");
      }
      // Señal K cocina: olla y sartén con aceite oscuro sobre el mostrador.
      b.cylinder(g, -f.w * 0.28, f.h + 0.14, 0.08, 0.16, 0.14, "#8a8f8c");
      b.cylinder(g, -f.w * 0.28, f.h + 0.22, 0.08, 0.13, 0.02, "#5a4631");
      b.cylinder(g, f.w * 0.22, f.h + 0.1, -0.08, 0.18, 0.05, "#4a4a4a");
      b.box(g, f.w * 0.22 + 0.22, f.h + 0.1, -0.08, 0.22, 0.04, 0.05, "#2b2b2b");
      break;
    }
    case "fridge": {
      b.box(g, 0, f.h / 2, 0, f.w, f.h, f.d, "#dedbd0");
      b.box(g, 0, f.h * 0.62, f.d / 2 + 0.02, f.w - 0.12, 0.03, 0.02, "#a8a69c");
      b.box(g, -f.w * 0.28, f.h * 0.75, f.d / 2 + 0.05, 0.04, 0.3, 0.04, "#7b7d75");
      // Sartén/olla K junto a la nevera para leer «grasa de cocina».
      b.cylinder(g, f.w * 0.55, 0.08, f.d * 0.25, 0.16, 0.08, "#555555");
      b.flat(g, f.w * 0.55, 0.13, f.d * 0.25, 0.26, 0.26, "#6e5132", 0.92);
      break;
    }
    case "cart": {
      b.box(g, 0, f.h, 0, f.w, 0.07, f.d, "#c7bfa9");
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          b.box(g, sx * (f.w / 2 - 0.08), f.h / 2, sz * (f.d / 2 - 0.08), 0.05, f.h, 0.05, "#8b8f88");
        }
      }
      b.box(g, 0, f.h + 0.04, 0, f.w * 0.7, 0.06, f.d * 0.6, "#f0e9d8");
      // Variante <2 = B líquido: bidones rojos + charco gasolina irisado al pie.
      // Variante >=2 = D metálico: bidón plateado sin charco.
      if (f.variant < 2) {
        b.cylinder(g, -f.w * 0.22, f.h + 0.2, 0.05, 0.09, 0.3, "#c1272d");
        b.cylinder(g, f.w * 0.18, f.h + 0.18, -0.04, 0.08, 0.26, "#a51f26");
        b.flat(g, 0, 0.03, f.d * 0.62, f.w * 0.82, 0.5, "#7a5ea8", 0.82);
        b.flat(g, -f.w * 0.2, 0.035, f.d * 0.62, f.w * 0.3, 0.3, "#3f7f9a", 0.7);
      } else {
        b.cylinder(g, 0, f.h + 0.18, 0, 0.1, 0.28, "#c9ced3");
        b.box(g, 0, f.h + 0.34, 0, 0.1, 0.04, 0.1, "#8f979e");
      }
      break;
    }
    case "tank": {
      // Tanque de gasolina (fuego clase B): depósito rojo con franja de peligro.
      b.box(g, 0, 0.08, 0, f.w * 0.92, 0.12, f.d * 0.7, "#5b5b55");
      const body = b.cylinder(g, 0, f.h * 0.56, 0, f.w * 0.42, f.w * 0.86, "#c1272d");
      body.rotation.z = Math.PI / 2;
      b.box(g, -f.w * 0.18, f.h * 0.56, 0, 0.08, f.w * 0.84, f.d * 0.86, "#e3a008");
      b.box(g, f.w * 0.18, f.h * 0.56, 0, 0.08, f.w * 0.84, f.d * 0.86, "#2b2b2b");
      b.cylinder(g, f.w * 0.22, f.h * 0.92, 0, 0.07, 0.16, "#2c2b29");
      b.cylinder(g, -f.w * 0.2, f.h * 0.9, 0, 0.05, 0.12, "#e3c84a");
      b.flat(g, 0, 0.035, f.d * 0.55, f.w * 0.72, 0.42, "#7a5ea8", 0.8);
      break;
    }
    case "ingot": {
      // Lingote flamable metálico (fuego clase D): pilas de lingotes plateados.
      const base = b.box(g, 0, 0.12, 0, f.w * 0.9, 0.24, f.d * 0.7, "#8f979e");
      base.castShadow = true;
      for (const sx of [-1, 0, 1]) {
        b.box(g, sx * f.w * 0.28, 0.34, 0, f.w * 0.24, 0.2, f.d * 0.62, sx === 0 ? "#d7dce0" : "#c9ced3");
      }
      for (const sx of [-1, 1]) {
        b.box(g, sx * f.w * 0.14, 0.54, 0, f.w * 0.24, 0.2, f.d * 0.54, "#e2e7ea");
      }
      b.sphere(g, 0.06, 0.72, 0.04, 0.11, "#f2c14e", 0.7);
      b.box(g, -f.w * 0.32, 0.3, f.d * 0.36, 0.16, 0.26, 0.02, "#e3a008");
      break;
    }
    case "partition": {
      b.box(g, 0, f.h / 2, 0, f.w, f.h, f.d, "#7e9a90");
      b.box(g, 0, f.h - 0.05, 0, f.w + 0.05, 0.08, f.d + 0.06, "#5e746c");
      break;
    }
    case "tree": {
      // Árbol de bosque: tronco fino y copa de varias bolas. La colisión es
      // solo el tronco, así que Momo puede pasar bajo la copa.
      const leaf = ["#4f7a3f", "#5c8a48", "#3f6b39", "#6b9450"][f.variant % 4];
      const leafLight = ["#6f9b55", "#7aaa5f", "#5c8a48", "#86b069"][f.variant % 4];
      b.cylinder(g, 0, f.h * 0.34, 0, 0.16 + f.w * 0.04, f.h * 0.68, "#6b4f35");
      b.cylinder(g, 0, 0.1, 0, f.w * 0.28, 0.2, "#5a412c");
      const r = f.w * 1.15;
      b.sphere(g, 0, f.h * 0.78, 0, r, leaf, 0.92);
      b.sphere(g, r * 0.55, f.h * 0.9, r * 0.2, r * 0.66, leafLight, 0.9);
      b.sphere(g, -r * 0.6, f.h * 0.84, -r * 0.18, r * 0.6, leaf, 0.95);
      b.sphere(g, r * 0.15, f.h * 1.02, -r * 0.45, r * 0.52, leafLight, 1);
      break;
    }
    case "pine": {
      // Pino alto: tronco recto y pisos de copa en cono, para el borde oscuro del bosque.
      const greens = ["#2c4b30", "#33573a", "#3a6140", "#264229"];
      b.cylinder(g, 0, f.h * 0.22, 0, 0.16 + f.w * 0.05, f.h * 0.44, "#553c29");
      const tiers = 4;
      for (let i = 0; i < tiers; i++) {
        const t = i / tiers;
        const y = f.h * (0.26 + i * 0.18);
        const hh = f.h * 0.34;
        const r = f.w * (1.7 - t * 1.05);
        const cone = new THREE.Mesh(b.unitCone, b.mat(greens[(i + f.variant) % greens.length]));
        cone.position.set(0, y + hh / 2, 0);
        cone.scale.set(r * 2, hh, r * 2);
        cone.castShadow = true;
        cone.receiveShadow = true;
        g.add(cone);
      }
      break;
    }
    case "log": {
      // Tronco caído: cilindro tumbado con vetas y musgo.
      const radius = f.d / 2;
      const body = b.cylinder(g, 0, radius, 0, radius, f.w, "#7a5a3a");
      body.rotation.z = Math.PI / 2;
      const bark = b.cylinder(g, 0, radius * 0.98, 0, radius * 0.92, f.w * 0.99, "#6a4b30");
      bark.rotation.z = Math.PI / 2;
      for (const side of [-1, 1]) {
        const cut = b.cylinder(g, side * (f.w / 2 + 0.005), radius, 0, radius * 0.86, 0.02, "#c9a978");
        cut.rotation.z = Math.PI / 2;
        const ring = b.cylinder(g, side * (f.w / 2 + 0.02), radius, 0, radius * 0.42, 0.015, "#a9895e");
        ring.rotation.z = Math.PI / 2;
      }
      b.sphere(g, f.w * 0.18, radius * 1.75, 0.03, radius * 0.55, "#5f7f45", 0.5);
      b.sphere(g, -f.w * 0.28, radius * 1.7, -0.04, radius * 0.4, "#6f8f4d", 0.5);
      break;
    }
    case "stump": {
      const r = f.w / 2;
      b.cylinder(g, 0, f.h / 2, 0, r, f.h, "#6d4e33");
      b.cylinder(g, 0, f.h - 0.01, 0, r * 0.92, 0.06, "#c2a273");
      b.cylinder(g, 0, f.h + 0.012, 0, r * 0.52, 0.02, "#a8875c");
      for (const side of [-1, 0, 1]) {
        b.box(g, side * r * 0.6, 0.07, r * 0.8, 0.16, 0.14, 0.34, "#5e4129");
      }
      break;
    }
    case "rock": {
      b.sphere(g, 0, f.h * 0.42, 0, f.w * 0.55, "#8a8c83", 0.68);
      b.sphere(g, f.w * 0.38, f.h * 0.28, f.w * 0.2, f.w * 0.3, "#777a72", 0.7);
      b.sphere(g, -f.w * 0.3, f.h * 0.24, -f.w * 0.24, f.w * 0.26, "#9a9c92", 0.65);
      b.sphere(g, 0, f.h * 0.62, 0, f.w * 0.22, "#6f8a4a", 0.25);
      break;
    }
    case "tent": {
      if (f.variant === 4) {
        // Carpa de salida rehecha desde cero, sin ningún letrero: pabellón
        // verde y crema con pasos dorados de escalera en el techo, farolillos
        // encendidos y una alfombra con flechas en la entrada.
        const green = "#2f9e5b";
        const greenDark = "#247c47";
        const cream = "#f6edc8";
        const gold = "#f2b33d";
        const woodPost = "#6d5138";
        const baseY = 0.12;
        b.box(g, 0, 0.06, 0, f.w + 0.12, 0.12, f.d + 0.12, "#caa46e");
        b.box(g, 0, 0.05, f.d / 2 + 0.34, 0.95, 0.1, 0.5, "#b58c58");
        const postX = f.w / 2 - 0.13;
        const postZ = f.d / 2 - 0.13;
        const postH = f.h;
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            b.box(g, sx * postX, baseY + postH / 2, sz * postZ, 0.14, postH, 0.14, woodPost);
          }
        }
        // Fondo cerrado verde oscuro y barandillas laterales: la boca queda abierta.
        b.box(g, 0, baseY + postH * 0.5, -postZ + 0.04, f.w - 0.3, postH * 0.86, 0.08, "#1f4d36");
        for (const sx of [-1, 1]) {
          b.box(g, sx * postX, baseY + postH * 0.5, 0, 0.07, 0.09, f.d - 0.34, greenDark);
          b.box(g, sx * postX, baseY + postH * 0.68, 0, 0.07, 0.09, f.d - 0.34, green);
        }
        // Techo a dos aguas con faldón verde, otro crema y bordes dorados.
        const eaveY = baseY + postH;
        const roofH = 0.56;
        const halfW = f.w / 2 + 0.16;
        const slope = Math.hypot(halfW, roofH);
        const angle = Math.atan2(roofH, halfW);
        for (const side of [-1, 1]) {
          const panel = b.box(g, side * halfW * 0.5, eaveY + roofH / 2, 0, slope, 0.07, f.d + 0.34, side > 0 ? green : cream);
          panel.rotation.z = -side * angle;
          const trim = b.box(g, side * halfW * 0.5 - side * 0.02, eaveY + roofH + 0.04, 0, slope + 0.06, 0.09, f.d + 0.42, gold);
          trim.rotation.z = -side * angle;
        }
        const ridge = b.cylinder(g, 0, eaveY + roofH + 0.06, 0, 0.07, f.d + 0.46, gold);
        ridge.rotation.x = Math.PI / 2;
        b.gable(g, 0, eaveY, f.d / 2 + 0.12, f.w + 0.24, roofH, 0.09, green);
        b.gable(g, 0, eaveY, -f.d / 2 - 0.12, f.w + 0.24, roofH, 0.09, greenDark);
        // Viga frontal y farolillos.
        b.box(g, 0, eaveY - 0.09, postZ, f.w, 0.13, 0.13, "#5a412c");
        for (const sx of [-1, 1]) {
          b.box(g, sx * postX, baseY + postH * 0.78, postZ + 0.1, 0.17, 0.2, 0.17, "#3f2a1a");
          b.sphere(g, sx * postX, baseY + postH * 0.78, postZ + 0.1, 0.09, "#ffe08a", 1.2);
        }
        // Pasos de escalera dorados sobre tablero oscuro, visibles por ambos lados.
        const boardY = eaveY + roofH + 0.52;
        b.box(g, 0, boardY, 0, 1.04, 0.74, 0.14, "#241c14");
        b.box(g, 0, boardY + 0.44, 0, 1.16, 0.07, 0.2, gold);
        const stepXs = [-0.36, -0.12, 0.12, 0.36];
        const stepHs = [0.14, 0.26, 0.38, 0.5];
        for (const dir of [1, -1]) {
          for (let k = 0; k < stepXs.length; k++) {
            b.box(g, stepXs[k], boardY - 0.3 + stepHs[k] / 2, dir * 0.085, 0.2, stepHs[k], 0.05, gold);
          }
        }
        // Alfombra de entrada con flechas doradas (sin texto).
        b.flat(g, 0, 0.034, f.d / 2 + 0.36, 1.05, 0.62, greenDark);
        b.flat(g, 0, 0.04, f.d / 2 + 0.36, 0.86, 0.44, green);
        for (const sz of [0.2, 0.42]) {
          for (const side of [-1, 1]) {
            const chevron = b.box(g, 0, 0.048, f.d / 2 + sz, 0.3, 0.018, 0.07, gold, false);
            chevron.rotation.y = side * Math.PI / 4;
          }
        }
        break;
      }
      // Tienda de campaña tipo A: dos faldones inclinados que suben desde el
      // suelo hasta la cumbrera.
      const fabric = ["#4f7f5e", "#c9744c", "#c9483a", "#f4f1e8"][f.variant % 4];
      const fabricDark = ["#3f6b4e", "#a85b3a", "#a5342b", "#d9d3c4"][f.variant % 4];
      const halfW = f.w / 2;
      const slope = Math.hypot(halfW, f.h);
      const angle = Math.atan2(f.h, halfW);
      for (const side of [-1, 1]) {
        const panel = b.box(g, side * f.w * 0.25, f.h * 0.5, 0, slope, 0.06, f.d, side > 0 ? fabric : fabricDark);
        panel.rotation.z = -side * angle;
      }
      // Cumbrera y faldones triangulares en las dos bocas. Sin ellos la tienda
      // se veía como una lona inclinada.
      const ridge = b.cylinder(g, 0, f.h + 0.02, 0, 0.055, f.d + 0.16, "#6e5a44");
      ridge.rotation.x = Math.PI / 2;
      b.gable(g, 0, 0, f.d / 2, f.w, f.h, 0.07, fabric);
      b.gable(g, 0, 0, -f.d / 2, f.w, f.h, 0.07, fabricDark);
      // Puerta oscura en la cara delantera y felpudo a la entrada.
      b.box(g, 0, f.h * 0.26, f.d / 2 + 0.06, f.w * 0.3, f.h * 0.52, 0.03, "#241c14");
      b.box(g, 0, f.h * 0.53, f.d / 2 + 0.075, f.w * 0.34, 0.04, 0.03, fabricDark);
      b.flat(g, 0, 0.032, f.d / 2 + 0.38, f.w * 0.42, 0.55, fabricDark);
      // Estacas y vientos.
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          b.cylinder(g, sx * halfW * 0.92, 0.08, sz * f.d * 0.46, 0.022, 0.16, "#2c2b29");
          b.box(g, sx * halfW * 0.55, 0.02, sz * f.d * 0.6, 0.02, 0.015, f.d * 0.22, "#d9cbb0", false);
        }
      }
      if (f.variant % 4 === 2) {
        // Carpa de bomberos: franja amarilla y emblema.
        b.box(g, 0, f.h * 0.45, f.d / 2 + 0.05, f.w * 0.55, 0.12, 0.03, "#f5d25a");
        b.sphere(g, 0, f.h * 0.78, f.d / 2 + 0.04, 0.11, "#f5d25a", 0.55);
      } else if (f.variant % 4 === 3) {
        // Puesto de primeros auxilios: cruz roja en la lona.
        b.box(g, 0, f.h * 0.6, f.d / 2 + 0.05, 0.11, 0.34, 0.03, "#c1272d");
        b.box(g, 0, f.h * 0.6, f.d / 2 + 0.06, 0.34, 0.11, 0.03, "#c1272d");
      }
      break;
    }
    case "tower": {
      // Torre de observación: patas con cruces, plataforma con baranda, escalera
      // frontal y mástil alto. El conejo vigía y la bandera verde se animan aparte
      // en el motor (engine.buildTowerActors).
      const legX = f.w * 0.34;
      const legZ = f.d * 0.34;
      const legH = TOWER_PLATFORM_Y - 0.06;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          b.box(g, sx * legX, legH / 2, sz * legZ, 0.16, legH, 0.16, "#7a5a3a");
          b.box(g, sx * legX, 0.06, sz * legZ, 0.3, 0.12, 0.3, "#8a8c83");
        }
      }
      for (const sz of [-1, 1]) {
        b.box(g, 0, legH * 0.56, sz * legZ, legX * 2, 0.08, 0.08, "#6d5138");
        for (const dir of [-1, 1]) {
          const brace = b.box(g, 0, legH * 0.52, sz * (legZ + 0.04), Math.hypot(legX * 2, legH * 0.62), 0.065, 0.065, "#8a6844");
          brace.rotation.z = dir * Math.atan2(legH * 0.62, legX * 2);
        }
      }
      for (const sx of [-1, 1]) {
        b.box(g, sx * legX, legH * 0.56, 0, 0.08, 0.08, legZ * 2, "#6d5138");
        for (const dir of [-1, 1]) {
          const brace = b.box(g, sx * (legX + 0.04), legH * 0.52, 0, 0.065, Math.hypot(legZ * 2, legH * 0.62), 0.065, "#8a6844");
          brace.rotation.x = dir * Math.atan2(legH * 0.62, legZ * 2);
        }
      }
      b.box(g, 0, TOWER_PLATFORM_Y - 0.06, 0, f.w + 0.14, 0.12, f.d + 0.14, "#b08555");
      b.box(g, 0, TOWER_PLATFORM_Y - 0.14, 0, f.w + 0.22, 0.08, f.d + 0.22, "#6d5138");
      const railY = TOWER_PLATFORM_Y + 0.58;
      const rx = f.w / 2 - 0.02;
      const rz = f.d / 2 - 0.02;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        b.box(g, sx * rx, TOWER_PLATFORM_Y + 0.29, sz * rz, 0.09, 0.58, 0.09, "#8a6844");
      }
      for (const sx of [-1, 1]) {
        b.box(g, sx * rx, railY, 0, 0.08, 0.08, f.d, "#c79a63");
        b.box(g, sx * rx, railY - 0.24, 0, 0.06, 0.06, f.d - 0.1, "#a67c4e");
      }
      b.box(g, 0, railY, -rz, f.w, 0.08, 0.08, "#c79a63");
      for (const sx of [-1, 1]) {
        b.box(g, sx * (rx + 0.32) / 2, railY, rz, rx - 0.32, 0.08, 0.08, "#c79a63");
        b.box(g, sx * 0.32, TOWER_PLATFORM_Y + 0.29, rz, 0.08, 0.58, 0.08, "#8a6844");
      }
      // Escalera frontal, en el hueco de la baranda.
      for (const sx of [-1, 1]) {
        b.box(g, sx * 0.23, legH * 0.6 + 0.16, f.d / 2 + 0.16, 0.07, legH + 0.42, 0.07, "#8a6844");
      }
      for (let i = 0; i < 8; i++) {
        b.box(g, 0, 0.28 + i * 0.3, f.d / 2 + 0.16, 0.5, 0.055, 0.07, "#c79a63");
      }
      // Mástil del banderín verde (la tela ondea en el motor).
      const mastX = f.w * 0.38;
      const mastZ = -f.d * 0.38;
      const mastTop = f.h + 0.85;
      b.box(g, mastX, TOWER_PLATFORM_Y + 0.05, mastZ, 0.24, 0.1, 0.24, "#8a8c83");
      b.cylinder(g, mastX, (TOWER_PLATFORM_Y + mastTop) / 2, mastZ, 0.045, mastTop - TOWER_PLATFORM_Y, "#e8e2d2");
      b.sphere(g, mastX, mastTop + 0.07, mastZ, 0.085, "#f2b33d");
      b.box(g, mastX, mastTop - 0.1, mastZ, 0.12, 0.12, 0.12, "#247c47");
      break;
    }
    case "cabin": {
      // Casona de madera del campamento: base de piedra, paredes de tablas,
      // techo a dos aguas, puerta, ventanas cálidas y porche con escalones.
      const wallH = f.h * 0.62;
      const roofH = f.h - wallH;
      const wallTop = 0.2 + wallH;
      b.box(g, 0, 0.12, 0, f.w + 0.28, 0.24, f.d + 0.28, "#8f8b80");
      b.box(g, 0, 0.2 + wallH / 2, 0, f.w, wallH, f.d, "#a67c4e");
      // Tablas horizontales de la fachada.
      for (let i = 0; i < 4; i++) {
        b.box(g, 0, 0.34 + i * (wallH / 4.4), f.d / 2 + 0.02, f.w - 0.12, 0.07, 0.04, i % 2 ? "#93693f" : "#b08555");
      }
      // Techo a dos aguas con cumbrera.
      const halfW = f.w / 2;
      const slope = Math.hypot(halfW, roofH);
      const angle = Math.atan2(roofH, halfW);
      for (const side of [-1, 1]) {
        const panel = b.box(g, side * f.w * 0.25, wallTop + roofH / 2, 0, slope, 0.1, f.d + 0.44, side > 0 ? "#7a4b35" : "#6b3f2c");
        panel.rotation.z = -side * angle;
      }
      const ridge = b.cylinder(g, 0, wallTop + roofH + 0.04, 0, 0.07, f.d + 0.5, "#5a3626");
      ridge.rotation.x = Math.PI / 2;
      b.gable(g, 0, wallTop, f.d / 2, f.w, roofH, 0.1, "#b08555");
      b.gable(g, 0, wallTop, -f.d / 2, f.w, roofH, 0.1, "#a67c4e");
      // Chimenea de piedra.
      b.box(g, -f.w * 0.28, wallTop + roofH * 0.62, -f.d * 0.14, 0.48, roofH + 0.5, 0.48, "#8f8b80");
      b.box(g, -f.w * 0.28, wallTop + roofH + 0.9, -f.d * 0.14, 0.58, 0.12, 0.58, "#6f6b62");
      // Puerta y ventanas en la fachada delantera (+z).
      b.box(g, 0, 0.2 + 0.58, f.d / 2 + 0.05, 0.86, 1.16, 0.06, "#5a3d26");
      b.box(g, 0, 0.2 + 1.19, f.d / 2 + 0.06, 1.02, 0.08, 0.08, "#3f2a1a");
      b.sphere(g, 0.28, 0.2 + 0.58, f.d / 2 + 0.1, 0.05, "#f2c66e");
      for (const sx of [-1, 1]) {
        const wx = sx * (f.w * 0.27);
        b.box(g, wx, 0.2 + 0.72, f.d / 2 + 0.05, 0.74, 0.62, 0.05, "#3f2a1a");
        b.box(g, wx, 0.2 + 0.72, f.d / 2 + 0.075, 0.58, 0.46, 0.03, "#f5d47a");
        b.box(g, wx, 0.2 + 0.72, f.d / 2 + 0.095, 0.05, 0.46, 0.02, "#5a3d26");
        b.box(g, wx, 0.2 + 0.72, f.d / 2 + 0.095, 0.58, 0.05, 0.02, "#5a3d26");
      }
      // Ventana lateral visible (+x).
      b.box(g, f.w / 2 + 0.03, 0.2 + 0.78, 0, 0.05, 0.6, 0.86, "#3f2a1a");
      b.box(g, f.w / 2 + 0.055, 0.2 + 0.78, 0, 0.03, 0.44, 0.7, "#f5d47a");
      // Porche: tejadillo, postes, suelo y escalón.
      b.box(g, 0, 0.2 + 1.34, f.d / 2 + 0.5, f.w * 0.62, 0.08, 1.0, "#7a4b35");
      for (const sx of [-1, 1]) {
        b.cylinder(g, sx * f.w * 0.27, 0.72, f.d / 2 + 0.86, 0.07, 1.44, "#6d5138");
      }
      b.box(g, 0, 0.16, f.d / 2 + 0.55, f.w * 0.6, 0.12, 1.0, "#a67c4e");
      b.box(g, 0, 0.08, f.d / 2 + 1.06, f.w * 0.46, 0.16, 0.34, "#8f8b80");
      break;
    }
    case "grill": {
      // Asador de campamento: parrilla metálica con brasas y chimenea.
      const metal = "#3d4347";
      b.box(g, 0, 0.5, 0, f.w * 0.82, 0.42, f.d * 0.72, metal);
      b.box(g, 0, 0.73, 0, f.w * 0.86, 0.05, f.d * 0.76, "#555c62");
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          b.box(g, sx * f.w * 0.34, 0.2, sz * f.d * 0.26, 0.07, 0.4, 0.07, "#2c3033");
        }
      }
      // Brasas y rejilla.
      for (let i = 0; i < 5; i++) {
        b.sphere(g, -f.w * 0.3 + i * (f.w * 0.15), 0.76, (i % 2 ? 0.1 : -0.08), 0.07, i % 2 ? "#e8822f" : "#f2b632", 0.55);
      }
      for (let i = 0; i < 7; i++) {
        b.box(g, -f.w * 0.34 + i * (f.w * 0.113), 0.82, 0, 0.025, 0.03, f.d * 0.66, "#c9ced3");
      }
      b.box(g, f.w * 0.2, 1.06, -f.d * 0.24, 0.16, 0.56, 0.16, metal);
      b.box(g, 0, 0.74, f.d * 0.42, f.w * 0.5, 0.04, 0.18, "#5a3d26");
      for (const sx of [-1, 1]) {
        b.box(g, sx * f.w * 0.4, 0.66, f.d * 0.42, 0.05, 0.05, 0.05, "#6d5138");
      }
      break;
    }
    case "crate": {
      // Caja de madera de verdad: tablas, esquinas metálicas y tapa.
      const plank = f.variant % 2 ? "#b98f61" : "#a88157";
      const plankDark = f.variant % 2 ? "#8f6a44" : "#7c5c3c";
      b.box(g, 0, f.h * 0.45, 0, f.w * 0.88, f.h * 0.86, f.d * 0.86, plank);
      for (let i = 0; i < 3; i++) {
        b.box(g, 0, f.h * (0.2 + i * 0.26), f.d * 0.44, f.w * 0.8, f.h * 0.18, 0.03, plankDark);
      }
      b.box(g, 0, f.h * 0.9, 0, f.w * 0.92, 0.06, f.d * 0.9, "#8a6844");
      for (const sx of [-1, 1]) {
        b.box(g, sx * f.w * 0.4, f.h * 0.45, f.d * 0.44, 0.06, f.h * 0.8, 0.035, "#5d5348");
      }
      b.box(g, 0, f.h * 0.5, f.d * 0.445, f.w * 0.22, f.h * 0.14, 0.025, "#f2e8d4");
      break;
    }
    case "arch": {
      // Arco de madera en cada hueco del seto: dos postes y un dintel.
      const postX = Math.max(1.1, f.w / 2 - 0.2);
      const beamY = f.h - 0.14;
      for (const side of [-1, 1]) {
        b.box(g, side * postX, (beamY - 0.1) / 2, 0, 0.22, beamY - 0.1, 0.24, "#6d5138");
        b.box(g, side * postX, 0.1, 0, 0.36, 0.2, 0.38, "#5a412c");
        // Refuerzo diagonal: del poste al dintel, sin quedar flotando.
        const ax = side * (postX - 0.12);
        const ay = beamY - 0.55;
        const bx = side * (postX - 0.8);
        const by = beamY - 0.1;
        const brace = b.box(g, (ax + bx) / 2, (ay + by) / 2, 0, Math.hypot(bx - ax, by - ay), 0.12, 0.16, "#8a6844");
        brace.rotation.z = Math.atan2(by - ay, bx - ax);
        b.sphere(g, side * postX, beamY - 0.02, 0, 0.12, "#d8b25a");
      }
      b.box(g, 0, beamY, 0, f.w + 0.34, 0.2, 0.3, "#8a6844");
      b.box(g, 0, beamY + 0.14, 0, f.w + 0.12, 0.08, 0.36, "#6d5138");
      // Letrero colgado del dintel: tablero con texto y cuerdas, legible por los dos lados.
      const signW = Math.min(1.9, f.w * 0.5);
      const signY = beamY - 0.42;
      b.box(g, 0, signY, 0, signW + 0.12, 0.5, 0.08, "#6d5138");
      const boardCanvas = document.createElement("canvas");
      boardCanvas.width = 512;
      boardCanvas.height = 128;
      const bctx = boardCanvas.getContext("2d")!;
      bctx.fillStyle = "#f1e2bd";
      bctx.fillRect(0, 0, 512, 128);
      bctx.strokeStyle = "#6d5138";
      bctx.lineWidth = 10;
      bctx.strokeRect(5, 5, 502, 118);
      bctx.fillStyle = "#2f4a2c";
      bctx.font = "900 58px system-ui, sans-serif";
      bctx.textAlign = "center";
      bctx.textBaseline = "middle";
      bctx.fillText("CAMPAMENTO", 256, 68);
      const boardTex = new THREE.CanvasTexture(boardCanvas);
      boardTex.colorSpace = THREE.SRGBColorSpace;
      const boardMat = new THREE.MeshBasicMaterial({ map: boardTex, transparent: true });
      for (const dir of [1, -1]) {
        const face = new THREE.Mesh(new THREE.PlaneGeometry(signW, 0.38), boardMat);
        face.position.set(0, signY, dir * 0.046);
        if (dir < 0) face.rotation.y = Math.PI;
        g.add(face);
      }
      for (const sx of [-1, 1]) {
        b.cylinder(g, sx * signW * 0.32, beamY - 0.16, 0, 0.015, 0.14, "#5a412c");
      }
      break;
    }
    case "undergrowth": {
      // Maleza atravesable: matas bajas que decoran sin bloquear.
      const tones = ["#5f7f45", "#6f8f4d", "#4f7040", "#7a9a58"];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + f.variant * 0.7;
        const r = f.w * (0.14 + (i % 3) * 0.08);
        b.sphere(g, Math.cos(a) * f.w * 0.28, f.h * 0.42, Math.sin(a) * f.w * 0.28, r, tones[(i + f.variant) % tones.length], 0.62);
      }
      b.sphere(g, 0, f.h * 0.55, 0, f.w * 0.26, tones[f.variant % tones.length], 0.7);
      break;
    }
    case "flower": {
      // Flores silvestres atravesables: tallo corto y corola de color.
      const petals = ["#f2c94c", "#f08a8a", "#f4f1e8", "#c9a6e0"];
      const petal = petals[f.variant % petals.length];
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + f.variant * 0.8;
        const ox = Math.cos(a) * f.w * 0.34;
        const oz = Math.sin(a) * f.w * 0.34;
        b.cylinder(g, ox, f.h * 0.4, oz, 0.015, f.h * 0.8, "#5f8a4a");
        b.sphere(g, ox, f.h * 0.85, oz, f.w * 0.13, petal, 0.6);
        b.sphere(g, ox, f.h * 0.92, oz, f.w * 0.055, "#f5d25a", 0.7);
      }
      break;
    }
    case "campfire": {
      // Fogata: anillo de piedras, leños quemados y ceniza.
      const stones = 8;
      for (let i = 0; i < stones; i++) {
        const a = (i / stones) * Math.PI * 2;
        b.sphere(g, Math.cos(a) * f.w * 0.46, 0.1, Math.sin(a) * f.d * 0.46, 0.16, i % 2 ? "#8a8c83" : "#777a72", 0.7);
      }
      b.flat(g, 0, 0.03, 0, f.w * 0.62, f.d * 0.62, "#5d5a52");
      for (const rot of [0.4, -0.6, 1.2]) {
        const log = b.box(g, 0, 0.13, 0, f.w * 0.6, 0.11, 0.14, "#3e2c1e");
        log.rotation.y = rot;
      }
      for (const [dx, dz] of [[-0.12, 0.08], [0.16, -0.1], [0.02, -0.2]] as const) {
        b.sphere(g, dx, 0.1, dz, 0.05, "#d97b32");
      }
      break;
    }
    case "picnic": {
      // Mesa de picnic de campamento: tablero, bancos y patas de madera.
      const board = f.variant % 2 ? "#b98f61" : "#a88157";
      b.box(g, 0, f.h - 0.06, 0, f.w, 0.1, f.d * 0.5, board);
      for (const sz of [-1, 1]) {
        b.box(g, 0, 0.44, sz * f.d * 0.38, f.w, 0.09, f.d * 0.22, "#a67c4e");
        for (const sx of [-1, 1]) {
          const leg = b.box(g, sx * (f.w / 2 - 0.3), (f.h - 0.1) / 2, sz * f.d * 0.28, 0.14, f.h - 0.1, 0.16, "#6d5138");
          leg.rotation.x = sz * 0.32;
        }
      }
      for (const sx of [-1, 1]) {
        b.box(g, sx * (f.w / 2 - 0.3), (f.h - 0.1) / 2, 0, 0.14, f.h - 0.1, f.d * 0.44, "#6d5138");
      }
      break;
    }
    case "water": {
      // Agua del río: lámina azul y orillas de tierra. Las ondas que se mueven
      // río abajo son una capa animada aparte (ver buildRiverFlow en engine).
      b.box(g, 0, 0.05, f.d / 2 - 0.12, f.w, 0.1, 0.3, "#6f5c3f", false);
      b.box(g, 0, 0.05, -f.d / 2 + 0.12, f.w, 0.1, 0.3, "#6f5c3f", false);
      b.flat(g, 0, 0.062, 0, f.w, f.d, "#3f86a6");
      b.flat(g, 0, 0.068, 0, f.w, f.d - 0.8, "#4b9cbd");
      break;
    }
    case "bridge": {
      // Puente de tablones sobre el río. Las variantes 3 y 4 son puentes de
      // cuerda estrechos: tablas cortas, postes y cuerdas tensas.
      const rope = f.variant >= 3;
      const planks = 9;
      for (let i = 0; i < planks; i++) {
        const z = -f.d / 2 + 0.35 + i * ((f.d - 0.7) / (planks - 1));
        b.box(g, 0, 0.1, z, rope ? f.w * 0.62 : f.w, rope ? 0.07 : 0.09, rope ? 0.34 : 0.5, rope ? (i % 2 ? "#c79a63" : "#b08555") : (i % 2 ? "#b08555" : "#a67c4e"));
      }
      if (rope) {
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            b.cylinder(g, sx * (f.w * 0.36), 0.44, sz * (f.d / 2 - 0.22), 0.055, 0.88, "#6d5138");
          }
          for (const railY of [0.42, 0.78]) {
            const rail = b.cylinder(g, sx * (f.w * 0.36), railY, 0, 0.028, f.d - 0.3, "#d8c08a");
            rail.rotation.x = Math.PI / 2;
          }
        }
      } else {
        for (const sx of [-1, 1]) {
          b.box(g, sx * (f.w / 2 - 0.4), 0.02, 0, 0.24, 0.16, f.d, "#6d5138");
          for (const sz of [-1, 0, 1]) {
            b.box(g, sx * (f.w / 2 - 0.12), 0.45, sz * (f.d / 2 - 0.25), 0.14, 0.9, 0.14, "#6d5138");
          }
          b.box(g, sx * (f.w / 2 - 0.12), 0.86, 0, 0.12, 0.1, f.d, "#8a6844");
        }
      }
      break;
    }
    case "target": {
      // Diana de tiro con arco: pie de madera y círculos de colores.
      const rings: Array<[number, string]> = [
        [0.52, "#f4efe0"],
        [0.41, "#c9483a"],
        [0.29, "#f4efe0"],
        [0.17, "#c9483a"],
        [0.08, "#f2c94c"],
      ];
      rings.forEach(([r, color], index) => {
        const disc = b.cylinder(g, 0, f.h * 0.68, 0.04 + index * 0.015, r, 0.04, color);
        disc.rotation.x = Math.PI / 2;
      });
      for (const side of [-1, 1]) {
        const leg = b.box(g, side * f.w * 0.3, f.h * 0.34, 0, 0.09, f.h * 0.68, 0.1, "#6d5138");
        leg.rotation.z = side * 0.14;
        b.box(g, side * f.w * 0.38, 0.04, 0.12, 0.2, 0.08, 0.5, "#5a412c");
      }
      b.box(g, 0, f.h * 0.34, -0.06, f.w * 0.62, 0.07, 0.08, "#8a6844");
      break;
    }
    case "canoe": {
      // Canoa de madera junto al río: casco ovalado, asientos y borde.
      const hull = new THREE.Mesh(b.unitSphere, b.mat("#a67c4e"));
      hull.position.set(0, 0.2, 0);
      hull.scale.set(f.w, 0.44, f.d);
      hull.castShadow = true;
      hull.receiveShadow = true;
      g.add(hull);
      b.flat(g, 0, 0.415, 0, f.w * 0.78, f.d * 0.6, "#5a3d26");
      for (const sx of [-0.34, 0.34]) {
        b.box(g, sx * f.w, 0.41, 0, 0.16, 0.05, f.d * 0.72, "#c79a63");
      }
      b.box(g, 0, 0.36, 0, f.w * 0.3, 0.05, 0.05, "#c9483a");
      break;
    }
    case "fishing": {
      // Caña de pescar clavada en la orilla, con sedal y cubo.
      const rod = b.cylinder(g, 0, 0.58, 0, 0.022, 1.15, "#6d5138");
      rod.rotation.x = 0.42;
      const tipY = 1.08;
      const tipZ = 0.46;
      b.cylinder(g, 0, tipY, tipZ, 0.006, 0.72, "#e8e2d2", false);
      b.box(g, 0.24, 0.16, 0.1, 0.26, 0.3, 0.26, "#7d93a8");
      b.box(g, 0.24, 0.32, 0.1, 0.28, 0.05, 0.28, "#9bb0c2");
      break;
    }
    case "paddle": {
      // Paleta de madera para jugar, tumbada en el suelo.
      const shaft = b.box(g, 0, 0.06, 0, f.w * 0.62, 0.06, 0.08, "#b08555");
      shaft.rotation.y = 0.1;
      const blade = b.sphere(g, -f.w * 0.4, 0.07, 0.02, 0.22, "#c79a63", 0.16);
      blade.scale.x *= 1.25;
      blade.scale.z *= 0.8;
      b.box(g, f.w * 0.32, 0.06, -0.02, 0.14, 0.07, 0.12, "#8a6844");
      break;
    }
    case "ball": {
      // Pelota de colores para los niños campistas.
      const colors = ["#e8822f", "#5fa8d3", "#d95c5c", "#f2c94c"];
      const color = colors[f.variant % colors.length];
      b.sphere(g, 0, 0.19, 0, 0.19, color);
      b.box(g, 0, 0.19, 0.185, 0.32, 0.05, 0.02, "#fdf8ea", false);
      b.box(g, 0.185, 0.19, 0, 0.02, 0.05, 0.32, "#fdf8ea", false);
      break;
    }
  }
}

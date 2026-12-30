import * as THREE from "three";
import type { VibePiece } from "./vibe";

/**
 * La pena del mundo: una pieza callada por zona. Cuenta lo que falta con lo
 * que quedó, y en todas hay alguien que sigue cuidando. Sin sermón.
 */
const PI = Math.PI;
type Quiet = Omit<VibePiece, "zone">;
export const QUIET_VIBES: Readonly<Record<string, Quiet>> = {
  forest: { label: "Poste de las estaturas", w: 1.3, d: 0.8, h: 2, lines: ["Cada verano, una raya por campista. La azul subía más rápido que ninguna. Hasta ahí llega.", "Al lado de la última raya azul dejaron un lápiz. Con punta."], draw: (b, g) => {
    b.soft(g, 0, 0.98, 0, 0.5, 1.96, 0.16, "#c99a62", 0.04); b.soft(g, 0, 1.98, 0, 0.62, 0.1, 0.26, "#8f6240", 0.04); b.soft(g, 0, 0.05, 0.16, 1.2, 0.08, 0.56, "#a8744a", 0.03);
    // Tres columnas de rayas: la roja y la amarilla llegan arriba; la azul se detiene.
    [["#d9574a", 9], ["#3f7fc4", 5], ["#f2bf3d", 8]].forEach(([color, count], i) => { for (let k = 0; k < Number(count); k++) b.box(g, -0.15 + i * 0.15, 0.5 + k * 0.15 + i * 0.03, 0.09, 0.12, 0.035, 0.02, String(color), false); });
    b.cylinder(g, 0, 1.24, 0.13, 0.018, 0.2, "#3f7fc4").rotation.z = PI / 2.3; b.taper(g, 0.11, 1.265, 0.13, 0.018, 0.05, 0.004, "#f3dcc0", 8).rotation.z = -PI / 1.8;
    // El cajón para alcanzar, y unas botas chicas que ya no le quedan a nadie.
    b.soft(g, 0.44, 0.2, 0.2, 0.3, 0.24, 0.3, "#b98458", 0.03); for (const x of [-0.5, -0.34]) { b.cylinder(g, x, 0.2, 0.2, 0.055, 0.2, "#3f7fc4"); b.soft(g, x, 0.12, 0.25, 0.11, 0.08, 0.18, "#3f7fc4", 0.03); }
  } },
  fundidora: { label: "Casilleros del último turno", w: 2.2, d: 0.9, h: 1.9, lines: ["El tres sigue con candado. Nadie ha querido forzarlo.", "Alguien le cambia la flor a las botas. Siempre los lunes."], draw: (b, g) => {
    for (let i = 0; i < 4; i++) { const x = -0.81 + i * 0.54; b.soft(g, x, 0.98, -0.1, 0.52, 1.8, 0.56, i % 2 ? "#6f8791" : "#7c949d", 0.03); if (i !== 1) { b.soft(g, x, 0.98, 0.2, 0.44, 1.66, 0.05, i % 2 ? "#809aa5" : "#8ca5ae", 0.02); b.box(g, x + 0.14, 1, 0.24, 0.05, 0.14, 0.04, "#d8b04a"); } for (const y of [1.5, 1.6]) if (i !== 1) b.box(g, x, y, 0.235, 0.24, 0.03, 0.02, "#4f626b", false); }
    // El segundo quedó abierto: casco adentro, botas con una flor afuera.
    b.box(g, -0.27, 0.98, 0.185, 0.42, 1.62, 0.02, "#3b474d"); const door = b.soft(g, -0.5, 0.98, 0.42, 0.04, 1.66, 0.44, "#8ca5ae", 0.02); door.rotation.y = -0.2; b.box(g, -0.27, 1.16, 0.24, 0.42, 0.04, 0.16, "#a9bcc3");
    b.sphere(g, -0.27, 1.2, 0.27, 0.16, "#f2bf3d", 0.8); b.cylinder(g, -0.27, 1.2, 0.29, 0.2, 0.03, "#f2bf3d");
    for (const x of [-0.12, 0.14]) { b.cylinder(g, x, 0.2, 0.5, 0.09, 0.34, "#6a4a34"); b.soft(g, x, 0.09, 0.58, 0.18, 0.14, 0.3, "#6a4a34", 0.05); }
    b.cylinder(g, 0.14, 0.5, 0.5, 0.014, 0.36, "#5f8a45"); for (let p = 0; p < 5; p++) b.sphere(g, 0.14 + Math.cos(p * 1.257) * 0.07, 0.7, 0.5 + Math.sin(p * 1.257) * 0.07, 0.05, "#fff3ea", 0.6); b.sphere(g, 0.14, 0.72, 0.5, 0.04, "#ffd24a");
  } },
  gasolinera: { label: "Bicicleta que espera", w: 2, d: 0.9, h: 1.5, lines: ["Lleva años con el candado puesto. Las ruedas siguen infladas: alguien viene.", "En el canasto creció un jardín. No lo plantó el viento."], draw: (b, g) => {
    for (const x of [-0.95, 0.95]) b.cylinder(g, x, 0.5, -0.26, 0.05, 1, "#9aa4ab"); b.cylinder(g, 0, 0.98, -0.26, 0.045, 1.9, "#9aa4ab").rotation.z = PI / 2;
    for (const x of [-0.58, 0.58]) { b.hoop(g, x, 0.42, 0, 0.36, 0.04, "#33343a"); for (let i = 0; i < 3; i++) b.box(g, x, 0.42, 0, 0.7, 0.012, 0.012, "#c3c9cc", false).rotation.z = i * PI / 3; }
    const c = "#c97a5a"; b.tube(g, [[-0.58, 0.42, 0], [-0.2, 0.9, 0], [0.42, 0.92, 0]], 0.035, c); b.tube(g, [[-0.58, 0.42, 0], [0, 0.4, 0], [0.42, 0.92, 0]], 0.035, c); b.tube(g, [[-0.26, 1.02, 0], [0, 0.4, 0]], 0.033, c); b.tube(g, [[0.58, 0.42, 0], [0.4, 1.14, 0]], 0.035, c);
    b.soft(g, -0.28, 1.06, 0, 0.32, 0.08, 0.17, "#6a4a34", 0.04); b.tube(g, [[0.36, 1.16, -0.24], [0.42, 1.16, 0], [0.36, 1.16, 0.24]], 0.025, "#33343a");
    b.soft(g, 0.72, 0.98, 0, 0.38, 0.26, 0.38, "#c79a62", 0.05); for (let i = 0; i < 6; i++) { const [x, z] = [0.6 + (i % 3) * 0.12, i < 3 ? -0.08 : 0.09]; b.sphere(g, x, 1.14, z, 0.09, "#6f9c4e", 0.8); b.sphere(g, x, 1.24 + (i % 2) * 0.05, z, 0.055, ["#f4a6b8", "#fff3ea", "#f7cf6b"][i % 3], 0.8); }
  } },
  cocina: { label: "Mesa para dos", w: 1.9, d: 1.1, h: 1.2, lines: ["Un plato usado y uno limpio. Todos los días, a la misma hora.", "La casa invita el segundo postre. Lleva dos cucharas."], draw: (b, g) => {
    b.cylinder(g, 0, 0.74, 0, 0.5, 0.06, "#fff6e4"); b.taper(g, 0, 0.62, 0, 0.56, 0.5, 0.2, "#f3dcc0", 16); b.cylinder(g, 0, 0.36, 0, 0.05, 0.7, "#a8744a"); b.cylinder(g, 0, 0.05, 0, 0.26, 0.06, "#a8744a");
    for (const s of [-1, 1]) { b.soft(g, s * 0.78, 0.44, 0, 0.38, 0.07, 0.4, "#a8744a", 0.03); b.soft(g, s * 0.95, 0.8, 0, 0.06, 0.62, 0.38, "#b98458", 0.03); for (const x of [-0.14, 0.14]) for (const z of [-0.15, 0.15]) b.cylinder(g, s * 0.78 + x, 0.21, z, 0.025, 0.42, "#8f6240"); b.cylinder(g, s * 0.28, 0.78, 0, 0.15, 0.02, "#ffffff"); b.taper(g, s * 0.2, 0.83, 0.24, 0.04, 0.055, 0.1, "#8fc0d0", 10); }
    b.sphere(g, -0.28, 0.79, 0.02, 0.07, "#d8a25c", 0.3); b.cylinder(g, 0, 0.86, -0.16, 0.04, 0.18, "#8fc0d0"); b.cylinder(g, 0, 1, -0.16, 0.01, 0.2, "#5f8a45"); b.sphere(g, 0, 1.12, -0.16, 0.06, "#e2574a", 0.85);
    // La silla vacía guarda el puesto con una bufanda.
    b.soft(g, 0.93, 1.08, 0, 0.12, 0.08, 0.3, "#7f9fc4", 0.03); b.soft(g, 1, 0.86, 0.1, 0.04, 0.4, 0.12, "#7f9fc4", 0.02);
  } },
  servidores: { label: "Poste de «se busca»", w: 1, d: 0.9, h: 2.1, lines: ["Se busca gata gris. El papel de abajo es de hace siete años. El de arriba, de ayer.", "El platito tiene leche fresca."], draw: (b, g) => {
    b.cylinder(g, 0, 1.05, 0, 0.13, 2.1, "#a8744a"); b.sphere(g, 0, 2.1, 0, 0.14, "#8f6240", 0.4);
    [[0, 0.86, "#d9cfb4", 0.1], [0.03, 1.16, "#e9e0c8", -0.08], [-0.02, 1.5, "#ffffff", 0.03]].forEach(([x, y, c, r]) => { const at = b.box(g, Number(x), Number(y), 0.145, 0.42, 0.5, 0.02, String(c), false); at.rotation.z = Number(r); b.sphere(g, Number(x), Number(y) + 0.03, 0.16, 0.1, "#9a9ca4", 0.9).scale.z = 0.14; for (const s of [-1, 1]) b.taper(g, Number(x) + s * 0.06, Number(y) + 0.14, 0.16, 0.035, 0.005, 0.08, "#9a9ca4", 4).scale.z = 0.3; b.box(g, Number(x), Number(y) - 0.15, 0.165, 0.28, 0.03, 0.01, "#5a5c64", false); });
    b.taper(g, 0.32, 0.08, 0.3, 0.1, 0.16, 0.08, "#7fb6d8", 14); b.cylinder(g, 0.32, 0.12, 0.3, 0.13, 0.01, "#fffdf6"); b.soft(g, -0.28, 0.07, 0.28, 0.34, 0.1, 0.28, "#c98f8f", 0.05);
  } },
  laboratorio: { label: "La jaula abierta", w: 1.1, d: 1.1, h: 1.9, lines: ["La dejaron abierta el día que cerraron ese experimento. Salieron todos.", "Le siguen poniendo semillas. A veces vuelve uno, a saludar."], draw: (b, g) => {
    b.cylinder(g, 0, 0.42, 0, 0.09, 0.8, "#b7bfc6"); b.cylinder(g, 0, 0.05, 0, 0.36, 0.08, "#9aa4ab"); b.cylinder(g, 0, 0.84, 0, 0.44, 0.08, "#d9dfe4");
    for (let i = 0; i < 12; i++) { if (i === 1 || i === 2) continue; const a = i * PI / 6 + 0.1; b.tube(g, [[Math.cos(a) * 0.4, 0.86, Math.sin(a) * 0.4], [Math.cos(a) * 0.4, 1.4, Math.sin(a) * 0.4], [Math.cos(a) * 0.22, 1.7, Math.sin(a) * 0.22], [0, 1.8, 0]], 0.014, "#c9b26a"); }
    b.hoop(g, 0, 1.4, 0, 0.4, 0.014, "#c9b26a").rotation.x = PI / 2; b.hoop(g, 0, 1.88, 0, 0.07, 0.016, "#c9b26a");
    b.cylinder(g, 0, 1.2, 0, 0.02, 0.62, "#a8744a").rotation.z = PI / 2; for (let i = 0; i < 7; i++) b.sphere(g, Math.cos(i * 2.4) * 0.16, 0.9, 0.12 + Math.sin(i * 2.4) * 0.12, 0.025, "#e0b45a"); const pen = b.sphere(g, -0.14, 0.9, -0.1, 0.1, "#8fc0e0", 0.2); pen.scale.z = 0.3; pen.rotation.y = 0.6;
  } },
  represa: { label: "Buzón del pueblo hundido", w: 1.2, d: 0.8, h: 1.7, lines: ["La casa de este buzón está bajo el lago. Las cartas siguen llegando.", "La cartera las lee en voz alta, mirando el agua. Por si acaso."], draw: (b, g) => {
    b.box(g, 0, 0.55, 0, 0.12, 1.1, 0.12, "#8f6a48"); b.soft(g, 0, 1.18, 0, 0.42, 0.3, 0.62, "#5f8fa8", 0.1); b.box(g, 0.23, 1.32, -0.1, 0.03, 0.3, 0.05, "#d9574a"); b.box(g, 0.23, 1.44, -0.02, 0.03, 0.1, 0.16, "#d9574a");
    [[0, 1.16, 0.4, 0.1], [0.05, 1.24, 0.38, -0.14], [-0.05, 1.09, 0.42, 0.04]].forEach(([x, y, z, r], i) => { b.box(g, x, y, z, 0.28, 0.025, 0.24, ["#fffaf0", "#f3e2c0", "#e8eef2"][i]).rotation.y = r; });
    // Lo que quedó sin cupo, atado con cinta al pie; y tres peldaños que bajan a ninguna parte.
    for (let i = 0; i < 4; i++) b.box(g, -0.34, 0.06 + i * 0.05, 0.08, 0.32, 0.04, 0.24, i % 2 ? "#f3e2c0" : "#fffaf0").rotation.y = i * 0.12; b.box(g, -0.34, 0.15, 0.08, 0.05, 0.22, 0.27, "#d9574a", false); for (let i = 0; i < 2; i++) b.soft(g, 0.4, 0.05 + i * 0.07, 0.1 - i * 0.12, 0.34, 0.08, 0.3, "#a3a79c", 0.02);
  } },
  playa: { label: "Cangrejo con casa ajena", w: 1.2, d: 0.9, h: 0.8, lines: ["No encontró concha. Encontró una tapa.", "Alguien le dejó tres conchas en fila, de distinta talla. Todavía lo está pensando."], draw: (b, g) => {
    b.sphere(g, -0.2, 0.02, 0, 0.55, "#ecd7a4", 0.16); b.sphere(g, -0.22, 0.24, 0.02, 0.17, "#ef8a5a", 0.7); b.taper(g, -0.32, 0.42, -0.04, 0.24, 0.2, 0.26, "#4fa3d8", 16).rotation.z = 0.35; for (let i = 0; i < 8; i++) b.box(g, -0.32 + Math.cos(i * PI / 4) * 0.23, 0.4, -0.04 + Math.sin(i * PI / 4) * 0.23, 0.03, 0.2, 0.03, "#3f8fc2", false);
    for (const s of [-1, 1]) { b.cylinder(g, -0.1, 0.38, 0.02 + s * 0.06, 0.012, 0.14, "#ef8a5a"); b.sphere(g, -0.1, 0.46, 0.02 + s * 0.06, 0.035, "#24191a"); b.sphere(g, 0, 0.17, s * 0.2, 0.08, "#ef8a5a", 0.8); for (let i = 0; i < 3; i++) b.tube(g, [[-0.3 + i * 0.1, 0.2, s * 0.12], [-0.32 + i * 0.1, 0.24, s * 0.28], [-0.34 + i * 0.1, 0.08, s * 0.36]], 0.018, "#d9744a"); }
    [0.1, 0.14, 0.18].forEach((r, i) => { const x = 0.24 + i * 0.24; b.sphere(g, x, r * 0.75 + 0.03, 0.2, r, ["#f4d9c4", "#e8c6d2", "#d9b48f"][i], 0.8); b.taper(g, x + r * 0.7, r * 0.8 + 0.03, 0.2, r * 0.6, 0.01, r * 1.2, ["#e8bfa4", "#d3a4b6", "#bd9468"][i], 10).rotation.z = -PI / 2; });
  } },
  centro: { label: "Casa de cartón con visitas", w: 1.7, d: 1.2, h: 1.1, lines: ["«Aquí duerme el Rucio. No botar.» La letra es de niño.", "La frazada está doblada. El plato, lleno. En esta cuadra se turnan."], draw: (b, g) => {
    const c = "#c99a62"; b.box(g, -0.3, 0.05, 0, 0.96, 0.06, 0.84, "#b5854f"); b.box(g, -0.3, 0.4, -0.41, 0.96, 0.72, 0.04, c); for (const x of [-0.78, 0.18]) b.box(g, x, 0.4, 0, 0.04, 0.72, 0.84, "#bd8c55"); b.box(g, -0.3, 0.78, 0, 1.06, 0.04, 0.94, "#d8ab72"); b.box(g, -0.62, 0.4, 0.42, 0.28, 0.72, 0.04, c); b.box(g, -0.3, 0.68, 0.42, 0.96, 0.18, 0.04, c); const flap = b.box(g, -0.3, 0.92, 0.46, 0.7, 0.24, 0.03, "#fff6e4"); flap.rotation.x = -0.12; for (const y of [0.88, 0.95]) b.box(g, -0.32, y, 0.485, 0.44, 0.025, 0.01, "#5a5c64", false);
    b.soft(g, -0.2, 0.14, 0.1, 0.62, 0.12, 0.56, "#7f9fc4", 0.05); b.soft(g, -0.2, 0.21, 0.24, 0.6, 0.06, 0.18, "#e8c27a", 0.02);
    for (const [x, color, food] of [[0.44, "#d9574a", "#8a5a38"], [0.72, "#5fa3cf", "#bfe3ee"]] as const) { b.taper(g, x, 0.09, 0.34, 0.14, 0.11, 0.1, color, 14); b.cylinder(g, x, 0.14, 0.34, 0.1, 0.02, food); } b.sphere(g, 0.58, 0.12, -0.02, 0.1, "#c9e07a"); b.box(g, 0.6, 0.06, -0.26, 0.3, 0.04, 0.05, "#fffaf0").rotation.y = 0.5;
  } },
  basural: { label: "Fotos tendidas", w: 2.2, d: 0.9, h: 1.7, lines: ["Llegaron mojadas, en una caja. Un cumpleaños, una playa, un perro. Nadie sabe de quién.", "Detrás de una dice «para que no se te olvide». La letra se corrió un poco."], draw: (b, g) => {
    for (const s of [-1, 1]) { b.cylinder(g, s * 0.98, 0.8, 0, 0.045, 1.6, "#8f6a48"); b.sphere(g, s * 0.98, 1.6, 0, 0.06, "#a8794f"); b.sphere(g, s * 0.98, 0.06, 0, 0.15, "#8c8a80", 0.5); }
    b.tube(g, [[-0.98, 1.5, 0], [0, 1.38, 0], [0.98, 1.5, 0]], 0.012, "#efe4cc");
    // Cada una con su paisaje; la última quedó en blanco y se cuelga igual.
    [["#8fc0e0", "#e8c27a"], ["#f3c6a0", "#8a5a48"], ["#a9c98a", "#c98f5a"], ["#e6e1d6", ""]].forEach(([sky, land], i) => {
      const x = -0.69 + i * 0.46, y = 1.2 - (i === 1 || i === 2 ? 0.06 : 0), at = new THREE.Group(); at.position.set(x, y, 0); at.rotation.z = [0.05, -0.04, 0.06, -0.05][i]; g.add(at);
      b.box(at, 0, 0, 0, 0.32, 0.36, 0.015, "#fffaf0"); b.box(at, 0, 0.03, 0.01, 0.26, 0.24, 0.01, sky, false); if (land) { b.box(at, 0, -0.05, 0.017, 0.26, 0.08, 0.008, land, false); b.sphere(at, 0.05, 0.02, 0.02, 0.045, ["#fff3ea", "#d9574a", "#6a4a34"][i], 1).scale.z = 0.02; }
      b.box(at, 0, 0.19, 0.01, 0.035, 0.09, 0.04, "#d8a25c", false);
    });
    b.soft(g, -0.3, 0.17, 0.2, 0.6, 0.3, 0.42, "#b5854f", 0.03); b.box(g, -0.3, 0.33, 0.2, 0.5, 0.02, 0.34, "#7a5636", false); for (let i = 0; i < 3; i++) b.box(g, -0.4 + i * 0.1, 0.38, 0.2, 0.02, 0.16, 0.26, i % 2 ? "#f3e2c0" : "#fffaf0", false).rotation.z = -0.12 + i * 0.12;
    b.soft(g, 0.42, 0.07, 0.22, 0.44, 0.08, 0.34, "#8f4f4a", 0.02); b.box(g, 0.42, 0.12, 0.22, 0.38, 0.02, 0.28, "#fffaf0", false);
  } },
  reserva: { label: "La última huella", w: 1.7, d: 1.1, h: 0.4, lines: ["Un huemul pasó por aquí el invierno que llovió barro. El barro se secó. Él no ha vuelto.", "Alguien le quita las hojas cada mañana, para que se pueda leer."], draw: (b, g) => {
    // Solo barro, piedras del río y dos brotes: aquí no se construye nada.
    b.sphere(g, 0, 0, 0, 0.78, "#8a6a4a", 0.1).scale.z = 1; b.sphere(g, 0, 0.02, 0, 0.66, "#9c7a56", 0.1).scale.z = 0.86;
    [[-0.42, 0.12], [-0.12, -0.1], [0.18, 0.12], [0.46, -0.08]].forEach(([x, z]) => { for (const s of [-1, 1]) { const toe = b.sphere(g, x, 0.085, z + s * 0.045, 0.085, "#4f3a28", 0.12); toe.scale.z = 0.07; toe.rotation.y = s * 0.18; } });
    for (let i = 0; i < 11; i++) { const a = i * 0.571 + 0.2; b.sphere(g, Math.cos(a) * 0.82, 0.05, Math.sin(a) * 0.62, 0.07 + (i % 3) * 0.015, ["#a3a79c", "#8f948c", "#b8b6a8"][i % 3], 0.7); }
    for (const [x, z] of [[-0.68, -0.3], [0.7, 0.26]]) { b.cylinder(g, x, 0.17, z, 0.012, 0.24, "#6f8f45"); for (const s of [-1, 1]) b.sphere(g, x + s * 0.05, 0.28, z, 0.055, "#8fb45a", 0.5); }
  } },
};

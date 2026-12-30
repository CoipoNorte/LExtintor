import type { VibePiece } from "./vibe";

/** Teléfono público de monedas, como los que quedaban en 2005: poste, concha de acrílico y auricular con cable de acero. */
const [SHELL, STEEL, INK, CREAM] = ["#2f6fb5", "#aeb8be", "#2b2d33", "#fff6e4"];
export const PHONE: Omit<VibePiece, "zone"> = {
  label: "Teléfono de monedas", w: 0.9, d: 0.8, h: 2.3, call: true, ask: "Llamar por teléfono", lines: ["Todavía da tono.", "Traga la moneda, lo piensa y a veces la devuelve."],
  draw: (b, g) => {
    b.soft(g, 0, 0.05, -0.12, 0.62, 0.1, 0.5, "#8d9499", 0.03); b.soft(g, 0, 0.62, -0.2, 0.2, 1.1, 0.16, STEEL, 0.04);
    // La concha: respaldo, dos alas redondeadas y un techito que apenas tapa la lluvia.
    b.soft(g, 0, 1.52, -0.3, 0.84, 1.02, 0.08, SHELL, 0.05);
    for (const s of [-1, 1]) { b.soft(g, s * 0.41, 1.56, -0.08, 0.06, 0.94, 0.46, SHELL, 0.05); b.soft(g, s * 0.41, 1.5, 0.17, 0.05, 0.6, 0.1, "#5f9bd8", 0.03); }
    b.soft(g, 0, 2.05, -0.06, 0.9, 0.1, 0.56, SHELL, 0.05); b.soft(g, 0, 2.2, -0.14, 0.7, 0.22, 0.1, CREAM, 0.03);
    // En el letrero, un auricular dibujado: se entiende de lejos y en cualquier idioma.
    b.soft(g, 0, 2.23, -0.08, 0.3, 0.05, 0.03, SHELL, 0.02); for (const s of [-1, 1]) b.soft(g, s * 0.13, 2.19, -0.08, 0.08, 0.08, 0.03, SHELL, 0.02);
    // El aparato: pantallita, teclas, ranura de monedas y cajón de vuelto.
    b.soft(g, 0.06, 1.5, -0.2, 0.5, 0.72, 0.16, STEEL, 0.04); b.box(g, 0.08, 1.76, -0.11, 0.3, 0.09, 0.02, INK); b.box(g, 0.05, 1.76, -0.098, 0.2, 0.04, 0.01, "#a9d68a", false);
    for (let i = 0; i < 12; i++) b.soft(g, 0.02 + (i % 3) * 0.075, 1.63 - Math.floor(i / 3) * 0.07, -0.105, 0.055, 0.05, 0.03, i === 11 ? "#e2574a" : CREAM, 0.01);
    b.soft(g, 0.25, 1.6, -0.105, 0.05, 0.13, 0.03, "#d8b04a", 0.01); b.box(g, 0.25, 1.6, -0.088, 0.012, 0.08, 0.01, INK, false); b.soft(g, 0.1, 1.24, -0.105, 0.24, 0.12, 0.05, "#8d9499", 0.02); b.box(g, 0.1, 1.24, -0.078, 0.16, 0.06, 0.01, INK, false);
    // Auricular colgado y su cable, siempre más corto de lo que uno quisiera.
    b.soft(g, -0.27, 1.56, -0.12, 0.09, 0.4, 0.09, INK, 0.04); for (const y of [1.39, 1.73]) b.soft(g, -0.27, y, -0.07, 0.12, 0.1, 0.12, INK, 0.04);
    b.tube(g, [[-0.27, 1.34, -0.1], [-0.24, 1.06, 0], [-0.08, 1.02, 0.02], [0.02, 1.16, -0.1]], 0.018, STEEL);
    // Papelitos con números que ya nadie arranca.
    b.box(g, -0.33, 1.95, -0.25, 0.12, 0.08, 0.01, "#ffe08a", false).rotation.z = 0.12; b.box(g, 0.34, 1.2, -0.25, 0.1, 0.14, 0.01, CREAM, false).rotation.z = -0.1;
  },
};

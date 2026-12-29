import type { DayCard } from "../arcade/kitchenDay";
import { shareCanvas } from "./photo";

/** La tarjeta del reto del día: un ticket de cocina con lo conseguido, listo para enviar. */
export function drawDayCard({ kitchen, date, score, served, lost, stars, cooks }: DayCard): HTMLCanvasElement {
  const canvas = document.createElement("canvas"), W = canvas.width = 1080, H = canvas.height = 1350, g = canvas.getContext("2d")!;
  const say = (text: string, y: number, size: number, color: string, weight = 800) => { g.fillStyle = color; g.font = `${weight} ${size}px 'Baloo 2', 'Trebuchet MS', sans-serif`; g.fillText(text, W / 2, y, 780); };
  g.fillStyle = "#e8742f"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#f08a45"; for (let i = 0; i < 9; i++) for (let k = 0; k < 11; k++) if ((i + k) % 2) g.fillRect(i * 120, k * 123, 120, 123);
  // El ticket, con el borde de abajo en picos.
  g.fillStyle = "#fff9ec"; g.beginPath(); g.moveTo(110, 130); g.lineTo(970, 130); g.lineTo(970, 1190);
  for (let i = 0; i < 20; i++) g.lineTo(970 - (i + 0.5) * 43, i % 2 ? 1190 : 1222);
  g.lineTo(110, 1190); g.closePath(); g.fill();
  g.textAlign = "center";
  say("¡COMEDOR LLENO!", 236, 74, "#c9481f"); say("Reto del día", 298, 44, "#8a6f58", 700); say(date, 350, 34, "#8a6f58", 600);
  g.strokeStyle = "#d8c6a4"; g.lineWidth = 4; g.setLineDash([16, 14]); for (const y of [396, 900]) { g.beginPath(); g.moveTo(170, y); g.lineTo(910, y); g.stroke(); } g.setLineDash([]);
  say(kitchen, 484, 60, "#3a2c21");
  for (let i = 0; i < 3; i++) {
    const x = W / 2 + (i - 1) * 170, y = 600; g.beginPath();
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 32 : 70; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    g.closePath(); g.fillStyle = i < stars ? "#f7b733" : "#eadcc0"; g.fill();
  }
  say(String(score), 830, 168, "#c9481f"); say("puntos", 876, 38, "#8a6f58", 700);
  say(`${served} ${served === 1 ? "plato servido" : "platos servidos"}`, 976, 46, "#3a2c21", 700);
  say(lost ? `${lost} ${lost === 1 ? "mesa se fue" : "mesas se fueron"} sin comer` : "Nadie se fue sin comer", 1036, 40, "#6b5644", 600);
  say(cooks === 2 ? "En equipo de dos" : "En solitario", 1092, 40, "#6b5644", 600);
  say("PATITAS AL RESCATE", 1160, 34, "#c9481f"); say("¿Y tú, cuántos platos sacas hoy?", 1290, 46, "#fff9ec");
  return canvas;
}
export const shareDayCard = (card: DayCard) => shareCanvas(drawDayCard(card), "patitas-reto-del-dia.png", `Reto del día, ${card.kitchen}: ${card.score} puntos.`, "Tarjeta");

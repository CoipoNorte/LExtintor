import { expect, it } from "vitest";
import { DOTS, pageDots } from "../src/components/hud/pageDots";

it("nunca más de cinco puntos, y uno solo marca la página al final", () => {
  for (let pages = 2; pages <= 14; pages++) for (let page = 1; page <= pages; page++) {
    const { wave, dots } = pageDots(page, pages), left = pages - page + 1;
    expect(dots).toHaveLength(Math.min(DOTS, pages));
    expect(wave).toBe(left > DOTS);
    if (wave) { expect(dots.every((d) => d === "wave")).toBe(true); continue; }
    expect(dots.filter((d) => d !== "gone")).toHaveLength(left);
    expect(dots.indexOf("now")).toBe(dots.length - left);
    expect(dots.slice(0, dots.length - left).every((d) => d === "gone")).toBe(true);
  }
});

import { button, expect, openMenu, test } from "./helpers";

test.use({ serviceWorkers: "allow" });

test("la app es instalable y abre sin conexión", { tag: "@clave" }, async ({ page, context }) => {
  await openMenu(page);
  const files = await page.evaluate(async () => {
    const href = (document.querySelector("link[rel='manifest']") as HTMLLinkElement).href;
    const manifest = await (await fetch(href)).json();
    const status: Record<string, boolean> = {};
    for (const { src } of [...manifest.icons, ...manifest.screenshots]) status[src] = (await fetch(new URL(src, href))).ok;
    return { display: manifest.display, status };
  });
  expect(files.display).toBe("standalone");
  expect(Object.keys(files.status).length).toBeGreaterThanOrEqual(5);
  expect(Object.entries(files.status).filter(([, ok]) => !ok)).toEqual([]);

  await expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.active && !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(button(page, "Iniciar turno")).toBeEnabled();
});

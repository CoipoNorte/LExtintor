import { button, enterMode, expect, openMenu, test } from "./helpers";

test("la Polaroid sale de la mochila, guarda la foto en el álbum y se descarga", async ({ page }) => {
  await openMenu(page);
  await button(page, /^Iniciar turno/).click();
  await enterMode(page, /^Forestal/);
  await button(page, "Abrir mochila").click();
  await button(page, "Cámara Polaroid").click();
  await expect(page.getByRole("group", { name: "Joystick para caminar" })).toBeVisible();
  await button(page, "¡Atención!").click();
  await expect(button(page, "¡Atención!")).toBeDisabled();
  await expect(button(page, "¡Atención!")).toBeEnabled({ timeout: 15_000 });
  await button(page, "Salir yo").click();
  await button(page, "Sacar la foto").click();
  const note = page.getByRole("textbox", { name: "Escribir en la foto" });
  await expect(note).toHaveValue(/Momo/);
  await note.fill("Primer día");
  const file = page.waitForEvent("download");
  await button(page, "Guardar en el celular").click();
  expect((await file).suggestedFilename()).toMatch(/^patitas-.*\.jpg$/);
  await button(page, "Ver el álbum").click();
  const album = page.getByRole("dialog", { name: "Álbum de fotos" });
  await album.getByRole("button", { name: "Ver la foto: Primer día" }).click();
  await button(page, "Quitar la foto").click();
  await button(page, "Sí, tirarla").click();
  await expect(album.getByText("Todavía no hay fotos tuyas", { exact: false })).toBeVisible();
  await button(page, "Cerrar el álbum").click();
  await expect(button(page, "Abrir mochila")).toBeVisible();
});

import { expect, test } from "@playwright/test";
import { entrarPersonal, unico } from "./ayuda";

test.describe("panel y secciones", () => {
  test("el panel muestra los accesos del rol", async ({ page }) => {
    await entrarPersonal(page);
    await expect(page.getByRole("link", { name: "Secciones", exact: true })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Servicio social", exact: true }),
    ).toBeVisible();
  });

  test("crear una sección desde el diálogo", async ({ page }) => {
    await entrarPersonal(page);
    await page.goto("/secciones");
    await page.getByRole("button", { name: "Nueva sección" }).click();

    const dialogo = page.getByRole("dialog");
    await expect(dialogo).toBeVisible();

    // una letra libre: las secciones de corridas anteriores no se borran solas
    const texto = await page.locator("table").innerText();
    const usadas = new Set([...texto.matchAll(/9° ([A-Z])/g)].map((m) => m[1]));
    const letra =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
        .split("")
        .find((l) => !usadas.has(l)) ?? "A";

    await dialogo.locator("#grado").fill("9");
    await dialogo.locator("#letra").fill(letra);
    await dialogo.locator("#nombre").fill(unico("Prueba"));
    await dialogo.getByRole("button", { name: "Crear sección" }).click();

    await expect(page).toHaveURL(/\/secciones\/[0-9a-f-]{36}/);
    await expect(
      page.getByRole("heading", { name: new RegExp(`9° ${letra}`) }),
    ).toBeVisible();
  });

  test("el horario muestra la ventana de cada bloque", async ({ page }) => {
    await entrarPersonal(page);
    await page.goto("/secciones");
    await page.getByRole("link", { name: "Editar horario" }).first().click();

    await expect(page.getByText(/Abre\s/).first()).toBeVisible();
    await expect(page.getByText(/Cierra\s/).first()).toBeVisible();
  });
});

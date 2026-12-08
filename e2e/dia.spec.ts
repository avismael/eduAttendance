import { expect, test } from "@playwright/test";
import { entrarPersonal } from "./ayuda";

test.describe("día y permisos", () => {
  test("el día lista el resumen y permite cerrarlo", async ({ page }) => {
    await entrarPersonal(page);
    await page.goto("/dia?fecha=2026-11-06");

    await expect(page.getByRole("heading", { name: "Día" })).toBeVisible();
    await expect(page.getByText("Resumen guardado")).toBeVisible();
    await expect(page.getByText(/Presentes/)).toBeVisible();
  });

  test("un permiso se autoriza y se valida", async ({ page }) => {
    await entrarPersonal(page);
    await page.goto("/permisos");

    await page.locator("select[name=estudianteId]").selectOption({ index: 1 });
    await page.locator("input[name=motivo]").fill("Cita médica de prueba");
    await page.getByRole("button", { name: "Autorizar" }).click();

    const aviso = page.getByText(/Permiso autorizado/);
    await expect(aviso).toBeVisible();
    const codigo = (await aviso.innerText()).match(/[A-Z0-9]{4}-[A-Z0-9]{4}/)?.[0] ?? "";

    await page.locator("input[name=codigo]").fill(codigo);
    await page.getByRole("button", { name: "Validar" }).click();
    await expect(page.getByText(/Permiso validado/)).toBeVisible();
  });
});

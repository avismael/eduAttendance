import { expect, test } from "@playwright/test";
import { entrarPersonal, unico } from "./ayuda";

test.describe("servicio social", () => {
  test("crear un proyecto y cerrarlo acredita las horas", async ({ page }) => {
    await entrarPersonal(page);
    await page.goto("/servicio");

    await page.locator("#nombre").fill(unico("Proyecto"));
    await page.locator("#horas").fill("20");
    await page.locator("#desde").fill("2026-11-01");
    await page.locator("#hasta").fill("2026-11-30");
    await page.locator("#horaDesde").fill("08:00");
    await page.locator("#horaHasta").fill("12:00");
    await page.getByRole("button", { name: "Crear proyecto" }).click();
    await expect(page).toHaveURL(/\/servicio\/[0-9a-f-]{36}/);

    await page.locator("select[name=seccionId]").selectOption({ index: 1 });
    await page.getByRole("button", { name: "Agregar", exact: true }).click();
    await expect(page.getByRole("link", { name: /Méndez, Karla/ })).toBeVisible();

    await page.locator("select[name=estudianteId]").selectOption({ label: "Méndez, Karla" });
    await page.locator("input[name=fecha]").fill("2026-11-06");
    await page.locator("input[name=desde]").fill("08:00");
    await page.locator("input[name=hasta]").fill("12:00");
    await page.getByRole("button", { name: "Registrar", exact: true }).click();
    await expect(page.getByText("Sesión registrada")).toBeVisible();

    await page.getByRole("button", { name: "Cerrar y acreditar" }).click();
    await expect(page.getByText("Periodo cerrado")).toBeVisible();
    await expect(page.getByText("4.0 h").first()).toBeVisible();
  });

  test("la constancia muestra totales y código", async ({ page }) => {
    await entrarPersonal(page);
    await page.goto("/servicio");
    await page.getByRole("link", { name: "Abrir" }).first().click();
    await page.getByRole("link", { name: /Méndez, Karla/ }).first().click();

    await expect(
      page.getByRole("heading", { name: "Constancia de servicio social", level: 1 }),
    ).toBeVisible();
    await expect(page.getByText(/Total acreditado/)).toBeVisible();
    await expect(page.locator(".doc-codigo b")).toHaveText(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  });
});

import { expect, test } from "@playwright/test";
import { entrarPersonal } from "./ayuda";

test.describe("estudiantes", () => {
  test("buscar y abrir la ficha", async ({ page }) => {
    await entrarPersonal(page);
    await page.goto("/estudiantes");

    await page.getByPlaceholder("Buscar por NIE o apellido").fill("Méndez");
    await page.getByRole("button", { name: "Buscar" }).click();

    await page.getByRole("link", { name: "Méndez, Karla" }).click();
    await expect(page).toHaveURL(/\/estudiantes\/[0-9a-f-]{36}/);
    await expect(page.getByText("NIE 12583047")).toBeVisible();
  });

  test("desde la ficha se llega al carnet con su código", async ({ page }) => {
    await entrarPersonal(page);
    await page.goto("/estudiantes");
    await page.getByRole("link", { name: "Méndez, Karla" }).click();
    await page.getByRole("link", { name: "Ver carnet" }).click();

    await expect(page).toHaveURL(/\/carnet\/[0-9a-f-]{36}/);
    await expect(page.locator(".carnet")).toBeVisible();
    await expect(page.getByRole("button", { name: "Imprimir" })).toBeVisible();
  });

  test("el reporte individual muestra justificaciones", async ({ page }) => {
    await entrarPersonal(page);
    await page.goto("/estudiantes");
    await page.getByRole("link", { name: "Méndez, Karla" }).click();
    await page.getByRole("link", { name: "Reporte de asistencia" }).click();

    await expect(
      page.getByRole("heading", { name: "Asistencia individual", level: 1 }),
    ).toBeVisible();
    await expect(page.getByText("Justificaciones")).toBeVisible();
  });
});

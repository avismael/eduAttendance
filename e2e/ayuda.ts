import { expect, type Page } from "@playwright/test";

export const PERSONAL = {
  correo: "ana.vega@clases.edu.sv",
  secreto: "Directora2026",
};

export const ESTUDIANTE = {
  nie: "12583047",
  pin: "246810",
};

/** Entra como personal y espera el panel. */
export async function entrarPersonal(page: Page) {
  await page.goto("/entrar");
  await page.getByRole("button", { name: "Personal" }).click();
  await page.locator("#identificador").fill(PERSONAL.correo);
  await page.locator("#secreto").fill(PERSONAL.secreto);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL("/");
  await expect(page.getByRole("heading", { name: /^Hola,/ })).toBeVisible();
}

/** Entra como estudiante y espera Hoy. */
export async function entrarEstudiante(page: Page) {
  await page.goto("/entrar");
  await page.locator("#identificador").fill(ESTUDIANTE.nie);
  await page.locator("#secreto").fill(ESTUDIANTE.pin);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL("**/hoy");
}

/** Nombre único para no chocar con datos de otras corridas. */
export function unico(prefijo: string) {
  return `${prefijo} ${Date.now().toString().slice(-6)}`;
}

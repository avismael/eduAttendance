import { expect, test } from "@playwright/test";
import { ESTUDIANTE, entrarEstudiante, entrarPersonal } from "./ayuda";

test.describe("acceso", () => {
  test("el estudiante entra con NIE y PIN", async ({ page }) => {
    await entrarEstudiante(page);
    await expect(page.getByText(/Asistencia ·/)).toBeVisible();
    await expect(page.locator(".est-hoja svg").first()).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Navegación del estudiante" }),
    ).toBeVisible();
  });

  test("un PIN equivocado no deja entrar", async ({ page }) => {
    await page.goto("/entrar");
    await page.locator("#identificador").fill(ESTUDIANTE.nie);
    await page.locator("#secreto").fill("000000");
    await page.getByRole("button", { name: "Entrar" }).click();

    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/entrar/);
  });

  test("el personal entra y llega al panel", async ({ page }) => {
    await entrarPersonal(page);
    await expect(page.getByText("Marcas de hoy")).toBeVisible();
    await expect(page.getByText("Base conectada")).toBeVisible();
  });

  test("el estudiante no ve el panel del personal", async ({ page }) => {
    await entrarEstudiante(page);
    await page.goto("/secciones");
    await expect(page).not.toHaveURL(/\/secciones/);
  });
});

test.describe("cierre de sesión en móvil", () => {
  test.use({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
    javaScriptEnabled: false,
  });

  test("cierra la sesión aunque no cargue JavaScript", async ({ page }) => {
    const acceso = await page.request.post("/api/auth/login", {
      data: { tipo: "estudiante", identificador: ESTUDIANTE.nie, secreto: ESTUDIANTE.pin },
    });
    await expect(acceso).toBeOK();

    await page.goto("/hoy");
    await expect(page).toHaveURL(/\/hoy$/);
    await expect(page.getByRole("button", { name: "Cerrar sesión" })).toHaveCount(0);

    await page.goto("/perfil");
    await page.getByRole("button", { name: "Cerrar sesión" }).tap();
    await expect(page).toHaveURL(/\/entrar$/);

    await page.goto("/hoy");
    await expect(page).toHaveURL(/\/entrar$/);
  });
});

test.describe("acceso en pantallas angostas", () => {
  for (const ancho of [320, 360, 390]) {
    test(`nada se sale del viewport a ${ancho} px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 780 });
      await page.goto("/entrar");

      // La página recorta con overflow: hidden, así que un desborde no se ve
      // como scroll: se ve como texto cortado. Se miden las cajas reales.
      const desbordes = await page.evaluate(() => {
        const limite = document.documentElement.clientWidth;
        return [...document.querySelectorAll("main, main *")]
          .map((el) => ({ el, caja: el.getBoundingClientRect() }))
          .filter(({ caja }) => caja.right > limite + 0.5 || caja.left < -0.5)
          .map(({ el }) => `${el.tagName.toLowerCase()} · ${String(el.className).slice(0, 40)}`);
      });

      expect(desbordes).toEqual([]);
    });
  }

  test("la vista del estudiante no scrollea de costado a 320 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 780 });
    await entrarEstudiante(page);

    const exceso = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(exceso).toBeLessThanOrEqual(0);
  });

  test("el panel del personal no scrollea de costado a 320 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 780 });
    await entrarPersonal(page);

    const exceso = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(exceso).toBeLessThanOrEqual(0);
  });
});

test("el porcentaje de asistencia del perfil cierra con los días que muestra", async ({ page }) => {
  await entrarEstudiante(page);
  await page.goto("/perfil");

  // La tarjeta muestra "N de M" y "X% de asistencia": X debe ser N/M.
  const { presentes, totales, porcentaje } = await page.evaluate(() => {
    const textos = [...document.querySelectorAll("p")].map((p) => (p.textContent ?? "").trim());
    const dias = textos.find((t) => /^\d+ de \d+$/.test(t));
    const porc = textos.find((t) => /^\d+% de asistencia$/.test(t));
    if (!dias || !porc) throw new Error(`No encontré la tarjeta de asistencia: ${textos.slice(0, 12).join(" | ")}`);
    const [, n, m] = dias.match(/^(\d+) de (\d+)$/)!;
    return {
      presentes: Number(n),
      totales: Number(m),
      porcentaje: Number(porc.match(/^(\d+)/)![1]),
    };
  });

  expect(totales).toBeGreaterThan(0);
  expect(porcentaje).toBe(Math.round((presentes / totales) * 100));
});

test("el estudiante ve su carnet ampliado y con su código", async ({ page }) => {
  await entrarEstudiante(page);
  await page.getByRole("link", { name: "Carnet" }).click();

  await expect(page).toHaveURL(/\/carnet\/[0-9a-f-]{36}/);
  const caraActiva = page.locator('.carnet-ampliado > [aria-hidden="false"]');
  await expect(caraActiva.locator(".carnet")).toBeVisible();
  await expect(caraActiva.getByText(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Descargar PDF" })).toHaveAttribute(
    "href", /\/api\/carnet\/[^/]+\/exportar\?formato=pdf$/,
  );
  await expect(page.getByLabel("Resolución PNG")).toHaveCount(0);
  const png = await page.request.get(`/api${new URL(page.url()).pathname}/exportar?formato=png`);
  expect(png.status()).toBe(403);

  const ampliar = page.getByRole("button", { name: "Ampliar carnet" });
  await ampliar.click();
  const visor = page.getByRole("dialog", { name: "Carnet en pantalla completa" });
  await expect(visor).toBeVisible();
  await expect(visor.getByRole("button", { name: "Cerrar" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(visor).toBeHidden();
  await expect(ampliar).toBeFocused();
});

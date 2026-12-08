import { existsSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { cookies } from "next/headers";
import { origenCarnet, puedeExportarPng, ROLES_CARNET } from "@/lib/impresion-carnet";
import { ALTO, ANCHO } from "@/lib/plantilla";
import { COOKIE, usuarioActual } from "@/lib/sesion";

export const runtime = "nodejs";

let exportaciones = 0;

const mm = 25.4;

export async function GET(
  peticion: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const usuario = await usuarioActual();
  if (!usuario) return new Response("Inicia sesión para descargar el carnet.", { status: 401 });
  const { id } = await params;
  if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id)) {
    return new Response("Carnet no encontrado.", { status: 404 });
  }
  if (usuario.estudiante_id !== id && !ROLES_CARNET.includes(usuario.rol)) {
    return new Response("No tienes acceso a este carnet.", { status: 403 });
  }

  const consulta = new URL(peticion.url).searchParams;
  const formato = consulta.get("formato") ?? "pdf";
  const cara = consulta.get("cara") ?? "frente";
  const ppp = consulta.get("ppp") ?? "300";
  if (!["pdf", "png"].includes(formato) || !["frente", "reverso"].includes(cara) || !["300", "600"].includes(ppp)) {
    return new Response("Formato, cara o resolución no admitidos.", { status: 400 });
  }
  if (formato === "png" && !puedeExportarPng(usuario.rol)) {
    return new Response("Solo Dirección puede descargar el carnet en PNG.", { status: 403 });
  }

  if (exportaciones >= 2) {
    return new Response("Hay otras descargas en proceso. Inténtalo en unos segundos.", {
      status: 503,
      headers: { "Retry-After": "3" },
    });
  }
  exportaciones++;

  try {
    const token = (await cookies()).get(COOKIE);
    if (!token) return new Response(null, { status: 401 });
    const servidor = `http://127.0.0.1:${process.env.PORT ?? 3000}`;
    const ruta = `/carnet/${id}`;
    const vista = new URL(ruta, servidor);
    vista.searchParams.set("salida", "impresion");
    vista.searchParams.set("origen", origenCarnet(peticion.headers));
    const ejecutable = process.env.CHROMIUM_PATH
      ?? (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);
    const navegador = await chromium.launch({ executablePath: ejecutable, timeout: 12_000 });

    try {
      const densidad = Number(ppp);
      const pagina = await navegador.newPage({
        viewport: { width: 320, height: 480 },
        deviceScaleFactor: formato === "png" ? densidad / 96 : 1,
        javaScriptEnabled: false,
        serviceWorkers: "block",
      });
      pagina.setDefaultTimeout(8_000);
      await pagina.context().addCookies([{ name: COOKIE, value: token.value, url: servidor }]);
      await pagina.route("**/*", (route) => {
        const url = new URL(route.request().url());
        const permitido = url.origin === servidor && (
          url.href === vista.href
          || url.pathname.startsWith("/_next/static/")
          || url.pathname.startsWith("/api/plantilla/")
          || url.pathname === `/api/fotos/${id}`
        );
        return permitido ? route.continue() : route.abort();
      });

      const respuesta = await pagina.goto(vista.href, { waitUntil: "load" });
      if (respuesta?.status() === 404) return new Response("Carnet no disponible.", { status: 404 });
      const caras = pagina.locator("[data-cara-impresion]");
      const cantidad = await caras.count();
      if (!cantidad) return new Response("No se pudo abrir el carnet para imprimir.", { status: 404 });
      if (formato === "png" && cara === "reverso" && cantidad === 1) {
        return new Response("Este carnet todavía no tiene reverso.", { status: 404 });
      }

      // A screenshot or PDF must wait for local photos, backgrounds and installed fonts.
      await pagina.waitForFunction(() =>
        document.fonts.status === "loaded" && [...document.images].every((imagen) => imagen.complete));

      let datos: Uint8Array;
      if (formato === "pdf") {
        const original = await PDFDocument.load(await pagina.pdf({ printBackground: true, preferCSSPageSize: true }));
        if (original.getPageCount() !== cantidad) throw new Error("Cantidad de caras incorrecta");
        for (const hoja of original.getPages()) {
          const ancho = ANCHO * 72 / mm;
          const alto = ALTO * 72 / mm;
          hoja.scaleContent(ancho / hoja.getWidth(), alto / hoja.getHeight());
          hoja.setSize(ancho, alto);
          hoja.setTrimBox(0, 0, ancho, alto);
        }
        datos = await original.save();
      } else {
        const imagen = await caras.nth(cara === "reverso" ? 1 : 0).locator(".carnet").screenshot();
        datos = await sharp(imagen)
          .resize(Math.round(ANCHO * densidad / mm), Math.round(ALTO * densidad / mm), { fit: "fill" })
          .withMetadata({ density: densidad })
          .png()
          .toBuffer();
      }

      const codigo = await pagina.locator("[data-impresion-carnet]").getAttribute("data-impresion-carnet");
      const base = codigo && /^[a-z\d-]+$/i.test(codigo) ? `carnet-${codigo}` : "carnet";
      const nombre = formato === "pdf" ? `${base}.pdf` : `${base}-${cara}-${ppp}ppp.png`;
      return new Response(new Uint8Array(datos), {
        headers: {
          "Content-Type": formato === "pdf" ? "application/pdf" : "image/png",
          "Content-Disposition": `attachment; filename="${nombre}"`,
          "Cache-Control": "private, no-store",
        },
      });
    } finally {
      await navegador.close();
    }
  } catch (error) {
    console.error("Falló la exportación del carnet", error);
    return new Response("No se pudo generar la descarga. Inténtalo de nuevo.", { status: 503 });
  } finally {
    exportaciones--;
  }
}

import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { esFuenteArchivo, LIMITE_FUENTE, type FormatoFuente, type FuenteArchivo } from "./fuentes-carnet";

const CARPETA = join(process.cwd(), "uploads", "fuentes");

function formatoFuente(datos: Buffer): FormatoFuente | null {
  if (datos.length < 16 || datos.length > LIMITE_FUENTE) return null;

  const firma = datos.toString("ascii", 0, 4);
  if (firma === "wOF2" || firma === "wOFF") {
    const minimo = firma === "wOF2" ? 48 : 44;
    if (datos.length < minimo || datos.readUInt32BE(8) !== datos.length || !datos.readUInt16BE(12)) return null;
    return firma === "wOF2" ? "woff2" : "woff";
  }

  const tablas = datos.readUInt16BE(4);
  if (!tablas || 12 + 16 * tablas > datos.length) return null;
  if (firma === "OTTO") return "otf";
  if (datos.readUInt32BE(0) === 0x00010000 || firma === "true") return "ttf";
  return null;
}

export async function guardarFuente(nombre: string, datos: Buffer): Promise<FuenteArchivo | null> {
  const formato = formatoFuente(datos);
  if (!formato) return null;

  const etiqueta = nombre.normalize("NFKD").replace(/\p{Mark}/gu, "")
    .replace(/[^a-z0-9-]+/gi, "_").replace(/^_+|_+$/g, "").slice(0, 60) || "Personalizada";
  const hash = createHash("sha256").update(datos).digest("hex").slice(0, 24);
  const archivo: FuenteArchivo = `fuente-${etiqueta}--${hash}.${formato}`;
  await mkdir(CARPETA, { recursive: true });
  const temporal = join(CARPETA, `.${randomUUID()}`);

  try {
    await writeFile(temporal, datos);
    await rename(temporal, join(CARPETA, archivo));
  } finally {
    await unlink(temporal).catch(() => {});
  }
  return archivo;
}

export async function listarFuentes() {
  try {
    return (await readdir(CARPETA)).filter(esFuenteArchivo).sort((a, b) => a.localeCompare(b));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export async function leerFuente(archivo: string) {
  if (!esFuenteArchivo(archivo)) return null;
  try {
    return await readFile(join(CARPETA, archivo));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function descargarFuenteGoogle(familia: string) {
  const url = new URL("https://fonts.googleapis.com/css2");
  url.searchParams.set("family", `${familia}:wght@400`);
  const opciones = { redirect: "error" as const, signal: AbortSignal.timeout(8_000) };
  const respuesta = await fetch(url, {
    ...opciones,
    headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36" },
  });
  if (!respuesta.ok) return null;

  const css = await respuesta.text();
  const latin = css.match(/\/\*\s*latin\s*\*\/\s*@font-face\s*\{([^}]+)\}/)?.[1];
  const enlaces = [...(latin ?? css).matchAll(/url\((https:\/\/fonts\.gstatic\.com\/s\/[A-Za-z0-9_./-]+\.(?:woff2|ttf))\)/g)];
  const enlace = enlaces.at(-1)?.[1];
  if (!enlace) return null;

  const fuente = await fetch(enlace, opciones);
  if (!fuente.ok || !fuente.body) return null;
  const lector = fuente.body.getReader();
  const partes: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) return Buffer.concat(partes, total);
    total += value.byteLength;
    if (total > LIMITE_FUENTE) {
      await lector.cancel();
      return null;
    }
    partes.push(value);
  }
}

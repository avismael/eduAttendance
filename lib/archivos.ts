import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Las fotos viven en <cwd>/uploads: en Docker es /app/uploads, donde se
 * monta el volumen. La ruta es fija a propósito —con la carpeta dentro
 * del proyecto, el empaquetador no arrastra todo el repositorio.
 */
const CARPETA = "uploads";

// Solo se aceptan nombres generados por el sistema: nunca una ruta.
const NOMBRE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/i;

export function nombreFoto(estudianteId: string): string {
  return `${estudianteId}.jpg`;
}

export async function guardarFoto(
  estudianteId: string,
  datos: Buffer,
): Promise<string> {
  const nombre = nombreFoto(estudianteId);
  if (!NOMBRE.test(nombre)) throw new Error("Identificador inválido");

  const carpeta = join(process.cwd(), CARPETA);
  await mkdir(carpeta, { recursive: true });
  await writeFile(join(process.cwd(), CARPETA, nombre), datos);

  return nombre;
}

export async function leerFoto(nombre: string): Promise<Buffer | null> {
  if (!NOMBRE.test(nombre)) return null;

  try {
    return await readFile(join(process.cwd(), CARPETA, nombre));
  } catch {
    return null;
  }
}

// Las imágenes de plantilla se sirven solo al personal; mismo criterio
// de nombre generado que las fotos.
const NOMBRE_PLANTILLA = /^plantilla-[0-9a-f-]{36}\.(jpg|png)$/i;

export async function guardarImagenPlantilla(
  datos: Buffer,
  extension: "jpg" | "png",
): Promise<string> {
  const nombre = `plantilla-${crypto.randomUUID()}.${extension}`;
  if (!NOMBRE_PLANTILLA.test(nombre)) throw new Error("Nombre inválido");

  const carpeta = join(process.cwd(), "uploads");
  await mkdir(carpeta, { recursive: true });
  await writeFile(join(process.cwd(), "uploads", nombre), datos);

  return nombre;
}

export async function leerImagenPlantilla(nombre: string): Promise<Buffer | null> {
  if (!NOMBRE_PLANTILLA.test(nombre)) return null;

  try {
    return await readFile(join(process.cwd(), "uploads", nombre));
  } catch {
    return null;
  }
}

// Adjuntos de justificación: imagen o PDF, con nombre generado.
const NOMBRE_ADJUNTO = /^adjunto-[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/i;

export type Adjunto = "jpg" | "png" | "webp" | "pdf";

export async function guardarAdjunto(
  datos: Buffer,
  extension: Adjunto,
): Promise<string> {
  const nombre = `adjunto-${crypto.randomUUID()}.${extension}`;
  if (!NOMBRE_ADJUNTO.test(nombre)) throw new Error("Nombre inválido");

  const carpeta = join(process.cwd(), "uploads");
  await mkdir(carpeta, { recursive: true });
  await writeFile(join(carpeta, nombre), datos);

  return nombre;
}

export async function leerAdjunto(nombre: string): Promise<Buffer | null> {
  if (!NOMBRE_ADJUNTO.test(nombre)) return null;

  try {
    return await readFile(join(process.cwd(), "uploads", nombre));
  } catch {
    return null;
  }
}

// Logo del centro: PNG o JPG, con nombre generado.
const NOMBRE_LOGO = /^logo-[0-9a-f-]{36}\.(png|jpg)$/i;

export async function guardarLogo(
  datos: Buffer,
  extension: "png" | "jpg",
): Promise<string> {
  const nombre = `logo-${crypto.randomUUID()}.${extension}`;
  if (!NOMBRE_LOGO.test(nombre)) throw new Error("Nombre inválido");

  const carpeta = join(process.cwd(), "uploads");
  await mkdir(carpeta, { recursive: true });
  await writeFile(join(carpeta, nombre), datos);

  return nombre;
}

export async function leerLogo(nombre: string): Promise<Buffer | null> {
  if (!NOMBRE_LOGO.test(nombre)) return null;

  try {
    return await readFile(join(process.cwd(), "uploads", nombre));
  } catch {
    return null;
  }
}

"use server";

import { revalidatePath } from "next/cache";
import { guardarImagenPlantilla } from "@/lib/archivos";
import { descargarFuenteGoogle, guardarFuente } from "@/lib/archivos-fuente";
import { pool } from "@/lib/db";
import { LIMITE_FUENTE } from "@/lib/fuentes-carnet";
import { normalizarLayout } from "@/lib/plantilla";
import { requerirRol } from "@/lib/permisos";

export async function instalarFuente(datos: FormData) {
  await requerirRol(["direccion"]);

  const archivo = datos.get("fuente");
  const familia = String(datos.get("familia") ?? "").trim();
  try {
    if (archivo instanceof File) {
      if (archivo.size > LIMITE_FUENTE) return { error: "La fuente supera los 950 KB." };
      const nombre = archivo.name.replace(/\.[^.]+$/, "");
      const instalada = await guardarFuente(nombre, Buffer.from(await archivo.arrayBuffer()));
      return instalada
        ? { archivo: instalada }
        : { error: "Elige un archivo de fuente válido: WOFF2, WOFF, TTF u OTF." };
    }

    if (!/^[\p{L}\p{N}][\p{L}\p{N} -]{0,59}$/u.test(familia)) {
      return { error: "Escribe el nombre de una familia de Google Fonts." };
    }
    const fuente = await descargarFuenteGoogle(familia);
    const instalada = fuente && await guardarFuente(familia, fuente);
    return instalada
      ? { archivo: instalada }
      : { error: "No se encontró una fuente compatible. Revisa el nombre o carga el archivo." };
  } catch {
    return { error: "No se pudo instalar la fuente. Inténtalo de nuevo." };
  }
}

/** Imagen de fondo de la plantilla. Llega reducida desde el navegador. */
export async function subirFondo(
  _estado: { ok?: boolean; archivo?: string; error?: string } | null,
  formData: FormData,
): Promise<{ ok?: boolean; archivo?: string; error?: string } | null> {
  await requerirRol(["direccion"]);

  const archivo = formData.get("fondo");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { error: "Elegí una imagen" };
  }
  if (!archivo.type.startsWith("image/")) {
    return { error: "El archivo no es una imagen" };
  }
  if (archivo.size > 4_000_000) {
    return { error: "La imagen supera los 4 MB" };
  }

  try {
    const extension = archivo.type === "image/png" ? "png" : "jpg";
    const nombre = await guardarImagenPlantilla(
      Buffer.from(await archivo.arrayBuffer()),
      extension,
    );
    return { ok: true, archivo: nombre };
  } catch {
    return { error: "No se pudo guardar la imagen" };
  }
}

/** Guarda el diseño en la plantilla publicada. */
export async function guardarDiseno(
  plantillaId: string,
  revision: string,
  layout: unknown,
): Promise<{ revision: string } | { error: string; conflicto: true }> {
  await requerirRol(["direccion"]);

  const limpio = normalizarLayout(layout);

  const { rows } = await pool.query<{ revision: string }>(
    `update plantilla_carnet
        set layout = $1
      where id = $2 and nombre = 'institucional' and estado = 'publicada'
        and md5(layout::text) = $3
      returning md5(layout::text) as revision`,
    [JSON.stringify(limpio), plantillaId, revision],
  );

  if (!rows[0]) {
    return {
      error: "La plantilla publicada cambió en otra pestaña o dejó de estar disponible.",
      conflicto: true,
    };
  }

  revalidatePath("/plantilla");
  revalidatePath("/carnet/[id]", "page");

  return rows[0];
}

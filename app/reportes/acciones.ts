"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { guardarAdjunto, type Adjunto } from "@/lib/archivos";
import { pool } from "@/lib/db";
import { requerirRol } from "@/lib/permisos";

const ROLES = ["direccion", "coordinacion", "docente"];
const TIPOS = ["enfermedad", "permiso", "institucional", "otro"];
const TAMANO_MAX = 5 * 1024 * 1024;
const MIMES: Record<string, { ext: Adjunto; tipo: string }> = {
  "image/jpeg": { ext: "jpg", tipo: "image/jpeg" },
  "image/png": { ext: "png", tipo: "image/png" },
  "image/webp": { ext: "webp", tipo: "image/webp" },
  "application/pdf": { ext: "pdf", tipo: "application/pdf" },
};
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export async function justificar(formData: FormData) {
  const usuario = await requerirRol(ROLES);

  const estudianteId = String(formData.get("estudianteId") ?? "");
  const desde = String(formData.get("desde") ?? "");
  const hasta = String(formData.get("hasta") ?? "");
  const tipo = String(formData.get("tipo") ?? "otro");
  const motivo = String(formData.get("motivo") ?? "").trim();
  const archivo = formData.get("adjunto");

  const volver = `/reportes/estudiante/${estudianteId}`;

  if (!FECHA.test(desde) || !FECHA.test(hasta) || hasta < desde) {
    redirect(`${volver}?error=fechas`);
  }
  if (!TIPOS.includes(tipo)) redirect(`${volver}?error=tipo`);
  if (motivo.length < 3) redirect(`${volver}?error=motivo`);

  let adjunto: string | null = null;
  let adjuntoTipo: string | null = null;

  if (archivo instanceof File && archivo.size > 0) {
    const formato = MIMES[archivo.type];
    if (!formato) redirect(`${volver}?error=archivo`);
    if (archivo.size > TAMANO_MAX) redirect(`${volver}?error=tamano`);

    adjunto = await guardarAdjunto(
      Buffer.from(await archivo.arrayBuffer()),
      formato.ext,
    );
    adjuntoTipo = formato.tipo;
  }

  await pool.query(
    `insert into justificacion
       (estudiante_id, desde, hasta, tipo, motivo, registrada_por,
        adjunto, adjunto_tipo)
     values ($1, $2, $3, $4::tipo_justificacion, $5, $6, $7, $8)`,
    [estudianteId, desde, hasta, tipo, motivo, usuario.id, adjunto, adjuntoTipo],
  );

  revalidatePath(volver);
  redirect(`${volver}?ok=justificada`);
}

export async function anularJustificacion(formData: FormData) {
  const usuario = await requerirRol(ROLES);

  const id = String(formData.get("justificacionId") ?? "");
  const estudianteId = String(formData.get("estudianteId") ?? "");

  await pool.query(
    `update justificacion
        set anulada_en = now(), anulada_por = $2
      where id = $1 and anulada_en is null`,
    [id, usuario.id],
  );

  revalidatePath(`/reportes/estudiante/${estudianteId}`);
  redirect(`/reportes/estudiante/${estudianteId}?ok=anulada`);
}

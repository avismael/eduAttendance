"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import { ADMINISTRA_SECCIONES, requerirRol } from "@/lib/permisos";

const TIPOS = ["saldo_inicial", "rectificacion", "exoneracion"];

export async function crearAjuste(formData: FormData) {
  const usuario = await requerirRol(ADMINISTRA_SECCIONES);

  const estudianteId = String(formData.get("estudianteId") ?? "");
  const participacionId = String(formData.get("participacionId") ?? "");
  const tipo = String(formData.get("tipo") ?? "");
  const horas = Number(formData.get("horas"));
  const motivo = String(formData.get("motivo") ?? "").trim();

  const volver = `/servicio/estudiante/${estudianteId}`;

  if (!participacionId || !TIPOS.includes(tipo)) {
    redirect(`${volver}?error=ajuste`);
  }
  if (!Number.isFinite(horas) || horas === 0 || Math.abs(horas) > 500) {
    redirect(`${volver}?error=horas`);
  }
  if (!motivo) redirect(`${volver}?error=motivo`);

  await pool.query(
    `insert into ajuste_horas
       (participacion_id, tipo, horas, motivo, aprobado_por)
     values ($1, $2::tipo_ajuste, $3, $4, $5)`,
    [participacionId, tipo, horas, motivo, usuario.id],
  );

  revalidatePath(volver);
  redirect(`${volver}?ok=ajuste`);
}

/** Anula la constancia vigente; al abrir de nuevo se emite otra con otro código. */
export async function reemitirConstancia(formData: FormData) {
  const usuario = await requerirRol(ADMINISTRA_SECCIONES);

  const constanciaId = String(formData.get("constanciaId") ?? "");
  const estudianteId = String(formData.get("estudianteId") ?? "");
  const motivo = String(formData.get("motivo") ?? "").trim() || "Reemisión";

  const volver = `/servicio/estudiante/${estudianteId}`;
  if (!constanciaId) redirect(`${volver}?error=constancia`);

  await pool.query(
    `update constancia
        set anulada_en = now(), anulada_por = $2, motivo_anulacion = $3
      where id = $1 and anulada_en is null`,
    [constanciaId, usuario.id, motivo],
  );

  revalidatePath(volver);
  redirect(`${volver}?ok=reemitida`);
}

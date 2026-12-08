"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import { requerirRol } from "@/lib/permisos";

const ROLES = ["direccion", "coordinacion"];

/**
 * Anula el carnet vigente y, al volver a la pantalla, se emite uno nuevo
 * con otro código: el QR del anterior deja de verificar.
 */
export async function revocarCarnet(formData: FormData) {
  await requerirRol(ROLES);

  const carnetId = String(formData.get("carnetId") ?? "");
  const estudianteId = String(formData.get("estudianteId") ?? "");
  const motivo = String(formData.get("motivo") ?? "").trim();

  if (!carnetId || !estudianteId || motivo.length < 3) {
    redirect(`/carnet/${estudianteId}?error=motivo`);
  }

  await pool.query(
    `update carnet
        set revocado_en = now(), motivo_revocacion = $2
      where id = $1 and revocado_en is null`,
    [carnetId, motivo],
  );

  revalidatePath(`/carnet/${estudianteId}`);
  redirect(`/carnet/${estudianteId}?ok=revocado`);
}

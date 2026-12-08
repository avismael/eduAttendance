"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import { estadoEstudiante, filasDelDia } from "@/lib/dia";
import { requerirRol } from "@/lib/permisos";

const ROLES = ["direccion", "coordinacion", "subdirector"];
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Cierra el día: guarda el resumen de cada estudiante con clase. */
export async function cerrarDia(formData: FormData) {
  await requerirRol(ROLES);

  const fecha = String(formData.get("fecha") ?? "");
  if (!FECHA.test(fecha)) redirect("/dia?error=fecha");

  const filas = await filasDelDia(fecha);
  const cliente = await pool.connect();
  let guardados = 0;

  try {
    await cliente.query("begin");

    for (const fila of filas) {
      await cliente.query(
        `insert into resumen_diario
           (estudiante_id, fecha, seccion_id, estado, automatico)
         values ($1, $2, $3, $4::estado_resumen, true)
         on conflict (estudiante_id, fecha) do update
           set estado = excluded.estado,
               seccion_id = excluded.seccion_id,
               automatico = true,
               actualizado_en = now()`,
        [fila.estudiante_id, fecha, fila.seccion_id, estadoEstudiante(fila)],
      );

      guardados += 1;
    }

    await cliente.query("commit");
  } catch (error) {
    await cliente.query("rollback").catch(() => {});
    throw error;
  } finally {
    cliente.release();
  }

  revalidatePath("/dia");
  redirect(`/dia?fecha=${fecha}&ok=${guardados}`);
}

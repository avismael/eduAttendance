"use server";

import { redirect } from "next/navigation";
import { hashear } from "@/lib/auth";
import { hashCodigo, normalizarCodigo, problemaPin } from "@/lib/codigo";
import { pool } from "@/lib/db";
import { crearSesion } from "@/lib/sesion";

export type ResultadoActivacion = { error?: string } | null;

/**
 * Activación de un estudiante: código de un solo uso y PIN nuevo.
 * Al terminar queda con sesión abierta, listo para marcar.
 */
export async function activar(
  _estado: ResultadoActivacion,
  formData: FormData,
): Promise<ResultadoActivacion> {
  const nie = String(formData.get("nie") ?? "").trim();
  const codigo = normalizarCodigo(String(formData.get("codigo") ?? ""));
  const pin = String(formData.get("pin") ?? "").trim();
  const repetir = String(formData.get("repetir") ?? "").trim();

  if (!/^\d{6,12}$/.test(nie)) {
    return { error: "El NIE tiene que ser de 6 a 12 dígitos" };
  }
  if (codigo.length !== 9) {
    return { error: "El código tiene 8 caracteres, como ABCD-2345" };
  }
  if (pin !== repetir) {
    return { error: "Los dos PIN no coinciden" };
  }

  const problema = problemaPin(pin);
  if (problema) return { error: problema };

  const { rows } = await pool.query<{
    usuario_id: string;
    codigo_id: string;
    hash: string;
    expira_en: Date;
  }>(
    `select u.id as usuario_id,
            ca.id as codigo_id,
            ca.hash,
            ca.expira_en
       from estudiante e
       join usuario u on u.estudiante_id = e.id
       join codigo_activacion ca
         on ca.usuario_id = u.id and ca.usado_en is null
      where e.nie = $1`,
    [nie],
  );

  const fila = rows[0];

  if (!fila || fila.hash !== hashCodigo(codigo)) {
    return { error: "El código no es válido. Pedí uno nuevo en dirección." };
  }
  if (new Date(fila.expira_en) < new Date()) {
    return { error: "El código venció. Pedí uno nuevo en dirección." };
  }

  const cliente = await pool.connect();

  try {
    await cliente.query("begin");

    await cliente.query(
      `insert into credencial (usuario_id, tipo, hash, debe_cambiar)
       values ($1, 'pin', $2, false)
       on conflict (usuario_id, tipo) do update
         set hash = excluded.hash,
             debe_cambiar = false,
             intentos_fallidos = 0,
             bloqueado_hasta = null,
             actualizada_en = now()`,
      [fila.usuario_id, await hashear(pin)],
    );

    await cliente.query(
      `update codigo_activacion set usado_en = now() where id = $1`,
      [fila.codigo_id],
    );

    await cliente.query("commit");
  } catch {
    await cliente.query("rollback").catch(() => {});
    return { error: "No se pudo activar. Probá de nuevo." };
  } finally {
    cliente.release();
  }

  await crearSesion(fila.usuario_id, "estudiante");
  redirect("/hoy");
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hashear } from "@/lib/auth";
import { pool } from "@/lib/db";
import { requerirRol } from "@/lib/permisos";

// El personal lo da de alta dirección.
const ADMINISTRA_PERSONAL = ["direccion"];

const ROLES = [
  "direccion",
  "coordinacion",
  "docente",
  "subdirector",
  "encargado",
];

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CLAVE_MINIMA = 10;

/**
 * Crea una cuenta de personal con correo y contraseña. No crea estudiantes:
 * esos nacen de la matrícula con su código de activación.
 */
export async function crearPersonal(formData: FormData) {
  await requerirRol(ADMINISTRA_PERSONAL);

  const nombre = String(formData.get("nombre") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const rol = String(formData.get("rol") ?? "");
  const clave = String(formData.get("clave") ?? "");

  if (nombre.length < 3) redirect("/personal?error=nombre");
  if (!CORREO.test(email)) redirect("/personal?error=correo");
  if (!ROLES.includes(rol)) redirect("/personal?error=rol");
  if (clave.length < CLAVE_MINIMA) redirect("/personal?error=clave");

  const hash = await hashear(clave);
  const cliente = await pool.connect();

  try {
    await cliente.query("begin");

    const { rows } = await cliente.query<{ id: string }>(
      `insert into usuario (rol, nombre, email)
       values ($1, $2, $3)
       returning id`,
      [rol, nombre, email],
    );

    await cliente.query(
      `insert into credencial (usuario_id, tipo, hash)
       values ($1, 'password', $2)`,
      [rows[0].id, hash],
    );

    await cliente.query("commit");
  } catch (error) {
    await cliente.query("rollback");

    const codigo = (error as { code?: string }).code;
    // 23505: el correo ya tiene cuenta.
    redirect(`/personal?error=${codigo === "23505" ? "existe" : "general"}`);
  } finally {
    cliente.release();
  }

  revalidatePath("/personal");
  redirect("/personal?ok=1");
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Edita nombre, correo y rol; con contraseña nueva, la restablece (S3). */
export async function editarPersonal(formData: FormData) {
  await requerirRol(ADMINISTRA_PERSONAL);

  const id = String(formData.get("usuarioId") ?? "");
  const nombre = String(formData.get("nombre") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const rol = String(formData.get("rol") ?? "");
  const clave = String(formData.get("clave") ?? "");

  if (!UUID.test(id)) redirect("/personal");
  if (nombre.length < 3) redirect(`/personal?error=nombre`);
  if (!CORREO.test(email)) redirect(`/personal?error=correo`);
  if (!ROLES.includes(rol)) redirect(`/personal?error=rol`);
  if (clave && clave.length < CLAVE_MINIMA) {
    redirect(`/personal?error=clave`);
  }

  // Desde acá solo se editan cuentas de personal.
  const objetivo = await pool.query<{ rol: string }>(
    `select rol::text as rol from usuario where id = $1`,
    [id],
  );

  if (!objetivo.rows[0] || objetivo.rows[0].rol === "estudiante") {
    redirect("/personal");
  }

  try {
    await pool.query(
      `update usuario set nombre = $2, email = $3, rol = $4 where id = $1`,
      [id, nombre, email, rol],
    );

    if (clave) {
      await pool.query(
        `insert into credencial (usuario_id, tipo, hash)
         values ($1, 'password', $2)
         on conflict (usuario_id, tipo) do update
           set hash = excluded.hash,
               intentos_fallidos = 0,
               bloqueado_hasta = null`,
        [id, await hashear(clave)],
      );
    }
  } catch (error) {
    const codigo = (error as { code?: string }).code;
    redirect(`/personal?error=${codigo === "23505" ? "existe" : "general"}`);
  }

  revalidatePath("/personal");
  redirect(`/personal?ok=editada`);
}

/** Activa o desactiva una cuenta de personal (S4). */
export async function estadoPersonal(formData: FormData) {
  const actual = await requerirRol(ADMINISTRA_PERSONAL);

  const id = String(formData.get("usuarioId") ?? "");
  const accion = String(formData.get("accion") ?? "");

  if (!UUID.test(id)) redirect("/personal");
  if (!["activar", "desactivar"].includes(accion)) redirect("/personal");

  // Nadie se desactiva a sí mismo: dejaría el centro sin acceso.
  if (id === actual.id) redirect(`/personal?error=propia`);

  await pool.query(
    `update usuario set activo = $2 where id = $1 and rol <> 'estudiante'`,
    [id, accion === "activar"],
  );

  revalidatePath("/personal");
  redirect(`/personal?ok=${accion}`);
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { generarCodigo } from "@/lib/codigo";
import { pool } from "@/lib/db";
import { requerirRol, requerirSesion } from "@/lib/permisos";

const AUTORIZAN = ["direccion", "coordinacion", "docente"];
const VALIDAN = ["direccion", "coordinacion", "subdirector"];
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^\d{2}:\d{2}$/;

export async function autorizarSalida(formData: FormData) {
  const usuario = await requerirRol(AUTORIZAN);

  const estudianteId = String(formData.get("estudianteId") ?? "");
  const fecha = String(formData.get("fecha") ?? "");
  const desde = String(formData.get("desde") ?? "");
  const hasta = String(formData.get("hasta") ?? "");
  const motivo = String(formData.get("motivo") ?? "").trim();

  if (!FECHA.test(fecha) || !HORA.test(desde)) {
    redirect("/permisos?error=fecha");
  }
  if (hasta && (!HORA.test(hasta) || hasta <= desde)) {
    redirect("/permisos?error=horas");
  }
  if (motivo.length < 3) redirect("/permisos?error=motivo");

  const { rows: estudiantes } = await pool.query<{ id: string }>(
    `select id from estudiante where id = $1 and activo`,
    [estudianteId],
  );
  if (!estudiantes[0]) redirect("/permisos?error=estudiante");

  const codigo = generarCodigo();

  await pool.query(
    `insert into permiso_salida
       (estudiante_id, fecha, hora_desde, hora_hasta, motivo, codigo, autorizado_por)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [estudianteId, fecha, desde, hasta || null, motivo, codigo, usuario.id],
  );

  revalidatePath("/permisos");
  redirect(`/permisos?ok=${encodeURIComponent(codigo)}`);
}

export async function validarSalida(formData: FormData) {
  const usuario = await requerirRol(VALIDAN);
  const codigo = String(formData.get("codigo") ?? "")
    .trim()
    .toUpperCase();

  if (!codigo) redirect("/permisos?error=codigo");

  const { rows } = await pool.query<{ id: string; nombres: string; apellidos: string }>(
    `select p.id, e.nombres, e.apellidos
       from permiso_salida p
       join estudiante e on e.id = p.estudiante_id
      where p.codigo = $1 and p.estado = 'autorizado'`,
    [codigo],
  );

  const permiso = rows[0];
  if (!permiso) redirect("/permisos?error=no_existe");

  await pool.query(
    `update permiso_salida
        set estado = 'validado', validado_por = $2, validado_en = now()
      where id = $1`,
    [permiso.id, usuario.id],
  );

  revalidatePath("/permisos");
  redirect(
    `/permisos?ok=validado&nombre=${encodeURIComponent(
      `${permiso.apellidos}, ${permiso.nombres}`,
    )}`,
  );
}

export async function anularPermiso(formData: FormData) {
  const usuario = await requerirRol(VALIDAN);
  const id = String(formData.get("permisoId") ?? "");

  await pool.query(
    `update permiso_salida set estado = 'anulado', validado_por = $2, validado_en = now()
      where id = $1 and estado in ('autorizado', 'validado')`,
    [id, usuario.id],
  );

  revalidatePath("/permisos");
  redirect("/permisos?ok=anulado");
}

/** Marca vencidos los permisos autorizados cuya ventana ya pasó. */
export async function vencerPermisos() {
  await requerirRol(VALIDAN);

  await pool.query(
    `update permiso_salida
        set estado = 'vencido'
      where estado = 'autorizado'
        and (
          fecha < (now() at time zone 'America/El_Salvador')::date
          or (
            fecha = (now() at time zone 'America/El_Salvador')::date
            and coalesce(hora_hasta, hora_desde)
                < (now() at time zone 'America/El_Salvador')::time
          )
        )`,
  );

  revalidatePath("/permisos");
  redirect("/permisos?ok=vencidos");
}

const UUID_PERMISO =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * El estudiante completa los datos del responsable que va a firmar el permiso
 * impreso. El DUI se guarda con el formato salvadoreño y solo para permisos
 * autorizados y propios.
 */
export async function guardarResponsable(formData: FormData) {
  const usuario = await requerirSesion();
  if (!usuario.estudiante_id) redirect("/");

  const permisoId = String(formData.get("permisoId") ?? "");
  const nombre = String(formData.get("responsableNombre") ?? "").trim();
  const digitos = String(formData.get("responsableDui") ?? "").replace(/\D/g, "");

  if (!UUID_PERMISO.test(permisoId)) redirect("/permisos/mio");
  if (nombre.length < 5) redirect("/permisos/mio?error=nombre");
  if (digitos.length !== 9) redirect("/permisos/mio?error=dui");

  const dui = `${digitos.slice(0, 8)}-${digitos.slice(8)}`;

  await pool.query(
    `update permiso_salida
        set responsable_nombre = $2, responsable_dui = $3
      where id = $1 and estudiante_id = $4 and estado = 'autorizado'`,
    [permisoId, nombre, dui, usuario.estudiante_id],
  );

  revalidatePath("/permisos/mio");
  redirect("/permisos/mio?ok=1");
}

const FECHA_PERMISO = /^\d{4}-\d{2}-\d{2}$/;
const HORA_PERMISO = /^\d{2}:\d{2}$/;

/**
 * El estudiante pide la salida anticipada. Queda pendiente hasta que alguien
 * con permiso la apruebe; recién entonces se puede imprimir.
 */
export async function solicitarPermiso(formData: FormData) {
  const usuario = await requerirSesion();
  if (!usuario.estudiante_id) redirect("/");

  const fecha = String(formData.get("fecha") ?? "");
  const desde = String(formData.get("desde") ?? "");
  const hasta = String(formData.get("hasta") ?? "");
  const motivo = String(formData.get("motivo") ?? "").trim();
  const responsableNombre = String(formData.get("responsableNombre") ?? "").trim();
  const digitos = String(formData.get("responsableDui") ?? "").replace(/\D/g, "");

  const error = (clave: string) => `/permisos/mio?error=${clave}`;

  if (!FECHA_PERMISO.test(fecha)) redirect(error("fecha"));
  if (!HORA_PERMISO.test(desde)) redirect(error("hora"));
  if (hasta && !HORA_PERMISO.test(hasta)) redirect(error("hora"));
  if (hasta && hasta <= desde) redirect(error("hora"));
  if (motivo.length < 5 || motivo.length > 200) redirect(error("motivo"));
  if (responsableNombre.length < 5) redirect(error("nombre"));
  if (digitos.length !== 9) redirect(error("dui"));

  const abiertos = await pool.query(
    `select 1 from permiso_salida
      where estudiante_id = $1
        and estado = 'solicitado'
      limit 1`,
    [usuario.estudiante_id],
  );

  if (abiertos.rowCount) redirect(error("pendiente"));

  await pool.query(
    `insert into permiso_salida
       (estudiante_id, fecha, hora_desde, hora_hasta, motivo, codigo,
        estado, responsable_nombre, responsable_dui)
     values ($1, $2::date, $3::time, $4::time, $5, $6, 'solicitado', $7, $8)`,
    [
      usuario.estudiante_id,
      fecha,
      desde,
      hasta || null,
      motivo,
      generarCodigo(),
      responsableNombre,
      `${digitos.slice(0, 8)}-${digitos.slice(8)}`,
    ],
  );

  revalidatePath("/permisos");
  revalidatePath("/permisos/mio");
  redirect("/permisos/mio?ok=solicitado");
}

/** Aprueba una solicitud: recién acá el permiso queda autorizado. */
export async function aprobarPermiso(formData: FormData) {
  const usuario = await requerirRol(AUTORIZAN);

  const id = String(formData.get("permisoId") ?? "");
  if (!UUID_PERMISO.test(id)) redirect("/permisos");

  const { rows } = await pool.query<{ codigo: string }>(
    `update permiso_salida
        set estado = 'autorizado', autorizado_por = $2, autorizado_en = now()
      where id = $1 and estado = 'solicitado'
      returning codigo`,
    [id, usuario.id],
  );

  revalidatePath("/permisos");
  revalidatePath("/permisos/mio");

  redirect(
    rows[0]
      ? `/permisos?ok=${encodeURIComponent(rows[0].codigo)}`
      : "/permisos?error=solicitud",
  );
}

/** Rechaza una solicitud: nunca se podrá imprimir. */
export async function rechazarPermiso(formData: FormData) {
  await requerirRol(AUTORIZAN);

  const id = String(formData.get("permisoId") ?? "");
  if (!UUID_PERMISO.test(id)) redirect("/permisos");

  await pool.query(
    `update permiso_salida
        set estado = 'rechazado'
      where id = $1 and estado = 'solicitado'`,
    [id],
  );

  revalidatePath("/permisos");
  revalidatePath("/permisos/mio");
  redirect("/permisos?ok=rechazado");
}

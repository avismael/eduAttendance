"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import { aMinutos } from "@/lib/horario";
import { requerirRol } from "@/lib/permisos";
import { qrVigente } from "@/lib/qr";
import { usuarioActual } from "@/lib/sesion";

const ADMIN = ["direccion", "coordinacion"];

const NIE = /^\d{6,12}$/;
const UUID_PROYECTO =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HORA = /^\d{2}:\d{2}$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export async function crearProyecto(formData: FormData) {
  const usuario = await requerirRol(ADMIN);

  const nombre = String(formData.get("nombre") ?? "").trim();
  const descripcion = String(formData.get("descripcion") ?? "").trim();
  const horas = Number(formData.get("horas"));
  const cupoIngresado = Number(formData.get("cupo"));
  const desde = String(formData.get("desde") ?? "");
  const hasta = String(formData.get("hasta") ?? "");
  const horaDesde = String(formData.get("horaDesde") ?? "");
  const horaHasta = String(formData.get("horaHasta") ?? "");
  const dias = formData
    .getAll("dias")
    .map(Number)
    .filter((d) => d >= 1 && d <= 7);

  // El encargado se elige en el formulario; sin elección, queda quien crea.
  const pedido = String(formData.get("encargadoId") ?? "");
  const encargadoId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    pedido,
  )
    ? pedido
    : "";

  if (!nombre) redirect("/servicio?error=nombre");
  if (!(horas > 0)) redirect("/servicio?error=horas");
  if (!FECHA.test(desde) || !FECHA.test(hasta) || hasta < desde) {
    redirect("/servicio?error=fechas");
  }
  if (
    !HORA.test(horaDesde) ||
    !HORA.test(horaHasta) ||
    horaHasta <= horaDesde
  ) {
    redirect("/servicio?error=horario");
  }
  if (dias.length === 0) redirect("/servicio?error=dias");

  const { rows: lugares } = await pool.query<{ id: string }>(
    `select id from lugar where activo order by nombre limit 1`,
  );
  if (!lugares[0]) redirect("/servicio?error=lugar");

  const cliente = await pool.connect();
  let proyectoId = "";

  try {
    await cliente.query("begin");

    const elegido = encargadoId
      ? (
          await cliente.query<{ id: string }>(
            `select u.id from usuario u
              where u.id = $1
                and (u.rol = 'encargado'
                     or (u.rol = 'docente'
                         and exists (select 1 from seccion s
                                      where s.docente_id = u.id)))`,
            [encargadoId],
          )
        ).rows[0]
      : undefined;

    const { rows } = await cliente.query<{ id: string }>(
      `insert into proyecto
         (nombre, descripcion, encargado_id, lugar_id, horas_requeridas, cupo,
          desde, hasta)
       values ($1, $2, $3, $4, $5, $6, $7, $8)
       returning id`,
      [
        nombre,
        descripcion || null,
        elegido?.id ?? usuario.id,
        lugares[0].id,
        horas,
        Number.isInteger(cupoIngresado) && cupoIngresado > 0
          ? cupoIngresado
          : null,
        desde,
        hasta,
      ],
    );
    proyectoId = rows[0].id;

    for (const dia of dias) {
      await cliente.query(
        `insert into horario_proyecto (proyecto_id, dia_semana, desde, hasta)
         values ($1, $2, $3, $4)`,
        [proyectoId, dia, horaDesde, horaHasta],
      );
    }

    await cliente.query("commit");
  } catch (error) {
    await cliente.query("rollback").catch(() => {});
    throw error;
  } finally {
    cliente.release();
  }

  revalidatePath("/servicio");
  redirect(`/servicio/${proyectoId}`);
}

export async function agregarSeccion(formData: FormData) {
  await requerirRol(ADMIN);

  const proyectoId = String(formData.get("proyectoId") ?? "");
  const seccionId = String(formData.get("seccionId") ?? "");
  if (!proyectoId || !seccionId) redirect(`/servicio/${proyectoId}`);

  const { rows: cupos } = await pool.query<{
    cupo: number | null;
    actual: number;
    nuevos: number;
  }>(
    `select p.cupo,
            (select count(*)::int from participacion pa
              where pa.proyecto_id = p.id) as actual,
            (select count(*)::int from matricula m
              where m.seccion_id = $2 and m.estado = 'activa') as nuevos
       from proyecto p
      where p.id = $1`,
    [proyectoId, seccionId],
  );

  const control = cupos[0];
  if (control?.cupo && control.actual + control.nuevos > control.cupo) {
    redirect(`/servicio/${proyectoId}?error=cupo`);
  }

  await pool.query(
    `insert into participacion (proyecto_id, estudiante_id)
     select $1, m.estudiante_id
       from matricula m
      where m.seccion_id = $2 and m.estado = 'activa'
     on conflict (proyecto_id, estudiante_id) do nothing`,
    [proyectoId, seccionId],
  );

  revalidatePath(`/servicio/${proyectoId}`);
  redirect(`/servicio/${proyectoId}`);
}

export async function registrarSesion(formData: FormData) {
  const usuario = await requerirRol(ADMIN);

  const proyectoId = String(formData.get("proyectoId") ?? "");
  const estudianteId = String(formData.get("estudianteId") ?? "");
  const fecha = String(formData.get("fecha") ?? "");
  const desde = String(formData.get("desde") ?? "");
  const hasta = String(formData.get("hasta") ?? "");

  if (
    !FECHA.test(fecha) ||
    !HORA.test(desde) ||
    !HORA.test(hasta) ||
    hasta <= desde
  ) {
    redirect(`/servicio/${proyectoId}?error=sesion`);
  }

  const duracion = aMinutos(hasta) - aMinutos(desde);
  if (duracion <= 0 || duracion > 360) {
    redirect(`/servicio/${proyectoId}?error=sesion`);
  }

  const { rows: participaciones } = await pool.query<{ id: string }>(
    `select id from participacion where proyecto_id = $1 and estudiante_id = $2`,
    [proyectoId, estudianteId],
  );
  if (!participaciones[0]) redirect(`/servicio/${proyectoId}?error=participa`);

  await pool.query(
    `insert into sesion_servicio
       (participacion_id, inicio, fin, duracion_min, metodo, estado,
        confirmado_por, confirmado_en)
     values ($1,
             ($2::date + $3::time) at time zone 'America/El_Salvador',
             ($2::date + $4::time) at time zone 'America/El_Salvador',
             $5, 'manual', 'confirmada', $6, now())`,
    [participaciones[0].id, fecha, desde, hasta, duracion, usuario.id],
  );

  revalidatePath(`/servicio/${proyectoId}`);
  redirect(`/servicio/${proyectoId}?ok=sesion`);
}

export async function rectificarCierre(formData: FormData) {
  const usuario = await requerirRol(ADMIN);
  const proyectoId = String(formData.get("proyectoId") ?? "");

  const { rows: cierres } = await pool.query<{ id: string }>(
    `select id from cierre
      where proyecto_id = $1 and estado = 'aprobado'
      order by aprobado_en desc
      limit 1`,
    [proyectoId],
  );

  if (!cierres[0]) redirect(`/servicio/${proyectoId}?error=sin_cierre`);

  const cliente = await pool.connect();

  try {
    await cliente.query("begin");

    // primero se marca el viejo: el índice no admite dos del mismo periodo
    await cliente.query(
      `update cierre set estado = 'rectificado' where id = $1`,
      [cierres[0].id],
    );

    await cliente.query(
      `insert into cierre
         (proyecto_id, desde, hasta, horas, estado, rectifica_a)
       select proyecto_id, desde, hasta, 0, 'borrador', id
         from cierre where id = $1`,
      [cierres[0].id],
    );

    await cliente.query(
      `update sesion_servicio s
          set estado = 'confirmada'
         from participacion p
        where p.id = s.participacion_id
          and p.proyecto_id = $1
          and s.estado = 'acreditada'`,
      [proyectoId],
    );

    await cliente.query(
      `update proyecto set estado = 'activo' where id = $1`,
      [proyectoId],
    );

    await cliente.query("commit");
  } catch (error) {
    await cliente.query("rollback").catch(() => {});
    throw error;
  } finally {
    cliente.release();
  }

  revalidatePath(`/servicio/${proyectoId}`);
  redirect(`/servicio/${proyectoId}?ok=rectificado`);
}

export async function cerrarProyecto(formData: FormData) {
  const usuario = await requerirRol(ADMIN);
  const proyectoId = String(formData.get("proyectoId") ?? "");

  const { rows: proyecto } = await pool.query<{
    desde: string;
    hasta: string;
    pendientes: number;
  }>(
    `select p.desde::text as desde,
            p.hasta::text as hasta,
            coalesce((
              select sum(s.duracion_min)
                from sesion_servicio s
                join participacion pa on pa.id = s.participacion_id
               where pa.proyecto_id = p.id and s.estado = 'confirmada'
            ), 0)::int as pendientes
       from proyecto p
      where p.id = $1`,
    [proyectoId],
  );

  if (!proyecto[0] || proyecto[0].pendientes === 0) {
    redirect(`/servicio/${proyectoId}?error=sin_sesiones`);
  }

  // si viene de una rectificación hay un cierre en borrador: se aprueba ese
  const { rows: borradores } = await pool.query<{ id: string }>(
    `select id from cierre
      where proyecto_id = $1 and estado = 'borrador'
      order by desde
      limit 1`,
    [proyectoId],
  );

  const cliente = await pool.connect();

  try {
    await cliente.query("begin");

    if (borradores[0]) {
      await cliente.query(
        `update cierre
            set horas = $2, estado = 'aprobado',
                aprobado_por = $3, aprobado_en = now()
          where id = $1`,
        [borradores[0].id, proyecto[0].pendientes / 60, usuario.id],
      );
    } else {
      await cliente.query(
        `insert into cierre
           (proyecto_id, desde, hasta, horas, estado, aprobado_por, aprobado_en)
         values ($1, $2, $3, $4, 'aprobado', $5, now())`,
        [
          proyectoId,
          proyecto[0].desde,
          proyecto[0].hasta,
          proyecto[0].pendientes / 60,
          usuario.id,
        ],
      );
    }

    await cliente.query(
      `update sesion_servicio s
          set estado = 'acreditada'
         from participacion p
        where p.id = s.participacion_id
          and p.proyecto_id = $1
          and s.estado = 'confirmada'`,
      [proyectoId],
    );

    await cliente.query(`update proyecto set estado = 'cerrado' where id = $1`, [
      proyectoId,
    ]);

    await cliente.query("commit");
  } catch (error) {
    await cliente.query("rollback").catch(() => {});
    throw error;
  } finally {
    cliente.release();
  }

  revalidatePath(`/servicio/${proyectoId}`);
  revalidatePath("/servicio");
  redirect(`/servicio/${proyectoId}?ok=cerrado`);
}

export type ResultadoMarca =
  | { ok: true; abierta: true }
  | { ok: true; abierta: false; minutos: number }
  | { ok: false; error: string };

/** Entrada o salida del servicio social, desde el teléfono del estudiante. */
/**
 * Suma un estudiante suelto al proyecto, para proyectos con estudiantes de
 * varias secciones (S4). Lo hace dirección o coordinación; el orientador solo
 * consulta.
 */
export async function agregarEstudiante(formData: FormData) {
  await requerirRol(ADMIN);

  const proyectoId = String(formData.get("proyectoId") ?? "");
  const nie = String(formData.get("nie") ?? "").trim();

  if (!UUID_PROYECTO.test(proyectoId)) redirect("/servicio");
  if (!NIE.test(nie)) redirect(`/servicio/${proyectoId}?error=nie`);

  const { rows: proyecto } = await pool.query<{
    cupo: number | null;
    inscritos: number;
  }>(
    `select p.cupo,
            (select count(*)::int from participacion pa
              where pa.proyecto_id = p.id) as inscritos
       from proyecto p
      where p.id = $1`,
    [proyectoId],
  );

  if (!proyecto[0]) redirect("/servicio");

  if (proyecto[0].cupo && proyecto[0].inscritos >= proyecto[0].cupo) {
    redirect(`/servicio/${proyectoId}?error=cupo`);
  }

  const { rows: alumno } = await pool.query<{ id: string }>(
    `select e.id
       from estudiante e
       join matricula m on m.estudiante_id = e.id and m.estado = 'activa'
      where e.nie = $1
      limit 1`,
    [nie],
  );

  if (!alumno[0]) redirect(`/servicio/${proyectoId}?error=sinEstudiante`);

  const ya = await pool.query(
    `select 1 from participacion where proyecto_id = $1 and estudiante_id = $2`,
    [proyectoId, alumno[0].id],
  );

  if (ya.rowCount) redirect(`/servicio/${proyectoId}?error=yaEsta`);

  await pool.query(
    `insert into participacion (proyecto_id, estudiante_id) values ($1, $2)`,
    [proyectoId, alumno[0].id],
  );

  revalidatePath(`/servicio/${proyectoId}`);
  redirect(`/servicio/${proyectoId}?ok=estudiante`);
}

export async function marcarServicio(
  formData: FormData,
): Promise<ResultadoMarca> {
  const usuario = await usuarioActual();
  if (!usuario) return { ok: false, error: "Iniciá sesión." };
  if (!usuario.estudiante_id) {
    return { ok: false, error: "Solo el estudiantado marca aquí." };
  }

  const participacionId = String(formData.get("participacionId") ?? "");

  const { rows: participaciones } = await pool.query<{
    id: string;
    estado: string;
  }>(
    `select p.id, pr.estado::text as estado
       from participacion p
       join proyecto pr on pr.id = p.proyecto_id
      where p.id = $1 and p.estudiante_id = $2`,
    [participacionId, usuario.estudiante_id],
  );

  const participacion = participaciones[0];
  if (!participacion) {
    return { ok: false, error: "No participás de ese proyecto." };
  }
  if (participacion.estado === "cerrado") {
    return { ok: false, error: "El proyecto está cerrado." };
  }

  const qr = await qrVigente();
  if (!qr) {
    return { ok: false, error: "Escaneá el QR del lugar para marcar." };
  }

  const { rows: abiertas } = await pool.query<{ id: string }>(
    `select id from sesion_servicio
      where participacion_id = $1 and estado = 'abierta'`,
    [participacionId],
  );

  if (abiertas[0]) {
    const { rows } = await pool.query<{ minutos: number }>(
      `update sesion_servicio
          set fin = now(),
              duracion_min = least(
                360,
                greatest(1, round(extract(epoch from (now() - inicio)) / 60))
              ),
              estado = 'confirmada',
              confirmado_en = now()
        where id = $1
        returning duracion_min as minutos`,
      [abiertas[0].id],
    );

    revalidatePath("/servicio/mi");
    return { ok: true, abierta: false, minutos: rows[0].minutos };
  }

  await pool.query(
    `insert into sesion_servicio (participacion_id, inicio, metodo, estado)
     values ($1, now(), 'geo_qr', 'abierta')`,
    [participacionId],
  );

  revalidatePath("/servicio/mi");
  return { ok: true, abierta: true };
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import { DIAS, HORAS_POR_JORNADA } from "@/lib/horario";
import { ADMINISTRA_SECCIONES, requerirRol } from "@/lib/permisos";

const JORNADAS = ["matutino", "vespertino", "completa"];
const HORA = /^\d{2}:\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Crea una sección y sus bloques según la jornada (R31). */
export async function crearSeccion(formData: FormData) {
  await requerirRol(ADMINISTRA_SECCIONES);

  const grado = Number(formData.get("grado"));
  const letra = String(formData.get("letra") ?? "").trim().toUpperCase();
  const jornada = String(formData.get("jornada") ?? "");
  const nombre = String(formData.get("nombre") ?? "").trim();
  const docenteId = String(formData.get("docenteId") ?? "");

  if (!UUID.test(docenteId)) {
    redirect("/secciones?error=docente");
  }

  // El orientador tiene que ser un docente registrado (S1).
  const orientador = await pool.query(
    `select 1 from usuario where id = $1 and rol = 'docente'`,
    [docenteId],
  );

  if (!orientador.rowCount) {
    redirect("/secciones?error=docente");
  }

  if (!Number.isInteger(grado) || grado < 1 || grado > 12) {
    redirect("/secciones?error=grado");
  }
  if (!/^[A-Z]$/.test(letra)) {
    redirect("/secciones?error=letra");
  }
  if (!JORNADAS.includes(jornada)) {
    redirect("/secciones?error=jornada");
  }
  if (nombre.length > 60) {
    redirect("/secciones?error=nombre");
  }

  const cliente = await pool.connect();
  let nuevoId = "";
  let duplicada = false;

  try {
    await cliente.query("begin");

    const { rows: anio } = await cliente.query<{ anio: number }>(
      `select coalesce(max(anio_escolar), extract(year from now())::int) as anio from seccion`,
    );
    const anioEscolar = anio[0].anio;

    const existente = await cliente.query(
      `select 1 from seccion
        where anio_escolar = $1 and grado = $2 and letra = $3`,
      [anioEscolar, grado, letra],
    );

    if (existente.rowCount) {
      duplicada = true;
      await cliente.query("rollback");
    } else {
      const { rows } = await cliente.query<{ id: string }>(
        `insert into seccion
           (anio_escolar, grado, letra, jornada, nombre, docente_id)
         values ($1, $2, $3, $4, $5, $6) returning id`,
        [anioEscolar, grado, letra, jornada, nombre || null, docenteId],
      );
      nuevoId = rows[0].id;

      const bloques = HORAS_POR_JORNADA[jornada];
      for (let dia = 1; dia <= 5; dia += 1) {
        for (const b of bloques) {
          await cliente.query(
            `insert into horario_seccion
               (seccion_id, dia_semana, bloque, entrada, salida)
             values ($1, $2, $3, $4, $5)`,
            [nuevoId, dia, b.bloque, b.entrada, b.salida],
          );
        }
      }

      await cliente.query("commit");
    }
  } catch (error) {
    await cliente.query("rollback").catch(() => {});
    throw error;
  } finally {
    cliente.release();
  }

  // redirect() lanza: nunca dentro del try/catch de la transacción.
  if (duplicada) redirect("/secciones?error=duplicada");

  revalidatePath("/secciones");
  redirect(`/secciones/${nuevoId}`);
}

/** Cambia el nombre o especialidad de una sección. */
export async function renombrarSeccion(formData: FormData) {
  await requerirRol(ADMINISTRA_SECCIONES);

  const seccionId = String(formData.get("seccionId") ?? "");
  if (!UUID.test(seccionId)) redirect("/secciones");

  const nombre = String(formData.get("nombre") ?? "").trim().slice(0, 60);

  await pool.query(`update seccion set nombre = $2 where id = $1`, [
    seccionId,
    nombre || null,
  ]);

  revalidatePath("/secciones");
  revalidatePath(`/secciones/${seccionId}`);
  redirect(`/secciones/${seccionId}`);
}

type Bloque = {
  dia: number;
  bloque: number;
  entrada: string;
  salida: string;
  tolerancia: number;
};

/** Guarda los bloques de la semana. Un par vacío significa «sin clase». */
export async function guardarHorario(
  _estado: { ok?: boolean; error?: string } | null,
  formData: FormData,
): Promise<{ ok?: boolean; error?: string } | null> {
  await requerirRol(ADMINISTRA_SECCIONES);

  const seccionId = String(formData.get("seccionId") ?? "");
  if (!UUID.test(seccionId)) return { error: "Sección inválida" };

  const bloques: Bloque[] = [];

  for (let dia = 1; dia <= 5; dia += 1) {
    for (let bloque = 1; bloque <= 2; bloque += 1) {
      const entrada = String(
        formData.get(`entrada-${dia}-${bloque}`) ?? "",
      ).trim();
      const salida = String(formData.get(`salida-${dia}-${bloque}`) ?? "").trim();
      const tolerancia = Number(formData.get(`tolerancia-${dia}-${bloque}`));

      if (!entrada && !salida) continue;

      if (!entrada || !salida) {
        return {
          error: `Completá la entrada y la salida del ${DIAS[dia - 1]} (${bloque === 1 ? "mañana" : "tarde"}), o dejá el bloque vacío.`,
        };
      }
      if (!HORA.test(entrada) || !HORA.test(salida)) {
        return { error: "Alguna hora no es válida" };
      }
      if (salida <= entrada) {
        return { error: `La salida del ${DIAS[dia - 1]} debe ser posterior a la entrada` };
      }
      if (!Number.isInteger(tolerancia) || tolerancia < 0 || tolerancia > 60) {
        return { error: "La tolerancia va de 0 a 60 minutos" };
      }

      bloques.push({ dia, bloque, entrada, salida, tolerancia });
    }
  }

  if (bloques.length === 0) {
    return { error: "La sección necesita al menos un bloque de clases" };
  }

  // Los bloques de un mismo día no se pueden pisar.
  for (let dia = 1; dia <= 5; dia += 1) {
    const delDia = bloques
      .filter((b) => b.dia === dia)
      .sort((a, b) => a.entrada.localeCompare(b.entrada));

    for (let i = 1; i < delDia.length; i += 1) {
      if (delDia[i].entrada < delDia[i - 1].salida) {
        return { error: `Los bloques del ${DIAS[dia - 1]} se solapan` };
      }
    }
  }

  const cliente = await pool.connect();

  try {
    await cliente.query("begin");
    await cliente.query(`delete from horario_seccion where seccion_id = $1`, [
      seccionId,
    ]);

    for (const b of bloques) {
      await cliente.query(
        `insert into horario_seccion
           (seccion_id, dia_semana, bloque, entrada, salida, tolerancia_min)
         values ($1, $2, $3, $4, $5, $6)`,
        [seccionId, b.dia, b.bloque, b.entrada, b.salida, b.tolerancia],
      );
    }

    await cliente.query("commit");
  } catch (error) {
    await cliente.query("rollback").catch(() => {});
    throw error;
  } finally {
    cliente.release();
  }

  revalidatePath(`/secciones/${seccionId}`);
  revalidatePath("/secciones");

  return { ok: true };
}

/** Edita la sección y regenera el horario si cambia la jornada (S1). */
export async function editarSeccion(formData: FormData) {
  await requerirRol(ADMINISTRA_SECCIONES);

  const id = String(formData.get("seccionId") ?? "");
  const grado = Number(formData.get("grado"));
  const letra = String(formData.get("letra") ?? "").trim().toUpperCase();
  const jornada = String(formData.get("jornada") ?? "");
  const nombre = String(formData.get("nombre") ?? "").trim();
  const docenteId = String(formData.get("docenteId") ?? "");

  const error = (clave: string) => `/secciones?error=${clave}`;

  if (!UUID.test(id)) redirect("/secciones");
  if (!Number.isInteger(grado) || grado < 1 || grado > 12) redirect(error("grado"));
  if (!/^[A-Z]$/.test(letra)) redirect(error("letra"));
  if (!JORNADAS.includes(jornada)) redirect(error("jornada"));
  if (nombre.length > 60) redirect(error("nombre"));
  if (!UUID.test(docenteId)) redirect(error("docente"));

  const orientador = await pool.query(
    `select 1 from usuario where id = $1 and rol = 'docente'`,
    [docenteId],
  );

  if (!orientador.rowCount) redirect(error("docente"));

  const cliente = await pool.connect();
  let cambioJornada = false;

  try {
    await cliente.query("begin");

    const { rows: actual } = await cliente.query<{ jornada: string }>(
      `select jornada::text as jornada from seccion where id = $1 for update`,
      [id],
    );

    if (!actual[0]) {
      await cliente.query("rollback");
      redirect("/secciones");
    }

    const duplicada = await cliente.query(
      `select 1 from seccion
        where anio_escolar = (select anio_escolar from seccion where id = $1)
          and grado = $2 and letra = $3 and id <> $1`,
      [id, grado, letra],
    );

    if (duplicada.rowCount) {
      await cliente.query("rollback");
      redirect(error("duplicada"));
    }

    await cliente.query(
      `update seccion
          set grado = $2, letra = $3, jornada = $4, nombre = $5, docente_id = $6
        where id = $1`,
      [id, grado, letra, jornada, nombre || null, docenteId],
    );

    cambioJornada = actual[0].jornada !== jornada;

    // La jornada manda sobre los bloques: si cambia, se rehacen (S1).
    if (cambioJornada) {
      await cliente.query(`delete from horario_seccion where seccion_id = $1`, [
        id,
      ]);

      for (let dia = 1; dia <= 5; dia += 1) {
        for (const b of HORAS_POR_JORNADA[jornada]) {
          await cliente.query(
            `insert into horario_seccion
               (seccion_id, dia_semana, bloque, entrada, salida)
             values ($1, $2, $3, $4, $5)`,
            [id, dia, b.bloque, b.entrada, b.salida],
          );
        }
      }
    }

    await cliente.query("commit");
  } catch (falso) {
    await cliente.query("rollback");
    throw falso;
  } finally {
    cliente.release();
  }

  revalidatePath("/secciones");
  redirect(`/secciones?ok=${cambioJornada ? "horario" : "editada"}`);
}

/** Borra la sección si está vacía; si tiene historia, la desactiva (S2). */
export async function estadoSeccion(formData: FormData) {
  await requerirRol(ADMINISTRA_SECCIONES);

  const id = String(formData.get("seccionId") ?? "");
  const accion = String(formData.get("accion") ?? "");

  if (!UUID.test(id)) redirect("/secciones");

  if (accion === "reactivar") {
    await pool.query(`update seccion set activa = true where id = $1`, [id]);
    revalidatePath("/secciones");
    redirect("/secciones?ok=reactivada");
  }

  const { rows } = await pool.query<{ matriculas: number; resumenes: number }>(
    `select (select count(*)::int from matricula where seccion_id = $1) as matriculas,
            (select count(*)::int from resumen_diario where seccion_id = $1) as resumenes`,
    [id],
  );

  if (!rows[0]) redirect("/secciones");

  if (rows[0].matriculas === 0 && rows[0].resumenes === 0) {
    await pool.query(`delete from seccion where id = $1`, [id]);
    revalidatePath("/secciones");
    redirect("/secciones?ok=eliminada");
  }

  await pool.query(`update seccion set activa = false where id = $1`, [id]);
  revalidatePath("/secciones");
  redirect(`/secciones?ok=desactivada&matriculas=${rows[0].matriculas}`);
}

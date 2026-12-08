"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { PoolClient } from "pg";
import { guardarFoto } from "@/lib/archivos";
import { generarCodigo, hashCodigo } from "@/lib/codigo";
import { textoConfig } from "@/lib/config";
import { pool } from "@/lib/db";
import {
  ADMINISTRA_MATRICULA,
  TOMA_FOTOS,
  VE_ESTUDIANTES,
  requerirRol,
} from "@/lib/permisos";
import type { ConCodigo, Rechazo, ResultadoImportacion } from "./tipos";

const NIE = /^\d{6,12}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Inserta estudiante, cuenta, código de activación y matrícula.
 * El PIN lo elige el estudiante al activar (R41).
 * Corre dentro de la transacción de quien llama.
 */
async function insertarEstudiante(
  cliente: PoolClient,
  datos: {
    nie: string;
    nombres: string;
    apellidos: string;
    seccionId: string;
    dominio: string;
    creadoPor: string;
  },
): Promise<{ estudianteId: string; codigo: string }> {
  const nombreCompleto = `${datos.nombres} ${datos.apellidos}`;

  const { rows: estudiante } = await cliente.query(
    `insert into estudiante (nie, email, nombres, apellidos)
     values ($1, $2, $3, $4) returning id`,
    [datos.nie, `${datos.nie}@${datos.dominio}`, datos.nombres, datos.apellidos],
  );
  const estudianteId = estudiante[0].id as string;

  const { rows: usuario } = await cliente.query(
    `insert into usuario (rol, nombre, estudiante_id)
     values ('estudiante', $1, $2) returning id`,
    [nombreCompleto, estudianteId],
  );
  const usuarioId = usuario[0].id as string;

  const codigo = generarCodigo();

  await cliente.query(
    `insert into codigo_activacion (usuario_id, hash, expira_en, creado_por)
     values ($1, $2, now() + interval '30 days', $3)`,
    [usuarioId, hashCodigo(codigo), datos.creadoPor],
  );

  await cliente.query(
    `insert into matricula (estudiante_id, seccion_id) values ($1, $2)`,
    [estudianteId, datos.seccionId],
  );

  return { estudianteId, codigo };
}

export async function crearEstudiante(
  _estado: {
    ok?: boolean;
    nombre?: string;
    codigo?: string;
    error?: string;
  } | null,
  formData: FormData,
): Promise<{
  ok?: boolean;
  nombre?: string;
  codigo?: string;
  error?: string;
} | null> {
  const admin = await requerirRol(ADMINISTRA_MATRICULA);

  const nie = String(formData.get("nie") ?? "").trim();
  const nombres = String(formData.get("nombres") ?? "").trim();
  const apellidos = String(formData.get("apellidos") ?? "").trim();
  const seccionId = String(formData.get("seccionId") ?? "");

  if (!NIE.test(nie)) return { error: "El NIE tiene que ser de 6 a 12 dígitos" };
  if (!nombres || !apellidos) return { error: "Completá nombres y apellidos" };
  if (!UUID.test(seccionId)) return { error: "Elegí una sección" };

  const cliente = await pool.connect();

  try {
    await cliente.query("begin");

    const existe = await cliente.query(
      `select 1 from estudiante where nie = $1`,
      [nie],
    );
    if (existe.rowCount) {
      await cliente.query("rollback");
      return { error: "Ya hay un estudiante con ese NIE" };
    }

    const seccion = await cliente.query(`select 1 from seccion where id = $1`, [
      seccionId,
    ]);
    if (!seccion.rowCount) {
      await cliente.query("rollback");
      return { error: "La sección no existe" };
    }

    const dominio = await textoConfig("correo.dominio", "clases.edu.sv");

    const { codigo } = await insertarEstudiante(cliente, {
      nie,
      nombres,
      apellidos,
      seccionId,
      dominio,
      creadoPor: admin.id,
    });

    await cliente.query("commit");
    revalidatePath("/estudiantes");

    return { ok: true, nombre: `${nombres} ${apellidos}`, codigo };
  } catch (error) {
    await cliente.query("rollback").catch(() => {});
    return { error: (error as Error).message };
  } finally {
    cliente.release();
  }
}

function celdas(linea: string): string[] {
  return linea.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
}

/**
 * Importa un CSV con cabecera: nie,nombres,apellidos,seccion
 * La sección se escribe como 1A, 1° A o 1 A.
 * Cada fila es atómica: si falla, no deja estudiante a medias.
 */
export async function importarEstudiantes(
  _estado: ResultadoImportacion | null,
  formData: FormData,
): Promise<ResultadoImportacion> {
  const admin = await requerirRol(ADMINISTRA_MATRICULA);

  const archivo = formData.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return {
      importados: 0,
      codigos: [],
      rechazados: [],
      error: "Elegí un archivo CSV",
    };
  }

  const texto = await archivo.text();
  const lineas = texto
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lineas.length === 0) {
    return {
      importados: 0,
      codigos: [],
      rechazados: [],
      error: "El archivo está vacío",
    };
  }

  const dominio = await textoConfig("correo.dominio", "clases.edu.sv");

  const { rows: secciones } = await pool.query<{
    id: string;
    grado: number;
    letra: string;
  }>(`select id, grado, letra from seccion`);

  const mapaSecciones = new Map<string, string>();
  for (const s of secciones) {
    mapaSecciones.set(`${s.grado}${s.letra.toUpperCase()}`, s.id);
  }

  let inicio = 0;
  if (/nie/i.test(celdas(lineas[0])[0] ?? "")) inicio = 1;

  let importados = 0;
  const codigos: ConCodigo[] = [];
  const rechazados: Rechazo[] = [];

  for (let i = inicio; i < lineas.length; i += 1) {
    const numeroLinea = i + 1;
    const partes = celdas(lineas[i]);

    if (partes.length < 4) {
      rechazados.push({ linea: numeroLinea, motivo: "Faltan columnas" });
      continue;
    }

    const [nie, nombres, apellidos, seccionTexto] = partes;

    if (!NIE.test(nie)) {
      rechazados.push({ linea: numeroLinea, motivo: `NIE inválido: ${nie}` });
      continue;
    }
    if (!nombres || !apellidos) {
      rechazados.push({
        linea: numeroLinea,
        motivo: "Faltan nombres o apellidos",
      });
      continue;
    }

    const clave = seccionTexto.toUpperCase().replace(/[°\s]/g, "");
    const seccionId = mapaSecciones.get(clave);
    if (!seccionId) {
      rechazados.push({
        linea: numeroLinea,
        motivo: `La sección ${seccionTexto} no existe`,
      });
      continue;
    }

    const cliente = await pool.connect();
    try {
      await cliente.query("begin");

      const existe = await cliente.query(
        `select 1 from estudiante where nie = $1`,
        [nie],
      );
      if (existe.rowCount) {
        await cliente.query("rollback");
        rechazados.push({
          linea: numeroLinea,
          motivo: `NIE ya registrado: ${nie}`,
        });
        continue;
      }

      const { codigo } = await insertarEstudiante(cliente, {
        nie,
        nombres,
        apellidos,
        seccionId,
        dominio,
        creadoPor: admin.id,
      });

      await cliente.query("commit");
      importados += 1;
      codigos.push({ nombre: `${nombres} ${apellidos}`, nie, codigo });
    } catch (error) {
      await cliente.query("rollback").catch(() => {});
      rechazados.push({ linea: numeroLinea, motivo: (error as Error).message });
    } finally {
      cliente.release();
    }
  }

  revalidatePath("/estudiantes");

  return { importados, codigos, rechazados };
}

/** Guarda la foto del estudiante. Llega ya recortada y reducida. */
export async function subirFoto(
  _estado: { ok?: boolean; error?: string } | null,
  formData: FormData,
): Promise<{ ok?: boolean; error?: string } | null> {
  await requerirRol(ADMINISTRA_MATRICULA);

  const estudianteId = String(formData.get("estudianteId") ?? "");
  if (!UUID.test(estudianteId)) return { error: "Estudiante inválido" };

  const archivo = formData.get("foto");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { error: "Elegí una foto" };
  }
  if (!archivo.type.startsWith("image/")) {
    return { error: "El archivo no es una imagen" };
  }
  if (archivo.size > 3_000_000) {
    return { error: "La foto supera los 3 MB" };
  }

  const existe = await pool.query(`select 1 from estudiante where id = $1`, [
    estudianteId,
  ]);
  if (!existe.rowCount) return { error: "El estudiante no existe" };

  try {
    const clave = await guardarFoto(
      estudianteId,
      Buffer.from(await archivo.arrayBuffer()),
    );

    // se sobrescribe <uuid>.jpg: un solo archivo por estudiante
    await pool.query(
      `update estudiante
          set foto_key = $2, foto_actualizada_en = now()
        where id = $1`,
      [estudianteId, clave],
    );
  } catch {
    return { error: "No se pudo guardar la foto" };
  }

  revalidatePath(`/estudiantes/${estudianteId}`);
  revalidatePath("/estudiantes");

  return { ok: true };
}

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Edita los datos del estudiante. Si el correo era el institucional, lo rehace. */
export async function editarEstudiante(formData: FormData) {
  await requerirRol(VE_ESTUDIANTES);

  const id = String(formData.get("estudianteId") ?? "");
  const nie = String(formData.get("nie") ?? "").trim();
  const nombres = String(formData.get("nombres") ?? "").trim();
  const apellidos = String(formData.get("apellidos") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const nacimiento = String(formData.get("fechaNacimiento") ?? "").trim();

  const error = (clave: string) => `/estudiantes?error=${clave}`;

  if (!UUID.test(id)) redirect("/estudiantes");
  if (!NIE.test(nie)) redirect(error("nie"));
  if (nombres.length < 2 || apellidos.length < 2) redirect(error("nombre"));
  if (!CORREO.test(email)) redirect(error("correo"));

  const { rows: actual } = await pool.query<{ nie: string; email: string }>(
    `select nie, email from estudiante where id = $1`,
    [id],
  );

  if (!actual[0]) redirect("/estudiantes");

  // El correo institucional se arma con el NIE: si no lo tocaron, se rehace.
  const viejo = actual[0];
  const dominio = viejo.email.split("@")[1] ?? "";
  const correo =
    dominio &&
    correoInstitucional(viejo.nie, dominio) === viejo.email &&
    nie !== viejo.nie
      ? correoInstitucional(nie, dominio)
      : email;

  try {
    await pool.query(
      `update estudiante
          set nie = $2, nombres = $3, apellidos = $4, email = $5,
              fecha_nacimiento = $6
        where id = $1`,
      [id, nie, nombres, apellidos, correo, nacimiento || null],
    );
  } catch (fallo) {
    const codigo = (fallo as { code?: string }).code;
    redirect(error(codigo === "23505" ? "duplicado" : "general"));
  }

  revalidatePath("/estudiantes");
  redirect("/estudiantes?ok=editada");
}

function correoInstitucional(nie: string, dominio: string) {
  return `${nie}@${dominio}`;
}

/** Cambia al estudiante de sección: cierra la matrícula y abre la nueva. */
export async function cambiarSeccionEstudiante(formData: FormData) {
  await requerirRol(VE_ESTUDIANTES);

  const id = String(formData.get("estudianteId") ?? "");
  const seccionId = String(formData.get("seccionId") ?? "");

  if (!UUID.test(id) || !UUID.test(seccionId)) redirect("/estudiantes");

  const { rows: seccion } = await pool.query(
    `select 1 from seccion where id = $1 and activa`,
    [seccionId],
  );

  if (!seccion[0]) redirect("/estudiantes?error=seccion");

  const cliente = await pool.connect();

  try {
    await cliente.query("begin");
    await cliente.query(
      `update matricula set estado = 'cerrada'
        where estudiante_id = $1 and estado = 'activa'`,
      [id],
    );
    await cliente.query(
      `insert into matricula (estudiante_id, seccion_id) values ($1, $2)`,
      [id, seccionId],
    );
    await cliente.query("commit");
  } catch (fallo) {
    await cliente.query("rollback");
    throw fallo;
  } finally {
    cliente.release();
  }

  revalidatePath("/estudiantes");
  redirect("/estudiantes?ok=seccion");
}

/** Borra el estudiante si no tiene historia; si tiene, lo desactiva. */
export async function estadoEstudiante(formData: FormData) {
  await requerirRol(ADMINISTRA_MATRICULA);

  const id = String(formData.get("estudianteId") ?? "");
  const accion = String(formData.get("accion") ?? "");

  if (!UUID.test(id)) redirect("/estudiantes");

  if (accion === "reactivar") {
    await pool.query(`update estudiante set activo = true where id = $1`, [id]);
    revalidatePath("/estudiantes");
    redirect("/estudiantes?ok=reactivado");
  }

  const { rows } = await pool.query<{
    marcas: number;
    matriculas: number;
    participaciones: number;
    carnets: number;
  }>(
    `select (select count(*)::int from marca where estudiante_id = $1) as marcas,
            (select count(*)::int from matricula where estudiante_id = $1) as matriculas,
            (select count(*)::int from participacion where estudiante_id = $1) as participaciones,
            (select count(*)::int from carnet where estudiante_id = $1) as carnets`,
    [id],
  );

  const historia = rows[0];
  if (!historia) redirect("/estudiantes");

  const tieneHistoria =
    historia.marcas + historia.matriculas + historia.participaciones +
      historia.carnets >
    0;

  if (!tieneHistoria) {
    await pool.query(`delete from estudiante where id = $1`, [id]);
    revalidatePath("/estudiantes");
    redirect("/estudiantes?ok=eliminado");
  }

  await pool.query(`update estudiante set activo = false where id = $1`, [id]);
  revalidatePath("/estudiantes");
  redirect(`/estudiantes?ok=desactivado&marcas=${historia.marcas}`);
}

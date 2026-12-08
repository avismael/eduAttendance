import { pool } from "./db";
import { aMinutos } from "./horario";

export type BloqueHorario = {
  bloque: number;
  entrada: string;
  salida: string;
  tolerancia: number;
};

export type MarcaDia = {
  bloque: number;
  tipo: "entrada" | "salida";
  hora: string;
};

export type FilaDia = {
  estudiante_id: string;
  nie: string;
  apellidos: string;
  nombres: string;
  seccion_id: string;
  grado: number;
  letra: string;
  seccion_nombre: string | null;
  horarios: BloqueHorario[];
  marcas: MarcaDia[];
};

export type EstadoDia = "presente" | "tarde" | "ausente";

/** Estudiantes con clase ese día, con su horario y sus marcas. */
export async function filasDelDia(fecha: string): Promise<FilaDia[]> {
  const { rows } = await pool.query<FilaDia>(
    `select e.id as estudiante_id, e.nie, e.apellidos, e.nombres,
            s.id as seccion_id, s.grado, s.letra, s.nombre as seccion_nombre,
            (select json_agg(json_build_object(
                      'bloque', h.bloque,
                      'entrada', to_char(h.entrada, 'HH24:MI'),
                      'salida', to_char(h.salida, 'HH24:MI'),
                      'tolerancia', h.tolerancia_min) order by h.bloque)
               from horario_seccion h
              where h.seccion_id = s.id
                and h.dia_semana = extract(isodow from $1::date)) as horarios,
            (select coalesce(json_agg(json_build_object(
                      'bloque', m.bloque,
                      'tipo', m.tipo::text,
                      'hora', to_char(m.ocurrida_en at time zone 'America/El_Salvador', 'HH24:MI'))), '[]'::json)
               from marca m
              where m.estudiante_id = e.id and m.fecha = $1 and m.anulada_en is null) as marcas
       from matricula ma
       join estudiante e on e.id = ma.estudiante_id
       join seccion s on s.id = ma.seccion_id
      where ma.estado = 'activa'
        and exists (select 1 from horario_seccion h
                     where h.seccion_id = s.id
                       and h.dia_semana = extract(isodow from $1::date))
      order by s.grado, s.letra, e.apellidos, e.nombres`,
    [fecha],
  );

  return rows;
}

export function estadoEstudiante(fila: FilaDia): EstadoDia {
  const entradas = fila.marcas.filter((m) => m.tipo === "entrada");
  if (entradas.length === 0) return "ausente";

  const tarde = entradas.some((marca) => {
    const horario = fila.horarios.find((h) => h.bloque === marca.bloque);
    if (!horario) return false;
    return aMinutos(marca.hora) > aMinutos(horario.entrada) + horario.tolerancia;
  });

  return tarde ? "tarde" : "presente";
}

/** Bloques con entrada marcada, sin salida y con la ventana ya cerrada. */
export function pendientesDeSalida(fila: FilaDia, ahora: string, cierre: number) {
  const pendientes: BloqueHorario[] = [];

  for (const horario of fila.horarios) {
    const entrada = fila.marcas.find(
      (m) => m.bloque === horario.bloque && m.tipo === "entrada",
    );
    const salida = fila.marcas.find(
      (m) => m.bloque === horario.bloque && m.tipo === "salida",
    );

    if (!entrada || salida) continue;

    const cierra = aMinutos(horario.salida) + cierre;
    if (aMinutos(ahora) > cierra) pendientes.push(horario);
  }

  return pendientes;
}

export type PermisoDia = { desde: string; hasta: string | null };

/**
 * Salidas antes de la hora del bloque que ningún permiso validado cubre.
 * R12: sin permiso, dirección tiene que enterarse.
 */
export function salidasSinPermiso(fila: FilaDia, permisos: PermisoDia[]) {
  const salidas: { bloque: BloqueHorario; hora: string }[] = [];

  for (const horario of fila.horarios) {
    const salida = fila.marcas.find(
      (m) => m.bloque === horario.bloque && m.tipo === "salida",
    );

    if (!salida) continue;
    if (aMinutos(salida.hora) >= aMinutos(horario.salida)) continue;

    const cubierta = permisos.some(
      (permiso) =>
        aMinutos(permiso.desde) <= aMinutos(salida.hora) &&
        (!permiso.hasta || aMinutos(permiso.hasta) >= aMinutos(salida.hora)),
    );

    if (!cubierta) salidas.push({ bloque: horario, hora: salida.hora });
  }

  return salidas;
}

/** Hora actual del centro en HH:MM. */
export async function ahoraEnElCentro(): Promise<string> {
  const { rows } = await pool.query<{ hora: string }>(
    `select to_char(now() at time zone 'America/El_Salvador', 'HH24:MI') as hora`,
  );
  return rows[0].hora;
}

/** Fecha de hoy en el centro, YYYY-MM-DD. */
export async function hoyEnElCentro(): Promise<string> {
  const { rows } = await pool.query<{ fecha: string }>(
    `select (now() at time zone 'America/El_Salvador')::date::text as fecha`,
  );
  return rows[0].fecha;
}

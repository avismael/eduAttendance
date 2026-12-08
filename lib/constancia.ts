import { generarCodigo } from "./codigo";
import { numeroConfig } from "./config";
import { pool } from "./db";

export type Constancia = {
  id: string;
  codigo: string;
  horas: number;
  requeridas: number | null;
  emitida_en: Date;
};

/** Horas acreditadas del estudiante: sesiones en cierres aprobados + ajustes. */
export async function horasAcreditadas(estudianteId: string): Promise<number> {
  const { rows } = await pool.query<{ total: string }>(
    `select coalesce(sum(horas_sesiones + horas_ajustes), 0)::text as total
       from v_horas_acreditadas
      where estudiante_id = $1`,
    [estudianteId],
  );
  return Number(rows[0]?.total ?? 0);
}

/**
 * Devuelve la constancia vigente y la emite si no existe.
 * Actualiza las horas con el total acreditado del momento.
 */
export async function constanciaDe(
  estudianteId: string,
  emitidaPor: string | null,
): Promise<Constancia | null> {
  const buscar = async (): Promise<Constancia | null> => {
    const { rows } = await pool.query<Constancia>(
      `select id, codigo, horas, requeridas, emitida_en
         from constancia
        where estudiante_id = $1 and anulada_en is null`,
      [estudianteId],
    );
    return rows[0] ?? null;
  };

  const horas = await horasAcreditadas(estudianteId);
  const existente = await buscar();

  if (existente) {
    if (Number(existente.horas) !== horas) {
      await pool.query(`update constancia set horas = $2 where id = $1`, [
        existente.id,
        horas,
      ]);
      return { ...existente, horas };
    }
    return existente;
  }

  const codigo = generarCodigo();

  await pool.query(
    `insert into constancia (estudiante_id, codigo, horas, emitida_por)
     values ($1, $2, $3, $4)
     on conflict (estudiante_id) where anulada_en is null do nothing`,
    [estudianteId, codigo, horas, emitidaPor],
  );

  return buscar();
}

/**
 * Horas requeridas del estudiante: la suma de las horas de sus proyectos.
 * Si no tiene proyectos con horas definidas, cae en la config del centro.
 */
export async function horasRequeridasDe(estudianteId: string): Promise<number> {
  const { rows } = await pool.query<{ total: string | null }>(
    `select sum(pr.horas_requeridas)::text as total
       from participacion p
       join proyecto pr on pr.id = p.proyecto_id
      where p.estudiante_id = $1`,
    [estudianteId],
  );

  const total = Number(rows[0]?.total ?? 0);
  return total > 0 ? total : numeroConfig("servicio.horas_requeridas", 100);
}

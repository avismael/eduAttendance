import { generarCodigo } from "./codigo";
import { pool } from "./db";

export type CarnetVigente = {
  id: string;
  codigo: string;
  layout: Record<string, unknown>;
};

type Fila = {
  id: string;
  codigo: string;
  layout: Record<string, unknown>;
};

/**
 * Devuelve el carnet vigente del estudiante y, si no tiene, lo emite
 * con la plantilla publicada. Es idempotente: dos pedidos seguidos no
 * crean dos carnets.
 */
export async function carnetDe(
  estudianteId: string,
  emitidoPor: string | null,
): Promise<CarnetVigente | null> {
  const buscar = async (): Promise<Fila | null> => {
    const { rows } = await pool.query<Fila>(
      `select c.id, c.codigo, p.layout
         from carnet c
         join plantilla_carnet p on p.id = c.plantilla_id
        where c.estudiante_id = $1 and c.revocado_en is null`,
      [estudianteId],
    );
    return rows[0] ?? null;
  };

  const existente = await buscar();
  if (existente) {
    return {
      id: existente.id,
      codigo: existente.codigo,
      layout: existente.layout,
    };
  }

  const { rows: plantillas } = await pool.query<{
    id: string;
    layout: Record<string, unknown>;
  }>(
    `select id, layout
       from plantilla_carnet
      where estado = 'publicada'
      order by version desc
      limit 1`,
  );

  const plantilla = plantillas[0];
  if (!plantilla) return null;

  const codigo = generarCodigo();

  await pool.query(
    `insert into carnet (estudiante_id, codigo, plantilla_id, emitido_por)
     values ($1, $2, $3, $4)
     on conflict (estudiante_id) where revocado_en is null do nothing`,
    [estudianteId, codigo, plantilla.id, emitidoPor],
  );

  const creado = await buscar();
  if (!creado) return null;

  return { id: creado.id, codigo: creado.codigo, layout: creado.layout };
}

/** Enmascara el NIE para la página pública: solo los últimos cuatro. */
export function nieEnmascarado(nie: string): string {
  return `•••• ${nie.slice(-4)}`;
}

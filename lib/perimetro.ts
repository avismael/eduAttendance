import type { Pool } from "pg";

/**
 * Centro y radio del perímetro del centro educativo.
 *
 * La pantalla de configuración solo editaba una fila existente: en una
 * instalación nueva no hay campus, el UPDATE afectaba cero filas y la acción
 * igual respondía «guardado». Esto crea el campus cuando falta y devuelve el
 * resultado real de la escritura.
 */
export type Perimetro = { lat: number; lng: number; radio: number };

const NOMBRE_POR_DEFECTO = "Campus";

export async function guardarPerimetro(
  pool: Pool,
  { lat, lng, radio }: Perimetro,
): Promise<{ creado: boolean }> {
  const cliente = await pool.connect();

  try {
    await cliente.query("begin");
    // Dos pestañas guardando a la vez no deben crear dos campus.
    await cliente.query(
      "select pg_advisory_xact_lock(hashtext('eduattendance-campus'))",
    );

    const { rowCount } = await cliente.query(
      `update lugar
          set geometria = ST_SetSRID(
                ST_MakePoint($1::double precision, $2::double precision),
                4326
              ),
              radio_m = $3
        where tipo = 'campus' and activo`,
      [lng, lat, radio],
    );

    let creado = false;

    if (!rowCount) {
      await cliente.query(
        `insert into lugar (nombre, tipo, geometria, radio_m, secreto_qr)
         values (
           $4,
           'campus',
           ST_SetSRID(
             ST_MakePoint($1::double precision, $2::double precision),
             4326
           ),
           $3,
           encode(gen_random_bytes(32), 'hex')
         )`,
        [lng, lat, radio, NOMBRE_POR_DEFECTO],
      );
      creado = true;
    }

    await cliente.query("commit");
    return { creado };
  } catch (error) {
    await cliente.query("rollback").catch(() => {});
    throw error;
  } finally {
    cliente.release();
  }
}

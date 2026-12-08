import { pool } from "./db";

/** Lee un valor numérico de `configuracion`, con respaldo. */
export async function numeroConfig(
  clave: string,
  porDefecto: number,
): Promise<number> {
  const { rows } = await pool.query<{ valor: unknown }>(
    "select valor from configuracion where clave = $1",
    [clave],
  );

  const valor = rows[0]?.valor;
  return typeof valor === "number" ? valor : porDefecto;
}

/** Lee un valor de texto de `configuracion`, con respaldo. */
export async function textoConfig(
  clave: string,
  porDefecto: string,
): Promise<string> {
  const { rows } = await pool.query<{ valor: unknown }>(
    "select valor from configuracion where clave = $1",
    [clave],
  );

  const valor = rows[0]?.valor;
  return typeof valor === "string" && valor ? valor : porDefecto;
}

/** Ventana de marcado: apertura antes de clases y cierre después de la salida. */
export async function limitesHorario() {
  const [apertura, cierre] = await Promise.all([
    numeroConfig("horario.apertura_min", 15),
    numeroConfig("horario.cierre_min", 30),
  ]);

  return { apertura, cierre };
}

/** Total de días lectivos del año, definido por dirección. */
export async function diasLectivos(): Promise<number> {
  return numeroConfig("calendario.dias_lectivos", 200);
}

/**
 * Aplica las migraciones de db/migrations en orden.
 *
 * - Idempotente: la tabla `migraciones` guarda lo ya aplicado.
 * - Cada archivo corre en su propia transacción: si falla, no deja
 *   el esquema a medias.
 * - Espera hasta 30 s a que la base acepte conexiones (arranque de Docker).
 */
import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { Pool } from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL");
  process.exit(1);
}

const dir = resolve(process.env.MIGRATIONS_DIR ?? "db/migrations");
const pool = new Pool({ connectionString: url, max: 1 });

async function esperarBase(limiteMs = 30_000) {
  const fin = Date.now() + limiteMs;
  for (;;) {
    try {
      const cliente = await pool.connect();
      await cliente.query("select 1");
      cliente.release();
      return;
    } catch (error) {
      if (Date.now() > fin) throw error;
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
}

await esperarBase();

await pool.query(`
  create table if not exists migraciones (
    id         text primary key,
    aplicada_en timestamptz not null default now()
  )
`);

const archivos = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
let aplicadas = 0;

for (const archivo of archivos) {
  const { rowCount } = await pool.query(
    "select 1 from migraciones where id = $1",
    [archivo],
  );

  if (rowCount) {
    console.log(`=  ${archivo} (ya aplicada)`);
    continue;
  }

  const sql = await readFile(join(dir, archivo), "utf8");
  const cliente = await pool.connect();

  try {
    await cliente.query("begin");
    await cliente.query(sql);
    await cliente.query("insert into migraciones (id) values ($1)", [archivo]);
    await cliente.query("commit");
    aplicadas += 1;
    console.log(`+  ${archivo}`);
  } catch (error) {
    await cliente.query("rollback").catch(() => {});
    console.error(`x  ${archivo}`);
    throw error;
  } finally {
    cliente.release();
  }
}

await pool.end();
console.log(
  aplicadas
    ? `${aplicadas} migración(es) aplicada(s)`
    : "Sin migraciones pendientes",
);

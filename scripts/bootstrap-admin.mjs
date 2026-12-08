/**
 * Crea la primera cuenta de Dirección en una instalación de producción vacía.
 *
 * Es idempotente: si ya existe cualquier cuenta con rol `direccion`, no cambia
 * usuarios ni contraseñas. Las credenciales solo llegan por variables de
 * entorno y nunca se imprimen en los logs.
 */
import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { Pool } from "pg";

const scryptAsync = promisify(scrypt);
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CLAVE_MINIMA = 10;

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL");
  process.exit(1);
}

async function hashear(secreto) {
  const sal = randomBytes(16);
  const clave = await scryptAsync(secreto.normalize("NFKC"), sal, 64, {
    N: 16384,
    r: 8,
    p: 1,
  });

  return `v1$${sal.toString("hex")}$${clave.toString("hex")}`;
}

function leerCuentaInicial() {
  const nombre = (process.env.INITIAL_ADMIN_NAME ?? "").trim();
  const email = (process.env.INITIAL_ADMIN_EMAIL ?? "").trim().toLowerCase();
  const clave = process.env.INITIAL_ADMIN_PASSWORD ?? "";

  if (nombre.length < 3) {
    throw new Error("INITIAL_ADMIN_NAME debe tener al menos 3 caracteres");
  }
  if (!CORREO.test(email)) {
    throw new Error("INITIAL_ADMIN_EMAIL no es un correo válido");
  }
  if (clave.length < CLAVE_MINIMA) {
    throw new Error(
      `INITIAL_ADMIN_PASSWORD debe tener al menos ${CLAVE_MINIMA} caracteres`,
    );
  }

  return { nombre, email, clave };
}

const pool = new Pool({ connectionString: url, max: 1 });
const cliente = await pool.connect();
let creada = false;

try {
  await cliente.query("begin");
  await cliente.query(
    "select pg_advisory_xact_lock(hashtext('eduattendance-bootstrap-admin'))",
  );

  const existente = await cliente.query(
    "select 1 from usuario where rol = 'direccion' limit 1",
  );

  if (existente.rowCount) {
    await cliente.query("commit");
    console.log("La instalación ya tiene una cuenta de Dirección; sin cambios");
  } else {
    const { nombre, email, clave } = leerCuentaInicial();
    const hash = await hashear(clave);
    const { rows } = await cliente.query(
      `insert into usuario (rol, nombre, email)
       values ('direccion', $1, $2)
       returning id`,
      [nombre, email],
    );

    await cliente.query(
      `insert into credencial (usuario_id, tipo, hash)
       values ($1, 'password', $2)`,
      [rows[0].id, hash],
    );

    await cliente.query("commit");
    creada = true;
  }
} catch (error) {
  await cliente.query("rollback").catch(() => {});
  throw error;
} finally {
  cliente.release();
  await pool.end();
}

if (creada) console.log("Cuenta inicial de Dirección creada");

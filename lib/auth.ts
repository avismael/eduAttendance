import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

// promisify toma la sobrecarga sin opciones; se declara la firma que usamos.
const scryptAsync = promisify(scrypt) as (
  password: string | Buffer,
  salt: string | Buffer,
  keylen: number,
  options: { N: number; r: number; p: number },
) => Promise<Buffer>;

// Parámetros de scrypt. Subirlos exige migrar los hashes existentes.
const N = 16384;
const R = 8;
const P = 1;
const LARGO = 64;

export type TipoCredencial = "pin" | "password";

/**
 * Formato: v1$<sal en hex>$<hash en hex>
 * El prefijo permite cambiar de algoritmo sin adivinar el formato.
 */
export async function hashear(secreto: string): Promise<string> {
  const sal = randomBytes(16);
  const clave = await scryptAsync(secreto.normalize("NFKC"), sal, LARGO, {
    N,
    r: R,
    p: P,
  });

  return `v1$${sal.toString("hex")}$${clave.toString("hex")}`;
}

export async function verificar(
  secreto: string,
  almacenado: string,
): Promise<boolean> {
  const [version, salHex, claveHex] = almacenado.split("$");
  if (version !== "v1" || !salHex || !claveHex) return false;

  const sal = Buffer.from(salHex, "hex");
  const esperado = Buffer.from(claveHex, "hex");

  const calculado = await scryptAsync(
    secreto.normalize("NFKC"),
    sal,
    esperado.length,
    { N, r: R, p: P },
  );

  return (
    calculado.length === esperado.length &&
    timingSafeEqual(calculado, esperado)
  );
}

/** Token de sesión: 32 bytes al azar, seguro para URL. */
export function tokenSesion(): string {
  return randomBytes(32).toString("base64url");
}

/** En la base nunca se guarda el token, solo su hash. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

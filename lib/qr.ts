import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { pool } from "./db";

export const SEGUNDOS_PERIODO = 30;

/** El cookie vive dos períodos: el actual y el anterior. */
export const COOKIE_QR = "asistencia_qr";

export function periodoActual(ahora = Date.now()): number {
  return Math.floor(ahora / (SEGUNDOS_PERIODO * 1000));
}

export function segundosRestantes(ahora = Date.now()): number {
  return SEGUNDOS_PERIODO - Math.floor((ahora % (SEGUNDOS_PERIODO * 1000)) / 1000);
}

/** Firma corta del lugar para ese período. Sin el secreto no se puede fabricar. */
export function firmaLugar(
  secreto: string,
  lugarId: string,
  periodo: number,
): string {
  return createHmac("sha256", secreto)
    .update(`${lugarId}:${periodo}`)
    .digest("hex")
    .slice(0, 16);
}

/** Vale el período actual y el anterior, para tolerar el cambio justo. */
export function tokenValido(
  secreto: string,
  lugarId: string,
  periodo: number,
  firma: string,
  ahora = Date.now(),
): boolean {
  const actual = periodoActual(ahora);
  if (periodo !== actual && periodo !== actual - 1) return false;

  const esperada = firmaLugar(secreto, lugarId, periodo);
  return esperada.length === firma.length && esperada === firma;
}

export type QrVigente = { lugarId: string; periodo: number; segundos: number };

/** Lee el cookie del QR y lo valida contra el secreto del lugar. */
export async function qrVigente(): Promise<QrVigente | null> {
  const jar = await cookies();
  const valor = jar.get(COOKIE_QR)?.value;
  if (!valor) return null;

  const [lugarId, periodoTexto, firma] = valor.split(":");
  const periodo = Number(periodoTexto);
  if (!lugarId || !Number.isInteger(periodo) || !firma) return null;

  const { rows } = await pool.query<{ secreto_qr: string }>(
    `select secreto_qr from lugar where id = $1 and activo`,
    [lugarId],
  );

  const lugar = rows[0];
  if (!lugar) return null;
  if (!tokenValido(lugar.secreto_qr, lugarId, periodo, firma)) return null;

  return { lugarId, periodo, segundos: segundosRestantes() };
}

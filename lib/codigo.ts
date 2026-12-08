import { randomInt } from "node:crypto";
import { hashToken } from "./auth";

// Sin 0/O ni 1/I/L: el código se dicta y se copia a mano.
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function formatear(crudo: string): string {
  return `${crudo.slice(0, 4)}-${crudo.slice(4)}`;
}

export function generarCodigo(): string {
  let crudo = "";
  for (let i = 0; i < 8; i += 1) {
    crudo += ALFABETO[randomInt(0, ALFABETO.length)];
  }
  return formatear(crudo);
}

/** Acepta "abcd2345", "ABCD-2345" o "abcd 2345". */
export function normalizarCodigo(texto: string): string {
  const limpio = texto.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return limpio.length === 8 ? formatear(limpio) : limpio;
}

export function hashCodigo(codigo: string): string {
  return hashToken(normalizarCodigo(codigo));
}

const OBVIOS = new Set([
  "000000",
  "111111",
  "222222",
  "333333",
  "444444",
  "555555",
  "666666",
  "777777",
  "888888",
  "999999",
  "123456",
  "654321",
  "121212",
  "112233",
]);

/** Devuelve el problema del PIN, o null si sirve. */
export function problemaPin(pin: string): string | null {
  if (!/^\d{6}$/.test(pin)) return "El PIN tiene que ser de 6 dígitos";
  if (OBVIOS.has(pin)) return "Elegí un PIN menos obvio";
  return null;
}

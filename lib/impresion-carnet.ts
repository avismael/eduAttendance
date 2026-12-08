import { ALTO, ANCHO } from "./plantilla";

export const ROLES_CARNET = ["direccion", "coordinacion", "docente", "subdirector"];
export const puedeExportarPng = (rol: string) => rol === "direccion";
export const TAMANO_CARNET = `${ANCHO}mm ${ALTO}mm`;

function origenHttp(valor: string): string | null {
  try {
    const url = new URL(valor);
    if ((url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password) {
      return url.origin;
    }
  } catch {
    return null;
  }
  return null;
}

export function origenCarnet(headers: Headers, sugerido?: string) {
  const host = headers.get("host") ?? "localhost:3000";
  const protocolo = headers.get("x-forwarded-proto") === "https" ? "https" : "http";
  return origenHttp(process.env.CARNET_PUBLIC_URL ?? "")
    ?? origenHttp(sugerido ?? "")
    ?? origenHttp(`${protocolo}://${host}`)
    ?? "http://localhost:3000";
}

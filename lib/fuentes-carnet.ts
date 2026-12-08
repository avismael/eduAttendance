export const LIMITE_FUENTE = 950_000;
export const FORMATOS_FUENTE = ["woff2", "woff", "ttf", "otf"] as const;
export type FormatoFuente = (typeof FORMATOS_FUENTE)[number];
export type FuenteArchivo = `fuente-${string}.${FormatoFuente}`;

const PATRON_FUENTE = /^fuente-([A-Za-z0-9_-]{1,60})--[a-f0-9]{24}\.(woff2|woff|ttf|otf)$/;

export function esFuenteArchivo(valor: unknown): valor is FuenteArchivo {
  return typeof valor === "string" && PATRON_FUENTE.test(valor);
}

export function nombreFuente(archivo: FuenteArchivo): string {
  return PATRON_FUENTE.exec(archivo)?.[1].replaceAll("_", " ") ?? archivo;
}

export function estiloFuentes(archivos: readonly FuenteArchivo[]): string {
  return [...new Set(archivos)].filter(esFuenteArchivo).map((archivo) =>
    `@font-face{font-family:"${archivo}";src:url("/api/plantilla/fuentes/${archivo}");font-display:swap;}`,
  ).join("\n");
}

/** Cómo se nombra una sección en pantalla. */

export function etiquetaSeccion(seccion: {
  grado: number;
  letra: string;
  nombre?: string | null;
}): string {
  const base = `${seccion.grado}° ${seccion.letra}`;
  const nombre = seccion.nombre?.trim();
  return nombre ? `${base} · ${nombre}` : base;
}

export function seccionTexto(usuario: {
  grado: number | null;
  letra: string | null;
  jornada: string | null;
  seccion_nombre: string | null;
}): string | null {
  if (!usuario.grado || !usuario.letra) return null;

  const base = `${usuario.grado}° ${usuario.letra}`;

  if (usuario.seccion_nombre) return `${base} · ${usuario.seccion_nombre}`;
  if (usuario.jornada) return `${base} · ${capitalizar(usuario.jornada)}`;

  return base;
}

export function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

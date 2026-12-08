import { notFound, redirect } from "next/navigation";
import { pool } from "./db";
import { usuarioActual, type UsuarioSesion } from "./sesion";

export const ADMINISTRA_SECCIONES = ["direccion", "coordinacion"];

// La matrícula la mantiene dirección (D38).
export const ADMINISTRA_MATRICULA = ["direccion"];

// Ver fichas y tomar fotos: dirección y coordinación.
export const VE_ESTUDIANTES = ["direccion", "coordinacion"];
export const TOMA_FOTOS = ["direccion", "coordinacion"];

/** Devuelve el usuario o manda a entrar. */
export async function requerirSesion(): Promise<UsuarioSesion> {
  const usuario = await usuarioActual();
  if (!usuario) redirect("/entrar");
  return usuario;
}

/** Devuelve el usuario o lo saca si no tiene el rol. */
export async function requerirRol(roles: string[]): Promise<UsuarioSesion> {
  const usuario = await requerirSesion();
  if (!roles.includes(usuario.rol)) redirect("/");
  return usuario;
}

// Orienta proyectos de servicio social: alcanza solo a los suyos (S5).
export const ORIENTA_SERVICIO = ["encargado"];

// Quién puede abrir la pantalla de servicio social.
export const ACCEDE_SERVICIO = [...ADMINISTRA_SECCIONES, ...ORIENTA_SERVICIO];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Guarda de un proyecto de servicio social. Dirección y coordinación abren
 * cualquiera; el encargado, solo los que orienta, y en modo lectura.
 */
export async function requerirProyectoDeServicio(
  proyectoId: string,
): Promise<{ usuario: UsuarioSesion; soloLectura: boolean }> {
  const usuario = await requerirSesion();

  if (ADMINISTRA_SECCIONES.includes(usuario.rol)) {
    return { usuario, soloLectura: false };
  }

  // El orientador puede ser un encargado externo o el docente de la sección.
  if (!ORIENTA_SERVICIO.includes(usuario.rol) && usuario.rol !== "docente") {
    redirect("/");
  }
  if (!UUID.test(proyectoId)) notFound();

  const { rows } = await pool.query(
    `select 1 from proyecto where id = $1 and encargado_id = $2`,
    [proyectoId, usuario.id],
  );

  if (!rows.length) notFound();

  return { usuario, soloLectura: true };
}

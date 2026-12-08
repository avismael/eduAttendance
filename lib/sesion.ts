import { cookies } from "next/headers";
import { hashToken, tokenSesion } from "./auth";
import { pool } from "./db";

export const COOKIE = "asistencia_sesion";

export type UsuarioSesion = {
  id: string;
  nombre: string;
  rol: string;
  email: string | null;
  estudiante_id: string | null;
  nie: string | null;
  grado: number | null;
  letra: string | null;
  jornada: string | null;
  seccion_nombre: string | null;
};

const DURACION: Record<string, number> = {
  estudiante: 720, // 30 días
  docente: 8,
  direccion: 8,
  subdirector: 8,
  coordinacion: 8,
  encargado: 720,
};

export function duracionSesion(rol: string): number {
  return DURACION[rol] ?? 8;
}

export async function crearSesion(
  usuarioId: string,
  rol: string,
  meta: { ip?: string | null; agente?: string | null } = {},
): Promise<void> {
  const token = tokenSesion();
  const horas = duracionSesion(rol);

  await pool.query(
    `insert into sesion (usuario_id, token_hash, expira_en, ip, agente)
     values ($1, $2, now() + make_interval(hours => $3), $4, $5)`,
    [usuarioId, hashToken(token), horas, meta.ip ?? null, meta.agente ?? null],
  );

  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: horas * 3600,
  });
}

export async function cerrarSesion(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;

  if (token) {
    await pool.query(
      `update sesion set revocada_en = now() where token_hash = $1`,
      [hashToken(token)],
    );
  }

  jar.delete(COOKIE);
}

/** Devuelve el usuario de la sesión vigente, o null. */
export async function usuarioActual(): Promise<UsuarioSesion | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;

  const { rows } = await pool.query<UsuarioSesion>(
    `select u.id,
            u.nombre,
            u.rol::text as rol,
            u.email,
            u.estudiante_id,
            e.nie,
            sec.grado,
            sec.letra,
            sec.jornada::text as jornada,
            sec.nombre as seccion_nombre
       from sesion s
       join usuario u on u.id = s.usuario_id
       left join estudiante e on e.id = u.estudiante_id
       left join matricula m on m.estudiante_id = e.id and m.estado = 'activa'
       left join seccion sec on sec.id = m.seccion_id
      where s.token_hash = $1
        and s.revocada_en is null
        and s.expira_en > now()
        and u.activo`,
    [hashToken(token)],
  );

  return rows[0] ?? null;
}

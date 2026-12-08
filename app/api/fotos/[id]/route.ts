import { pool } from "@/lib/db";
import { leerFoto } from "@/lib/archivos";
import { usuarioActual } from "@/lib/sesion";

export const dynamic = "force-dynamic";

/**
 * Sirve la foto del estudiante. Exige sesión: la foto de un menor no
 * es pública. Cache corto y privado.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const usuario = await usuarioActual();
  if (!usuario) {
    return new Response(null, { status: 401 });
  }

  const { rows } = await pool.query<{ foto_key: string | null }>(
    `select foto_key from estudiante where id = $1`,
    [id],
  );

  const clave = rows[0]?.foto_key;
  if (!clave) return new Response(null, { status: 404 });

  const foto = await leerFoto(clave);
  if (!foto) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(foto), {
    headers: {
      "content-type": "image/jpeg",
      "cache-control": "private, max-age=3600",
    },
  });
}

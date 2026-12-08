import { NextResponse } from "next/server";
import { leerAdjunto } from "@/lib/archivos";
import { pool } from "@/lib/db";
import { usuarioActual } from "@/lib/sesion";

export const dynamic = "force-dynamic";

const ROLES = ["direccion", "coordinacion", "docente", "subdirector"];

/** Sirve el adjunto de una justificación; solo al personal con sesión. */
export async function GET(
  _peticion: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const usuario = await usuarioActual();
  if (!usuario) return new NextResponse("Sin sesión", { status: 401 });
  if (!ROLES.includes(usuario.rol)) {
    return new NextResponse("Sin permiso", { status: 403 });
  }

  const { id } = await params;

  const { rows } = await pool.query<{
    adjunto: string | null;
    adjunto_tipo: string | null;
  }>(
    `select adjunto, adjunto_tipo from justificacion where id = $1`,
    [id],
  );

  const fila = rows[0];
  if (!fila?.adjunto) return new NextResponse("Sin adjunto", { status: 404 });

  const datos = await leerAdjunto(fila.adjunto);
  if (!datos) return new NextResponse("No encontrado", { status: 404 });

  return new NextResponse(new Uint8Array(datos), {
    headers: {
      "content-type": fila.adjunto_tipo ?? "application/octet-stream",
      "content-disposition": `inline; filename="${fila.adjunto}"`,
      "cache-control": "private, max-age=0, must-revalidate",
    },
  });
}

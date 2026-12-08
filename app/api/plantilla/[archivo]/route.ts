import { leerImagenPlantilla } from "@/lib/archivos";
import { usuarioActual } from "@/lib/sesion";

export const dynamic = "force-dynamic";

/**
 * Imágenes de la plantilla (fondo y logos). Son del centro, no datos
 * personales: basta con tener sesión. El estudiante las necesita para
 * ver su propio carnet.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ archivo: string }> },
) {
  const usuario = await usuarioActual();
  if (!usuario) {
    return new Response(null, { status: 401 });
  }

  const { archivo } = await params;
  const datos = await leerImagenPlantilla(archivo);
  if (!datos) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(datos), {
    headers: {
      "content-type": archivo.endsWith(".png") ? "image/png" : "image/jpeg",
      "cache-control": "private, max-age=300",
    },
  });
}

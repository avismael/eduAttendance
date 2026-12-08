import { leerFuente } from "@/lib/archivos-fuente";
import { usuarioActual } from "@/lib/sesion";

const TIPOS: Record<string, string> = {
  woff2: "font/woff2",
  woff: "font/woff",
  ttf: "font/ttf",
  otf: "font/otf",
};

export async function GET(
  _peticion: Request,
  { params }: { params: Promise<{ archivo: string }> },
) {
  if (!(await usuarioActual())) return new Response(null, { status: 401 });

  const { archivo } = await params;
  const datos = await leerFuente(archivo);
  if (!datos) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(datos), {
    headers: {
      "Content-Type": TIPOS[archivo.split(".").at(-1) ?? ""],
      "Cache-Control": "private, max-age=604800, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

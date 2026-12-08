import { NextResponse } from "next/server";
import { leerLogo } from "@/lib/archivos";
import { textoConfig } from "@/lib/config";

export const dynamic = "force-dynamic";

/** Logo del centro. Es público: aparece en la verificación de carnet. */
export async function GET() {
  const nombre = await textoConfig("institucion.logo", "");
  if (!nombre) return new NextResponse("Sin logo", { status: 404 });

  const datos = await leerLogo(nombre);
  if (!datos) return new NextResponse("No encontrado", { status: 404 });

  return new NextResponse(new Uint8Array(datos), {
    headers: {
      "content-type": nombre.endsWith(".png") ? "image/png" : "image/jpeg",
      "cache-control": "public, max-age=300",
    },
  });
}

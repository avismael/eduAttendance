import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Entrega el certificado raíz de la CA local para instalarlo en el teléfono.
 * Sin ese certificado, el navegador del teléfono no confía en el HTTPS.
 */
export async function GET() {
  try {
    const datos = await readFile(join(process.cwd(), "certs", "ca.crt"));

    return new NextResponse(new Uint8Array(datos), {
      headers: {
        "content-type": "application/x-x509-ca-cert",
        "content-disposition": 'attachment; filename="ca-asistencia.crt"',
        "cache-control": "no-store",
      },
    });
  } catch {
    return new NextResponse(
      "No hay certificado. Levantá el perfil https y corré scripts/https.sh.",
      { status: 404 },
    );
  }
}

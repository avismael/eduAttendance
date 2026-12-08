import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { COOKIE_QR, tokenValido } from "@/lib/qr";

export const dynamic = "force-dynamic";

/**
 * Destino del QR del aula. Valida la firma del lugar y deja un cookie
 * corto; después manda a marcar.
 */
export async function GET(peticion: Request) {
  const url = new URL(peticion.url);

  // El host de la petición, no el interno del contenedor: si no, la
  // redirección cambia de origen y el navegador no manda la sesión.
  const host = peticion.headers.get("host") ?? url.host;
  const proto = peticion.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  const origen = `${proto}://${host}`;

  const destino = url.searchParams.get("d") === "servicio" ? "servicio" : "hoy";
  const salida = destino === "servicio" ? "/servicio/mi" : "/hoy";

  const lugarId = url.searchParams.get("v") ?? "";
  const periodo = Number(url.searchParams.get("t"));
  const firma = url.searchParams.get("f") ?? "";

  if (!lugarId || !Number.isInteger(periodo) || !firma) {
    return NextResponse.redirect(`${origen}${salida}?qr=ninguno`);
  }

  const { rows } = await pool.query<{ secreto_qr: string }>(
    `select secreto_qr from lugar where id = $1 and activo`,
    [lugarId],
  );

  const lugar = rows[0];

  if (!lugar || !tokenValido(lugar.secreto_qr, lugarId, periodo, firma)) {
    return NextResponse.redirect(`${origen}${salida}?qr=vencido`);
  }

  const jar = await cookies();
  jar.set(COOKIE_QR, `${lugarId}:${periodo}:${firma}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: 60,
  });

  return NextResponse.redirect(`${origen}${salida}?qr=ok`);
}

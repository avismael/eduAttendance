import { NextResponse } from "next/server";
import { cerrarSesion } from "@/lib/sesion";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  await cerrarSesion();

  if (request.headers.get("accept")?.includes("text/html")) {
    return new NextResponse(null, {
      status: 303,
      headers: { Location: "/entrar" },
    });
  }

  return NextResponse.json({ ok: true });
}

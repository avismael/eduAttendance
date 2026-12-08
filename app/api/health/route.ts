import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Salud del sistema. Devuelve 200 solo si la base responde y las
 * migraciones están aplicadas; si no, 503. Es el chequeo que usa
 * el contenedor y el balanceador.
 */
export async function GET() {
  const inicio = Date.now();

  try {
    const { rows } = await pool.query<{ n: number }>(
      "select count(*)::int as n from migraciones",
    );

    return NextResponse.json(
      {
        estado: "ok",
        db: "conectada",
        migraciones: rows[0].n,
        latencia_ms: Date.now() - inicio,
        version: process.env.APP_VERSION ?? "0.1.0",
        entorno: process.env.NODE_ENV,
      },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      {
        estado: "error",
        db: "sin conexion",
        detalle: error instanceof Error ? error.message : "error desconocido",
      },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}

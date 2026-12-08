import QRCode from "qrcode";
import { headers } from "next/headers";
import Editor from "./editor";
import { listarFuentes } from "@/lib/archivos-fuente";
import { textoConfig } from "@/lib/config";
import { pool } from "@/lib/db";
import { normalizarLayout } from "@/lib/plantilla";
import { requerirRol } from "@/lib/permisos";

export const dynamic = "force-dynamic";
export const metadata = { title: "Plantilla del carnet" };

export default async function Plantilla() {
  await requerirRol(["direccion"]);

  const { rows } = await pool.query<{ id: string; layout: unknown; revision: string }>(
    `select id, layout, md5(layout::text) as revision
       from plantilla_carnet
      where nombre = 'institucional' and estado = 'publicada'`,
  );

  const layout = normalizarLayout(rows[0]?.layout);

  const [institucion, siglas, { rows: anios }, fuentes] = await Promise.all([
    textoConfig("institucion.nombre", "Centro educativo"),
    textoConfig("institucion.siglas", "CE"),
    pool.query<{ anio: number }>(
      `select coalesce(max(anio_escolar), extract(year from now())::int) as anio
         from seccion`,
    ),
    listarFuentes(),
  ]);

  const cabeceras = await headers();
  const proto = cabeceras.get("x-forwarded-proto") ?? "http";
  const host = cabeceras.get("host") ?? "localhost:3000";

  const qrSvg = await QRCode.toString(`${proto}://${host}/v/CODIGO`, {
    type: "svg",
    margin: 0,
    width: 160,
    errorCorrectionLevel: "M",
  });

  return (
    <Editor
      inicial={layout}
      plantillaId={rows[0]?.id ?? null}
      revision={rows[0]?.revision ?? ""}
      qrSvg={qrSvg}
      institucion={institucion}
      siglas={siglas}
      anio={anios[0].anio}
      fuentesIniciales={fuentes}
    />
  );
}

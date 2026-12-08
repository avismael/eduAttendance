import QRCode from "qrcode";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import Refresco from "./refresco";
import { pool } from "@/lib/db";
import Shell from "../../shell";
import { firmaLugar, periodoActual, segundosRestantes } from "@/lib/qr";
import { requerirSesion } from "@/lib/permisos";

export const dynamic = "force-dynamic";
export const metadata = { title: "QR del aula · EduAttendancePlus" };

const ROLES = ["direccion", "coordinacion", "docente", "subdirector"];

export default async function QrAula({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ d?: string }>;
}) {
  const usuario = await requerirSesion();
  if (!ROLES.includes(usuario.rol) && usuario.rol !== "encargado") redirect("/");

  const { id } = await params;
  const { d } = await searchParams;
  const servicio = d === "servicio";

  const { rows } = await pool.query<{
    id: string;
    nombre: string;
    secreto_qr: string;
  }>(`select id, nombre, secreto_qr from lugar where id = $1 and activo`, [id]);

  const lugar = rows[0];
  if (!lugar) notFound();

  // El encargado solo proyecta el QR de los lugares donde tiene proyecto.
  if (usuario.rol === "encargado") {
    const { rows: propios } = await pool.query(
      `select 1 from proyecto where lugar_id = $1 and encargado_id = $2`,
      [lugar.id, usuario.id],
    );

    if (!propios.length) notFound();
  }

  const cabeceras = await headers();
  const proto = cabeceras.get("x-forwarded-proto") ?? "http";
  const host = cabeceras.get("host") ?? "localhost:3000";

  const periodo = periodoActual();
  const firma = firmaLugar(lugar.secreto_qr, lugar.id, periodo);
  const enlace = `${proto}://${host}/qr?v=${lugar.id}&t=${periodo}&f=${firma}${
    servicio ? "&d=servicio" : ""
  }`;

  const svg = await QRCode.toString(enlace, {
    type: "svg",
    margin: 1,
    width: 340,
    errorCorrectionLevel: "M",
  });

  return (
    <Shell usuario={usuario} activo="aula">
      <div className="flex max-w-xl flex-col gap-5">
      <Button asChild variant="ghost" size="sm" className="self-start">
        <Link href="/aula">← Lugares</Link>
      </Button>

      <section className="titulo-fila">
        <div>
          <h2>{servicio ? "QR de servicio social" : "QR del aula"}</h2>
          <p>{lugar.nombre}</p>
        </div>
      </section>

      <div className="qr-panel">
        <div
          className="qr-caja"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <p className="qr-nota">
          {servicio
            ? "Escaneá este código para marcar la entrada o la salida de tu servicio social. Cambia cada 30 segundos."
            : "Escaneá este código con el teléfono para marcar la entrada o la salida. Cambia cada 30 segundos: una foto vieja no sirve."}
        </p>
        <p className="qr-periodo">
          Período {periodo} · vence en {segundosRestantes()} s
        </p>
      </div>

      <Refresco />
      </div>
    </Shell>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pool } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Permiso de salida · EduAttendancePlus",
  robots: { index: false, follow: false },
};

const ESTADOS: Record<string, { titulo: string; detalle: string; tono: string }> = {
  solicitado: {
    titulo: "Permiso pendiente",
    detalle: "La solicitud todavía no fue aprobada: no autoriza la salida.",
    tono: "border-amber-200 bg-amber-50 text-amber-900",
  },
  rechazado: {
    titulo: "Permiso rechazado",
    detalle: "La solicitud fue rechazada. No autoriza la salida.",
    tono: "border-destructive/30 bg-destructive/10 text-destructive",
  },
  autorizado: {
    titulo: "Permiso autorizado",
    detalle: "El permiso está vigente en el sistema.",
    tono: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  validado: {
    titulo: "Permiso validado en el portón",
    detalle: "Ya se validó la salida de este permiso.",
    tono: "border-sky-200 bg-sky-50 text-sky-900",
  },
  vencido: {
    titulo: "Permiso vencido",
    detalle: "La ventana de salida ya pasó.",
    tono: "border-amber-200 bg-amber-50 text-amber-900",
  },
  anulado: {
    titulo: "Permiso anulado",
    detalle: "Este permiso fue anulado. No autoriza la salida.",
    tono: "border-destructive/30 bg-destructive/10 text-destructive",
  },
};

export default async function VerificarPermiso({
  params,
}: {
  params: Promise<{ codigo: string }>;
}) {
  const { codigo } = await params;

  const { rows } = await pool.query<{
    codigo: string;
    fecha: string;
    desde: string;
    hasta: string | null;
    motivo: string;
    estado: string;
    nombres: string;
    apellidos: string;
    grado: number | null;
    letra: string | null;
    autorizo: string | null;
    valido: string | null;
    responsable_nombre: string | null;
    responsable_dui: string | null;
  }>(
    `select p.codigo,
            p.fecha::text as fecha,
            to_char(p.hora_desde, 'HH24:MI') as desde,
            to_char(p.hora_hasta, 'HH24:MI') as hasta,
            p.motivo,
            p.estado::text as estado,
            e.nombres, e.apellidos,
            s.grado, s.letra,
            a.nombre as autorizo,
            v.nombre as valido,
            p.responsable_nombre, p.responsable_dui
       from permiso_salida p
       join estudiante e on e.id = p.estudiante_id
       left join matricula m on m.estudiante_id = e.id and m.estado = 'activa'
       left join seccion s on s.id = m.seccion_id
       left join usuario a on a.id = p.autorizado_por
       left join usuario v on v.id = p.validado_por
      where p.codigo = $1`,
    [codigo.trim().toUpperCase()],
  );

  const permiso = rows[0];
  if (!permiso) notFound();

  const estado = ESTADOS[permiso.estado] ?? ESTADOS.autorizado;

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <article className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm">
        <header className="flex flex-col gap-1 border-b pb-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Verificación de permiso
          </p>
          <h1 className="text-xl font-extrabold tracking-tight">
            {permiso.apellidos}, {permiso.nombres}
          </h1>
          <p className="text-sm text-muted-foreground">
            {permiso.grado && permiso.letra
              ? `${permiso.grado}° ${permiso.letra}`
              : "Sin sección"}
            {" · "}
            {permiso.fecha}
          </p>
        </header>

        <section className={`mt-4 rounded-xl border p-4 ${estado.tono}`}>
          <h2 className="text-base font-bold">{estado.titulo}</h2>
          <p className="mt-1 text-sm">{estado.detalle}</p>
        </section>

        <dl className="mt-4 grid gap-2 text-sm">
          <Dato
            etiqueta="Salida autorizada"
            valor={
              permiso.hasta
                ? `de ${permiso.desde} a ${permiso.hasta}`
                : `desde ${permiso.desde}`
            }
          />
          <Dato etiqueta="Motivo" valor={permiso.motivo} />
          {permiso.autorizo && (
            <Dato etiqueta="Autorizó" valor={permiso.autorizo} />
          )}
          {permiso.valido && <Dato etiqueta="Validó en el portón" valor={permiso.valido} />}
          {permiso.responsable_nombre && (
            <Dato etiqueta="Responsable" valor={permiso.responsable_nombre} />
          )}
          {permiso.responsable_dui && (
            <Dato etiqueta="DUI del responsable" valor={permiso.responsable_dui} />
          )}
          <Dato etiqueta="Código" valor={permiso.codigo} />
        </dl>

        <p className="mt-5 border-t pt-4 text-[11px] leading-relaxed text-muted-foreground">
          Contrastá la firma y el DUI del papel con estos datos. Esta página
          confirma el estado del permiso: no muestra la foto ni el NIE.
        </p>
      </article>
    </main>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b py-1.5 last:border-0">
      <dt className="text-muted-foreground">{etiqueta}</dt>
      <dd className="text-right font-semibold">{valor}</dd>
    </div>
  );
}

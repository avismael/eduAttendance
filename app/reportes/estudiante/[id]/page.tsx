import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Imprimir from "../../../imprimir";
import Shell from "../../../shell";
import { justificar, anularJustificacion } from "../../acciones";
import { pool } from "@/lib/db";
import { textoConfig } from "@/lib/config";
import { requerirRol } from "@/lib/permisos";
import { registroIndividual } from "@/lib/reportes";
import { etiquetaSeccion } from "@/lib/seccion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Asistencia individual · EduAttendancePlus" };

const ROLES = ["direccion", "coordinacion", "docente", "subdirector"];

const ERRORES: Record<string, string> = {
  fechas: "Revisá las fechas: el final no puede ir antes del inicio.",
  tipo: "Elegí un tipo de justificación.",
  motivo: "El motivo necesita al menos tres caracteres.",
  archivo: "El adjunto tiene que ser JPG, PNG, WebP o PDF.",
  tamano: "El adjunto no puede pasar de 5 MB.",
};

export default async function ReporteIndividual({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const usuario = await requerirRol(ROLES);
  const { id } = await params;
  const { ok, error } = await searchParams;

  const [datos, institucion, { rows: justificaciones }] = await Promise.all([
    registroIndividual(id),
    textoConfig("institucion.nombre", "Centro educativo"),
    pool.query<{
      id: string;
      desde: string;
      hasta: string;
      tipo: string;
      motivo: string;
      registrada: string;
      adjunto: boolean;
    }>(
      `select id, desde::text as desde, hasta::text as hasta,
              tipo::text as tipo, motivo,
              to_char(registrada_en at time zone 'America/El_Salvador', 'DD/MM/YYYY') as registrada,
              adjunto is not null as adjunto
         from justificacion
        where estudiante_id = $1 and anulada_en is null
        order by desde desc
        limit 20`,
      [id],
    ),
  ]);

  const logo = await textoConfig("institucion.logo", "");

  if (!datos) notFound();

  const { alumno, meses, totales } = datos;
  const pct = (n: number) =>
    totales.dias ? (n / totales.dias) * 100 : 0;

  return (
    <Shell usuario={usuario} activo="reportes">
      <div className="pagina">
        <header className="pagina-cab no-imprimir">
          <div>
            <h1>Asistencia individual</h1>
            <p>
              {alumno.apellidos}, {alumno.nombres}
            </p>
          </div>
          <div className="pagina-acciones">
            <Link className="boton-sec" href="/reportes">
              Volver
            </Link>
            <Imprimir />
          </div>
        </header>

        <article className="doc">
          <header className="doc-cab">
            <div>
              {logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="doc-logo" src={`/api/logo?v=${logo}`} alt="" />
              )}
              <p className="doc-inst">{institucion}</p>
              <h2>Asistencia individual</h2>
              <p className="doc-sub">
                {alumno.apellidos}, {alumno.nombres} · NIE {alumno.nie} ·{" "}
                {etiquetaSeccion({
                  grado: alumno.grado,
                  letra: alumno.letra,
                  nombre: alumno.seccion_nombre,
                })}{" "}
                · {alumno.anio}
              </p>
            </div>
          </header>

          {meses.length === 0 ? (
            <p className="doc-leyenda">
              Todavía no hay marcas registradas para este estudiante.
            </p>
          ) : (
            <>
              <table className="doc-tabla">
                <thead>
                  <tr>
                    <th>Mes</th>
                    <th className="num">Días</th>
                    <th className="num">Presente</th>
                    <th className="num">Tarde</th>
                    <th className="num">Ausente</th>
                    <th className="num">Justificado</th>
                    <th className="num">%</th>
                  </tr>
                </thead>
                <tbody>
                  {meses.map((mes) => (
                    <tr key={mes.mes}>
                      <td style={{ textTransform: "capitalize" }}>
                        {mes.nombre}
                      </td>
                      <td className="num">{mes.dias}</td>
                      <td className="num">{mes.presente}</td>
                      <td className="num">{mes.tarde}</td>
                      <td className="num">{mes.ausente}</td>
                      <td className="num">{mes.justificado}</td>
                      <td className="num">{mes.porcentaje}%</td>
                    </tr>
                  ))}
                  <tr className="doc-total">
                    <td>Total del año</td>
                    <td className="num">{totales.dias}</td>
                    <td className="num">{totales.presente}</td>
                    <td className="num">{totales.tarde}</td>
                    <td className="num">{totales.ausente}</td>
                    <td className="num">{totales.justificado}</td>
                    <td className="num">{totales.porcentaje}%</td>
                  </tr>
                </tbody>
              </table>

              <div className="doc-barra" aria-hidden="true">
                <span
                  className="p"
                  style={{ width: `${pct(totales.presente)}%` }}
                />
                <span className="t" style={{ width: `${pct(totales.tarde)}%` }} />
                <span
                  className="a"
                  style={{ width: `${pct(totales.ausente)}%` }}
                />
              </div>

              <p className="doc-leyenda">
                El porcentaje anual se calcula sobre el total de días, no
                promediando los meses. Tarde cuenta como asistencia.
              </p>

              <div className="doc-observaciones">
                <span>Observaciones del profesor guía</span>
              </div>
            </>
          )}

          <div className="doc-firmas">
            <div>
              <span>Profesor guía</span>
            </div>
            <div>
              <span>Dirección</span>
            </div>
          </div>
        </article>

        <Card className="no-imprimir">
          <CardHeader>
            <CardTitle className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Justificaciones
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {ok === "justificada" && (
              <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                Justificación registrada.
              </p>
            )}
            {ok === "anulada" && (
              <p className="rounded-md border bg-secondary px-3 py-2 text-sm text-muted-foreground">
                Justificación anulada.
              </p>
            )}
            {error && ERRORES[error] && (
              <p
                className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
                role="alert"
              >
                {ERRORES[error]}
              </p>
            )}
            <form
              action={justificar}
              className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_1.6fr_auto] sm:items-end"
            >
              <input type="hidden" name="estudianteId" value={alumno.id} />

              <label className="flex flex-col gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Desde
                </span>
                <input
                  name="desde"
                  type="date"
                  required
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Hasta
                </span>
                <input
                  name="hasta"
                  type="date"
                  required
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Tipo
                </span>
                <select
                  name="tipo"
                  defaultValue="enfermedad"
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <option value="enfermedad">Enfermedad</option>
                  <option value="permiso">Permiso</option>
                  <option value="institucional">Institucional</option>
                  <option value="otro">Otro</option>
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Motivo
                </span>
                <input
                  name="motivo"
                  maxLength={140}
                  required
                  placeholder="Constancia médica"
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                />
              </label>

              <Button type="submit">Justificar</Button>

              <label className="flex flex-col gap-1.5 sm:col-span-4">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Adjunto (opcional)
                </span>
                <input
                  name="adjunto"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1.5 text-sm outline-none file:mr-3 file:rounded file:border-0 file:bg-secondary file:px-2 file:py-1 file:text-xs file:font-semibold"
                />
              </label>
            </form>

            {justificaciones.length > 0 ? (
              <ul className="flex flex-col divide-y text-sm">
                {justificaciones.map((j) => (
                  <li
                    key={j.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-2"
                  >
                    <span>
                      <b className="tabular-nums">
                        {j.desde === j.hasta ? j.desde : `${j.desde} → ${j.hasta}`}
                      </b>{" "}
                      · <span className="capitalize">{j.tipo}</span> ·{" "}
                      <span className="text-muted-foreground">{j.motivo}</span>
                      {j.adjunto && (
                        <>
                          {" · "}
                          <a
                            href={`/api/justificaciones/${j.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-semibold text-primary underline-offset-2 hover:underline"
                          >
                            Ver adjunto
                          </a>
                        </>
                      )}
                    </span>

                    <form action={anularJustificacion}>
                      <input
                        type="hidden"
                        name="justificacionId"
                        value={j.id}
                      />
                      <input type="hidden" name="estudianteId" value={alumno.id} />
                      <Button type="submit" variant="ghost" size="sm">
                        Anular
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                Sin justificaciones registradas. Los días justificados no
                cuentan como ausencia ni entran al porcentaje.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}

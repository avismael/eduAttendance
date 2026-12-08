import { Button } from "@/components/ui/button";
import Imprimir from "../imprimir";
import Shell from "../shell";
import { textoConfig } from "@/lib/config";
import { pool } from "@/lib/db";
import { ADMINISTRA_SECCIONES, requerirRol } from "@/lib/permisos";
import { registroSeccion, ZONA } from "@/lib/reportes";
import { etiquetaSeccion } from "@/lib/seccion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reportes · EduAttendancePlus" };

export default async function Reportes({
  searchParams,
}: {
  searchParams: Promise<{ seccion?: string; mes?: string }>;
}) {
  const usuario = await requerirRol(ADMINISTRA_SECCIONES);
  const { seccion: pedida, mes: mesPedido } = await searchParams;

  const [{ rows: secciones }, { rows: reloj }, institucion] = await Promise.all([
    pool.query<{ id: string; grado: number; letra: string; nombre: string | null }>(
      `select id, grado, letra, nombre from seccion order by grado, letra`,
    ),
    pool.query<{ mes: string }>(
      `select to_char(now() at time zone $1, 'YYYY-MM') as mes`,
      [ZONA],
    ),
    textoConfig("institucion.nombre", "Centro educativo"),
  ]);

  const logo = await textoConfig("institucion.logo", "");

  const seccionId =
    pedida && secciones.some((s) => s.id === pedida)
      ? pedida
      : (secciones[0]?.id ?? null);

  const mes = /^\d{4}-\d{2}$/.test(mesPedido ?? "")
    ? (mesPedido as string)
    : reloj[0].mes;

  const [anio, numeroMes] = mes.split("-").map(Number);

  const datos = seccionId
    ? await registroSeccion(seccionId, anio, numeroMes)
    : null;

  const seccion = secciones.find((s) => s.id === seccionId);

  return (
    <Shell usuario={usuario} activo="reportes">
      <div className="pagina">
        <header className="no-imprimir flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Reportes</h1>
            <p className="text-sm text-muted-foreground">
              Registro mensual de asistencia por sección.
            </p>
          </div>
          <Imprimir />
        </header>

        <form
          className="no-imprimir flex flex-wrap items-end gap-3"
          method="get"
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Sección
            </span>
            <select
              name="seccion"
              defaultValue={seccionId ?? ""}
              className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {secciones.map((s) => (
                <option key={s.id} value={s.id}>
                  {etiquetaSeccion(s)}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Mes
            </span>
            <input
              type="month"
              name="mes"
              defaultValue={mes}
              className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            />
          </label>

          <Button type="submit">Ver</Button>
        </form>

        {datos && seccion ? (
          <article className="doc">
            <header className="doc-cab">
              <div>
                {logo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="doc-logo" src={`/api/logo?v=${logo}`} alt="" />
                )}
                <p className="doc-inst">{institucion}</p>
                <h2>Registro mensual de asistencia</h2>
                <p className="doc-sub">
                  {etiquetaSeccion(seccion)} ·{" "}
                  {datos.meses[numeroMes - 1]} {anio}
                </p>
              </div>

              <dl className="doc-meta">
                <div>
                  <dt>Días hábiles</dt>
                  <dd>{datos.diasHabiles}</dd>
                </div>
                <div>
                  <dt>Estudiantes</dt>
                  <dd>{datos.estudiantes}</dd>
                </div>
                <div>
                  <dt>Asistencia</dt>
                  <dd>{datos.asistencia}%</dd>
                </div>
                <div>
                  <dt>Sin resolver</dt>
                  <dd>0</dd>
                </div>
              </dl>
            </header>

            <table className="doc-tabla">
              <thead>
                <tr>
                  <th>NIE</th>
                  <th>Estudiante</th>
                  <th className="num">Días</th>
                  <th className="num">Presente</th>
                  <th className="num">Tarde</th>
                  <th className="num">Ausente</th>
                  <th className="num">Justificado</th>
                  <th className="num">%</th>
                </tr>
              </thead>
              <tbody>
                {datos.filas.map((fila) => (
                  <tr key={fila.id}>
                    <td className="mono">{fila.nie}</td>
                    <td>
                      {fila.apellidos}, {fila.nombres}
                    </td>
                    <td className="num">{datos.diasHabiles}</td>
                    <td className="num">{fila.presente}</td>
                    <td className="num">{fila.tarde}</td>
                    <td className="num">{fila.ausente}</td>
                    <td className="num">{fila.justificado}</td>
                    <td className="num">{fila.porcentaje}%</td>
                  </tr>
                ))}

                {datos.filas.length === 0 && (
                  <tr>
                    <td colSpan={8} className="vacio">
                      La sección no tiene estudiantes activos.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            <p className="doc-leyenda">
              El porcentaje mide asistencia efectiva: (presente + tarde) ÷ días
              hábiles. Justificado no cuenta como asistencia.
            </p>

            <div className="doc-firmas">
              <div>
                <span>Profesor guía</span>
              </div>
              <div>
                <span>Dirección</span>
              </div>
            </div>
          </article>
        ) : (
          <p className="nota">No hay secciones cargadas.</p>
        )}
      </div>
    </Shell>
  );
}

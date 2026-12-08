import QRCode from "qrcode";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Imprimir from "../../../imprimir";
import Shell from "../../../shell";
import { crearAjuste, reemitirConstancia } from "./acciones";
import { textoConfig } from "@/lib/config";
import { constanciaDe, horasRequeridasDe } from "@/lib/constancia";
import { pool } from "@/lib/db";
import { ADMINISTRA_SECCIONES, requerirRol } from "@/lib/permisos";
import { etiquetaSeccion } from "@/lib/seccion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Constancia · Servicio social" };

const ERRORES: Record<string, string> = {
  ajuste: "Revisá el proyecto y el tipo de ajuste.",
  horas: "Las horas tienen que ser distintas de cero.",
  motivo: "El ajuste necesita un motivo.",
};

const CAMPO =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";
const ETIQUETA =
  "text-[11px] font-semibold uppercase tracking-wider text-muted-foreground";

const TIPOS: Record<string, string> = {
  saldo_inicial: "Saldo inicial",
  rectificacion: "Rectificación",
  exoneracion: "Exoneración",
};

export default async function ConstanciaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const usuario = await requerirRol(ADMINISTRA_SECCIONES);
  const { id } = await params;
  const { error, ok } = await searchParams;

  const { rows: alumnos } = await pool.query<{
    id: string;
    nie: string;
    apellidos: string;
    nombres: string;
    grado: number | null;
    letra: string | null;
    seccion_nombre: string | null;
  }>(
    `select e.id, e.nie, e.apellidos, e.nombres,
            s.grado, s.letra, s.nombre as seccion_nombre
       from estudiante e
       left join matricula m on m.estudiante_id = e.id and m.estado = 'activa'
       left join seccion s on s.id = m.seccion_id
      where e.id = $1`,
    [id],
  );

  const alumno = alumnos[0];
  if (!alumno) notFound();

  const [constancia, requeridas, institucion, { rows: proyectos }, { rows: participaciones }, { rows: ajustes }] =
    await Promise.all([
      constanciaDe(alumno.id, usuario.id),
      horasRequeridasDe(alumno.id),
      textoConfig("institucion.nombre", "Centro educativo"),
      pool.query<{ nombre: string; desde: string; hasta: string; horas: number }>(
        `select p.nombre, p.desde::text as desde, p.hasta::text as hasta,
                coalesce(sum(s.duracion_min) filter (where s.estado = 'acreditada'), 0) / 60.0 as horas
           from participacion pa
           join proyecto p on p.id = pa.proyecto_id
           left join sesion_servicio s on s.participacion_id = pa.id
          where pa.estudiante_id = $1
          group by p.id
          order by p.desde`,
        [alumno.id],
      ),
      pool.query<{ id: string; nombre: string }>(
        `select pa.id, p.nombre
           from participacion pa
           join proyecto p on p.id = pa.proyecto_id
          where pa.estudiante_id = $1
          order by p.desde`,
        [alumno.id],
      ),
      pool.query<{
        tipo: string;
        horas: number;
        motivo: string;
        proyecto: string;
        fecha: string;
      }>(
        `select a.tipo::text as tipo, a.horas, a.motivo,
                pr.nombre as proyecto,
                to_char(a.aprobado_en at time zone 'America/El_Salvador', 'DD/MM/YYYY') as fecha
           from ajuste_horas a
           join participacion pa on pa.id = a.participacion_id
           join proyecto pr on pr.id = pa.proyecto_id
          where pa.estudiante_id = $1
          order by a.aprobado_en desc`,
        [alumno.id],
      ),
    ]);

  const logo = await textoConfig("institucion.logo", "");

  if (!constancia) notFound();

  const cabeceras = await headers();
  const proto = cabeceras.get("x-forwarded-proto") ?? "http";
  const host = cabeceras.get("host") ?? "localhost:3000";
  const enlace = `${proto}://${host}/c/${constancia.codigo}`;

  const qrSvg = await QRCode.toString(enlace, {
    type: "svg",
    margin: 0,
    width: 140,
    errorCorrectionLevel: "M",
  });

  const saldo = Number(constancia.horas) - requeridas;

  return (
    <Shell usuario={usuario} activo="servicio">
      <div className="pagina">
        <header className="no-imprimir flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-extrabold tracking-tight">
              Constancia de servicio social
            </h1>
            <p className="text-sm text-muted-foreground">
              {alumno.apellidos}, {alumno.nombres}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
              <Link href="/servicio">Volver</Link>
            </Button>
            <Imprimir />
          </div>
        </header>

        {error && ERRORES[error] && (
          <p
            className="no-imprimir rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
            role="alert"
          >
            {ERRORES[error]}
          </p>
        )}
        {ok === "ajuste" && (
          <p className="no-imprimir rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Ajuste registrado.
          </p>
        )}
        {ok === "reemitida" && (
          <p className="no-imprimir rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Constancia reemitida con un código nuevo; la anterior quedó anulada.
          </p>
        )}

        <article className="doc">
          <header className="doc-cab">
            <div>
              {logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="doc-logo" src={`/api/logo?v=${logo}`} alt="" />
              )}
              <p className="doc-inst">{institucion}</p>
              <h2>Constancia de servicio social</h2>
              <p className="doc-sub">
                {alumno.apellidos}, {alumno.nombres} · NIE {alumno.nie} ·{" "}
                {alumno.grado && alumno.letra
                  ? etiquetaSeccion({
                      grado: alumno.grado,
                      letra: alumno.letra,
                      nombre: alumno.seccion_nombre,
                    })
                  : "Sin sección"}
              </p>
            </div>
          </header>

          <table className="doc-tabla">
            <thead>
              <tr>
                <th>Proyecto</th>
                <th>Periodo</th>
                <th className="num">Horas acreditadas</th>
              </tr>
            </thead>
            <tbody>
              {proyectos.map((p, indice) => (
                <tr key={indice}>
                  <td>{p.nombre}</td>
                  <td className="mono">
                    {p.desde} → {p.hasta}
                  </td>
                  <td className="num">{Number(p.horas).toFixed(1)}</td>
                </tr>
              ))}

              {proyectos.length === 0 && (
                <tr>
                  <td colSpan={3} className="vacio">
                    Sin proyectos registrados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="doc-resumen">
            <div>
              <span>Total acreditado</span>
              <b>{Number(constancia.horas).toFixed(1)} h</b>
            </div>
            <div>
              <span>Horas requeridas</span>
              <b>{requeridas.toFixed(0)} h</b>
            </div>
            <div>
              <span>{saldo >= 0 ? "Saldo a favor" : "Saldo pendiente"}</span>
              <b>{Math.abs(saldo).toFixed(1)} h</b>
            </div>
          </div>

          <p className="doc-leyenda">
            Solo cuentan las horas acreditadas: sesiones dentro de un cierre
            aprobado más los ajustes aprobados.
          </p>

          <div className="doc-pie">
            <div className="doc-firmas">
              <div>
                <span>Coordinación del programa</span>
              </div>
              <div>
                <span>Dirección</span>
              </div>
            </div>

            <div className="doc-codigo">
              <div
                className="doc-qr"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
              <p>
                Código <b>{constancia.codigo}</b>
              </p>
              <p className="doc-tenue">Verificá en {enlace}</p>
            </div>
          </div>
        </article>

        <Card className="no-imprimir border-destructive/30 bg-destructive/5">
          <CardHeader>
            <CardTitle className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Reemitir constancia
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form action={reemitirConstancia} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="constanciaId" value={constancia.id} />
              <input type="hidden" name="estudianteId" value={alumno.id} />

              <input
                name="motivo"
                maxLength={140}
                placeholder="Motivo (opcional)"
                className="h-9 min-w-52 flex-1 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              />

              <Button type="submit" variant="outline">
                Anular y emitir otra
              </Button>
            </form>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              El código actual deja de verificar. La constancia nueva se emite
              al abrir esta pantalla y refleja las horas del momento.
            </p>
          </CardContent>
        </Card>

        <Card className="no-imprimir">
          <CardHeader>
            <CardTitle className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Ajustes de horas
            </CardTitle>
          </CardHeader>
          <CardContent>

          {participaciones.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">
              El estudiante no participa de ningún proyecto.
            </p>
          ) : (
            <form action={crearAjuste} className="grid gap-3 sm:grid-cols-4">
              <input type="hidden" name="estudianteId" value={alumno.id} />

              <label className="flex flex-col gap-1.5">
                <span className={ETIQUETA}>Proyecto</span>
                <select
                  name="participacionId"
                  required
                  defaultValue=""
                  className={CAMPO}
                >
                  <option value="" disabled>
                    Elegí
                  </option>
                  {participaciones.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className={ETIQUETA}>Tipo</span>
                <select name="tipo" defaultValue="saldo_inicial" className={CAMPO}>
                  {Object.entries(TIPOS).map(([valor, etiqueta]) => (
                    <option key={valor} value={valor}>
                      {etiqueta}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className={ETIQUETA}>Horas</span>
                <input
                  name="horas"
                  type="number"
                  step={0.5}
                  min={-500}
                  max={500}
                  required
                  className={CAMPO}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className={ETIQUETA}>Motivo</span>
                <input name="motivo" maxLength={140} required className={CAMPO} />
              </label>

              <div className="sm:col-span-4">
                <Button type="submit">Agregar ajuste</Button>
              </div>
            </form>
          )}

          {ajustes.length > 0 && (
            <Table className="mt-4">
              <TableHeader>
                <TableRow>
                  <TableHead>Proyecto</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Motivo</TableHead>
                  <TableHead className="text-right">Horas</TableHead>
                  <TableHead>Fecha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ajustes.map((a, indice) => (
                  <TableRow key={indice}>
                    <TableCell className="font-medium">{a.proyecto}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {TIPOS[a.tipo] ?? a.tipo}
                    </TableCell>
                    <TableCell>{a.motivo}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(a.horas).toFixed(1)}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {a.fecha}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}

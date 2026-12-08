import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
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
import Shell from "../../shell";
import {
  agregarEstudiante,
  agregarSeccion,
  cerrarProyecto,
  rectificarCierre,
  registrarSesion,
} from "../acciones";
import { pool } from "@/lib/db";
import { requerirProyectoDeServicio } from "@/lib/permisos";
import { etiquetaSeccion } from "@/lib/seccion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Proyecto · EduAttendancePlus" };

const ERRORES: Record<string, string> = {
  sesion: "Revisá la fecha y las horas de la sesión.",
  participa: "Ese estudiante no participa del proyecto.",
  sin_sesiones: "No hay sesiones confirmadas para acreditar.",
  cupo: "La sección no entra en el cupo del proyecto.",
  nie: "Escribí un NIE válido, solo números.",
  sinEstudiante: "No hay un estudiante con ese NIE y matrícula activa.",
  yaEsta: "Ese estudiante ya participa del proyecto.",
  sin_cierre: "No hay un cierre aprobado que rectificar.",
};

const AVISOS: Record<string, string> = {
  sesion: "Sesión registrada.",
  estudiante: "Estudiante agregado al proyecto.",
  cerrado: "Periodo cerrado: las horas quedaron acreditadas.",
  rectificado: "Cierre rectificado: las sesiones volvieron a confirmadas.",
};

const CAMPO =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";
const ETIQUETA =
  "text-[11px] font-semibold uppercase tracking-wider text-muted-foreground";

export default async function Proyecto({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const { id } = await params;
  const { usuario, soloLectura } = await requerirProyectoDeServicio(id);
  const { error, ok } = await searchParams;

  const { rows: proyectos } = await pool.query<{
    id: string;
    nombre: string;
    descripcion: string | null;
    desde: string;
    hasta: string;
    horas_requeridas: number | null;
    estado: string;
    encargado: string;
    lugar: string;
    lugar_id: string;
  }>(
    `select p.id, p.nombre, p.descripcion,
            p.desde::text as desde, p.hasta::text as hasta,
            p.horas_requeridas, p.estado::text as estado,
            u.nombre as encargado, l.nombre as lugar, l.id as lugar_id
       from proyecto p
       join usuario u on u.id = p.encargado_id
       join lugar l on l.id = p.lugar_id
      where p.id = $1`,
    [id],
  );

  const proyecto = proyectos[0];
  if (!proyecto) notFound();

  const [{ rows: participantes }, { rows: secciones }, { rows: sesiones }] =
    await Promise.all([
      pool.query<{
        estudiante_id: string;
        nie: string;
        apellidos: string;
        nombres: string;
        acreditadas: number;
        confirmadas: number;
        sesiones: number;
      }>(
        `select e.id as estudiante_id, e.nie, e.apellidos, e.nombres,
                coalesce(sum(s.duracion_min) filter (where s.estado = 'acreditada'), 0) / 60.0 as acreditadas,
                coalesce(sum(s.duracion_min) filter (where s.estado = 'confirmada'), 0) / 60.0 as confirmadas,
                count(s.id)::int as sesiones
           from participacion p
           join estudiante e on e.id = p.estudiante_id
           left join sesion_servicio s on s.participacion_id = p.id
          where p.proyecto_id = $1
          group by e.id
          order by e.apellidos, e.nombres`,
        [id],
      ),
      pool.query<{
        id: string;
        grado: number;
        letra: string;
        nombre: string | null;
      }>(`select id, grado, letra, nombre from seccion order by grado, letra`),
      pool.query<{
        estudiante: string;
        inicio: string;
        minutos: number;
        estado: string;
      }>(
        `select (e.apellidos || ', ' || e.nombres) as estudiante,
                to_char(s.inicio at time zone 'America/El_Salvador', 'DD/MM HH24:MI') as inicio,
                s.duracion_min as minutos,
                s.estado::text as estado
           from sesion_servicio s
           join participacion p on p.id = s.participacion_id
           join estudiante e on e.id = p.estudiante_id
          where p.proyecto_id = $1
          order by s.inicio desc
          limit 12`,
        [id],
      ),
    ]);

  const cerrado = proyecto.estado === "cerrado";
  const pendientes = participantes.reduce(
    (total, p) => total + Number(p.confirmadas),
    0,
  );

  return (
    <Shell usuario={usuario} activo="servicio">
      <div className="flex flex-col gap-6">
        <Button asChild variant="ghost" size="sm" className="self-start">
          <Link href="/servicio">← Servicio social</Link>
        </Button>

        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-extrabold tracking-tight">
              {proyecto.nombre}
            </h1>
            <p className="text-sm text-muted-foreground">
              {proyecto.desde} → {proyecto.hasta} · {proyecto.lugar} ·
              Encargado: {proyecto.encargado}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
              <Link href={`/qr/${proyecto.lugar_id}?d=servicio`}>
                QR para marcar
              </Link>
            </Button>
            {cerrado && <Badge variant="secondary">Cerrado</Badge>}
            {!soloLectura &&
              (cerrado ? (
                <form action={rectificarCierre}>
                  <input type="hidden" name="proyectoId" value={proyecto.id} />
                  <Button type="submit" variant="outline">
                    Rectificar cierre
                  </Button>
                </form>
              ) : (
                <form action={cerrarProyecto}>
                  <input type="hidden" name="proyectoId" value={proyecto.id} />
                  <Button type="submit">Cerrar y acreditar</Button>
                </form>
              ))}
          </div>
        </header>

        {error && ERRORES[error] && (
          <p
            className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
            role="alert"
          >
            {ERRORES[error]}
          </p>
        )}
        {ok && AVISOS[ok] && (
          <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {AVISOS[ok]}
          </p>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className={ETIQUETA}>Participantes</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {!soloLectura && (
              <form action={agregarSeccion} className="flex flex-wrap gap-2">
                <input type="hidden" name="proyectoId" value={proyecto.id} />
                <select
                  name="seccionId"
                  required
                  defaultValue=""
                  className={`${CAMPO} max-w-xs flex-1`}
                >
                  <option value="" disabled>
                    Agregar toda una sección…
                  </option>
                  {secciones.map((s) => (
                    <option key={s.id} value={s.id}>
                      {etiquetaSeccion(s)}
                    </option>
                  ))}
                </select>
                <Button type="submit" variant="outline">
                  Agregar
                </Button>
              </form>
              )}

              {!soloLectura && (
              <form
                action={agregarEstudiante}
                className="flex flex-wrap items-end gap-2"
              >
                <input type="hidden" name="proyectoId" value={proyecto.id} />
                <label className="grid gap-1">
                  <span className={ETIQUETA}>Agregar por NIE</span>
                  <input
                    name="nie"
                    required
                    inputMode="numeric"
                    placeholder="12583047"
                    className={`${CAMPO} max-w-40`}
                  />
                </label>
                <Button type="submit" variant="outline">
                  Agregar estudiante
                </Button>
              </form>
              )}

              <p className="text-[11px] leading-relaxed text-muted-foreground">
                {proyecto.horas_requeridas
                  ? `El proyecto pide ${Number(proyecto.horas_requeridas).toFixed(0)} horas.`
                  : "Sin horas requeridas definidas."}{" "}
                {pendientes > 0 &&
                  `Hay ${Number(pendientes).toFixed(1)} h confirmadas sin acreditar.`}
              </p>
            </CardContent>
          </Card>

          {!soloLectura && (
          <Card>
            <CardHeader>
              <CardTitle className={ETIQUETA}>Registrar sesión</CardTitle>
            </CardHeader>
            <CardContent>
              {cerrado || soloLectura ? (
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {soloLectura
                    ? "Orientás este proyecto: ves las horas, pero las sesiones las registra coordinación."
                    : "El proyecto está cerrado; reabrir un cierre llega con la rectificación."}
                </p>
              ) : (
                <form action={registrarSesion} className="grid gap-3">
                  <input type="hidden" name="proyectoId" value={proyecto.id} />

                  <select
                    name="estudianteId"
                    required
                    defaultValue=""
                    className={CAMPO}
                  >
                    <option value="" disabled>
                      Elegí un estudiante…
                    </option>
                    {participantes.map((p) => (
                      <option key={p.estudiante_id} value={p.estudiante_id}>
                        {p.apellidos}, {p.nombres}
                      </option>
                    ))}
                  </select>

                  <div className="grid grid-cols-3 gap-2">
                    <input
                      name="fecha"
                      type="date"
                      required
                      aria-label="Fecha"
                      className={CAMPO}
                    />
                    <input
                      name="desde"
                      type="time"
                      defaultValue="08:00"
                      required
                      aria-label="Desde"
                      className={CAMPO}
                    />
                    <input
                      name="hasta"
                      type="time"
                      defaultValue="12:00"
                      required
                      aria-label="Hasta"
                      className={CAMPO}
                    />
                  </div>

                  <Button type="submit" className="justify-self-start">
                    Registrar
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className={ETIQUETA}>Horas por estudiante</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>NIE</TableHead>
                  <TableHead>Estudiante</TableHead>
                  <TableHead className="text-right">Sesiones</TableHead>
                  <TableHead className="text-right">Confirmadas</TableHead>
                  <TableHead className="text-right">Acreditadas</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {participantes.map((p) => (
                  <TableRow key={p.estudiante_id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {p.nie}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/servicio/estudiante/${p.estudiante_id}`}
                        className="font-semibold hover:text-primary"
                      >
                        {p.apellidos}, {p.nombres}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {p.sesiones}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(p.confirmadas).toFixed(1)} h
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(p.acreditadas).toFixed(1)} h
                    </TableCell>
                  </TableRow>
                ))}

                {participantes.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      Todavía no hay participantes: agregá una sección.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className={ETIQUETA}>Últimas sesiones</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Estudiante</TableHead>
                  <TableHead>Inicio</TableHead>
                  <TableHead className="text-right">Minutos</TableHead>
                  <TableHead>Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sesiones.map((s, indice) => (
                  <TableRow key={indice}>
                    <TableCell className="font-medium">{s.estudiante}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {s.inicio}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {s.minutos}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={s.estado === "acreditada" ? "secondary" : "outline"}
                      >
                        {s.estado === "acreditada" ? "Acreditada" : "Confirmada"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}

                {sesiones.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      Sin sesiones registradas.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}

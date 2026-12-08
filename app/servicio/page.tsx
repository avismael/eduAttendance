import Link from "next/link";
import { redirect } from "next/navigation";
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
import Shell from "../shell";
import { crearProyecto } from "./acciones";
import { pool } from "@/lib/db";
import { ADMINISTRA_SECCIONES, requerirSesion } from "@/lib/permisos";

export const dynamic = "force-dynamic";
export const metadata = { title: "Servicio social · EduAttendancePlus" };

const ERRORES: Record<string, string> = {
  nombre: "El proyecto necesita un nombre.",
  horas: "Las horas requeridas tienen que ser mayores que cero.",
  fechas: "Revisá las fechas: el final no puede ir antes del inicio.",
  horario: "La hora de fin tiene que ser posterior a la de inicio.",
  dias: "Elegí al menos un día.",
  lugar: "No hay un lugar activo para asociar el proyecto.",
};

const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

const CAMPO =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";
const ETIQUETA =
  "text-[11px] font-semibold uppercase tracking-wider text-muted-foreground";

export default async function Servicio({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const usuario = await requerirSesion();
  const administra = ADMINISTRA_SECCIONES.includes(usuario.rol);
  const orienta = ["encargado", "docente"].includes(usuario.rol);
  if (!administra && !orienta) redirect("/");

  // Quien orienta solo consulta, y solo sus proyectos (S5).
  const soloLectura = !administra;
  const { error } = await searchParams;

  // Responsables posibles: docentes que orientan al menos una sección (S2) y
  // encargados externos ya registrados.
  const { rows: orientadores } = await pool.query<{
    id: string;
    nombre: string;
    secciones: string;
  }>(
    `select u.id, u.nombre,
            string_agg(s.grado || '° ' || s.letra, ' · '
                       order by s.grado, s.letra) as secciones
       from usuario u
       join seccion s on s.docente_id = u.id
      where u.rol = 'docente'
      group by u.id, u.nombre
      order by u.nombre`,
  );

  const { rows: externos } = await pool.query<{
    id: string;
    nombre: string;
  }>(`select id, nombre from usuario where rol = 'encargado' order by nombre`);

  const { rows } = await pool.query<{
    id: string;
    nombre: string;
    desde: string;
    hasta: string;
    horas_requeridas: number | null;
    estado: string;
    participantes: number;
    acreditadas: number;
  }>(
    `select p.id,
            p.nombre,
            p.desde::text as desde,
            p.hasta::text as hasta,
            p.horas_requeridas,
            p.estado::text as estado,
            (select count(*)::int from participacion pa
              where pa.proyecto_id = p.id) as participantes,
            coalesce((
              select sum(s.duracion_min)
                from sesion_servicio s
                join participacion pa on pa.id = s.participacion_id
               where pa.proyecto_id = p.id and s.estado = 'acreditada'
            ), 0) / 60.0 as acreditadas
       from proyecto p
      where $1::uuid is null or p.encargado_id = $1::uuid
      order by p.desde desc, p.nombre`,
    [soloLectura ? usuario.id : null],
  );

  return (
    <Shell usuario={usuario} activo="servicio">
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-extrabold tracking-tight">
            Servicio social
          </h1>
          <p className="text-sm text-muted-foreground">
            Proyectos, participantes y horas acreditadas.
          </p>
        </header>

        {error && ERRORES[error] && (
          <p
            className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
            role="alert"
          >
            {ERRORES[error]}
          </p>
        )}

        <Card>
          <CardHeader>
            <CardTitle className={ETIQUETA}>Proyectos</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Proyecto</TableHead>
                  <TableHead>Periodo</TableHead>
                  <TableHead className="text-right">Participantes</TableHead>
                  <TableHead className="text-right">Horas</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right"> </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((fila) => (
                  <TableRow key={fila.id}>
                    <TableCell className="font-semibold">
                      {fila.nombre}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {fila.desde} → {fila.hasta}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fila.participantes}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(fila.acreditadas).toFixed(1)} /{" "}
                      {Number(fila.horas_requeridas ?? 0).toFixed(0)} h
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={fila.estado === "cerrado" ? "secondary" : "outline"}
                      >
                        {fila.estado === "cerrado" ? "Cerrado" : "Activo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/servicio/${fila.id}`}>Abrir</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}

                {rows.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      Todavía no hay proyectos.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {!soloLectura && (
        <Card>
          <CardHeader>
            <CardTitle className={ETIQUETA}>Nuevo proyecto</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={crearProyecto} className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2 sm:col-span-2">
                <label htmlFor="nombre" className={ETIQUETA}>
                  Nombre
                </label>
                <input id="nombre" name="nombre" maxLength={80} required className={CAMPO} />
              </div>

              <div className="grid gap-2 sm:col-span-2">
                <label htmlFor="encargadoId" className={ETIQUETA}>
                  Encargado del proyecto
                </label>
                <select
                  id="encargadoId"
                  name="encargadoId"
                  defaultValue=""
                  className={CAMPO}
                >
                  <option value="">Yo mismo ({usuario.nombre})</option>
                  {orientadores.length > 0 && (
                    <optgroup label="Docentes orientadores">
                      {orientadores.map((docente) => (
                        <option key={docente.id} value={docente.id}>
                          {docente.nombre} — {docente.secciones}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {externos.length > 0 && (
                    <optgroup label="Encargados externos">
                      {externos.map((persona) => (
                        <option key={persona.id} value={persona.id}>
                          {persona.nombre}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  El encargado ve el proyecto, las horas por estudiante y el QR
                  para marcar. No registra sesiones ni acredita horas.
                </p>
              </div>

              <div className="grid gap-2">
                <label htmlFor="horas" className={ETIQUETA}>
                  Horas requeridas
                </label>
                <input
                  id="horas"
                  name="horas"
                  type="number"
                  min={1}
                  max={400}
                  defaultValue={100}
                  required
                  className={CAMPO}
                />
              </div>

              <div className="grid gap-2">
                <label htmlFor="cupo" className={ETIQUETA}>
                  Cupo (opcional)
                </label>
                <input
                  id="cupo"
                  name="cupo"
                  type="number"
                  min={1}
                  max={500}
                  className={CAMPO}
                />
              </div>

              <div className="grid gap-2">
                <label htmlFor="desde" className={ETIQUETA}>
                  Desde
                </label>
                <input id="desde" name="desde" type="date" required className={CAMPO} />
              </div>

              <div className="grid gap-2">
                <label htmlFor="hasta" className={ETIQUETA}>
                  Hasta
                </label>
                <input id="hasta" name="hasta" type="date" required className={CAMPO} />
              </div>

              <div className="grid gap-2">
                <label htmlFor="horaDesde" className={ETIQUETA}>
                  Entrada
                </label>
                <input
                  id="horaDesde"
                  name="horaDesde"
                  type="time"
                  defaultValue="08:00"
                  required
                  className={CAMPO}
                />
              </div>

              <div className="grid gap-2">
                <label htmlFor="horaHasta" className={ETIQUETA}>
                  Salida
                </label>
                <input
                  id="horaHasta"
                  name="horaHasta"
                  type="time"
                  defaultValue="12:00"
                  required
                  className={CAMPO}
                />
              </div>

              <div className="grid gap-2 sm:col-span-2">
                <label htmlFor="descripcion" className={ETIQUETA}>
                  Descripción
                </label>
                <input
                  id="descripcion"
                  name="descripcion"
                  maxLength={160}
                  className={CAMPO}
                />
              </div>

              <fieldset className="flex flex-wrap items-center gap-3 border-0 p-0 sm:col-span-2">
                <legend className={ETIQUETA}>Días</legend>
                {DIAS.map((dia, indice) => (
                  <label
                    key={dia}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground"
                  >
                    <input
                      type="checkbox"
                      name="dias"
                      value={indice + 1}
                      defaultChecked={indice < 5}
                      className="size-4 accent-[var(--primary)]"
                    />
                    {dia}
                  </label>
                ))}
              </fieldset>

              <div className="sm:col-span-2">
                <Button type="submit">Crear proyecto</Button>
              </div>
            </form>
          </CardContent>
        </Card>
        )}
      </div>
    </Shell>
  );
}

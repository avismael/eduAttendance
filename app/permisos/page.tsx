import Link from "next/link";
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
import {
  anularPermiso,
  aprobarPermiso,
  autorizarSalida,
  rechazarPermiso,
  validarSalida,
  vencerPermisos,
} from "./acciones";
import { pool } from "@/lib/db";
import { ahoraEnElCentro, hoyEnElCentro } from "@/lib/dia";
import { aHora12 } from "@/lib/horario";
import { requerirSesion } from "@/lib/permisos";

export const dynamic = "force-dynamic";
export const metadata = { title: "Permisos · EduAttendancePlus" };

const ROLES = ["direccion", "coordinacion", "docente", "subdirector"];
const ETIQUETA =
  "text-[11px] font-semibold uppercase tracking-wider text-muted-foreground";
const CAMPO =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

const ERRORES: Record<string, string> = {
  fecha: "Revisá la fecha y la hora de salida.",
  horas: "La hora final tiene que ser posterior a la inicial.",
  motivo: "El permiso necesita un motivo.",
  estudiante: "Ese estudiante no existe o está inactivo.",
  codigo: "Escribí el código del permiso.",
  no_existe: "No hay un permiso autorizado con ese código.",
};

const POR_PAGINA = 10;

const ESTADOS: Record<string, string> = {
  autorizado: "Autorizado",
  validado: "Validado",
  vencido: "Vencido",
  anulado: "Anulado",
};

export default async function Permisos({
  searchParams,
}: {
  searchParams: Promise<{
    ok?: string;
    error?: string;
    nombre?: string;
    pagina?: string;
  }>;
}) {
  const usuario = await requerirSesion();
  const { ok, error, nombre, pagina: paginaPedida } = await searchParams;

  const pedida = Number(paginaPedida);
  const paginaPedidaNum = Number.isInteger(pedida) && pedida > 0 ? pedida : 1;

  const { rows: conteoTotal } = await pool.query<{ n: number }>(
    `select count(*)::int as n from permiso_salida`,
  );
  const total = conteoTotal[0]?.n ?? 0;
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const pagina = Math.min(paginaPedidaNum, paginas);
  const desde = total === 0 ? 0 : (pagina - 1) * POR_PAGINA + 1;
  const hasta = Math.min(pagina * POR_PAGINA, total);

  const puedeAutorizar = ["direccion", "coordinacion", "docente"].includes(
    usuario.rol,
  );
  const { rows: solicitudes } = await pool.query<{
    id: string;
    fecha: string;
    desde: string;
    hasta: string | null;
    motivo: string;
    nombres: string;
    apellidos: string;
    grado: number | null;
    letra: string | null;
    responsable_nombre: string | null;
    responsable_dui: string | null;
  }>(
    `select p.id, p.fecha::text as fecha,
            to_char(p.hora_desde, 'HH24:MI') as desde,
            to_char(p.hora_hasta, 'HH24:MI') as hasta,
            p.motivo,
            e.nombres, e.apellidos, s.grado, s.letra,
            p.responsable_nombre, p.responsable_dui
       from permiso_salida p
       join estudiante e on e.id = p.estudiante_id
       left join matricula m on m.estudiante_id = e.id and m.estado = 'activa'
       left join seccion s on s.id = m.seccion_id
      where p.estado = 'solicitado'
      order by p.fecha, p.hora_desde`,
  );

  const puedeValidar = ["direccion", "coordinacion", "subdirector"].includes(
    usuario.rol,
  );

  const [
    { rows: estudiantes },
    { rows: permisos },
    { rows: conteoVencidos },
    hoy,
    ahora,
  ] = await Promise.all([
    pool.query<{ id: string; nie: string; apellidos: string; nombres: string }>(
      `select e.id, e.nie, e.apellidos, e.nombres
         from estudiante e
        where e.activo
        order by e.apellidos, e.nombres
        limit 500`,
    ),
    pool.query<{
      id: string;
      codigo: string;
      fecha: string;
      desde: string;
      hasta: string | null;
      motivo: string;
      estado: string;
      estudiante: string;
      autoriza: string;
    }>(
      `select p.id, p.codigo, p.fecha::text as fecha,
              to_char(p.hora_desde, 'HH24:MI') as desde,
              to_char(p.hora_hasta, 'HH24:MI') as hasta,
              p.motivo, p.estado::text as estado,
              (e.apellidos || ', ' || e.nombres) as estudiante,
              u.nombre as autoriza
         from permiso_salida p
         join estudiante e on e.id = p.estudiante_id
         join usuario u on u.id = p.autorizado_por
        order by p.fecha desc, p.hora_desde desc
        limit $1 offset $2`,
      [POR_PAGINA, (pagina - 1) * POR_PAGINA],
    ),
    pool.query<{ n: number }>(
      `select count(*)::int as n
         from permiso_salida
        where estado = 'autorizado'
          and (
            fecha < (now() at time zone 'America/El_Salvador')::date
            or (
              fecha = (now() at time zone 'America/El_Salvador')::date
              and coalesce(hora_hasta, hora_desde)
                  < (now() at time zone 'America/El_Salvador')::time
            )
          )`,
    ),
    hoyEnElCentro(),
    ahoraEnElCentro(),
  ]);

  const vencido = (p: { estado: string; fecha: string; desde: string; hasta: string | null }) =>
    p.estado === "autorizado" &&
    (p.fecha < hoy ||
      (p.fecha === hoy && (p.hasta ?? p.desde) < ahora));

  const vencidos = conteoVencidos[0]?.n ?? 0;


  if (!ROLES.includes(usuario.rol)) {
    return (
      <Shell usuario={usuario} activo="permisos">
        <p className="text-sm text-muted-foreground">
          Solo el personal maneja permisos de salida.
        </p>
      </Shell>
    );
  }

  return (
    <Shell usuario={usuario} activo="permisos">
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-extrabold tracking-tight">Permisos</h1>
          <p className="text-sm text-muted-foreground">
            Salidas anticipadas: se autorizan y se validan en el portón.
          </p>
        </header>

        {ok && ok !== "validado" && ok !== "anulado" && (
          <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Permiso autorizado. Código:{" "}
            <b className="font-mono tracking-wider">{ok}</b>. Entregalo al
            estudiante.
          </p>
        )}
        {ok === "validado" && (
          <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Permiso validado{nombre ? `: ${nombre}` : ""}. Puede retirarse.
          </p>
        )}
        {ok === "anulado" && (
          <p className="rounded-md border bg-secondary px-3 py-2 text-sm text-muted-foreground">
            Permiso anulado.
          </p>
        )}
        {ok === "vencidos" && (
          <p className="rounded-md border bg-secondary px-3 py-2 text-sm text-muted-foreground">
            Los permisos vencidos quedaron marcados.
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

        <div className="grid gap-4 lg:grid-cols-2">
          {puedeAutorizar && (
            <Card>
              <CardHeader>
                <CardTitle className={ETIQUETA}>Autorizar salida</CardTitle>
              </CardHeader>
              <CardContent>
                <form action={autorizarSalida} className="grid gap-3">
                  <select
                    name="estudianteId"
                    required
                    defaultValue=""
                    className={CAMPO}
                    aria-label="Estudiante"
                  >
                    <option value="" disabled>
                      Elegí un estudiante…
                    </option>
                    {estudiantes.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.apellidos}, {e.nombres} · {e.nie}
                      </option>
                    ))}
                  </select>

                  <div className="grid grid-cols-3 gap-2">
                    <label className="flex flex-col gap-1">
                      <span className={ETIQUETA}>Fecha</span>
                      <input
                        name="fecha"
                        type="date"
                        defaultValue={hoy}
                        required
                        className={CAMPO}
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className={ETIQUETA}>Desde</span>
                      <input
                        name="desde"
                        type="time"
                        defaultValue="10:00"
                        required
                        className={CAMPO}
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className={ETIQUETA}>Hasta</span>
                      <input
                        name="hasta"
                        type="time"
                        className={CAMPO}
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className={ETIQUETA}>Motivo</span>
                    <input
                      name="motivo"
                      maxLength={140}
                      required
                      placeholder="Cita médica"
                      className={CAMPO}
                    />
                  </label>

                  <Button type="submit" className="justify-self-start">
                    Autorizar
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {puedeValidar && (
            <Card>
              <CardHeader>
                <CardTitle className={ETIQUETA}>Validar en el portón</CardTitle>
              </CardHeader>
              <CardContent>
                <form action={validarSalida} className="grid gap-3">
                  <label className="flex flex-col gap-1">
                    <span className={ETIQUETA}>Código del permiso</span>
                    <input
                      name="codigo"
                      required
                      placeholder="ABCD-2345"
                      className={`${CAMPO} font-mono uppercase tracking-widest`}
                    />
                  </label>

                  <Button type="submit" className="justify-self-start">
                    Validar
                  </Button>
                </form>

                <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
                  Solo se valida un permiso autorizado. Si el estudiante se
                  retira sin permiso, queda la marca igual y dirección lo ve en
                  el día.
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {solicitudes.length > 0 && puedeAutorizar && (
          <Card>
            <CardHeader>
              <CardTitle className={ETIQUETA}>
                Solicitudes pendientes ({solicitudes.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              {solicitudes.map((solicitud) => (
                <div
                  key={solicitud.id}
                  className="grid gap-2 rounded-lg border p-3"
                >
                  <p className="m-0 text-sm font-semibold">
                    {solicitud.apellidos}, {solicitud.nombres}
                    {solicitud.grado && solicitud.letra
                      ? ` · ${solicitud.grado}° ${solicitud.letra}`
                      : ""}
                  </p>
                  <p className="m-0 text-sm text-muted-foreground">
                    {solicitud.fecha} · {solicitud.desde}
                    {solicitud.hasta ? ` a ${solicitud.hasta}` : ""} ·{" "}
                    {solicitud.motivo}
                  </p>
                  <p className="m-0 text-sm text-muted-foreground">
                    Responsable: {solicitud.responsable_nombre ?? "sin datos"}
                    {solicitud.responsable_dui
                      ? ` · DUI ${solicitud.responsable_dui}`
                      : ""}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <form action={aprobarPermiso}>
                      <input
                        type="hidden"
                        name="permisoId"
                        value={solicitud.id}
                      />
                      <Button type="submit" size="sm">
                        Aprobar
                      </Button>
                    </form>
                    <form action={rechazarPermiso}>
                      <input
                        type="hidden"
                        name="permisoId"
                        value={solicitud.id}
                      />
                      <Button type="submit" size="sm" variant="outline">
                        Rechazar
                      </Button>
                    </form>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle className={ETIQUETA}>Últimos permisos</CardTitle>
            {puedeValidar && vencidos > 0 && (
              <form action={vencerPermisos}>
                <Button type="submit" variant="outline" size="sm">
                  Marcar {vencidos} {vencidos === 1 ? "vencido" : "vencidos"}
                </Button>
              </form>
            )}
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Estudiante</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Salida</TableHead>
                  <TableHead>Motivo</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead className="text-right"> </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {permisos.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">
                      {p.estudiante}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {p.fecha}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {aHora12(p.desde)}
                      {p.hasta ? ` – ${aHora12(p.hasta)}` : ""}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {p.motivo}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          p.estado === "validado"
                            ? "secondary"
                            : p.estado === "anulado" || vencido(p)
                              ? "outline"
                              : "default"
                        }
                      >
                        {vencido(p) ? "Vencido" : (ESTADOS[p.estado] ?? p.estado)}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {p.codigo}
                    </TableCell>
                    <TableCell className="text-right">
                      {puedeValidar &&
                        (p.estado === "autorizado" || p.estado === "validado") &&
                        !vencido(p) && (
                          <form action={anularPermiso}>
                            <input
                              type="hidden"
                              name="permisoId"
                              value={p.id}
                            />
                            <Button type="submit" variant="ghost" size="sm">
                              Anular
                            </Button>
                          </form>
                        )}
                    </TableCell>
                  </TableRow>
                ))}

                {permisos.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      No hay permisos recientes.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            {total > POR_PAGINA && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                <p className="text-[11px] text-muted-foreground">
                  {desde}–{hasta} de {total} permisos
                </p>

                <div className="flex items-center gap-2">
                  {pagina > 1 ? (
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/permisos?pagina=${pagina - 1}`}>
                        Anterior
                      </Link>
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" disabled>
                      Anterior
                    </Button>
                  )}

                  <span className="text-[11px] text-muted-foreground">
                    Página {pagina} de {paginas}
                  </span>

                  {pagina < paginas ? (
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/permisos?pagina=${pagina + 1}`}>
                        Siguiente
                      </Link>
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" disabled>
                      Siguiente
                    </Button>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <p className="text-[11px] text-muted-foreground">
          <Link href="/dia" className="underline-offset-2 hover:underline">
            Ver el día
          </Link>{" "}
          para revisar las marcas y cerrar el resumen.
        </p>
      </div>
    </Shell>
  );
}

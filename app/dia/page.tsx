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
import { cerrarDia } from "./acciones";
import { limitesHorario } from "@/lib/config";
import { pool } from "@/lib/db";
import {
  ahoraEnElCentro,
  estadoEstudiante,
  filasDelDia,
  hoyEnElCentro,
  pendientesDeSalida,
  salidasSinPermiso,
} from "@/lib/dia";
import { aHora12 } from "@/lib/horario";
import { requerirRol } from "@/lib/permisos";
import { etiquetaSeccion } from "@/lib/seccion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Día · EduAttendancePlus" };

const ROLES = ["direccion", "coordinacion", "subdirector"];
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const ETIQUETA =
  "text-[11px] font-semibold uppercase tracking-wider text-muted-foreground";
const CAMPO =
  "h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

const ESTADOS: Record<string, string> = {
  presente: "Presente",
  tarde: "Tarde",
  ausente: "Ausente",
  sin_resolver: "Sin resolver",
};

export default async function Dia({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string; ok?: string; error?: string }>;
}) {
  const usuario = await requerirRol(ROLES);
  const { fecha: pedida, ok, error } = await searchParams;

  const hoy = await hoyEnElCentro();
  const fecha = pedida && FECHA.test(pedida) ? pedida : hoy;

  const [filas, limite, { rows: resumen }, { rows: permisos }] =
    await Promise.all([
      filasDelDia(fecha),
      limitesHorario(),
      pool.query<{ estudiante_id: string; estado: string }>(
        `select estudiante_id::text as estudiante_id, estado::text as estado
           from resumen_diario
          where fecha = $1`,
        [fecha],
      ),
      pool.query<{ estudiante_id: string; desde: string; hasta: string | null }>(
        `select estudiante_id::text as estudiante_id,
                to_char(hora_desde, 'HH24:MI') as desde,
                to_char(hora_hasta, 'HH24:MI') as hasta
           from permiso_salida
          where fecha = $1 and estado = 'validado'`,
        [fecha],
      ),
    ]);

  const permisosPorEstudiante = new Map<string, { desde: string; hasta: string | null }[]>();
  for (const permiso of permisos) {
    const lista = permisosPorEstudiante.get(permiso.estudiante_id) ?? [];
    lista.push({ desde: permiso.desde, hasta: permiso.hasta });
    permisosPorEstudiante.set(permiso.estudiante_id, lista);
  }

  const ahora = fecha === hoy ? await ahoraEnElCentro() : "23:59";
  const guardado = new Map(resumen.map((r) => [r.estudiante_id, r.estado]));

  const pendientes = filas
    .map((fila) => ({
      fila,
      bloques: pendientesDeSalida(fila, ahora, limite.cierre),
    }))
    .filter((p) => p.bloques.length > 0);

  const sinPermiso = filas
    .map((fila) => ({
      fila,
      salidas: salidasSinPermiso(
        fila,
        permisosPorEstudiante.get(fila.estudiante_id) ?? [],
      ),
    }))
    .filter((s) => s.salidas.length > 0);

  const conteo = { presente: 0, tarde: 0, ausente: 0 };
  for (const fila of filas) conteo[estadoEstudiante(fila)] += 1;

  const larga = new Intl.DateTimeFormat("es-SV", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${fecha}T12:00:00Z`));

  return (
    <Shell usuario={usuario} activo="dia">
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-extrabold tracking-tight">Día</h1>
            <p className="text-sm capitalize text-muted-foreground">{larga}</p>
          </div>

          <form method="get" className="flex items-center gap-2">
            <input
              type="date"
              name="fecha"
              defaultValue={fecha}
              aria-label="Fecha"
              className={CAMPO}
            />
            <Button type="submit" variant="outline">
              Ver
            </Button>
          </form>
        </header>

        {ok && (
          <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Día cerrado: se guardó el resumen de {ok}{" "}
            {ok === "1" ? "estudiante" : "estudiantes"}.
          </p>
        )}
        {error === "fecha" && (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            Revisá la fecha.
          </p>
        )}

        <Card>
          <CardHeader>
            <CardTitle className={ETIQUETA}>Pendientes de salida</CardTitle>
          </CardHeader>
          <CardContent>
            {pendientes.length === 0 ? (
              <p className="text-[11px] text-muted-foreground">
                Nadie quedó sin marcar la salida.
              </p>
            ) : (
              <ul className="flex flex-col divide-y text-sm">
                {pendientes.map(({ fila, bloques }) => (
                  <li
                    key={fila.estudiante_id}
                    className="flex flex-wrap items-baseline justify-between gap-2 py-2"
                  >
                    <span>
                      <b>
                        {fila.apellidos}, {fila.nombres}
                      </b>
                      <span className="text-muted-foreground">
                        {" "}
                        ·{" "}
                        {etiquetaSeccion({
                          grado: fila.grado,
                          letra: fila.letra,
                          nombre: fila.seccion_nombre,
                        })}
                      </span>
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {bloques
                        .map((b) =>
                          b.bloque === 1 ? "Mañana sin salida" : "Tarde sin salida",
                        )
                        .join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              Una salida sin marcar no es falta: queda pendiente y no entra al
              resumen hasta que se resuelva.
            </p>
          </CardContent>
        </Card>

        {sinPermiso.length > 0 && (
          <Card className="border-destructive/30">
            <CardHeader>
              <CardTitle className={ETIQUETA}>Salidas sin permiso</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col divide-y text-sm">
                {sinPermiso.map(({ fila, salidas }) => (
                  <li
                    key={fila.estudiante_id}
                    className="flex flex-wrap items-baseline justify-between gap-2 py-2"
                  >
                    <span>
                      <b>
                        {fila.apellidos}, {fila.nombres}
                      </b>
                      <span className="text-muted-foreground">
                        {" "}
                        ·{" "}
                        {etiquetaSeccion({
                          grado: fila.grado,
                          letra: fila.letra,
                          nombre: fila.seccion_nombre,
                        })}
                      </span>
                    </span>
                    <span className="text-[11px] font-semibold text-destructive">
                      {salidas
                        .map((s) => `Salió ${aHora12(s.hora)}`)
                        .join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
                La marca vale: solo faltó el permiso. Dirección puede autorizar
                uno retroactivo desde Permisos, con la hora de la salida.
              </p>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className={ETIQUETA}>Cierre del día</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-6 text-sm">
              <span>
                <span className="text-muted-foreground">Presentes</span>{" "}
                <b className="tabular-nums">{conteo.presente}</b>
              </span>
              <span>
                <span className="text-muted-foreground">Tarde</span>{" "}
                <b className="tabular-nums">{conteo.tarde}</b>
              </span>
              <span>
                <span className="text-muted-foreground">Ausentes</span>{" "}
                <b className="tabular-nums">{conteo.ausente}</b>
              </span>
            </div>

            <form action={cerrarDia}>
              <input type="hidden" name="fecha" value={fecha} />
              <Button type="submit">Cerrar el día</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className={ETIQUETA}>Resumen guardado</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Estudiante</TableHead>
                  <TableHead>Sección</TableHead>
                  <TableHead>Entrada</TableHead>
                  <TableHead>Salida</TableHead>
                  <TableHead>Calculado</TableHead>
                  <TableHead>Guardado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filas.map((fila) => {
                  const entrada = fila.marcas.find((m) => m.tipo === "entrada");
                  const salida = fila.marcas.find((m) => m.tipo === "salida");
                  const estado = estadoEstudiante(fila);
                  const previo = guardado.get(fila.estudiante_id);

                  return (
                    <TableRow key={fila.estudiante_id}>
                      <TableCell className="font-medium">
                        {fila.apellidos}, {fila.nombres}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {etiquetaSeccion({
                          grado: fila.grado,
                          letra: fila.letra,
                          nombre: fila.seccion_nombre,
                        })}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {entrada ? aHora12(entrada.hora) : "—"}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {salida ? aHora12(salida.hora) : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{ESTADOS[estado]}</Badge>
                      </TableCell>
                      <TableCell>
                        {previo ? (
                          <Badge
                            variant={previo === estado ? "secondary" : "destructive"}
                          >
                            {ESTADOS[previo] ?? previo}
                          </Badge>
                        ) : (
                          <span className="text-[11px] text-muted-foreground">
                            Sin cerrar
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}

                {filas.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      Ese día no hay clases en ninguna sección.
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

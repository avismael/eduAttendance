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
import NuevaSeccion from "./nueva";
import EditarSeccion from "./editar";
import { pool } from "@/lib/db";
import { ADMINISTRA_SECCIONES, requerirRol } from "@/lib/permisos";

export const dynamic = "force-dynamic";
export const metadata = { title: "Secciones · EduAttendancePlus" };

type Fila = {
  id: string;
  grado: number;
  letra: string;
  jornada: string;
  nombre: string | null;
  docente: string | null;
  docente_id: string | null;
  estudiantes: number;
  bloques: number;
  dias: number;
  activa: boolean;
};

const ERRORES: Record<string, string> = {
  grado: "El grado tiene que ir de 1 a 12.",
  letra: "La letra tiene que ser una sola, de A a Z.",
  jornada: "Elegí una jornada.",
  docente:
    "Elegí al docente que orienta la sección. Tiene que estar registrado en Personal.",
  duplicada: "Esa sección ya existe en el año escolar.",
  nombre: "El nombre no puede superar los 60 caracteres.",
};

const AVISOS: Record<string, string> = {
  editada: "Sección actualizada.",
  horario: "Sección actualizada y horario rehecho según la jornada nueva.",
  eliminada: "Sección eliminada.",
  desactivada: "La sección se desactivó porque tiene historia asociada.",
  reactivada: "Sección reactivada.",
};

const JORNADA: Record<string, string> = {
  matutino: "Matutino",
  vespertino: "Vespertino",
  completa: "Mañana y tarde",
};

export default async function Secciones({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string; matriculas?: string }>;
}) {
  const usuario = await requerirRol(ADMINISTRA_SECCIONES);
  const { error, ok, matriculas } = await searchParams;

  const { rows } = await pool.query<Fila>(
    `select s.id,
            s.grado,
            s.letra,
            s.jornada::text as jornada,
            s.nombre,
            s.activa,
            s.docente_id,
            u.nombre as docente,
            (select count(*)::int from matricula m
              where m.seccion_id = s.id and m.estado = 'activa') as estudiantes,
            (select count(*)::int from horario_seccion h
              where h.seccion_id = s.id) as bloques,
            (select count(distinct h.dia_semana)::int from horario_seccion h
              where h.seccion_id = s.id) as dias
       from seccion s
       left join usuario u on u.id = s.docente_id
      where s.anio_escolar = (select max(anio_escolar) from seccion)
      order by s.grado, s.letra`,
  );

  // Docentes registrados: el orientador se elige de acá (S1, S6).
  const { rows: docentes } = await pool.query<{
    id: string;
    nombre: string;
  }>(`select id, nombre from usuario where rol = 'docente' order by nombre`);

  return (
    <Shell usuario={usuario} activo="secciones">
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-extrabold tracking-tight">Secciones</h1>
            <p className="text-sm text-muted-foreground">
              {rows.length} {rows.length === 1 ? "sección" : "secciones"} en el
              año escolar
            </p>
          </div>
          <NuevaSeccion docentes={docentes} />
        </header>

        {ok && AVISOS[ok] && (
          <p
            className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
            role="status"
          >
            {AVISOS[ok]}
            {ok === "desactivada" && matriculas &&
              ` Conserva ${matriculas} matrícula(s) y su historial.`}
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

        <Card>
          <CardHeader>
            <CardTitle className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Año escolar en curso
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sección</TableHead>
                  <TableHead>Jornada</TableHead>
                  <TableHead>Orientador</TableHead>
                  <TableHead className="text-right">Estudiantes</TableHead>
                  <TableHead>Horario</TableHead>
                  <TableHead className="text-right"> </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((fila) => (
                  <TableRow key={fila.id}>
                    <TableCell>
                      <span className="font-semibold">
                        {fila.nombre ?? `${fila.grado}° ${fila.letra}`}
                      </span>
                      {fila.nombre && (
                        <span className="block text-[11px] text-muted-foreground">
                          {fila.grado}° {fila.letra}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {JORNADA[fila.jornada] ?? fila.jornada}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {fila.docente ?? "Sin orientador"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fila.estudiantes}
                    </TableCell>
                    <TableCell>
                      {fila.dias === 5 ? (
                        <Badge variant="secondary">
                          {fila.bloques}{" "}
                          {fila.bloques === 1 ? "bloque" : "bloques"}
                        </Badge>
                      ) : (
                        <Badge variant="outline">{fila.dias} de 5 días</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <EditarSeccion
                          seccion={{
                            id: fila.id,
                            grado: fila.grado,
                            letra: fila.letra,
                            jornada: fila.jornada,
                            nombre: fila.nombre,
                            docenteId: fila.docente_id,
                            activa: fila.activa,
                          }}
                          docentes={docentes}
                        />
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/secciones/${fila.id}`}>
                            Editar horario
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}

                {rows.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      Todavía no hay secciones. Creá la primera.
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

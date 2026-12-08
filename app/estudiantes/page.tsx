import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Shell from "../shell";
import FormularioEstudiante from "./formulario";
import Importar from "./importar";
import EditarEstudiante from "./editar";
import { pool } from "@/lib/db";
import {
  ADMINISTRA_MATRICULA,
  VE_ESTUDIANTES,
  requerirRol,
} from "@/lib/permisos";
import { etiquetaSeccion } from "@/lib/seccion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Estudiantes · EduAttendancePlus" };

const AVISOS: Record<string, string> = {
  editada: "Datos del estudiante actualizados.",
  seccion: "Estudiante cambiado de sección.",
  eliminado: "Estudiante eliminado.",
  desactivado: "El estudiante se desactivó porque tiene historia asociada.",
  reactivado: "Estudiante reactivado.",
};

const ERRORES_EDICION: Record<string, string> = {
  nie: "El NIE tiene que ser de 6 a 12 dígitos.",
  nombre: "Revisá nombres y apellidos.",
  correo: "Ese correo no es válido.",
  duplicado: "Ese NIE o correo ya pertenece a otro estudiante.",
  seccion: "Elegí una sección activa.",
  general: "No se pudo guardar. Probá otra vez.",
};

type Fila = {
  id: string;
  nie: string;
  nombres: string;
  apellidos: string;
  email: string;
  foto_key: string | null;
  foto_actualizada_en: Date | null;
  activo: boolean;
  fecha_nacimiento: string | null;
  seccion_id: string | null;
  grado: number | null;
  letra: string | null;
  seccion_nombre: string | null;
};

export default async function Estudiantes({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; error?: string; ok?: string; marcas?: string }>;
}) {
  const usuario = await requerirRol(VE_ESTUDIANTES);
  const puedeMatricular = ADMINISTRA_MATRICULA.includes(usuario.rol);
  const { q = "", error, ok, marcas } = await searchParams;
  const busqueda = q.trim();

  const [{ rows: estudiantes }, { rows: secciones }] = await Promise.all([
    pool.query<Fila>(
      `select e.id,
              e.nie,
              e.nombres,
              e.apellidos,
              e.email,
              e.foto_key,
              e.foto_actualizada_en,
              e.activo,
              e.fecha_nacimiento::text as fecha_nacimiento,
              m.seccion_id,
              s.grado,
              s.letra,
              s.nombre as seccion_nombre
         from estudiante e
         left join matricula m
           on m.estudiante_id = e.id and m.estado = 'activa'
         left join seccion s on s.id = m.seccion_id
        where $1 = ''
           or e.nie like '%' || $1 || '%'
           or lower(e.nombres) like '%' || lower($1) || '%'
           or lower(e.apellidos) like '%' || lower($1) || '%'
        order by e.apellidos, e.nombres
        limit 200`,
      [busqueda],
    ),
    pool.query<{
      id: string;
      grado: number;
      letra: string;
      nombre: string | null;
    }>(`select id, grado, letra, nombre from seccion order by grado, letra`),
  ]);

  const opciones = secciones.map((s) => ({
    id: s.id,
    etiqueta: etiquetaSeccion(s),
  }));

  return (
    <Shell usuario={usuario} activo="estudiantes">
      <div className="flex flex-col gap-6">
        {ok && AVISOS[ok] && (
          <p
            className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
            role="status"
          >
            {AVISOS[ok]}
            {ok === "desactivado" && marcas &&
              ` Conserva ${marcas} marca(s) de asistencia.`}
          </p>
        )}

        {error && ERRORES_EDICION[error] && (
          <p
            className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
            role="alert"
          >
            {ERRORES_EDICION[error]}
          </p>
        )}

        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-extrabold tracking-tight">
              Estudiantes
            </h1>
            <p className="text-sm text-muted-foreground">
              {estudiantes.length}{" "}
              {estudiantes.length === 1 ? "estudiante" : "estudiantes"}
              {busqueda ? ` para «${busqueda}»` : " en el centro"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {puedeMatricular && (
              <>
                <FormularioEstudiante secciones={opciones} />
                <Importar />
              </>
            )}
            <Button asChild variant="ghost">
              <Link href="/estudiantes/fotos">Fotos por lote</Link>
            </Button>
          </div>
        </header>

        <form method="get" className="flex max-w-md gap-2">
          <Input
            name="q"
            defaultValue={busqueda}
            placeholder="Buscar por NIE o apellido"
            aria-label="Buscar estudiante"
          />
          <Button type="submit" variant="outline">
            Buscar
          </Button>
          {busqueda && (
            <Button asChild variant="ghost">
              <Link href="/estudiantes">Limpiar</Link>
            </Button>
          )}
        </form>

        <Card>
          <CardHeader>
            <CardTitle className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Matrícula
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12"> </TableHead>
                  <TableHead>NIE</TableHead>
                  <TableHead>Estudiante</TableHead>
                  <TableHead>Sección</TableHead>
                  <TableHead>Correo</TableHead>
                  <TableHead className="text-right"> </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {estudiantes.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell>
                      {e.foto_key ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          className="size-8 rounded-md border object-cover"
                          src={`/api/fotos/${e.id}?v=${e.foto_actualizada_en?.getTime() ?? 0}`}
                          alt=""
                        />
                      ) : (
                        <span className="grid size-8 place-items-center rounded-md bg-secondary text-[10px] font-bold text-muted-foreground">
                          {e.nombres.charAt(0)}
                          {e.apellidos.charAt(0)}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {e.nie}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/estudiantes/${e.id}`}
                        className="font-semibold hover:text-primary"
                      >
                        {e.apellidos}, {e.nombres}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {e.grado && e.letra ? (
                        etiquetaSeccion({
                          grado: e.grado,
                          letra: e.letra,
                          nombre: e.seccion_nombre,
                        })
                      ) : (
                        <Badge variant="outline">Sin sección</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {e.email}
                    </TableCell>
                    <TableCell className="text-right">
                      <EditarEstudiante
                        estudiante={{
                          id: e.id,
                          nie: e.nie,
                          nombres: e.nombres,
                          apellidos: e.apellidos,
                          email: e.email,
                          fechaNacimiento: e.fecha_nacimiento,
                          activo: e.activo,
                          seccionId: e.seccion_id,
                        }}
                        secciones={opciones}
                        puedeBorrar={puedeMatricular}
                      />
                    </TableCell>
                  </TableRow>
                ))}

                {estudiantes.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      {busqueda
                        ? "No hay estudiantes que coincidan con la búsqueda."
                        : "Todavía no hay estudiantes. Creá uno o importá un CSV."}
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

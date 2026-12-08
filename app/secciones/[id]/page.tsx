import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import FormularioHorario from "./formulario";
import { renombrarSeccion } from "../acciones";
import { limitesHorario } from "@/lib/config";
import { pool } from "@/lib/db";
import type { Bloque } from "@/lib/horario";
import Shell from "../../shell";
import { ADMINISTRA_SECCIONES, requerirRol } from "@/lib/permisos";

export const dynamic = "force-dynamic";
export const metadata = { title: "Horario · EduAttendancePlus" };

type Seccion = {
  id: string;
  grado: number;
  letra: string;
  jornada: string;
  nombre: string | null;
  anio: number;
};

const JORNADA: Record<string, string> = {
  matutino: "Matutino",
  vespertino: "Vespertino",
  completa: "Mañana y tarde",
};

export default async function DetalleSeccion({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const usuario = await requerirRol(ADMINISTRA_SECCIONES);
  const { id } = await params;

  const { rows } = await pool.query<Seccion>(
    `select id, grado, letra, jornada::text as jornada, nombre, anio_escolar as anio
       from seccion where id = $1`,
    [id],
  );

  const seccion = rows[0];
  if (!seccion) notFound();

  const { rows: bloques } = await pool.query<Bloque>(
    `select dia_semana as dia,
            bloque,
            to_char(entrada, 'HH24:MI') as entrada,
            to_char(salida, 'HH24:MI') as salida,
            tolerancia_min as tolerancia
       from horario_seccion
      where seccion_id = $1
      order by dia_semana, bloque`,
    [id],
  );

  const { apertura, cierre } = await limitesHorario();

  const { rows: conteo } = await pool.query<{ n: number }>(
    `select count(*)::int as n
       from matricula
      where seccion_id = $1 and estado = 'activa'`,
    [id],
  );

  return (
    <Shell usuario={usuario} activo="secciones">
      <div className="flex max-w-5xl flex-col gap-5">
      <Button asChild variant="ghost" size="sm" className="self-start">
        <Link href="/secciones">← Secciones</Link>
      </Button>

      <header className="flex flex-col gap-1">
        <h2 className="text-2xl font-extrabold tracking-tight">
          {seccion.grado}° {seccion.letra}
          {seccion.nombre ? ` · ${seccion.nombre}` : ""}
        </h2>
        <p className="text-sm text-muted-foreground">
          {JORNADA[seccion.jornada] ?? seccion.jornada} · {seccion.anio} ·{" "}
          {conteo[0].n} {conteo[0].n === 1 ? "estudiante" : "estudiantes"}
        </p>
      </header>

      <p className="max-w-3xl text-xs leading-relaxed text-muted-foreground">
        La entrada es el inicio de clases: la marca abre {apertura} minutos
        antes y el día cierra {cierre} minutos después de la última salida. Si
        un día no tiene clase en un turno, dejá las horas vacías.
      </p>

      <Card>
        <CardHeader>
          <CardTitle className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Nombre o especialidad
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form action={renombrarSeccion} className="flex flex-wrap gap-2">
            <input type="hidden" name="seccionId" value={seccion.id} />
            <Input
              name="nombre"
              defaultValue={seccion.nombre ?? ""}
              maxLength={60}
              placeholder="Contaduría"
              className="max-w-sm flex-1"
            />
            <Button type="submit" variant="outline">
              Guardar nombre
            </Button>
          </form>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Si lo dejás vacío, la sección se muestra como {seccion.grado}°{" "}
            {seccion.letra}.
          </p>
        </CardContent>
      </Card>

      <FormularioHorario
        seccionId={seccion.id}
        inicial={bloques}
        apertura={apertura}
        cierre={cierre}
      />
      </div>
    </Shell>
  );
}

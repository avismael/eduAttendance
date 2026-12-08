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
import SubirFoto from "./foto";
import { pool } from "@/lib/db";
import { VE_ESTUDIANTES, requerirRol } from "@/lib/permisos";
import Shell from "../../shell";
import { etiquetaSeccion } from "@/lib/seccion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Estudiante · EduAttendancePlus" };

type Ficha = {
  id: string;
  nie: string;
  nombres: string;
  apellidos: string;
  email: string;
  foto_key: string | null;
  foto_actualizada_en: Date | null;
  activo: boolean;
  grado: number | null;
  letra: string | null;
  seccion_nombre: string | null;
};

export default async function Estudiante({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const usuario = await requerirRol(VE_ESTUDIANTES);
  const { id } = await params;

  const { rows } = await pool.query<Ficha>(
    `select e.id,
            e.nie,
            e.nombres,
            e.apellidos,
            e.email,
            e.foto_key,
            e.foto_actualizada_en,
            e.activo,
            s.grado,
            s.letra,
            s.nombre as seccion_nombre
       from estudiante e
       left join matricula m
         on m.estudiante_id = e.id and m.estado = 'activa'
       left join seccion s on s.id = m.seccion_id
      where e.id = $1`,
    [id],
  );

  const estudiante = rows[0];
  if (!estudiante) notFound();

  const nombre = `${estudiante.nombres} ${estudiante.apellidos}`;
  const seccion =
    estudiante.grado && estudiante.letra
      ? etiquetaSeccion({
          grado: estudiante.grado,
          letra: estudiante.letra,
          nombre: estudiante.seccion_nombre,
        })
      : "Sin sección";

  return (
    <Shell usuario={usuario} activo="estudiantes">
      <div className="flex max-w-3xl flex-col gap-5">
      <Button asChild variant="ghost" size="sm" className="self-start">
        <Link href="/estudiantes">← Estudiantes</Link>
      </Button>

      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">
            {estudiante.apellidos}, {estudiante.nombres}
          </h2>
          <p className="text-sm text-muted-foreground">NIE {estudiante.nie}</p>
        </div>
      </header>

      <div className="grid gap-5 sm:grid-cols-[auto_1fr]">
        <SubirFoto
          estudianteId={estudiante.id}
          nombre={nombre}
          fotoUrl={
            estudiante.foto_key
              ? `/api/fotos/${estudiante.id}?v=${estudiante.foto_actualizada_en?.getTime() ?? 0}`
              : null
          }
        />

        <Card>
          <CardHeader>
            <CardTitle className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Ficha
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex items-baseline justify-between gap-4 border-b py-2.5 text-sm">
              <span className="text-muted-foreground">Sección</span>
              <b className="font-semibold">{seccion}</b>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b py-2.5 text-sm">
              <span className="text-muted-foreground">Correo</span>
              <b className="font-mono text-xs font-medium">{estudiante.email}</b>
            </div>
            <div className="flex items-center justify-between gap-4 border-b py-2.5 text-sm">
              <span className="text-muted-foreground">Estado</span>
              <Badge variant={estudiante.activo ? "secondary" : "outline"}>
                {estudiante.activo ? "Activo" : "Inactivo"}
              </Badge>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
              <span className="text-muted-foreground">Foto</span>
              <Badge variant={estudiante.foto_key ? "secondary" : "outline"}>
                {estudiante.foto_key ? "Cargada" : "Pendiente"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <Link href={`/carnet/${estudiante.id}`}>Ver carnet</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={`/reportes/estudiante/${estudiante.id}`}>
            Reporte de asistencia
          </Link>
        </Button>
      </div>
      </div>
    </Shell>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarClock,
  ChartNoAxesColumnIncreasing,
  UserRound,
} from "lucide-react";
import CerrarSesion from "../cerrar-sesion";
import MarcoEstudiante from "../marco-estudiante";
import { diasLectivos } from "@/lib/config";
import { horasAcreditadas, horasRequeridasDe } from "@/lib/constancia";
import { pool } from "@/lib/db";
import { DIAS } from "@/lib/horario";
import { registroIndividual } from "@/lib/reportes";
import { etiquetaSeccion } from "@/lib/seccion";
import { usuarioActual } from "@/lib/sesion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mi perfil · EduAttendancePlus" };

type Ficha = {
  id: string;
  nie: string;
  nombres: string;
  apellidos: string;
  email: string;
  grado: number | null;
  letra: string | null;
  seccion_nombre: string | null;
  jornada: string | null;
  anio: number | null;
};

const JORNADA: Record<string, string> = {
  matutino: "Matutino",
  vespertino: "Vespertino",
  completa: "Mañana y tarde",
};

function Icono({ d }: { d: string }) {
  return (
    <span className="est-icono">
      <svg
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={d} />
      </svg>
    </span>
  );
}

function Fila({
  icono,
  etiqueta,
  valor,
  href,
}: {
  icono: string;
  etiqueta: string;
  valor: string;
  href?: string;
}) {
  return (
    <div className="flex items-center gap-3 p-4">
      <Icono d={icono} />
      <div className="min-w-0">
        <p className="m-0 text-sm text-muted-foreground">
          {etiqueta}
        </p>
        {href ? (
          <Link
            href={href}
            className="inline-flex min-h-11 items-center break-all font-semibold text-primary underline underline-offset-4"
          >
            {valor}
          </Link>
        ) : (
          <p className="m-0 break-words font-semibold">{valor}</p>
        )}
      </div>
    </div>
  );
}

export default async function Perfil() {
  const usuario = await usuarioActual();
  if (!usuario) redirect("/entrar");
  if (usuario.rol !== "estudiante" || !usuario.estudiante_id) redirect("/");

  const [
    { rows },
    [acreditadas, requeridas],
    { rows: carnet },
    { rows: horario },
    datos,
    lectivos,
  ] =
    await Promise.all([
      pool.query<Ficha>(
        `select e.id, e.nie, e.nombres, e.apellidos, e.email,
                s.grado, s.letra, s.nombre as seccion_nombre,
                s.jornada::text as jornada, s.anio_escolar as anio
           from estudiante e
           left join matricula m
             on m.estudiante_id = e.id and m.estado = 'activa'
           left join seccion s on s.id = m.seccion_id
          where e.id = $1`,
        [usuario.estudiante_id],
      ),
      // Una sola fuente de verdad: la vista suma sesiones acreditadas y
      // ajustes, y las horas requeridas salen de los proyectos del
      // estudiante (no de la config, ni multiplicadas por sus sesiones).
      Promise.all([
        horasAcreditadas(usuario.estudiante_id),
        horasRequeridasDe(usuario.estudiante_id),
      ]),
      pool.query<{ codigo: string }>(
        `select codigo from carnet
          where estudiante_id = $1 and revocado_en is null
          limit 1`,
        [usuario.estudiante_id],
      ),
      pool.query<{
        dia_semana: number;
        bloque: number;
        entrada: string;
        salida: string;
      }>(
        `select h.dia_semana, h.bloque,
                to_char(h.entrada, 'HH24:MI') as entrada,
                to_char(h.salida, 'HH24:MI') as salida
           from horario_seccion h
           join matricula m on m.seccion_id = h.seccion_id and m.estado = 'activa'
          where m.estudiante_id = $1
          order by h.dia_semana, h.bloque`,
        [usuario.estudiante_id],
      ),
      registroIndividual(usuario.estudiante_id),
      diasLectivos(),
    ]);

  const alumno = rows[0];
  if (!alumno) redirect("/hoy");

  const seccion =
    alumno.grado && alumno.letra
      ? etiquetaSeccion({
          grado: alumno.grado,
          letra: alumno.letra,
          nombre: alumno.seccion_nombre,
        })
      : "Sin sección";

  // El porcentaje se calcula sobre el calendario del año
  // (calendario.dias_lectivos), que es el mismo total que muestra la tarjeta.
  const presentes = datos ? datos.totales.presente + datos.totales.tarde : 0;
  const asistencia =
    lectivos > 0 ? Math.round((presentes / lectivos) * 100) : 0;
  const servicio = requeridas > 0 ? Math.min(100, (acreditadas / requeridas) * 100) : 0;

  return (
    <MarcoEstudiante
      usuario={usuario}
      actual="perfil"
      contexto="Mi perfil"
      titulo={`${alumno.nombres} ${alumno.apellidos}`}
    >
      <div className="est-cuadricula">
        <section className="est-hoja">
          <header className="est-panel-cabecera">
            <span className="est-icono"><UserRound size={20} aria-hidden="true" /></span>
            <div>
              <h2>Datos escolares</h2>
              <p>Si algún dato no coincide, avisa en secretaría.</p>
            </div>
          </header>
          <div className="est-regla" />
          <Fila
            icono="M4 6h16v12H4zM4 10h16"
            etiqueta="NIE"
            valor={alumno.nie}
          />
          <div className="est-regla" />
          <Fila
            icono="M4 5h16v14H4zM4 7l8 6 8-6"
            etiqueta="Correo"
            valor={alumno.email}
          />
          <div className="est-regla" />
          <Fila
            icono="M4 6h16M4 12h16M4 18h10"
            etiqueta="Sección"
            valor={seccion}
          />
          <div className="est-regla" />
          <Fila
            icono="M12 8v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z"
            etiqueta="Jornada"
            valor={JORNADA[alumno.jornada ?? ""] ?? "—"}
          />
          <div className="est-regla" />
          <Fila
            icono="M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"
            etiqueta="Ciclo"
            valor={String(alumno.anio ?? "—")}
          />
          <div className="est-regla" />
          <Fila
            icono="M4 5h16v14H4zM8 14h4"
            etiqueta="Carnet"
            valor={carnet[0]?.codigo ?? "Se emite al abrirlo"}
            href={`/carnet/${alumno.id}`}
          />
        </section>

        <div className="est-lista">
          <section className="est-hoja">
            <header className="est-panel-cabecera items-center">
              <span className="est-icono">
                <CalendarClock size={20} aria-hidden="true" />
              </span>
              <div>
                <h2>Tu horario</h2>
                <p>Los turnos en los que podés marcar.</p>
              </div>
            </header>
            <div className="border-t p-4 md:p-5">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                    <th className="pb-2 font-semibold">Día</th>
                    <th className="pb-2 font-semibold">Mañana</th>
                    <th className="pb-2 font-semibold">Tarde</th>
                  </tr>
                </thead>
                <tbody>
                  {DIAS.map((dia, indice) => {
                    const delDia = horario.filter(
                      (h) => h.dia_semana === indice + 1,
                    );
                    const turno = (bloque: number) => {
                      const fila = delDia.find((h) => h.bloque === bloque);
                      return fila
                        ? `${fila.entrada} – ${fila.salida}`
                        : "Sin clase";
                    };

                    return (
                      <tr key={dia} className="border-t">
                        <td className="py-2 font-semibold">{dia}</td>
                        <td className="py-2 text-muted-foreground">{turno(1)}</td>
                        <td className="py-2 text-muted-foreground">{turno(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="est-hoja">
            <header className="est-panel-cabecera items-center">
              <span className="est-icono">
                <ChartNoAxesColumnIncreasing size={20} aria-hidden="true" />
              </span>
              <h2>Tu resumen</h2>
            </header>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4">
              <div>
                <p className="m-0 text-sm text-muted-foreground">
                  Días de asistencia
                </p>
                <p className="est-num mt-1 text-lg font-bold">
                  {presentes} de {lectivos}
                </p>
              </div>
              <p className="m-0 text-sm text-muted-foreground">
                {asistencia}% de asistencia
              </p>
            </div>
            <div className="est-regla" />
            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
              <p className="m-0 text-sm text-muted-foreground">
                Horas de servicio
              </p>
              <p className="est-num m-0 text-base font-semibold tabular-nums">
                {acreditadas.toFixed(1)} de {requeridas.toFixed(0)} h
                <span className="ml-2 text-sm text-muted-foreground">
                  {servicio.toFixed(0)}%
                </span>
              </p>
            </div>
          </section>

          <section className="est-hoja">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <h2 className="m-0 text-base font-bold">Permisos de salida</h2>
                <p className="m-0 text-sm text-muted-foreground">
                  Imprimí el permiso que ya te autorizaron.
                </p>
              </div>
              <Link
                href="/permisos/mio"
                className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4"
              >
                Ver permisos
              </Link>
            </div>
          </section>

          <section className="est-hoja">
            <div className="flex items-center justify-between gap-3 p-4">
              <h2 className="m-0 text-base font-bold">Tu cuenta</h2>
              <CerrarSesion />
            </div>
          </section>
        </div>
      </div>
    </MarcoEstudiante>
  );
}

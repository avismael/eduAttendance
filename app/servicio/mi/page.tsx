import { HandHeart, QrCode } from "lucide-react";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import Anillo from "../../estudiante-anillo";
import MarcoEstudiante from "../../marco-estudiante";
import MarcarSesion from "./marcar";
import { pool } from "@/lib/db";
import { qrVigente } from "@/lib/qr";
import { usuarioActual } from "@/lib/sesion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mi servicio social · EduAttendancePlus" };

export default async function MiServicio({
  searchParams,
}: {
  searchParams: Promise<{ qr?: string }>;
}) {
  const usuario = await usuarioActual();
  if (!usuario) redirect("/entrar");
  if (usuario.rol !== "estudiante" || !usuario.estudiante_id) redirect("/");

  const { qr: aviso } = await searchParams;
  const qr = await qrVigente();

  const { rows } = await pool.query<{
    id: string;
    nombre: string;
    estado: string;
    horas_requeridas: number | null;
    acreditadas: number;
    confirmadas: number;
    abierta: boolean;
    abierta_hora: string | null;
  }>(
    `select p.id,
              pr.nombre,
              pr.estado::text as estado,
              pr.horas_requeridas,
              coalesce(sum(s.duracion_min) filter (where s.estado = 'acreditada'), 0) / 60.0
                + coalesce((select sum(a.horas) from ajuste_horas a
                             where a.participacion_id = p.id), 0) as acreditadas,
              coalesce(sum(s.duracion_min) filter (where s.estado = 'confirmada'), 0) / 60.0 as confirmadas,
              coalesce(bool_or(s.estado = 'abierta'), false) as abierta,
              to_char(
                max(s.inicio) filter (where s.estado = 'abierta')
                  at time zone 'America/El_Salvador',
                'HH24:MI'
              ) as abierta_hora
         from participacion p
         join proyecto pr on pr.id = p.proyecto_id
         left join sesion_servicio s on s.participacion_id = p.id
        where p.estudiante_id = $1
        group by p.id, pr.id
        order by pr.desde desc`,
    [usuario.estudiante_id],
  );

  const acreditadas = rows.reduce((total, f) => total + Number(f.acreditadas), 0);
  const requeridas = rows.reduce(
    (total, f) => total + Number(f.horas_requeridas ?? 0),
    0,
  );
  const faltan = Math.max(0, requeridas - acreditadas);
  const avance = requeridas > 0 ? Math.min(100, (acreditadas / requeridas) * 100) : 0;

  return (
    <MarcoEstudiante
      usuario={usuario}
      actual="servicio"
      titulo="Servicio social"
    >
      <div className="est-cuadricula">
        <div className="est-lista">
          <div className="est-hoja flex items-center gap-3 p-4 text-sm font-medium">
            <span className="est-icono"><QrCode size={20} aria-hidden="true" /></span>
            <p className={qr ? "m-0 text-emerald-800" : "m-0 text-muted-foreground"}>
              {qr
                ? `Lugar verificado · el código vence en ${qr.segundos} s`
                : aviso === "vencido"
                  ? "El código venció. Vuelve a escanear el QR del lugar."
                  : "Escanea el QR del lugar para marcar tu entrada o salida."}
            </p>
          </div>

          {rows.length === 0 && (
            <section className="est-hoja p-5">
              <h2 className="m-0 text-base font-bold">Sin proyectos asignados</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Tus proyectos aparecerán aquí cuando te asignen uno.
              </p>
            </section>
          )}

          {rows.map((fila) => {
            const cerrado = fila.estado === "cerrado";
            const proyectoRequeridas = Number(fila.horas_requeridas ?? 0);
            const proyectoAcreditadas = Number(fila.acreditadas);
            const proyectoAvance =
              proyectoRequeridas > 0
                ? Math.min(
                    100,
                    (proyectoAcreditadas / proyectoRequeridas) * 100,
                  )
                : 0;

            return (
              <section key={fila.id} className="est-hoja p-4 md:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="m-0 break-words text-base font-bold">
                      {fila.nombre}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {proyectoAcreditadas.toFixed(1)} de{" "}
                      {proyectoRequeridas.toFixed(0)} h
                      {Number(fila.confirmadas) > 0 &&
                        ` · ${Number(fila.confirmadas).toFixed(1)} h por acreditar`}
                    </p>
                  </div>
                  <Badge variant={cerrado ? "secondary" : "outline"}>
                    {cerrado ? "Cerrado" : "Activo"}
                  </Badge>
                </div>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${proyectoAvance}%` }}
                  />
                </div>

                <div className="mt-3">
                  <p className="mb-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <span
                      className={
                        fila.abierta
                          ? "size-1.5 rounded-full bg-emerald-500"
                          : "size-1.5 rounded-full bg-muted-foreground/40"
                      }
                      aria-hidden="true"
                    />
                    {fila.abierta
                      ? `Sesión abierta desde las ${fila.abierta_hora}`
                      : "Sin sesión abierta"}
                  </p>

                  <MarcarSesion
                    participacionId={fila.id}
                    abierta={fila.abierta}
                    deshabilitado={cerrado || !qr}
                    motivo={
                      cerrado ? "El proyecto está cerrado" : "Escanea el QR del lugar"
                    }
                  />
                </div>
              </section>
            );
          })}

          <p className="m-0 text-sm leading-relaxed text-muted-foreground">
            Al marcar la salida la sesión queda confirmada. Las horas cuentan
            cuando coordinación cierra el periodo.
          </p>
        </div>

        <section className="est-hoja" aria-labelledby="horas-titulo">
          <header className="est-panel-cabecera">
            <span className="est-icono"><HandHeart size={20} aria-hidden="true" /></span>
            <div>
              <h2 id="horas-titulo">Horas acreditadas</h2>
              <p>Tu avance en servicio social</p>
            </div>
          </header>
          <div className="flex items-center justify-between gap-2 border-t p-4 md:p-5">
            <div>
              <p className="est-num m-0 text-[2.6rem] font-bold leading-none">
                {acreditadas.toFixed(1)}
              </p>
              <p className="mt-1 text-sm font-semibold">de {requeridas.toFixed(0)} h</p>
            </div>
            <Anillo valor={avance} />
          </div>
          <p className="m-0 border-t p-4 text-sm text-muted-foreground md:px-5">
            {requeridas === 0
              ? "Aún no hay una meta de horas."
              : faltan > 0
                ? `Te faltan ${faltan.toFixed(1)} h para completar la meta.`
                : "Completaste la meta de horas."}
          </p>
        </section>
      </div>
    </MarcoEstudiante>
  );
}

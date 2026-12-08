import Link from "next/link";
import { redirect } from "next/navigation";
import MarcoEstudiante from "../../marco-estudiante";
import { pool } from "@/lib/db";
import { requerirSesion } from "@/lib/permisos";
import { guardarResponsable, solicitarPermiso } from "../acciones";

export const dynamic = "force-dynamic";
export const metadata = { title: "Permisos de salida · EduAttendancePlus" };

const ESTADOS: Record<string, string> = {
  solicitado: "Pendiente de aprobación",
  autorizado: "Autorizado",
  validado: "Validado en el portón",
  vencido: "Vencido",
  rechazado: "Rechazado",
  anulado: "Anulado",
};

const ERRORES: Record<string, string> = {
  fecha: "Elegí la fecha de la salida.",
  hora: "Revisá las horas: la salida tiene que terminar después de empezar.",
  motivo: "Escribí el motivo, entre 5 y 200 caracteres.",
  nombre: "Escribí el nombre completo del responsable.",
  dui: "El DUI son nueve números.",
  pendiente: "Ya tenés una solicitud pendiente. Esperá la respuesta.",
};

const CAMPO =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";
const ETIQUETA =
  "text-[11px] font-semibold uppercase tracking-wider text-muted-foreground";

export default async function MisPermisos({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const usuario = await requerirSesion();
  if (!usuario.estudiante_id) redirect("/");

  const { error, ok } = await searchParams;

  const { rows } = await pool.query<{
    id: string;
    codigo: string;
    fecha: string;
    desde: string;
    hasta: string | null;
    motivo: string;
    estado: string;
    autorizo: string | null;
    responsable_nombre: string | null;
    responsable_dui: string | null;
  }>(
    `select p.id, p.codigo, p.fecha::text as fecha,
            to_char(p.hora_desde, 'HH24:MI') as desde,
            to_char(p.hora_hasta, 'HH24:MI') as hasta,
            p.motivo, p.estado::text as estado,
            a.nombre as autorizo,
            p.responsable_nombre, p.responsable_dui
       from permiso_salida p
       left join usuario a on a.id = p.autorizado_por
      where p.estudiante_id = $1
        and p.fecha >= current_date - 60
      order by p.fecha desc, p.hora_desde desc`,
    [usuario.estudiante_id],
  );

  const pendiente = rows.some((p) => p.estado === "solicitado");

  return (
    <MarcoEstudiante
      usuario={usuario}
      actual="perfil"
      contexto="Permisos"
      titulo="Salidas anticipadas"
      detalle="Pedí el permiso y, cuando lo aprueben, imprimilo."
    >
      <div className="est-lista">
        {ok === "solicitado" && (
          <p className="est-hoja p-4 text-sm font-semibold text-emerald-800">
            Solicitud enviada. Cuando la aprueben vas a poder imprimir el
            permiso.
          </p>
        )}
        {ok === "1" && (
          <p className="est-hoja p-4 text-sm font-semibold text-emerald-800">
            Datos del responsable guardados. Ya podés descargar el PDF.
          </p>
        )}
        {error && ERRORES[error] && (
          <p
            className="est-hoja p-4 text-sm font-semibold text-destructive"
            role="alert"
          >
            {ERRORES[error]}
          </p>
        )}

        <section className="est-hoja">
          <header className="est-panel-cabecera">
            <div>
              <h2 className="m-0 text-base font-bold">Solicitar permiso</h2>
              <p>Lo revisa quien autoriza las salidas y después se imprime.</p>
            </div>
          </header>

          <form action={solicitarPermiso} className="grid gap-3 border-t p-4 md:p-5">
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1.5">
                <span className={ETIQUETA}>Fecha</span>
                <input
                  name="fecha"
                  type="date"
                  required
                  className={CAMPO}
                />
              </label>
              <label className="grid gap-1.5">
                <span className={ETIQUETA}>Motivo</span>
                <input
                  name="motivo"
                  required
                  maxLength={200}
                  placeholder="Cita médica"
                  className={CAMPO}
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1.5">
                <span className={ETIQUETA}>Salida desde</span>
                <input name="desde" type="time" required className={CAMPO} />
              </label>
              <label className="grid gap-1.5">
                <span className={ETIQUETA}>Hasta (opcional)</span>
                <input name="hasta" type="time" className={CAMPO} />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5">
                <span className={ETIQUETA}>Responsable que firma</span>
                <input
                  name="responsableNombre"
                  required
                  placeholder="María López"
                  className={CAMPO}
                />
              </label>
              <label className="grid gap-1.5">
                <span className={ETIQUETA}>DUI del responsable</span>
                <input
                  name="responsableDui"
                  required
                  inputMode="numeric"
                  placeholder="01234567-8"
                  className={CAMPO}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={pendiente}
              className="est-accion inline-flex h-11 items-center justify-center rounded-xl font-bold disabled:opacity-50"
            >
              Enviar solicitud
            </button>
            {pendiente && (
              <p className="m-0 text-sm text-muted-foreground">
                Tenés una solicitud esperando respuesta.
              </p>
            )}
          </form>
        </section>

        {rows.length === 0 && (
          <section className="est-hoja p-5">
            <h2 className="m-0 text-base font-bold">Sin permisos recientes</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Cuando pidas uno, aparece acá con su estado.
            </p>
          </section>
        )}

        {rows.map((permiso) => (
          <section key={permiso.id} className="est-hoja">
            <header className="est-panel-cabecera">
              <div>
                <h2 className="m-0 text-base font-bold">
                  {permiso.fecha}
                  {permiso.hasta
                    ? ` · ${permiso.desde} a ${permiso.hasta}`
                    : ` · desde ${permiso.desde}`}
                </h2>
                <p>
                  {ESTADOS[permiso.estado] ?? permiso.estado}
                  {permiso.autorizo && ` · autorizó ${permiso.autorizo}`}
                </p>
              </div>
            </header>

            <div className="border-t p-4 md:p-5">
              <p className="m-0 text-sm">
                <span className="text-muted-foreground">Motivo: </span>
                {permiso.motivo}
              </p>
              {permiso.responsable_nombre && (
                <p className="mt-1 text-sm text-muted-foreground">
                  Responsable: {permiso.responsable_nombre} ·{" "}
                  {permiso.responsable_dui}
                </p>
              )}

              {permiso.estado === "solicitado" && (
                <p className="mt-3 text-sm text-muted-foreground">
                  Esperando que lo aprueben. Todavía no se puede imprimir.
                </p>
              )}

              {permiso.estado === "rechazado" && (
                <p className="mt-3 text-sm text-destructive">
                  La solicitud fue rechazada. Podés pedir otra con más detalle.
                </p>
              )}

              {permiso.estado === "autorizado" && (
                <div className="mt-4 grid gap-4">
                  {!permiso.responsable_nombre && (
                    <form action={guardarResponsable} className="grid gap-3">
                      <input type="hidden" name="permisoId" value={permiso.id} />
                      <label className="grid gap-1.5">
                        <span className={ETIQUETA}>Responsable que firma</span>
                        <input
                          name="responsableNombre"
                          required
                          className={CAMPO}
                        />
                      </label>
                      <label className="grid gap-1.5">
                        <span className={ETIQUETA}>DUI del responsable</span>
                        <input
                          name="responsableDui"
                          required
                          inputMode="numeric"
                          placeholder="01234567-8"
                          className={CAMPO}
                        />
                      </label>
                      <button
                        type="submit"
                        className="inline-flex h-11 items-center justify-center rounded-xl border font-semibold"
                      >
                        Guardar datos
                      </button>
                    </form>
                  )}

                  <Link
                    href={`/api/permiso/${permiso.codigo}`}
                    className="est-accion inline-flex h-11 items-center justify-center rounded-xl font-bold"
                  >
                    Descargar PDF para imprimir
                  </Link>
                  <p className="m-0 text-sm text-muted-foreground">
                    El QR del PDF se escanea en el portón. La firma se completa
                    a mano sobre el papel.
                  </p>
                </div>
              )}

              {permiso.estado === "validado" && (
                <p className="mt-3 text-sm text-muted-foreground">
                  Este permiso ya se validó en el portón.
                </p>
              )}
            </div>
          </section>
        ))}
      </div>
    </MarcoEstudiante>
  );
}

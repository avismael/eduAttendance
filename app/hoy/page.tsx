import { CalendarDays, ChartNoAxesColumnIncreasing, Check, Clock3, LogIn, LogOut } from "lucide-react";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import MarcoEstudiante from "../marco-estudiante";
import Anillo from "../estudiante-anillo";
import BotonMarca from "./marcar";
import { diasLectivos, limitesHorario } from "@/lib/config";
import { pool } from "@/lib/db";
import { BLOQUES, aHora, aHora12, aMinutos } from "@/lib/horario";
import { registroIndividual } from "@/lib/reportes";
import { usuarioActual } from "@/lib/sesion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Hoy · EduAttendancePlus" };

const ZONA = "America/El_Salvador";

type Clase = {
  bloque: number;
  entrada: string;
  salida: string;
  tolerancia: number;
};

type Marca = { bloque: number; tipo: "entrada" | "salida"; hora: string };

export default async function Hoy() {
  const usuario = await usuarioActual();
  if (!usuario) redirect("/entrar");
  if (usuario.rol !== "estudiante" || !usuario.estudiante_id) redirect("/");

  const [{ apertura, cierre }, lectivos] = await Promise.all([
    limitesHorario(),
    diasLectivos(),
  ]);

  const [{ rows: clases }, { rows: marcas }, { rows: reloj }, datos] =
    await Promise.all([
      pool.query<Clase>(
        `select h.bloque,
                to_char(h.entrada, 'HH24:MI') as entrada,
                to_char(h.salida, 'HH24:MI') as salida,
                h.tolerancia_min as tolerancia
           from horario_seccion h
           join matricula m
             on m.seccion_id = h.seccion_id and m.estado = 'activa'
          where m.estudiante_id = $1
            and h.dia_semana = extract(isodow from (now() at time zone $2)::date)
          order by h.bloque`,
        [usuario.estudiante_id, ZONA],
      ),
      pool.query<Marca>(
        `select bloque,
                tipo::text as tipo,
                to_char(ocurrida_en at time zone $2, 'HH24:MI') as hora
           from marca
          where estudiante_id = $1
            and fecha = (now() at time zone $2)::date
            and anulada_en is null`,
        [usuario.estudiante_id, ZONA],
      ),
      pool.query<{ hora: string }>(
        `select to_char(now() at time zone $1, 'HH24:MI') as hora`,
        [ZONA],
      ),
      registroIndividual(usuario.estudiante_id),
    ]);

  const ahora = reloj[0].hora;
  const totales = datos?.totales;

  const hora = Number(ahora.slice(0, 2));
  const saludo =
    hora < 12 ? "Buenos días" : hora < 18 ? "Buenas tardes" : "Buenas noches";

  const fecha = new Intl.DateTimeFormat("es-SV", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: ZONA,
  }).format(new Date());

  const filas = clases.map((clase) => {
    const abreEntrada = aHora(aMinutos(clase.entrada) - apertura);
    const cierraSalida = aHora(aMinutos(clase.salida) + cierre);

    const marcaEntrada = marcas.find(
      (m) => m.bloque === clase.bloque && m.tipo === "entrada",
    );
    const marcaSalida = marcas.find(
      (m) => m.bloque === clase.bloque && m.tipo === "salida",
    );

    const tarde = marcaEntrada
      ? marcaEntrada.hora > aHora(aMinutos(clase.entrada) + clase.tolerancia)
      : false;

    const entradaAbierta = ahora >= abreEntrada && ahora <= clase.salida;
    const salidaAbierta = ahora >= clase.entrada && ahora <= cierraSalida;

    let accion: "entrada" | "salida" | null = null;
    let aviso: string | null = null;

    if (!marcaEntrada && !marcaSalida) {
      if (entradaAbierta) accion = "entrada";
      else
        aviso =
          ahora < abreEntrada
            ? `Abre a las ${aHora12(abreEntrada)}`
            : `Cerró a las ${aHora12(clase.salida)}`;
    } else if (marcaEntrada && !marcaSalida) {
      if (salidaAbierta) accion = "salida";
      else
        aviso =
          ahora < clase.entrada
            ? `Desde las ${aHora12(clase.entrada)}`
            : `Cerró a las ${aHora12(cierraSalida)}`;
    }

    return {
      ...clase,
      marcaEntrada,
      marcaSalida,
      tarde,
      accion,
      aviso,
      completo: Boolean(marcaEntrada && marcaSalida),
    };
  });

  const pendientes = filas.filter((f) => f.accion).length;
  const completos = filas.filter((f) => f.completo).length;

  return (
    <MarcoEstudiante
      usuario={usuario}
      actual="hoy"
      contexto={`${saludo},`}
      titulo={usuario.nombre.split(" ")[0]}
      detalle={fecha}
    >
      <div className="est-cuadricula">
        <section className="est-hoja" aria-labelledby="hoy-titulo">
          <header className="est-panel-cabecera">
            <span className="est-icono"><CalendarDays size={20} aria-hidden="true" /></span>
            <div>
              <h2 id="hoy-titulo">Tu jornada</h2>
              <p>
                {filas.length === 0
                  ? "No tienes clases hoy."
                  : pendientes > 0
                    ? `${pendientes} ${pendientes === 1 ? "marca disponible" : "marcas disponibles"} ahora`
                    : `${completos} de ${filas.length} bloques completos`}
              </p>
            </div>
          </header>

          {filas.map((fila) => (
            <div key={fila.bloque} className="border-t p-4 md:p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h3 className="m-0 text-base font-bold">{BLOQUES[fila.bloque - 1]}</h3>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {aHora12(fila.entrada)} – {aHora12(fila.salida)}
                </span>
              </div>

              <dl className="my-3 grid gap-2">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-secondary px-3 py-2.5">
                  <dt className="flex items-center gap-2 text-sm font-semibold">
                    <LogIn size={16} aria-hidden="true" /> Entrada
                  </dt>
                  <dd className="m-0 flex items-center gap-2 text-sm tabular-nums">
                    {fila.marcaEntrada ? (
                      <>
                        <strong>{aHora12(fila.marcaEntrada.hora)}</strong>
                        <Badge
                          variant="outline"
                          className={fila.tarde
                            ? "border-amber-200 bg-amber-50 text-amber-800"
                            : "border-emerald-200 bg-emerald-50 text-emerald-800"}
                        >
                          {fila.tarde ? "Tarde" : "A tiempo"}
                        </Badge>
                      </>
                    ) : (
                      <span className="text-muted-foreground">Sin marcar</span>
                    )}
                  </dd>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-secondary px-3 py-2.5">
                  <dt className="flex items-center gap-2 text-sm font-semibold">
                    <LogOut size={16} aria-hidden="true" /> Salida
                  </dt>
                  <dd className="m-0 text-sm tabular-nums">
                    {fila.marcaSalida ? (
                      <strong>{aHora12(fila.marcaSalida.hora)}</strong>
                    ) : (
                      <span className="text-muted-foreground">Sin marcar</span>
                    )}
                  </dd>
                </div>
              </dl>

              {fila.accion ? (
                <>
                  <BotonMarca
                    bloque={fila.bloque}
                    tipo={fila.accion}
                    etiqueta={fila.accion === "entrada" ? "Marcar entrada" : "Marcar salida"}
                  />
                  <p className="mt-2 text-center text-[13px] text-muted-foreground">
                    Se valida con tu ubicación dentro del centro.
                  </p>
                </>
              ) : fila.completo ? (
                <p className="m-0 flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                  <Check size={16} aria-hidden="true" /> Bloque completo
                </p>
              ) : (
                <p className="m-0 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Clock3 size={16} aria-hidden="true" /> {fila.aviso ?? "Fuera de la ventana"}
                </p>
              )}
            </div>
          ))}
        </section>

        <section className="est-hoja" aria-labelledby="asistencia-titulo">
          <header className="est-panel-cabecera">
            <span className="est-icono"><ChartNoAxesColumnIncreasing size={20} aria-hidden="true" /></span>
            <div>
              <h2 id="asistencia-titulo">Tu asistencia</h2>
              <p>Asistencia · {datos?.alumno.anio ?? "año en curso"}</p>
            </div>
          </header>
          <div className="flex items-center justify-between gap-2 border-t p-4 md:p-5">
            <div>
              <p className="est-num m-0 text-[2.6rem] font-bold leading-none">
                {totales ? totales.presente + totales.tarde : 0}
              </p>
              <p className="mt-1 text-sm font-semibold">de {lectivos} días lectivos</p>
            </div>
            <Anillo valor={totales?.porcentaje ?? 0} />
          </div>
          <p className="m-0 border-t p-4 text-sm text-muted-foreground md:px-5">
            {totales
              ? `${totales.dias} transcurridos · ${totales.justificado} justificados`
              : "Sin registros todavía"}
          </p>
        </section>
      </div>
    </MarcoEstudiante>
  );
}

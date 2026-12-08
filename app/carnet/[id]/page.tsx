import QRCode from "qrcode";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import Cabecera from "../../cabecera";
import Nav from "../../nav";
import { Button } from "@/components/ui/button";
import Shell from "../../shell";
import MarcoEstudiante from "../../marco-estudiante";
import Descargas from "./descargas";
import Giro from "./giro";
import Tarjeta from "./tarjeta";
import { revocarCarnet } from "./acciones";
import { carnetDe } from "@/lib/carnet";
import { normalizarLayout } from "@/lib/plantilla";
import { origenCarnet, puedeExportarPng, ROLES_CARNET, TAMANO_CARNET } from "@/lib/impresion-carnet";
import { textoConfig } from "@/lib/config";
import { pool } from "@/lib/db";
import { etiquetaSeccion } from "@/lib/seccion";
import { usuarioActual } from "@/lib/sesion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Carnet · EduAttendancePlus" };

type Ficha = {
  id: string;
  nie: string;
  nombres: string;
  apellidos: string;
  foto_key: string | null;
  foto_actualizada_en: Date | null;
  grado: number | null;
  letra: string | null;
  seccion_nombre: string | null;
  jornada: string | null;
  anio: number | null;
};

export default async function Carnet({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string; salida?: string; origen?: string }>;
}) {
  const usuario = await usuarioActual();
  if (!usuario) redirect("/entrar");

  const { id } = await params;
  const { ok, error, salida, origen } = await searchParams;
  const esPropio = usuario.estudiante_id === id;
  if (!esPropio && !ROLES_CARNET.includes(usuario.rol)) redirect("/");

  const { rows } = await pool.query<Ficha>(
    `select e.id,
            e.nie,
            e.nombres,
            e.apellidos,
            e.foto_key,
            e.foto_actualizada_en,
            s.grado,
            s.letra,
            s.nombre as seccion_nombre,
            s.jornada::text as jornada,
            s.anio_escolar as anio
       from estudiante e
       left join matricula m
         on m.estudiante_id = e.id and m.estado = 'activa'
       left join seccion s on s.id = m.seccion_id
      where e.id = $1`,
    [id],
  );

  const estudiante = rows[0];
  if (!estudiante) notFound();

  const carnet = await carnetDe(estudiante.id, usuario.id);

  if (!carnet) {
    if (salida === "impresion") notFound();
    if (esPropio) {
      return (
        <MarcoEstudiante usuario={usuario} actual="carnet" titulo="Mi carnet">
          <section className="est-hoja p-5">
            <h2 className="m-0 text-base font-bold">Tu carnet aún no está disponible</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Dirección debe publicar la plantilla antes de que puedas verlo.
            </p>
          </section>
        </MarcoEstudiante>
      );
    }

    return (
      <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-5 px-4 py-8">
        <Cabecera usuario={usuario} />
        <Nav rol={usuario.rol} actual="estudiantes" />
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          No hay una plantilla de carnet publicada. Dirección tiene que
          publicarla antes de emitir carnets.
        </p>
      </main>
    );
  }

  const cabeceras = await headers();
  const enlace = `${origenCarnet(cabeceras, salida === "impresion" ? origen : undefined)}/v/${carnet.codigo}`;

  const qrSvg = await QRCode.toString(enlace, {
    type: "svg",
    margin: 0,
    width: 160,
    errorCorrectionLevel: "M",
  });

  const [institucion, siglas] = await Promise.all([
    textoConfig("institucion.nombre", "Centro educativo"),
    textoConfig("institucion.siglas", "CE"),
  ]);

  const seccion =
    estudiante.grado && estudiante.letra
      ? etiquetaSeccion({
          grado: estudiante.grado,
          letra: estudiante.letra,
          nombre: estudiante.seccion_nombre,
        })
      : "Sin sección";

  const nombre = `${estudiante.apellidos}, ${estudiante.nombres}`;
  const iniciales = `${estudiante.nombres.charAt(0)}${estudiante.apellidos.charAt(0)}`;
  const layout = normalizarLayout(carnet.layout);
  const datos = {
    nombre,
    seccion,
    nie: estudiante.nie,
    jornada: estudiante.jornada,
    anio: estudiante.anio,
    iniciales,
    fotoUrl: estudiante.foto_key
      ? `/api/fotos/${estudiante.id}?v=${estudiante.foto_actualizada_en?.getTime() ?? 0}`
      : null,
    codigo: carnet.codigo,
    siglas,
    institucion,
  };
  const tarjeta = <Tarjeta datos={datos} layout={layout} qrSvg={qrSvg} />;
  const reverso = layout.reverso && <Tarjeta datos={datos} layout={layout.reverso} qrSvg={qrSvg} />;
  const descargas = <Descargas id={id} dosCaras={!!reverso} impresion={puedeExportarPng(usuario.rol)} />;

  if (salida === "impresion") {
    return (
      <main data-impresion-carnet={carnet.codigo}>
        <style>{`
          @page { size: ${TAMANO_CARNET}; margin: 0; }
          body { margin: 0; background: white; }
          [data-impresion-carnet] .carnet {
            margin: 0; border-radius: 0; box-shadow: none; print-color-adjust: exact;
          }
          [data-cara-impresion] + [data-cara-impresion] { break-before: page; }
          [data-cara-impresion] { break-inside: avoid; }
        `}</style>
        <div data-cara-impresion="frente">{tarjeta}</div>
        {reverso && <div data-cara-impresion="reverso">{reverso}</div>}
      </main>
    );
  }

  if (esPropio) {
    return (
      <MarcoEstudiante usuario={usuario} actual="carnet" titulo="Mi carnet">
        <div className="est-cuadricula">
          <div className="est-carnet-escena"><Giro frente={tarjeta} reverso={reverso} /></div>

          <section className="est-hoja no-imprimir p-4 md:p-5">
            <h2 className="m-0 text-lg font-bold">Carnet digital</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Preséntalo en el portón. El QR permite verificar su estado sin
              mostrar tu foto ni tu NIE completo.
            </p>
            <p className="mt-4 border-t pt-4 text-sm font-semibold tabular-nums">
              {`Código de verificación: ${carnet.codigo}`}
            </p>
            <div className="mt-4 grid gap-3">
              {descargas}
              <Button asChild variant="outline" className="min-h-11 bg-card">
                <a href={`/v/${carnet.codigo}`} target="_blank" rel="noreferrer">
                  Ver código en línea
                </a>
              </Button>
            </div>
          </section>
        </div>
      </MarcoEstudiante>
    );
  }

  const cuerpo = (
    <>
      <div className="no-imprimir flex flex-col gap-4">
        <Button asChild variant="ghost" size="sm" className="self-start">
          <Link href={`/estudiantes/${estudiante.id}`}>← Volver</Link>
        </Button>

        <header className="flex flex-col gap-1">
          <h2 className="text-2xl font-extrabold tracking-tight">Carnet</h2>
          <p className="text-sm text-muted-foreground">{nombre}</p>
        </header>

        {ok === "revocado" && (
          <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Carnet revocado. Se emitió uno nuevo con otro código; el anterior ya
            no verifica.
          </p>
        )}
        {error === "motivo" && (
          <p
            className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
            role="alert"
          >
            Escribí el motivo de la revocación.
          </p>
        )}
      </div>

      <Giro frente={tarjeta} reverso={reverso} vistaPersonal />

      {descargas}
      <div className="no-imprimir flex flex-wrap items-center gap-2">
        <Button asChild variant="outline">
          <a href={`/v/${carnet.codigo}`} target="_blank" rel="noreferrer">
            Abrir verificación
          </a>
        </Button>
      </div>

      <form
        action={revocarCarnet}
        className="no-imprimir flex flex-wrap items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3"
      >
        <input type="hidden" name="carnetId" value={carnet.id} />
        <input type="hidden" name="estudianteId" value={estudiante.id} />

        <input
          name="motivo"
          required
          maxLength={140}
          placeholder="Motivo de la revocación"
          className="h-9 min-w-52 flex-1 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />

        <Button type="submit" variant="outline">
          Revocar y emitir otro
        </Button>
      </form>

      <p className="no-imprimir text-center text-[11px] leading-relaxed text-muted-foreground">
        El QR lleva a la página pública de verificación: muestra el estado del
        carnet sin foto ni NIE completo. Se imprime a 54 × 85,6 mm.
      </p>
    </>
  );

  return (
    <Shell usuario={usuario} activo="estudiantes">
      <div className="flex max-w-3xl flex-col gap-5">{cuerpo}</div>
    </Shell>
  );
}

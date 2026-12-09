import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { pool } from "@/lib/db";
import { Label } from "@/components/ui/label";
import Perimetro from "./perimetro";
import Shell from "../shell";
import {
  guardarInstitucion,
  guardarParametros,
  quitarLogo,
  subirLogo,
} from "./acciones";
import { numeroConfig, textoConfig } from "@/lib/config";
import { requerirRol } from "@/lib/permisos";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configuración · EduAttendancePlus" };

const ROLES = ["direccion"];
const ETIQUETA =
  "text-[11px] font-semibold uppercase tracking-wider text-muted-foreground";

const ERRORES: Record<string, string> = {
  nombre: "El nombre del centro necesita al menos tres caracteres.",
  apertura: "La apertura va de 0 a 60 minutos.",
  cierre: "El cierre va de 0 a 120 minutos.",
  horas: "Las horas de servicio van de 1 a 400.",
  lectivos: "Los días lectivos van de 1 a 365.",
  logo_vacio: "Elegí un archivo antes de guardar.",
  logo_tipo: "El logo tiene que ser PNG o JPG.",
  logo_tamano: "El logo no puede pasar de 2 MB.",
};

export default async function Configuracion({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const usuario = await requerirRol(ROLES);
  const { ok, error } = await searchParams;

  const [
    nombre,
    corto,
    siglas,
    codigo,
    direccion,
    telefono,
    dominio,
    apertura,
    cierre,
    horas,
    lectivos,
    logo,
    { rows: campus },
  ] = await Promise.all([
    textoConfig("institucion.nombre", ""),
    textoConfig("institucion.nombre_corto", ""),
    textoConfig("institucion.siglas", ""),
    textoConfig("institucion.codigo", ""),
    textoConfig("institucion.direccion", ""),
    textoConfig("institucion.telefono", ""),
    textoConfig("correo.dominio", ""),
    numeroConfig("horario.apertura_min", 15),
    numeroConfig("horario.cierre_min", 30),
    numeroConfig("servicio.horas_requeridas", 100),
    numeroConfig("calendario.dias_lectivos", 200),
    textoConfig("institucion.logo", ""),
    pool.query<{ lat: number; lng: number; radio_m: number | null }>(
      `select ST_Y(geometria::geometry) as lat,
              ST_X(geometria::geometry) as lng,
              radio_m
         from lugar
        where tipo = 'campus' and activo
        limit 1`,
    ),
  ]);

  const perimetro = campus[0]
    ? { lat: campus[0].lat, lng: campus[0].lng }
    : null;

  return (
    <Shell usuario={usuario} activo="configuracion">
      <div className="flex max-w-3xl flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-extrabold tracking-tight">
            Configuración
          </h1>
          <p className="text-sm text-muted-foreground">
            Los datos del centro y las reglas que usan las pantallas.
          </p>
        </header>

        {ok && (
          <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {ok === "parametros"
              ? "Parámetros guardados."
              : ok === "logo"
                ? "Logo guardado. Ya aparece en la cabecera y en los documentos."
                : ok === "logo_quitado"
                  ? "Logo quitado."
                  : ok === "perimetro"
                    ? "Perímetro guardado: el marcado valida la ubicación con él."
                    : "Datos del centro guardados."}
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
            <CardTitle className={ETIQUETA}>Institución</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={guardarInstitucion} className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2 sm:col-span-2">
                <Label htmlFor="institucion.nombre">Nombre completo</Label>
                <Input
                  id="institucion.nombre"
                  name="institucion.nombre"
                  defaultValue={nombre}
                  maxLength={120}
                  required
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="institucion.nombre_corto">Nombre corto</Label>
                <Input
                  id="institucion.nombre_corto"
                  name="institucion.nombre_corto"
                  defaultValue={corto}
                  maxLength={60}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="institucion.siglas">Siglas</Label>
                <Input
                  id="institucion.siglas"
                  name="institucion.siglas"
                  defaultValue={siglas}
                  maxLength={6}
                  className="uppercase"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="institucion.codigo">Código del centro</Label>
                <Input
                  id="institucion.codigo"
                  name="institucion.codigo"
                  defaultValue={codigo}
                  maxLength={20}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="correo.dominio">Dominio de correo</Label>
                <Input
                  id="correo.dominio"
                  name="correo.dominio"
                  defaultValue={dominio}
                  maxLength={60}
                  placeholder="clases.edu.sv"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="institucion.direccion">Dirección</Label>
                <Input
                  id="institucion.direccion"
                  name="institucion.direccion"
                  defaultValue={direccion}
                  maxLength={140}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="institucion.telefono">Teléfono</Label>
                <Input
                  id="institucion.telefono"
                  name="institucion.telefono"
                  defaultValue={telefono}
                  maxLength={30}
                />
              </div>

              <div className="sm:col-span-2">
                <Button type="submit">Guardar institución</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className={ETIQUETA}>Perímetro del centro</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Perimetro centro={perimetro} radio={campus[0]?.radio_m ?? null} />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Parate dentro del centro y capturá tu ubicación; después definí
              el radio. El estudiante solo marca cuando su teléfono está dentro
              de ese círculo.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className={ETIQUETA}>Logo</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-5">
            <div className="grid size-20 place-items-center overflow-hidden rounded-xl border bg-card">
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/logo?v=${logo}`}
                  alt="Logo del centro"
                  className="size-20 object-contain p-1"
                />
              ) : (
                <span className="text-xs font-bold text-muted-foreground">
                  {siglas || "—"}
                </span>
              )}
            </div>

            <form
              action={subirLogo}
              className="flex w-full flex-wrap items-center gap-2 sm:w-auto"
            >
              <input
                name="logo"
                type="file"
                accept="image/png,image/jpeg"
                required
                className="h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1.5 text-sm outline-none file:mr-3 file:rounded file:border-0 file:bg-secondary file:px-2 file:py-1 file:text-xs file:font-semibold sm:w-auto"
              />
              <Button type="submit" variant="outline">
                Guardar logo
              </Button>
            </form>

            {logo && (
              <form action={quitarLogo}>
                <Button type="submit" variant="ghost">
                  Quitar
                </Button>
              </form>
            )}

            <p className="w-full text-[11px] leading-relaxed text-muted-foreground">
              PNG con fondo transparente, hasta 2 MB. Se muestra en la cabecera,
              la barra lateral, la constancia y los reportes. Si no hay logo, se
              usan las siglas.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className={ETIQUETA}>Operación</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={guardarParametros} className="grid gap-4 sm:grid-cols-3">
              <div className="grid gap-2">
                <Label htmlFor="horario.apertura_min">Abre antes (min)</Label>
                <Input
                  id="horario.apertura_min"
                  name="horario.apertura_min"
                  type="number"
                  min={0}
                  max={60}
                  defaultValue={apertura}
                  required
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="horario.cierre_min">Cierra después (min)</Label>
                <Input
                  id="horario.cierre_min"
                  name="horario.cierre_min"
                  type="number"
                  min={0}
                  max={120}
                  defaultValue={cierre}
                  required
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="servicio.horas_requeridas">
                  Horas de servicio
                </Label>
                <Input
                  id="servicio.horas_requeridas"
                  name="servicio.horas_requeridas"
                  type="number"
                  min={1}
                  max={400}
                  defaultValue={horas}
                  required
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="calendario.dias_lectivos">
                  Días lectivos del año
                </Label>
                <Input
                  id="calendario.dias_lectivos"
                  name="calendario.dias_lectivos"
                  type="number"
                  min={1}
                  max={365}
                  defaultValue={lectivos}
                  required
                />
              </div>

              <div className="sm:col-span-3">
                <Button type="submit">Guardar parámetros</Button>
              </div>
            </form>

            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              La apertura y el cierre definen la ventana de marcado de cada
              bloque. Las horas de servicio son las que pide la constancia. Los
              días lectivos son el total del año con el que se mide la
              asistencia del estudiante.
            </p>
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}

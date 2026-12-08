import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { textoConfig } from "@/lib/config";
import { pool } from "@/lib/db";
import { etiquetaSeccion } from "@/lib/seccion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Constancia de servicio social" };

type Fila = {
  codigo: string;
  horas: number;
  requeridas: number | null;
  emitida_en: Date;
  anulada_en: Date | null;
  motivo_anulacion: string | null;
  apellidos: string;
  nombres: string;
  grado: number | null;
  letra: string | null;
  seccion_nombre: string | null;
};

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b py-2 text-sm last:border-0">
      <dt className="text-muted-foreground">{etiqueta}</dt>
      <dd className="font-semibold">{valor}</dd>
    </div>
  );
}

export default async function Verificar({
  params,
}: {
  params: Promise<{ codigo: string }>;
}) {
  const { codigo } = await params;
  const buscado = decodeURIComponent(codigo).toUpperCase();

  const [{ rows }, institucion, siglas] = await Promise.all([
    pool.query<Fila>(
      `select c.codigo, c.horas, c.requeridas, c.emitida_en, c.anulada_en,
              c.motivo_anulacion, e.apellidos, e.nombres,
              s.grado, s.letra, s.nombre as seccion_nombre
         from constancia c
         join estudiante e on e.id = c.estudiante_id
         left join matricula m on m.estudiante_id = e.id and m.estado = 'activa'
         left join seccion s on s.id = m.seccion_id
        where c.codigo = $1`,
      [buscado],
    ),
    textoConfig("institucion.nombre", "Centro educativo"),
    textoConfig("institucion.siglas", "CE"),
  ]);

  const constancia = rows[0];
  const estado = !constancia
    ? "Sin constancia"
    : constancia.anulada_en
      ? "Anulada"
      : "Vigente";

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center gap-2 text-center">
          <span
            className="grid size-12 place-items-center rounded-full border-2 border-primary text-[10px] font-extrabold tracking-wide text-primary"
            aria-hidden="true"
          >
            {siglas}
          </span>
          <CardTitle className="text-base font-bold">{institucion}</CardTitle>
          <CardDescription>Constancia de servicio social</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <Badge
            variant="outline"
            className={
              estado === "Vigente"
                ? "self-center border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-800"
                : "self-center border-destructive/30 bg-destructive/10 px-3 py-1 text-destructive"
            }
          >
            {estado}
          </Badge>

          {!constancia && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              No encontramos una constancia con el código <b>{buscado}</b>.
            </p>
          )}

          {constancia?.anulada_en && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              Esta constancia fue anulada
              {constancia.motivo_anulacion
                ? `: ${constancia.motivo_anulacion}`
                : "."}
            </p>
          )}

          {constancia && !constancia.anulada_en && (
            <dl>
              <Dato
                etiqueta="Estudiante"
                valor={`${constancia.apellidos}, ${constancia.nombres}`}
              />
              <Dato
                etiqueta="Sección"
                valor={
                  constancia.grado && constancia.letra
                    ? etiquetaSeccion({
                        grado: constancia.grado,
                        letra: constancia.letra,
                        nombre: constancia.seccion_nombre,
                      })
                    : "Sin sección"
                }
              />
              <Dato
                etiqueta="Horas acreditadas"
                valor={`${Number(constancia.horas).toFixed(1)} h`}
              />
              <Dato
                etiqueta="Horas requeridas"
                valor={
                  constancia.requeridas
                    ? `${Number(constancia.requeridas).toFixed(0)} h`
                    : "—"
                }
              />
              <Dato etiqueta="Código" valor={constancia.codigo} />
            </dl>
          )}

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Esta página solo confirma que la constancia existe y sus horas
            acreditadas. No muestra el NIE ni otros datos del estudiante.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}

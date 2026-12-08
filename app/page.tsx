import Link from "next/link";
import { redirect } from "next/navigation";
import Shell from "./shell";
import { textoConfig } from "@/lib/config";
import { pool } from "@/lib/db";
import { requerirSesion } from "@/lib/permisos";

export const dynamic = "force-dynamic";

const ZONA = "America/El_Salvador";

const ROL: Record<string, string> = {
  direccion: "Dirección",
  coordinacion: "Coordinación",
  docente: "Docencia",
  subdirector: "Subdirección",
  encargado: "Encargado de proyecto",
};

type Resumen = {
  estudiantes: number;
  secciones: number;
  marcas: number;
  sinSalida: number;
  motor: string;
  migraciones: number;
};

async function leerResumen(): Promise<Resumen | null> {
  try {
    const { rows } = await pool.query<Resumen>(
      `select
         (select count(*)::int from estudiante where activo) as estudiantes,
         (select count(*)::int from seccion
           where anio_escolar = (select max(anio_escolar) from seccion)) as secciones,
         (select count(*)::int from marca
           where fecha = (now() at time zone $1)::date
             and anulada_en is null) as marcas,
         (select count(distinct m.estudiante_id)::int from marca m
           where m.fecha = (now() at time zone $1)::date
             and m.tipo = 'entrada'
             and m.anulada_en is null
             and not exists (
               select 1 from marca s
                where s.estudiante_id = m.estudiante_id
                  and s.fecha = m.fecha
                  and s.tipo = 'salida'
                  and s.anulada_en is null
             )) as "sinSalida",
         (select version()) as motor,
         (select count(*)::int from migraciones) as migraciones`,
      [ZONA],
    );

    return rows[0];
  } catch {
    return null;
  }
}

type Acceso = {
  href: string;
  titulo: string;
  detalle: string;
  roles: string[];
  icono: string;
};

const ACCESOS: Acceso[] = [
  {
    href: "/dia",
    titulo: "El día",
    detalle: "Marcas, pendientes y cierre",
    roles: ["direccion", "coordinacion", "subdirector"],
    icono:
      "M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
  },
  {
    href: "/secciones",
    titulo: "Secciones",
    detalle: "Horarios y ventanas de marcado",
    roles: ["direccion", "coordinacion"],
    icono: "M4 6h16M4 12h16M4 18h10",
  },
  {
    href: "/estudiantes",
    titulo: "Estudiantes",
    detalle: "Matrícula, fotos y carnets",
    roles: ["direccion", "coordinacion"],
    icono:
      "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1",
  },
  {
    href: "/permisos",
    titulo: "Permisos",
    detalle: "Salidas anticipadas",
    roles: ["direccion", "coordinacion", "docente", "subdirector"],
    icono:
      "M15 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2",
  },
  {
    href: "/servicio",
    titulo: "Servicio social",
    detalle: "Proyectos y horas acreditadas",
    roles: ["direccion", "coordinacion", "docente", "encargado"],
    icono: "M12 2 3 7v6c0 5 3.8 8.4 9 9 5.2-.6 9-4 9-9V7z",
  },
  {
    href: "/reportes",
    titulo: "Reportes",
    detalle: "Registro mensual e individual",
    roles: ["direccion", "coordinacion", "docente", "subdirector"],
    icono: "M4 19V5m0 14h16M8 16v-4m4 4V8m4 8v-6",
  },
  {
    href: "/personal",
    titulo: "Personal",
    detalle: "Cuentas del equipo y orientadores",
    roles: ["direccion"],
    icono:
      "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM22 21v-2a4 4 0 0 0-3-3.87",
  },
];

function Dato({
  etiqueta,
  valor,
  nota,
}: {
  etiqueta: string;
  valor: string;
  nota?: string;
}) {
  return (
    <div className="flex flex-col gap-1 px-5 py-4">
      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-base-content/45">
        {etiqueta}
      </span>
      <span className="font-serif text-3xl font-bold leading-none tabular-nums">
        {valor}
      </span>
      {nota && (
        <span className="text-[11px] leading-snug text-base-content/50">
          {nota}
        </span>
      )}
    </div>
  );
}

export default async function Home() {
  const usuario = await requerirSesion();
  if (usuario.rol === "estudiante") redirect("/hoy");

  const [resumen, institucion] = await Promise.all([
    leerResumen(),
    textoConfig("institucion.nombre_corto", "Centro educativo"),
  ]);

  const hoy = new Intl.DateTimeFormat("es-SV", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: ZONA,
  }).format(new Date());

  const accesos = ACCESOS.filter((a) => a.roles.includes(usuario.rol));
  const ok = Boolean(resumen);
  const primerNombre = usuario.nombre.split(" ")[0];

  return (
    <Shell usuario={usuario} activo="panel">
      <div className="flex max-w-4xl flex-col gap-7">
        <header className="flex flex-col gap-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-base-content/45">
            {hoy.charAt(0).toUpperCase() + hoy.slice(1)} · {institucion}
          </p>
          <h1 className="font-serif text-[34px] font-bold leading-tight tracking-tight">
            Hola, {primerNombre}
          </h1>
          <p className="text-sm text-base-content/60">
            {ROL[usuario.rol] ?? usuario.rol}
            {usuario.seccion_nombre ? ` · ${usuario.seccion_nombre}` : ""}
          </p>
        </header>

        <section className="overflow-hidden rounded-xl border border-base-300 bg-base-100">
          <div className="grid divide-y divide-base-300 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            <Dato
              etiqueta="Estudiantes"
              valor={resumen ? String(resumen.estudiantes) : "—"}
              nota="activos en el centro"
            />
            <Dato
              etiqueta="Secciones"
              valor={resumen ? String(resumen.secciones) : "—"}
              nota="del año en curso"
            />
            <Dato
              etiqueta="Marcas de hoy"
              valor={resumen ? String(resumen.marcas) : "—"}
              nota="entradas y salidas"
            />
            <Dato
              etiqueta="Sin salida"
              valor={resumen ? String(resumen.sinSalida) : "—"}
              nota={
                resumen?.sinSalida
                  ? "por revisar en el día"
                  : "nadie quedó pendiente"
              }
            />
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-base-content/45">
            Ir a
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            {accesos.map((acceso) => (
              <Link
                key={acceso.href}
                href={acceso.href}
                className="group flex items-center justify-between gap-4 rounded-xl border border-base-300 bg-base-100 px-4 py-3 transition-colors hover:border-primary/35 hover:bg-base-200/50"
              >
                <span className="flex items-center gap-3">
                  <span className="grid size-9 flex-none place-items-center rounded-lg bg-base-200 text-base-content/60 transition-colors group-hover:bg-primary/10 group-hover:text-primary">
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
                      <path d={acceso.icono} />
                    </svg>
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">
                      {acceso.titulo}
                    </span>
                    <span className="block truncate text-[11px] text-base-content/50">
                      {acceso.detalle}
                    </span>
                  </span>
                </span>

                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="flex-none text-base-content/25 transition-colors group-hover:text-primary"
                  aria-hidden="true"
                >
                  <path d="m9 6 6 6-6 6" />
                </svg>
              </Link>
            ))}
          </div>
        </section>

        <footer className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-base-300 pt-4 text-[11px] text-base-content/40">
          <span
            className={
              ok
                ? "flex items-center gap-1.5 text-success"
                : "flex items-center gap-1.5 text-error"
            }
          >
            <span
              className={
                ok
                  ? "size-1.5 rounded-full bg-success"
                  : "size-1.5 rounded-full bg-error"
              }
              aria-hidden="true"
            />
            {ok ? "Base conectada" : "Revisar la base"}
          </span>

          {resumen && (
            <>
              <span aria-hidden="true">·</span>
              <span>{String(resumen.motor).split(" ").slice(0, 2).join(" ")}</span>
              <span aria-hidden="true">·</span>
              <span>{resumen.migraciones} migraciones</span>
            </>
          )}

          <span aria-hidden="true">·</span>
          <span>v{process.env.APP_VERSION ?? "0.46.0"}</span>
        </footer>
      </div>
    </Shell>
  );
}

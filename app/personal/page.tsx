import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Shell from "../shell";
import { pool } from "@/lib/db";
import { requerirRol } from "@/lib/permisos";
import EditarCuenta from "./editar";
import NuevaCuenta from "./nueva";

export const dynamic = "force-dynamic";
export const metadata = { title: "Personal · EduAttendancePlus" };

const ROLES = [
  { valor: "direccion", etiqueta: "Dirección" },
  { valor: "coordinacion", etiqueta: "Coordinación" },
  { valor: "docente", etiqueta: "Docente" },
  { valor: "subdirector", etiqueta: "Subdirección" },
  { valor: "encargado", etiqueta: "Encargado de proyecto" },
];

const ERRORES: Record<string, string> = {
  nombre: "Escribí el nombre completo.",
  correo: "Ese correo no es válido.",
  rol: "Elegí un rol.",
  clave: "La contraseña necesita al menos 10 caracteres.",
  existe: "Ya hay una cuenta con ese correo.",
  propia: "No podés desactivar tu propia cuenta.",
  general: "No se pudo guardar. Probá otra vez.",
};

const AVISOS: Record<string, string> = {
  "1": "Cuenta creada. Entregá la contraseña a la persona.",
  editada: "Cuenta actualizada.",
  activar: "Cuenta activada: ya puede entrar.",
  desactivar: "Cuenta desactivada: no puede entrar ni con una sesión abierta.",
};

export default async function Personal({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const usuario = await requerirRol(["direccion"]);
  const { error, ok } = await searchParams;

  const { rows } = await pool.query<{
    id: string;
    nombre: string;
    email: string | null;
    rol: string;
    activo: boolean;
    secciones: string | null;
  }>(
    `select u.id, u.nombre, u.email, u.rol::text as rol, u.activo,
            (select string_agg(s.grado || '° ' || s.letra, ' · '
                               order by s.grado, s.letra)
               from seccion s
              where s.docente_id = u.id) as secciones
       from usuario u
      where u.rol <> 'estudiante'
      order by u.activo desc, u.rol, u.nombre`,
  );

  return (
    <Shell usuario={usuario} activo="personal">
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-extrabold tracking-tight">Personal</h1>
            <p className="text-sm text-muted-foreground">
              Cuentas del personal. El encargado de proyecto entra al servicio
              social de los proyectos que orienta.
            </p>
          </div>

          <NuevaCuenta />
        </header>

        {error && ERRORES[error] && (
          <p
            className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
            role="alert"
          >
            {ERRORES[error]}
          </p>
        )}
        {ok && AVISOS[ok] && (
          <p
            className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
            role="status"
          >
            {AVISOS[ok]}
          </p>
        )}

        <section className="rounded-xl border bg-card">
          <header className="border-b px-4 py-3">
            <h2 className="m-0 text-sm font-bold">Cuentas activas</h2>
          </header>

          {/* Teléfono: una tarjeta por cuenta. La tabla de cinco columnas no
              entra en 320 px y obligaba a arrastrarla de costado. */}
          <ul className="divide-y md:hidden">
            {rows.map((persona) => (
              <li key={persona.id} className="flex flex-col gap-2 px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="m-0 truncate text-sm font-semibold">
                      {persona.nombre}
                    </p>
                    <p className="m-0 break-all text-xs text-muted-foreground">
                      {persona.email ?? "—"}
                    </p>
                  </div>
                  <EditarCuenta
                    cuenta={{
                      id: persona.id,
                      nombre: persona.nombre,
                      email: persona.email,
                      rol: persona.rol,
                      activo: persona.activo,
                      secciones: persona.secciones,
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-secondary px-2 py-1 font-medium">
                    {ROLES.find((r) => r.valor === persona.rol)?.etiqueta ??
                      persona.rol}
                  </span>
                  <span
                    className={
                      persona.activo
                        ? "text-muted-foreground"
                        : "text-destructive"
                    }
                  >
                    {persona.activo ? "Activa" : "Desactivada"}
                  </span>
                </div>
              </li>
            ))}
            {rows.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-muted-foreground">
                Todavía no hay cuentas de personal.
              </li>
            )}
          </ul>

          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Nombre</TableHead>
                  <TableHead className="px-4">Correo</TableHead>
                  <TableHead className="px-4">Rol</TableHead>
                  <TableHead className="px-4">Estado</TableHead>
                  <TableHead className="px-4 text-right"> </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((persona) => (
                  <TableRow key={persona.id}>
                    <TableCell className="px-4 py-2 font-medium">
                      {persona.nombre}
                    </TableCell>
                    <TableCell className="px-4 py-2 text-muted-foreground">
                      {persona.email ?? "—"}
                    </TableCell>
                    <TableCell className="px-4 py-2">
                      {ROLES.find((r) => r.valor === persona.rol)?.etiqueta ??
                        persona.rol}
                    </TableCell>
                    <TableCell className="px-4 py-2">
                      {persona.activo ? (
                        <span className="text-muted-foreground">Activa</span>
                      ) : (
                        <span className="text-destructive">Desactivada</span>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-2 text-right">
                      <EditarCuenta
                        cuenta={{
                          id: persona.id,
                          nombre: persona.nombre,
                          email: persona.email,
                          rol: persona.rol,
                          activo: persona.activo,
                          secciones: persona.secciones,
                        }}
                      />
                    </TableCell>
                  </TableRow>
                ))}
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="px-4 py-6 text-center text-muted-foreground"
                    >
                      Todavía no hay cuentas de personal.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </section>


        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Para que un encargado vea un proyecto, dirección o coordinación lo
          elige como encargado al crearlo. El acceso lo abre{" "}
          <Link href="/servicio" className="underline underline-offset-4">
            Servicio social
          </Link>
          .
        </p>
      </div>
    </Shell>
  );
}

import CerrarSesion from "./cerrar-sesion";
import { textoConfig } from "@/lib/config";
import { seccionTexto } from "@/lib/seccion";
import type { UsuarioSesion } from "@/lib/sesion";

const ROL: Record<string, string> = {
  estudiante: "Estudiante",
  docente: "Docente",
  direccion: "Dirección",
  subdirector: "Subdirección",
  coordinacion: "Coordinación",
  encargado: "Encargado de proyecto",
};

export default async function Cabecera({
  usuario,
}: {
  usuario: UsuarioSesion;
}) {
  const seccion = seccionTexto(usuario);
  const logo = await textoConfig("institucion.logo", "");

  return (
    <header className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
      <span
        className="grid size-10 flex-none place-items-center overflow-hidden text-[10px] font-extrabold tracking-wide text-primary"
        aria-hidden="true"
      >
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/logo?v=${logo}`}
            alt=""
            className="size-10 object-contain"
          />
        ) : (
          "RC"
        )}
      </span>

      <div className="min-w-0 flex-1">
        <h1 className="text-lg font-extrabold tracking-tight">EduAttendancePlus</h1>
        <p className="truncate text-[11px] text-muted-foreground">
          Asistencia, servicio social e identificación para un centro educativo
        </p>
      </div>

      {/* En móvil el bloque del usuario ocupa su propia línea: compartirla con
          el nombre del producto hacía que el encabezado desbordara 27 px. */}
      <div className="min-w-0 text-right max-sm:w-full max-sm:text-left">
        <p className="m-0 text-sm font-semibold leading-tight break-words">
          {usuario.nombre}
        </p>
        <p className="text-[11px] text-muted-foreground">
          {ROL[usuario.rol] ?? usuario.rol}
          {seccion ? ` · ${seccion}` : ""}
        </p>
        <CerrarSesion />
      </div>
    </header>
  );
}

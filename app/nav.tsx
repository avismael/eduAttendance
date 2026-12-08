import Link from "next/link";
import { cn } from "@/lib/utils";
import { ADMINISTRA_MATRICULA, ADMINISTRA_SECCIONES } from "@/lib/permisos";

type Pagina =
  | "panel"
  | "secciones"
  | "estudiantes"
  | "hoy"
  | "aula"
  | "plantilla";

export default function Nav({
  rol,
  actual,
}: {
  rol: string;
  actual: Pagina;
}) {
  const puedeSecciones = ADMINISTRA_SECCIONES.includes(rol);
  const puedeMatricula = ADMINISTRA_MATRICULA.includes(rol);
  const esEstudiante = rol === "estudiante";
  const veAula = ["direccion", "coordinacion", "docente", "subdirector"].includes(
    rol,
  );

  const items: { clave: Pagina; href: string; etiqueta: string }[] = [
    { clave: "panel", href: "/", etiqueta: "Panel" },
    ...(esEstudiante ? [{ clave: "hoy" as Pagina, href: "/hoy", etiqueta: "Hoy" }] : []),
    ...(puedeSecciones
      ? [{ clave: "secciones" as Pagina, href: "/secciones", etiqueta: "Secciones" }]
      : []),
    ...(puedeMatricula
      ? [
          {
            clave: "estudiantes" as Pagina,
            href: "/estudiantes",
            etiqueta: "Estudiantes",
          },
        ]
      : []),
    ...(veAula
      ? [{ clave: "aula" as Pagina, href: "/aula", etiqueta: "QR del aula" }]
      : []),
  ];

  return (
    <nav
      className="flex flex-wrap items-center gap-1 border-b pb-2"
      aria-label="Secciones de la aplicación"
    >
      {items.map((item) => (
        <Link
          key={item.clave}
          href={item.href}
          className={cn(
            "rounded-md px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground",
            actual === item.clave && "bg-secondary text-foreground",
          )}
        >
          {item.etiqueta}
        </Link>
      ))}
    </nav>
  );
}

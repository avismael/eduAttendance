import type { ReactNode } from "react";
import ShellCliente from "./shell-cliente";
import { textoConfig } from "@/lib/config";
import { capitalizar, seccionTexto } from "@/lib/seccion";
import type { UsuarioSesion } from "@/lib/sesion";

export type ClaveMenu =
  | "panel"
  | "secciones"
  | "estudiantes"
  | "aula"
  | "plantilla"
  | "reportes"
  | "servicio"
  | "dia"
  | "permisos"
  | "configuracion"
  | "personal";

const MENU: {
  clave: ClaveMenu;
  href: string;
  etiqueta: string;
  roles: string[];
}[] = [
  {
    clave: "panel",
    href: "/",
    etiqueta: "Panel",
    roles: ["direccion", "coordinacion", "docente", "subdirector", "encargado"],
  },
  {
    clave: "secciones",
    href: "/secciones",
    etiqueta: "Secciones",
    roles: ["direccion", "coordinacion"],
  },
  {
    clave: "estudiantes",
    href: "/estudiantes",
    etiqueta: "Estudiantes",
    roles: ["direccion", "coordinacion"],
  },
  {
    clave: "aula",
    href: "/aula",
    etiqueta: "QR del aula",
    roles: ["direccion", "coordinacion", "docente", "subdirector"],
  },
  {
    clave: "plantilla",
    href: "/plantilla",
    etiqueta: "Plantilla",
    roles: ["direccion"],
  },
  {
    clave: "reportes",
    href: "/reportes",
    etiqueta: "Reportes",
    roles: ["direccion", "coordinacion"],
  },
  {
    clave: "servicio",
    href: "/servicio",
    etiqueta: "Servicio social",
    roles: ["direccion", "coordinacion", "docente", "encargado"],
  },
  {
    clave: "dia",
    href: "/dia",
    etiqueta: "Día",
    roles: ["direccion", "coordinacion", "subdirector"],
  },
  {
    clave: "permisos",
    href: "/permisos",
    etiqueta: "Permisos",
    roles: ["direccion", "coordinacion", "docente", "subdirector"],
  },
  {
    clave: "personal",
    href: "/personal",
    etiqueta: "Personal",
    roles: ["direccion"],
  },
  {
    clave: "configuracion",
    href: "/configuracion",
    etiqueta: "Configuración",
    roles: ["direccion"],
  },
];

const ROL: Record<string, string> = {
  direccion: "Dirección",
  coordinacion: "Coordinación",
  docente: "Docente",
  subdirector: "Subdirección",
  encargado: "Encargado de proyecto",
};

/** Armazón del panel: barra lateral y contenido a todo el ancho. */
export default async function Shell({
  usuario,
  activo,
  children,
}: {
  usuario: UsuarioSesion;
  activo: ClaveMenu;
  children: ReactNode;
}) {
  const [institucion, logo] = await Promise.all([
    textoConfig("institucion.nombre_corto", "Centro educativo"),
    textoConfig("institucion.logo", ""),
  ]);

  const items = MENU.filter((m) => m.roles.includes(usuario.rol)).map((m) => ({
    clave: m.clave,
    href: m.href,
    etiqueta: m.etiqueta,
  }));

  return (
    <ShellCliente
      items={items}
      activo={activo}
      nombre={usuario.nombre}
      rol={ROL[usuario.rol] ?? capitalizar(usuario.rol)}
      seccion={seccionTexto(usuario)}
      institucion={institucion}
      logo={logo}
      version={process.env.APP_VERSION ?? "0.50.0"}
    >
      {children}
    </ShellCliente>
  );
}

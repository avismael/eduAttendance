"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import CerrarSesion from "./cerrar-sesion";

type Item = { clave: string; href: string; etiqueta: string };

const ICONOS: Record<string, string> = {
  panel: "M3 3h7v7H3zM14 3h7v4h-7zM14 11h7v10h-7zM3 14h7v7H3z",
  secciones: "M4 6h16M4 12h16M4 18h10",
  estudiantes:
    "M16 21v-2a4 4 0 0 0-8 0v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  aula: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM16 14h2v2h-2zM20 18h-2v2h2z",
  plantilla: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z",
  reportes: "M4 19V5m0 14h16M8 16v-4m4 4V8m4 8v-6",
  servicio: "M12 2 3 7v6c0 5 3.8 8.4 9 9 5.2-.6 9-4 9-9V7z",
  dia: "M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
  permisos: "M15 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2",
  configuracion: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1l2-1.6-2-3.4-2.3 1a7 7 0 0 0-1.7-1L14.5 3h-4l-.4 2.5a7 7 0 0 0-1.7 1l-2.3-1-2 3.4L6 11a7 7 0 0 0 0 2l-2 1.6 2 3.4 2.3-1a7 7 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7 7 0 0 0 1.7-1l2.3 1 2-3.4-2-1.6c.1-.3.1-.6.1-1z",
};

const CLAVE_MENU = "menu-plegado";

export default function ShellCliente({
  items,
  activo,
  nombre,
  rol,
  seccion,
  institucion,
  logo,
  version,
  children,
}: {
  items: Item[];
  activo: string;
  nombre: string;
  rol: string;
  seccion: string | null;
  institucion: string;
  logo: string;
  version: string;
  children: ReactNode;
}) {
  const [plegado, setPlegado] = useState(false);
  const [menuMovil, setMenuMovil] = useState(false);

  // Se recuerda entre páginas y visitas.
  useEffect(() => {
    setPlegado(window.localStorage.getItem(CLAVE_MENU) === "1");
  }, []);

  function alternar() {
    setPlegado((previo) => {
      const nuevo = !previo;
      window.localStorage.setItem(CLAVE_MENU, nuevo ? "1" : "0");
      return nuevo;
    });
  }

  return (
    <div
      className={`shell ${plegado ? "plegado" : ""} ${
        menuMovil ? "movil-abierto" : ""
      }`}
    >
      <aside className="side">
        <button
          type="button"
          className="side-toggle"
          onClick={alternar}
          aria-label={plegado ? "Desplegar menú" : "Plegar menú"}
          aria-expanded={!plegado}
          title={plegado ? "Desplegar menú" : "Plegar menú"}
        >
          {plegado ? "»" : "«"}
        </button>

        <div className="side-marca">
          <span className="side-crest" aria-hidden="true">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/logo?v=${logo}`} alt="" />
            ) : (
              "RC"
            )}
          </span>
          <div>
            <b>EduAttendancePlus</b>
            <span>{institucion}</span>
          </div>
        </div>

        <nav className="side-nav" aria-label="Secciones del panel">
          {items.map((item) => (
            <Link
              key={item.clave}
              href={item.href}
              target={item.clave === "plantilla" ? "_blank" : undefined}
              rel={item.clave === "plantilla" ? "noopener" : undefined}
              aria-label={item.clave === "plantilla" ? "Plantilla (abre en otra pestaña)" : undefined}
              className={`side-item ${activo === item.clave ? "on" : ""}`}
              title={plegado ? item.etiqueta : undefined}
              onClick={() => setMenuMovil(false)}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={ICONOS[item.clave] ?? ICONOS.panel} />
              </svg>
              <span>{item.etiqueta}</span>
              {item.clave === "plantilla" && !plegado && (
                <ExternalLink aria-hidden="true" className="ml-auto max-w-3.5 opacity-65" />
              )}
            </Link>
          ))}
        </nav>

        <div className="side-pie">
          <div className="side-usuario">
            <b>{nombre}</b>
            <span>
              {rol}
              {seccion ? ` · ${seccion}` : ""}
            </span>
          </div>
          <CerrarSesion compacto={plegado} />
          <p className="side-version">v{version} · desarrollo</p>
        </div>
      </aside>

      {menuMovil && (
        <button
          type="button"
          className="velo"
          aria-label="Cerrar menú"
          onClick={() => setMenuMovil(false)}
        />
      )}

      <div className="shell-main">
        <div className="barra-movil">
          <button
            type="button"
            className="barra-btn"
            aria-label="Abrir menú"
            aria-expanded={menuMovil}
            onClick={() => setMenuMovil((previo) => !previo)}
          >
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>

          <span className="barra-crest" aria-hidden="true">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/logo?v=${logo}`} alt="" />
            ) : (
              "RC"
            )}
          </span>

          <b>EduAttendancePlus</b>
        </div>

        <div className="shell-content">{children}</div>
      </div>
    </div>
  );
}

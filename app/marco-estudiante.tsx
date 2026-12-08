import Link from "next/link";
import { BookOpen, HandHeart, IdCard, Sun, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { textoConfig } from "@/lib/config";
import { pool } from "@/lib/db";
import { seccionTexto } from "@/lib/seccion";
import type { UsuarioSesion } from "@/lib/sesion";
import "./estudiante.css";

type Pestana = "hoy" | "servicio" | "carnet" | "perfil";

const PESTANAS = [
  { clave: "hoy", href: "/hoy", etiqueta: "Hoy", Icono: Sun },
  { clave: "servicio", href: "/servicio/mi", etiqueta: "Servicio", Icono: HandHeart },
  { clave: "carnet", href: "/hoy", etiqueta: "Carnet", Icono: IdCard },
  { clave: "perfil", href: "/perfil", etiqueta: "Perfil", Icono: UserRound },
] as const;

export default async function MarcoEstudiante({
  usuario,
  actual,
  titulo,
  contexto,
  detalle,
  children,
}: {
  usuario: UsuarioSesion;
  actual: Pestana;
  titulo: string;
  contexto?: string;
  detalle?: string;
  children: ReactNode;
}) {
  const [logo, foto] = await Promise.all([
    textoConfig("institucion.logo", ""),
    usuario.estudiante_id
      ? pool
          .query<{ foto_key: string | null; actualizada: Date | null }>(
            `select foto_key, foto_actualizada_en as actualizada
               from estudiante
              where id = $1`,
            [usuario.estudiante_id],
          )
          .then(({ rows }) =>
            rows[0]?.foto_key
              ? `/api/fotos/${usuario.estudiante_id}?v=${rows[0].actualizada?.getTime() ?? 0}`
              : null,
          )
      : Promise.resolve(null),
  ]);

  const iniciales = usuario.nombre
    .split(" ")
    .slice(0, 2)
    .map((parte) => parte.charAt(0))
    .join("");
  const carnet = usuario.estudiante_id
    ? `/carnet/${usuario.estudiante_id}`
    : "/hoy";
  const subtitulo = [seccionTexto(usuario), detalle].filter(Boolean).join(" · ");

  return (
    <div className="est-app">
      <div className="est-marco">
        <header className="est-barra no-imprimir">
          <span className="est-marca">
            <span className="est-emblema" aria-hidden="true">
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/logo?v=${encodeURIComponent(logo)}`} alt="" />
              ) : (
                <BookOpen size={21} strokeWidth={1.75} />
              )}
            </span>
            EduAttendancePlus
          </span>

          <nav className="est-nav" aria-label="Navegación del estudiante">
            {PESTANAS.map(({ clave, href, etiqueta, Icono }) => (
              <Link
                key={clave}
                href={clave === "carnet" ? carnet : href}
                aria-current={actual === clave ? "page" : undefined}
              >
                <Icono size={19} strokeWidth={1.8} aria-hidden="true" />
                {etiqueta}
              </Link>
            ))}
          </nav>
        </header>

        <main className="est-contenido">
          <header className="est-header no-imprimir">
            <div className="est-identidad">
              <span className="est-avatar" aria-hidden="true">
                {foto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={foto} alt="" />
                ) : (
                  iniciales
                )}
              </span>
              <div>
                {contexto && <p>{contexto}</p>}
                <h1>{titulo}</h1>
                {subtitulo && <p className="est-subtitulo">{subtitulo}</p>}
              </div>
            </div>
          </header>
          {children}
        </main>
      </div>
    </div>
  );
}

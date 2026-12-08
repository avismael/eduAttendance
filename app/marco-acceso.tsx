import { BookOpen } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./acceso.module.css";

export default function MarcoAcceso({
  logo,
  institucion,
  codigo,
  titulo,
  descripcion,
  children,
}: {
  logo: string;
  institucion: string;
  codigo: string;
  titulo: string;
  descripcion: string;
  children: ReactNode;
}) {
  return (
    <main className={styles.page}>
      <div className={styles.scene} aria-hidden="true" />

      <header className={styles.masthead}>
        {/* @next/next/no-img-element: recurso estático de marca, sin optimizar */}
        <img
          className={styles.marca}
          src="/marca/monograma-320.png"
          alt=""
          width={320}
          height={264}
        />
        <h1>EduAttendancePlus</h1>
        <p>
          {institucion}
          {codigo && ` · ${codigo}`}
        </p>
      </header>

      <section className={styles.panel} aria-labelledby="acceso-titulo">
        <header className={styles.panelHeader}>
          <div className={styles.badge} aria-hidden="true">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/logo?v=${encodeURIComponent(logo)}`} alt="" />
            ) : (
              <BookOpen size={25} strokeWidth={1.75} />
            )}
          </div>
          <h2 id="acceso-titulo">{titulo}</h2>
          <p>{descripcion}</p>
        </header>

        {children}
      </section>
    </main>
  );
}

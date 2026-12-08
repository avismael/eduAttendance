import { LockKeyhole, SearchX, ShieldCheck, ShieldX } from "lucide-react";
import { nieEnmascarado } from "@/lib/carnet";
import { textoConfig } from "@/lib/config";
import { pool } from "@/lib/db";
import { etiquetaSeccion } from "@/lib/seccion";
import styles from "./verificacion.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Verificación de carnet" };

type Fila = {
  codigo: string;
  revocado_en: Date | null;
  motivo_revocacion: string | null;
  nie: string;
  nombres: string;
  apellidos: string;
  grado: number | null;
  letra: string | null;
  seccion_nombre: string | null;
};

const ESTADOS = {
  vigente: {
    Icono: ShieldCheck,
    titulo: "Carnet vigente",
    mensaje: "Este carnet es válido como identificación escolar.",
  },
  revocado: {
    Icono: ShieldX,
    titulo: "Carnet revocado",
    mensaje: "Este carnet fue anulado. No lo aceptes como identificación.",
  },
  noEncontrado: {
    Icono: SearchX,
    titulo: "Carnet no encontrado",
    mensaje: "Revisa el código o vuelve a escanear el QR del carnet.",
  },
};

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div>
      <dt>{etiqueta}</dt>
      <dd>{valor}</dd>
    </div>
  );
}

export default async function Verificar({
  params,
}: {
  params: Promise<{ codigo: string }>;
}) {
  const { codigo } = await params;
  const buscado = codigo.toUpperCase();

  const [{ rows }, institucion, siglas, logo] = await Promise.all([
    pool.query<Fila>(
      `select c.codigo,
              c.revocado_en,
              c.motivo_revocacion,
              e.nie,
              e.nombres,
              e.apellidos,
              s.grado,
              s.letra,
              s.nombre as seccion_nombre
         from carnet c
         join estudiante e on e.id = c.estudiante_id
         left join matricula m
           on m.estudiante_id = e.id and m.estado = 'activa'
         left join seccion s on s.id = m.seccion_id
        where c.codigo = $1`,
      [buscado],
    ),
    textoConfig("institucion.nombre", "Centro educativo"),
    textoConfig("institucion.siglas", "CE"),
    textoConfig("institucion.logo", ""),
  ]);

  const carnet = rows[0];
  const estado = !carnet
    ? "noEncontrado"
    : carnet.revocado_en
      ? "revocado"
      : "vigente";
  const { Icono, titulo, mensaje } = ESTADOS[estado];

  return (
    <main className={styles.page}>
      <article className={styles.panel} aria-labelledby="verificacion-titulo">
        <header className={styles.hero}>
          <div className={styles.brand}>
            <span className={styles.monogram} aria-hidden="true">
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/logo?v=${encodeURIComponent(logo)}`} alt="" />
              ) : (
                <span>{siglas}</span>
              )}
            </span>
            <p>{institucion}</p>
          </div>
          <h1 id="verificacion-titulo">Verificación de carnet</h1>
        </header>

        <div className={styles.content}>
          <section className={styles.status} data-estado={estado} aria-labelledby="estado-carnet">
            <span className={styles.statusIcon}>
              <Icono size={24} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div>
              <h2 id="estado-carnet">{titulo}</h2>
              <p>{mensaje}</p>
            </div>
          </section>

          <dl className={styles.details}>
            {carnet && !carnet.revocado_en && (
              <>
                <Dato
                  etiqueta="Estudiante"
                  valor={`${carnet.apellidos}, ${carnet.nombres}`}
                />
                <Dato
                  etiqueta="Sección"
                  valor={
                    carnet.grado && carnet.letra
                      ? etiquetaSeccion({
                          grado: carnet.grado,
                          letra: carnet.letra,
                          nombre: carnet.seccion_nombre,
                        })
                      : "Sin sección"
                  }
                />
                <Dato etiqueta="NIE parcial" valor={nieEnmascarado(carnet.nie)} />
              </>
            )}
            <Dato etiqueta="Código" valor={carnet?.codigo ?? buscado} />
            {carnet?.revocado_en && carnet.motivo_revocacion && (
              <Dato etiqueta="Motivo" valor={carnet.motivo_revocacion} />
            )}
          </dl>

          <p className={styles.notice}>
            <LockKeyhole size={15} aria-hidden="true" />
            Por privacidad, la verificación no muestra la foto ni el NIE completo.
          </p>
        </div>
      </article>
    </main>
  );
}

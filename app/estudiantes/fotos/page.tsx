import Link from "next/link";
import Cabecera from "../../cabecera";
import Nav from "../../nav";
import LoteFotos from "./lote";
import { pool } from "@/lib/db";
import { TOMA_FOTOS, requerirRol } from "@/lib/permisos";

export const dynamic = "force-dynamic";
export const metadata = { title: "Fotos por lote · EduAttendancePlus" };

type Estudiante = {
  id: string;
  nie: string;
  nombre: string;
  foto: boolean;
};

export default async function FotosPorLote() {
  const usuario = await requerirRol(TOMA_FOTOS);

  const { rows } = await pool.query<Estudiante>(
    `select id,
            nie,
            (nombres || ' ' || apellidos) as nombre,
            (foto_key is not null) as foto
       from estudiante
      order by apellidos, nombres`,
  );

  const conFoto = rows.filter((r) => r.foto).length;

  return (
    <main className="frame frame-ancho">
      <Cabecera usuario={usuario} />
      <Nav rol={usuario.rol} actual="estudiantes" />

      <p className="volver">
        <Link href="/estudiantes">← Estudiantes</Link>
      </p>

      <section className="titulo-fila">
        <div>
          <h2>Fotos por lote</h2>
          <p>
            {rows.length} estudiantes · {conFoto} con foto ·{" "}
            {rows.length - conFoto} pendientes
          </p>
        </div>
      </section>

      <LoteFotos estudiantes={rows} />
    </main>
  );
}

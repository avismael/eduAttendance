"use server";

import { revalidatePath } from "next/cache";
import { limitesHorario } from "@/lib/config";
import { pool } from "@/lib/db";
import { aHora, aHora12, aMinutos } from "@/lib/horario";
import { usuarioActual } from "@/lib/sesion";

const ZONA = "America/El_Salvador";

export type ResultadoMarca = {
  ok?: boolean;
  hora?: string;
  tarde?: boolean;
  error?: string;
};

/**
 * Marca entrada o salida de un bloque del día.
 * Valida ventana, día, bloque y la geocerca del centro antes de guardar.
 */
export async function marcar(formData: FormData): Promise<ResultadoMarca> {
  const usuario = await usuarioActual();
  if (!usuario) return { error: "Tu sesión venció. Volvé a entrar." };
  if (usuario.rol !== "estudiante" || !usuario.estudiante_id) {
    return { error: "Solo los estudiantes marcan desde acá." };
  }

  const bloque = Number(formData.get("bloque"));
  const tipo = String(formData.get("tipo"));
  const conPunto = formData.has("lat") && formData.has("lng");
  const lat = conPunto ? Number(formData.get("lat")) : NaN;
  const lng = conPunto ? Number(formData.get("lng")) : NaN;
  const precision = Number(formData.get("precision"));

  if (bloque !== 1 && bloque !== 2) return { error: "Bloque inválido" };
  if (tipo !== "entrada" && tipo !== "salida") return { error: "Marca inválida" };

  // La geocerca es la prueba de estar en el centro: sin ubicación no se marca.
  if (
    !conPunto ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  ) {
    return {
      error: "Activá el GPS y permití el acceso a la ubicación para marcar.",
    };
  }

  const { rows: reloj } = await pool.query<{ hora: string; fecha: string }>(
    `select to_char(now() at time zone $1, 'HH24:MI') as hora,
            (now() at time zone $1)::date::text as fecha`,
    [ZONA],
  );
  const hora = reloj[0].hora;

  const { rows: clases } = await pool.query<{
    entrada: string;
    salida: string;
    tolerancia: number;
  }>(
    `select to_char(h.entrada, 'HH24:MI') as entrada,
            to_char(h.salida, 'HH24:MI') as salida,
            h.tolerancia_min as tolerancia
       from horario_seccion h
       join matricula m on m.seccion_id = h.seccion_id and m.estado = 'activa'
      where m.estudiante_id = $1
        and h.dia_semana = extract(isodow from (now() at time zone $2)::date)
        and h.bloque = $3`,
    [usuario.estudiante_id, ZONA, bloque],
  );

  const clase = clases[0];
  if (!clase) return { error: "Hoy no tenés clase en ese bloque." };

  const { apertura, cierre } = await limitesHorario();
  const abreEntrada = aHora(aMinutos(clase.entrada) - apertura);
  const cierraSalida = aHora(aMinutos(clase.salida) + cierre);

  if (tipo === "entrada") {
    if (hora < abreEntrada) {
      return { error: `La entrada abre a las ${aHora12(abreEntrada)}.` };
    }
    if (hora > clase.salida) {
      return { error: "La entrada de este bloque ya cerró." };
    }
  } else {
    if (hora < clase.entrada) {
      return { error: "Todavía no empezó la clase." };
    }
    if (hora > cierraSalida) {
      return { error: "La salida de este bloque ya cerró." };
    }
  }

  const { rows: lugares } = await pool.query<{ id: string; radio_m: number | null }>(
    `select id, radio_m from lugar where tipo = 'campus' and activo limit 1`,
  );

  const lugar = lugares[0];
  if (!lugar) {
    return { error: "No hay un perímetro definido. Avisá a dirección." };
  }

  const { rows: geo } = await pool.query<{ dentro: boolean; metros: number }>(
    `select ST_DWithin(
              ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
              geometria::geography,
              coalesce($3, 0)
            ) as dentro,
            round(ST_Distance(
              ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
              geometria::geography
            )) as metros
       from lugar
      where id = $4`,
    [lng, lat, lugar.radio_m, lugar.id],
  );

  if (!geo[0].dentro) {
    return {
      error: `Estás a ${geo[0].metros} m del centro. Acercate para marcar.`,
    };
  }

  const sospechosa = Number.isFinite(precision) && precision > 150;

  try {
    await pool.query(
      `insert into marca
         (estudiante_id, tipo, ocurrida_en, metodo, lugar_id, punto,
          precision_m, bloque, fecha, sospechosa)
       values ($1, $2::tipo_marca, now(), 'geo', $3,
               ST_SetSRID(
                 ST_MakePoint($4::double precision, $5::double precision),
                 4326
               ),
               $6, $7, $8, $9)`,
      [
        usuario.estudiante_id,
        tipo,
        lugar.id,
        lng,
        lat,
        Number.isFinite(precision) ? precision : null,
        bloque,
        reloj[0].fecha,
        sospechosa,
      ],
    );
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return { error: "Esa marca ya está registrada." };
    }
    return { error: "No se pudo guardar la marca." };
  }

  revalidatePath("/hoy");

  const tarde =
    tipo === "entrada" && hora > aHora(aMinutos(clase.entrada) + clase.tolerancia);

  return { ok: true, hora: aHora12(hora), tarde };
}

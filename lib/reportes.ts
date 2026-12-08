import { pool } from "./db";
import { aHora, aMinutos } from "./horario";

export const ZONA = "America/El_Salvador";

export type Horario = {
  dia: number;
  bloque: number;
  entrada: string;
  tolerancia: number;
};

export type MarcaDia = {
  estudiante: string;
  fecha: string;
  tipo: "entrada" | "salida";
  bloque: number;
  hora: string;
};

export type Fila = {
  id: string;
  nie: string;
  apellidos: string;
  nombres: string;
  presente: number;
  tarde: number;
  ausente: number;
  justificado: number;
  porcentaje: number;
};

export type Mes = {
  mes: number;
  nombre: string;
  dias: number;
  presente: number;
  tarde: number;
  ausente: number;
  justificado: number;
  porcentaje: number;
};

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

const dos = (n: number) => String(n).padStart(2, "0");

function diasDelMes(anio: number, mes: number) {
  const total = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  const dias: { fecha: string; isodow: number }[] = [];

  for (let dia = 1; dia <= total; dia += 1) {
    const isodow = ((new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay() + 6) % 7) + 1;
    dias.push({ fecha: `${anio}-${dos(mes)}-${dos(dia)}`, isodow });
  }

  return dias;
}

/** Estado de un día para un estudiante, según sus marcas. */
function estadoDia(
  marcas: MarcaDia[],
  horarios: Horario[],
): "presente" | "tarde" | "ausente" {
  const entradas = marcas.filter((m) => m.tipo === "entrada");
  if (entradas.length === 0) return "ausente";

  const tarde = entradas.some((marca) => {
    const horario = horarios.find((h) => h.bloque === marca.bloque);
    if (!horario) return false;
    return marca.hora > aHora(aMinutos(horario.entrada) + horario.tolerancia);
  });

  return tarde ? "tarde" : "presente";
}

type Rango = { desde: string; hasta: string };

/** Justificaciones activas de los estudiantes, dentro de una ventana. */
async function justificacionesDe(
  estudiantes: string[],
  desde: string,
  hasta: string,
): Promise<Map<string, Rango[]>> {
  const mapa = new Map<string, Rango[]>();
  if (estudiantes.length === 0) return mapa;

  const { rows } = await pool.query<{
    estudiante: string;
    desde: string;
    hasta: string;
  }>(
    `select estudiante_id as estudiante,
            desde::text as desde,
            hasta::text as hasta
       from justificacion
      where estudiante_id = any($1::uuid[])
        and anulada_en is null
        and desde <= $3::date
        and hasta >= $2::date`,
    [estudiantes, desde, hasta],
  );

  for (const fila of rows) {
    const lista = mapa.get(fila.estudiante) ?? [];
    lista.push({ desde: fila.desde, hasta: fila.hasta });
    mapa.set(fila.estudiante, lista);
  }

  return mapa;
}

function justificadoEn(lista: Rango[] | undefined, fecha: string) {
  return Boolean(
    lista?.some((rango) => rango.desde <= fecha && fecha <= rango.hasta),
  );
}

function agrupar(marcas: MarcaDia[]) {
  const mapa = new Map<string, MarcaDia[]>();
  for (const marca of marcas) {
    const clave = `${marca.estudiante}|${marca.fecha}`;
    const lista = mapa.get(clave) ?? [];
    lista.push(marca);
    mapa.set(clave, lista);
  }
  return mapa;
}

async function horariosDe(seccionId: string): Promise<Horario[]> {
  const { rows } = await pool.query<Horario>(
    `select dia_semana as dia,
            bloque,
            to_char(entrada, 'HH24:MI') as entrada,
            tolerancia_min as tolerancia
       from horario_seccion
      where seccion_id = $1
      order by dia_semana, bloque`,
    [seccionId],
  );
  return rows;
}

async function marcasEntre(
  estudiantes: string[],
  desde: string,
  hasta: string,
): Promise<MarcaDia[]> {
  if (estudiantes.length === 0) return [];

  const { rows } = await pool.query<MarcaDia>(
    `select estudiante_id as estudiante,
            fecha::text as fecha,
            tipo::text as tipo,
            bloque,
            to_char(ocurrida_en at time zone $4, 'HH24:MI') as hora
       from marca
      where estudiante_id = any($1::uuid[])
        and fecha between $2 and $3
        and anulada_en is null`,
    [estudiantes, desde, hasta, ZONA],
  );

  return rows;
}

/** Registro mensual de una sección. */
export async function registroSeccion(
  seccionId: string,
  anio: number,
  mes: number,
) {
  const [{ rows: alumnos }, horarios, { rows: reloj }] = await Promise.all([
    pool.query<{ id: string; nie: string; apellidos: string; nombres: string }>(
      `select e.id, e.nie, e.apellidos, e.nombres
         from matricula m
         join estudiante e on e.id = m.estudiante_id
        where m.seccion_id = $1 and m.estado = 'activa'
        order by e.apellidos, e.nombres`,
      [seccionId],
    ),
    horariosDe(seccionId),
    pool.query<{ hoy: string }>(
      `select (now() at time zone $1)::date::text as hoy`,
      [ZONA],
    ),
  ]);

  const hoy = reloj[0].hoy;
  const porDia = new Map<number, Horario[]>();
  for (const horario of horarios) {
    const lista = porDia.get(horario.dia) ?? [];
    lista.push(horario);
    porDia.set(horario.dia, lista);
  }

  const habiles = diasDelMes(anio, mes).filter(
    (dia) => porDia.has(dia.isodow) && dia.fecha <= hoy,
  );

  const desdeMes = habiles[0]?.fecha ?? `${anio}-${dos(mes)}-01`;
  const hastaMes =
    habiles[habiles.length - 1]?.fecha ?? `${anio}-${dos(mes)}-${dos(28)}`;

  const [marcas, justificaciones] = await Promise.all([
    marcasEntre(alumnos.map((a) => a.id), desdeMes, hastaMes),
    justificacionesDe(alumnos.map((a) => a.id), desdeMes, hastaMes),
  ]);
  const porEstudiante = agrupar(marcas);

  const filas: Fila[] = alumnos.map((alumno) => {
    let presente = 0;
    let tarde = 0;
    let ausente = 0;
    let justificado = 0;

    for (const dia of habiles) {
      const delDia = porEstudiante.get(`${alumno.id}|${dia.fecha}`) ?? [];
      const estado = estadoDia(delDia, porDia.get(dia.isodow) ?? []);

      if (estado === "presente") presente += 1;
      else if (estado === "tarde") tarde += 1;
      else if (justificadoEn(justificaciones.get(alumno.id), dia.fecha)) {
        justificado += 1;
      } else ausente += 1;
    }

    const contables = habiles.length - justificado;

    return {
      ...alumno,
      presente,
      tarde,
      ausente,
      justificado,
      porcentaje: contables
        ? Math.round(((presente + tarde) / contables) * 100)
        : 0,
    };
  });

  const efectivos = filas.reduce((total, f) => total + f.presente + f.tarde, 0);
  const posibles = habiles.length * filas.length;

  return {
    diasHabiles: habiles.length,
    estudiantes: filas.length,
    asistencia: posibles ? Math.round((efectivos / posibles) * 100) : 0,
    filas,
    meses: MESES,
  };
}

/** Asistencia individual del año, mes por mes. */
export async function registroIndividual(estudianteId: string) {
  const { rows: alumnos } = await pool.query<{
    id: string;
    nie: string;
    apellidos: string;
    nombres: string;
    seccion_id: string;
    grado: number;
    letra: string;
    seccion_nombre: string | null;
    anio: number;
  }>(
    `select e.id, e.nie, e.apellidos, e.nombres,
            m.seccion_id, s.grado, s.letra, s.nombre as seccion_nombre,
            s.anio_escolar as anio
       from estudiante e
       join matricula m on m.estudiante_id = e.id and m.estado = 'activa'
       join seccion s on s.id = m.seccion_id
      where e.id = $1`,
    [estudianteId],
  );

  const alumno = alumnos[0];
  if (!alumno) return null;

  const [horarios, { rows: reloj }] = await Promise.all([
    horariosDe(alumno.seccion_id),
    pool.query<{ hoy: string }>(
      `select (now() at time zone $1)::date::text as hoy`,
      [ZONA],
    ),
  ]);

  const hoy = reloj[0].hoy;
  const porDia = new Map<number, Horario[]>();
  for (const horario of horarios) {
    const lista = porDia.get(horario.dia) ?? [];
    lista.push(horario);
    porDia.set(horario.dia, lista);
  }

  const [marcas, justificaciones] = await Promise.all([
    marcasEntre([alumno.id], `${alumno.anio}-01-01`, `${alumno.anio}-12-31`),
    justificacionesDe(
      [alumno.id],
      `${alumno.anio}-01-01`,
      `${alumno.anio}-12-31`,
    ),
  ]);

  const meses: Mes[] = [];

  for (let mes = 1; mes <= 12; mes += 1) {
    const habiles = diasDelMes(alumno.anio, mes).filter(
      (dia) => porDia.has(dia.isodow) && dia.fecha <= hoy,
    );
    if (habiles.length === 0) continue;

    const delMes = marcas.filter((m) => m.fecha.startsWith(`${alumno.anio}-${dos(mes)}`));
    if (delMes.length === 0) continue;

    let presente = 0;
    let tarde = 0;
    let ausente = 0;
    let justificado = 0;

    for (const dia of habiles) {
      const delDia = delMes.filter((m) => m.fecha === dia.fecha);
      const estado = estadoDia(delDia, porDia.get(dia.isodow) ?? []);

      if (estado === "presente") presente += 1;
      else if (estado === "tarde") tarde += 1;
      else if (justificadoEn(justificaciones.get(alumno.id), dia.fecha)) {
        justificado += 1;
      } else ausente += 1;
    }

    const contables = habiles.length - justificado;

    meses.push({
      mes,
      nombre: MESES[mes - 1],
      dias: habiles.length,
      presente,
      tarde,
      ausente,
      justificado,
      porcentaje: contables
        ? Math.round(((presente + tarde) / contables) * 100)
        : 0,
    });
  }

  const totales = meses.reduce(
    (acc, m) => ({
      dias: acc.dias + m.dias,
      presente: acc.presente + m.presente,
      tarde: acc.tarde + m.tarde,
      ausente: acc.ausente + m.ausente,
      justificado: acc.justificado + m.justificado,
    }),
    { dias: 0, presente: 0, tarde: 0, ausente: 0, justificado: 0 },
  );

  return {
    alumno,
    meses,
    totales: {
      ...totales,
      porcentaje:
        totales.dias - totales.justificado
          ? Math.round(
              ((totales.presente + totales.tarde) /
                (totales.dias - totales.justificado)) *
                100,
            )
          : 0,
    },
  };
}

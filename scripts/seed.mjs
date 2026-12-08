/**
 * Datos de desarrollo. Idempotente: correrlo dos veces no duplica nada.
 *
 *   docker compose --profile dev run --rm seed
 *
 * Las credenciales que imprime son de prueba y no deben existir en
 * producción.
 */
import { createHash, randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { Pool } from "pg";

const scryptAsync = promisify(scrypt);

// Mismo formato que lib/auth.ts: v1$sal$hash
async function hashear(secreto) {
  const sal = randomBytes(16);
  const clave = await scryptAsync(secreto.normalize("NFKC"), sal, 64, {
    N: 16384,
    r: 8,
    p: 1,
  });
  return `v1$${sal.toString("hex")}$${clave.toString("hex")}`;
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL");
  process.exit(1);
}

const ANIO = 2026;
const DOMINIO = "clases.edu.sv";

const CONFIG = {
  "institucion.nombre": "C.E. República de Chile",
  "institucion.nombre_corto": "República de Chile",
  "institucion.siglas": "RC",
  "correo.dominio": DOMINIO,
  "horario.apertura_min": 15,
  "horario.cierre_min": 30,
  "servicio.horas_requeridas": 100,
};

const ALUMNOS = [
  { nie: "12583047", nombres: "Karla", apellidos: "Méndez", pin: "246810" },
  { nie: "11802344", nombres: "Diego", apellidos: "Argueta", pin: "135791" },
  // sin PIN: se activa con el código, como un estudiante recién matriculado
  { nie: "20000009", nombres: "Luis", apellidos: "Ramírez", codigo: "DEMO-1234" },
];

const PERSONAL = [
  {
    rol: "direccion",
    nombre: "Ana Vega",
    email: `ana.vega@${DOMINIO}`,
    clave: "Directora2026",
  },
  {
    rol: "docente",
    nombre: "Luis Portillo",
    email: `luis.portillo@${DOMINIO}`,
    clave: "Docente2026",
  },
  {
    rol: "coordinacion",
    nombre: "Marta Cañas",
    email: `marta.canas@${DOMINIO}`,
    clave: "Coordina2026",
  },
  {
    rol: "subdirector",
    nombre: "Elena Rivas",
    email: `elena.rivas@${DOMINIO}`,
    clave: "Subdirectora2026",
  },
  {
    // Orientador de proyecto: solo ve los proyectos que tiene asignados.
    rol: "encargado",
    nombre: "Rosa Herrera",
    email: `rosa.herrera@${DOMINIO}`,
    clave: "Encargada2026",
  },
];

// Primer día con datos: antes el centro no usaba el sistema, así que los días
// hábiles previos contarían todos como ausencia.
const INICIO_MARCAS = `${ANIO}-05-04`;

// Dos proyectos de servicio social: alcanzan para probar inscripción,
// sesiones y cierre sin llenar la lista del panel.
const PROYECTOS = [
  {
    nombre: "Alfabetización comunitaria",
    descripcion: "Apoyo en lectura y escritura para niños de la comunidad.",
    lugar: "Biblioteca comunitaria",
    punto: [-89.2201, 13.6915],
    radio: 60,
    cupo: 15,
    horas: 150,
    encargado: "encargado",
    bloques: [{ dia: 6, desde: "08:00", hasta: "11:00" }],
    cerrado: true,
    participantes: [
      { nie: "12583047", acreditadas: 150, estado: "completada" },
      { nie: "11802344", acreditadas: 150, estado: "completada" },
    ],
  },
  {
    nombre: "Huerto escolar",
    descripcion: "Almácigos, riego y compostaje en el patio trasero.",
    lugar: "Huerto escolar",
    punto: [-89.2176, 13.6933],
    radio: 45,
    cupo: 20,
    horas: 150,
    encargado: "encargado",
    bloques: [
      { dia: 2, desde: "13:00", hasta: "15:00" },
      { dia: 4, desde: "13:00", hasta: "15:00" },
    ],
    cerrado: false,
    participantes: [
      { nie: "12583047", acreditadas: 50, estado: "activa" },
      { nie: "11802344", acreditadas: 20, estado: "activa" },
    ],
  },
];

const pool = new Pool({ connectionString: url, max: 1 });
const cliente = await pool.connect();

try {
  await cliente.query("begin");

  for (const [clave, valor] of Object.entries(CONFIG)) {
    await cliente.query(
      `insert into configuracion (clave, valor) values ($1, $2)
       on conflict (clave) do update
         set valor = excluded.valor, actualizado_en = now()`,
      [clave, JSON.stringify(valor)],
    );
  }

  // Un solo campus. Las coordenadas son un punto de partida:
  // el centro las reemplaza por las suyas.
  const { rows: lugar } = await cliente.query(
    `select id from lugar where tipo = 'campus' limit 1`,
  );

  if (lugar.length === 0) {
    await cliente.query(
      `insert into lugar (nombre, tipo, geometria, radio_m, secreto_qr)
       values ('Campus', 'campus',
               ST_SetSRID(ST_MakePoint(-89.2182, 13.6929), 4326), 140, $1)`,
      [randomBytes(32).toString("hex")],
    );
  }

  const SECCIONES = [
    { grado: 1, letra: "A", jornada: "completa", nombre: "Contaduría" },
    { grado: 1, letra: "B", jornada: "vespertino", nombre: "Electrónica" },
  ];

  const HORAS = {
    matutino: [{ bloque: 1, entrada: "07:00", salida: "12:00" }],
    vespertino: [{ bloque: 2, entrada: "13:00", salida: "16:15" }],
    completa: [
      { bloque: 1, entrada: "07:00", salida: "12:00" },
      { bloque: 2, entrada: "13:00", salida: "16:15" },
    ],
  };

  const ids = {};

  for (const seccion of SECCIONES) {
    const { rows } = await cliente.query(
      `insert into seccion (anio_escolar, grado, letra, jornada, nombre)
       values ($1, $2, $3, $4, $5)
       on conflict (anio_escolar, grado, letra) do update
         set activa = true,
             jornada = excluded.jornada,
             nombre = excluded.nombre
       returning id`,
      [ANIO, seccion.grado, seccion.letra, seccion.jornada, seccion.nombre],
    );
    const id = rows[0].id;
    ids[`${seccion.grado}${seccion.letra}`] = id;

    // se reemplazan los bloques para que el seed sea reproducible
    await cliente.query(`delete from horario_seccion where seccion_id = $1`, [id]);

    for (let dia = 1; dia <= 5; dia += 1) {
      for (const b of HORAS[seccion.jornada]) {
        await cliente.query(
          `insert into horario_seccion
             (seccion_id, dia_semana, bloque, entrada, salida)
           values ($1, $2, $3, $4, $5)
           on conflict (seccion_id, dia_semana, bloque) do update
             set entrada = excluded.entrada, salida = excluded.salida`,
          [id, dia, b.bloque, b.entrada, b.salida],
        );
      }
    }
  }

  const seccionId = ids["1A"];

  const estudiantesId = new Map();

  for (const alumno of ALUMNOS) {
    const { rows } = await cliente.query(
      `insert into estudiante (nie, email, nombres, apellidos)
       values ($1, $2, $3, $4)
       on conflict (nie) do update
         set nombres = excluded.nombres, apellidos = excluded.apellidos
       returning id`,
      [
        alumno.nie,
        `${alumno.nie}@${DOMINIO}`,
        alumno.nombres,
        alumno.apellidos,
      ],
    );
    const estudianteId = rows[0].id;
    estudiantesId.set(alumno.nie, estudianteId);

    const existente = await cliente.query(
      `select id from usuario where estudiante_id = $1`,
      [estudianteId],
    );

    const usuarioId = existente.rowCount
      ? existente.rows[0].id
      : (
          await cliente.query(
            `insert into usuario (rol, nombre, estudiante_id)
             values ('estudiante', $1, $2) returning id`,
            [`${alumno.nombres} ${alumno.apellidos}`, estudianteId],
          )
        ).rows[0].id;

    if (alumno.codigo) {
      // todavía no tiene PIN: se activa con el código
      await cliente.query(
        `delete from codigo_activacion where usuario_id = $1 and usado_en is null`,
        [usuarioId],
      );
      await cliente.query(
        `insert into codigo_activacion (usuario_id, hash, expira_en)
         values ($1, $2, now() + interval '30 days')`,
        [usuarioId, createHash("sha256").update(alumno.codigo).digest("hex")],
      );
    } else {
      await cliente.query(
        `insert into credencial (usuario_id, tipo, hash)
         values ($1, 'pin', $2)
         on conflict (usuario_id, tipo) do update
           set hash = excluded.hash, intentos_fallidos = 0, bloqueado_hasta = null`,
        [usuarioId, await hashear(alumno.pin)],
      );
    }

    const matricula = await cliente.query(
      `select id from matricula where estudiante_id = $1 and estado = 'activa'`,
      [estudianteId],
    );

    if (!matricula.rowCount) {
      await cliente.query(
        `insert into matricula (estudiante_id, seccion_id) values ($1, $2)`,
        [estudianteId, seccionId],
      );
    }
  }

  for (const persona of PERSONAL) {
    const existente = await cliente.query(
      `select id from usuario where lower(email) = lower($1)`,
      [persona.email],
    );

    const usuarioId = existente.rowCount
      ? existente.rows[0].id
      : (
          await cliente.query(
            `insert into usuario (rol, nombre, email)
             values ($1, $2, $3) returning id`,
            [persona.rol, persona.nombre, persona.email],
          )
        ).rows[0].id;

    await cliente.query(
      `insert into credencial (usuario_id, tipo, hash)
       values ($1, 'password', $2)
       on conflict (usuario_id, tipo) do update
         set hash = excluded.hash, intentos_fallidos = 0, bloqueado_hasta = null`,
      [usuarioId, await hashear(persona.clave)],
    );
  }

  // Asistencia de prueba desde mayo. Patrón determinista: uno de cada ocho
  // días falta y uno de cada siete llega tarde, así el seed da siempre las
  // mismas cifras. Las marcas usan el horario de la sección 1° A (dos bloques).
  const { rows: campus } = await cliente.query(
    `select id from lugar where tipo = 'campus' order by nombre limit 1`,
  );
  const campusId = campus[0]?.id ?? null;

  const { rows: dias } = await cliente.query(
    `select d::date::text as fecha, extract(isodow from d)::int as dia
       from generate_series($1::date,
                            (now() at time zone 'America/El_Salvador')::date,
                            '1 day') d
      where extract(isodow from d) between 1 and 5
      order by d`,
    [INICIO_MARCAS],
  );

  const MARCA_HORAS = {
    1: { entrada: "06:55", tarde: "08:20", salida: "12:05" },
    2: { entrada: "12:58", tarde: "14:10", salida: "16:18" },
  };

  if (campusId && dias.length) {
    const ids = ALUMNOS.map((alumno) => estudiantesId.get(alumno.nie)).filter(
      Boolean,
    );

    // Se rehace el periodo para que el seed sea reproducible.
    await cliente.query(
      `delete from marca where estudiante_id = any($1::uuid[]) and fecha >= $2::date`,
      [ids, INICIO_MARCAS],
    );

    let indice = 0;

    for (const dia of dias) {
      for (const [posicion, estudianteId] of ids.entries()) {
        const azar = (indice * 7 + posicion * 29) % 100;
        if (azar < 12) continue; // ausencia: ese día no hay marcas

        const tarde = azar >= 86;

        for (const [bloque, horas] of Object.entries(MARCA_HORAS)) {
          const pares = [
            ["entrada", tarde ? horas.tarde : horas.entrada],
            ["salida", horas.salida],
          ];

          for (const [tipo, hora] of pares) {
            await cliente.query(
              `insert into marca
                 (estudiante_id, tipo, ocurrida_en, metodo, lugar_id,
                  punto, precision_m, fecha, bloque)
               values ($1, $2, $3::timestamptz, 'geo', $4,
                       ST_SetSRID(ST_MakePoint($5, $6), 4326), 14, $7::date, $8)`,
              [
                estudianteId,
                tipo,
                `${dia.fecha}T${hora}:00-06:00`,
                campusId,
                -89.2182,
                13.6929,
                dia.fecha,
                Number(bloque),
              ],
            );
          }
        }
      }

      indice += 1;
    }
  }

  // El docente orientador se asigna después del personal: tiene que existir
  // antes de orientar una sección (S1).
  {
    const { rows: guia } = await cliente.query(
      `select id from usuario where rol = 'docente' order by creado_en limit 1`,
    );

    if (guia.length > 0) {
      await cliente.query(
        `update seccion set docente_id = $1
          where anio_escolar = $2 and grado = 1 and letra = 'A'`,
        [guia[0].id, ANIO],
      );
    }
  }

  // Dos proyectos de servicio social. Si ya existen por nombre no se tocan:
  // el seed nunca pisa un proyecto que el centro ya creó.
  for (const proyecto of PROYECTOS) {
    const existente = await cliente.query(
      `select id from proyecto where nombre = $1`,
      [proyecto.nombre],
    );

    if (existente.rowCount) continue;

    const encargado = await cliente.query(
      `select id from usuario where rol = $1 order by creado_en limit 1`,
      [proyecto.encargado],
    );

    if (!encargado.rowCount) continue;

    let lugarId = (
      await cliente.query(
        `select id from lugar where nombre = $1 and tipo = 'proyecto'`,
        [proyecto.lugar],
      )
    ).rows[0]?.id;

    if (!lugarId) {
      // secreto_qr lo exige la migración 0007: cada lugar firma su QR
      // con un secreto propio.
      lugarId = (
        await cliente.query(
          `insert into lugar (nombre, tipo, geometria, radio_m, secreto_qr)
           values ($1, 'proyecto',
                   ST_SetSRID(ST_MakePoint($2, $3), 4326), $4, $5)
           returning id`,
          [
            proyecto.lugar,
            ...proyecto.punto,
            proyecto.radio,
            randomBytes(32).toString("hex"),
          ],
        )
      ).rows[0].id;
    }

    const { rows } = await cliente.query(
      `insert into proyecto
         (nombre, descripcion, encargado_id, lugar_id, cupo,
          horas_requeridas, desde, hasta, estado)
       values ($1, $2, $3, $4, $5, $6,
               $7::date, current_date + $8::int, $9)
       returning id`,
      [
        proyecto.nombre,
        proyecto.descripcion,
        encargado.rows[0].id,
        lugarId,
        proyecto.cupo,
        proyecto.horas,
        INICIO_MARCAS,
        proyecto.cerrado ? -15 : 120,
        proyecto.cerrado ? "cerrado" : "activo",
      ],
    );
    const proyectoId = rows[0].id;

    for (const bloque of proyecto.bloques) {
      await cliente.query(
        `insert into horario_proyecto (proyecto_id, dia_semana, desde, hasta)
         values ($1, $2, $3, $4)
         on conflict (proyecto_id, dia_semana, desde) do nothing`,
        [proyectoId, bloque.dia, bloque.desde, bloque.hasta],
      );
    }

    // El proyecto cerrado no llega hasta hoy: sus últimas sesiones quedan
    // dentro del periodo que corta el cierre.
    const diasProyecto = proyecto.cerrado
      ? dias.slice(0, Math.max(0, dias.length - 10))
      : dias;

    const coordinacion = (
      await cliente.query(
        `select id from usuario where rol = 'coordinacion' order by creado_en limit 1`,
      )
    ).rows[0]?.id;

    for (const persona of proyecto.participantes) {
      const estudiante = (
        await cliente.query(`select id from estudiante where nie = $1`, [
          persona.nie,
        ])
      ).rows[0];

      if (!estudiante) continue;

      const { rows: participacion } = await cliente.query(
        `insert into participacion
           (proyecto_id, estudiante_id, desde, hasta, estado)
         values ($1, $2, $3::date, $4::date, $5)
         returning id`,
        [
          proyectoId,
          estudiante.id,
          INICIO_MARCAS,
          proyecto.cerrado
            ? diasProyecto[diasProyecto.length - 1]?.fecha ?? null
            : null,
          persona.estado,
        ],
      );
      const participacionId = participacion[0].id;

      // Sesiones de 3 h hasta sumar las horas acreditadas de la persona.
      let faltan = persona.acreditadas * 60;

      for (const dia of diasProyecto) {
        if (faltan <= 0) break;

        const minutos = Math.min(180, faltan);

        await cliente.query(
          `insert into sesion_servicio
             (participacion_id, inicio, fin, duracion_min, metodo,
              estado, confirmado_por, confirmado_en)
           values ($1, $2::timestamptz,
                   $2::timestamptz + ($3::int * interval '1 minute'),
                   $3, 'geo_qr', 'acreditada', $4, $2::timestamptz)`,
          [participacionId, `${dia.fecha}T13:00:00-06:00`, minutos, coordinacion],
        );

        faltan -= minutos;
      }
    }

    if (proyecto.cerrado && coordinacion && diasProyecto.length) {
      const horas = proyecto.participantes.reduce(
        (total, persona) => total + persona.acreditadas,
        0,
      );

      await cliente.query(
        `insert into cierre
           (proyecto_id, desde, hasta, horas, estado, aprobado_por, aprobado_en)
         values ($1, $2::date, $3::date, $4, 'aprobado', $5, now())
         on conflict do nothing`,
        [
          proyectoId,
          INICIO_MARCAS,
          diasProyecto[diasProyecto.length - 1].fecha,
          horas,
          coordinacion,
        ],
      );
    }
  }

  // Plantilla de carnet publicada. El editor llega después; por ahora
  // define colores y qué se muestra.
  {
    const { rows: admin } = await cliente.query(
      `select id from usuario where rol = 'direccion' order by creado_en limit 1`,
    );

    if (admin.length > 0) {
      const layout = {
        fondo: "#f7f4ec",
        tinta: "#14181d",
        sello: "#4B3AA0",
        fondoImagen: null,
        campos: {
          siglas: { x: 4, y: 4, w: 6, h: 6, size: 1.9, visible: true },
          institucion: { x: 12, y: 5.5, w: 38, size: 2.1, visible: true },
          foto: { x: 4, y: 13, w: 21, h: 28, size: 5, visible: true },
          nombre: { x: 27.5, y: 14, w: 22.5, size: 2.9, visible: true },
          seccion: { x: 27.5, y: 20, w: 22.5, size: 2.1, visible: true },
          nie: { x: 27.5, y: 24, w: 22.5, size: 2.1, visible: true },
          jornada: { x: 27.5, y: 28, w: 22.5, size: 2, visible: true },
          ciclo: { x: 27.5, y: 31.5, w: 22.5, size: 2, visible: true },
          firma: { x: 22, y: 47, w: 28, size: 1.6, align: "right", visible: true },
          etiquetaCodigo: { x: 30, y: 68, w: 20, size: 1.7, align: "right", visible: true },
          codigo: { x: 30, y: 71, w: 20, size: 2.5, align: "right", visible: true },
          qr: { x: 4, y: 66, w: 13, h: 13, size: 13, visible: true },
        },
      };

      await cliente.query(
        `insert into plantilla_carnet
           (nombre, version, estado, layout, creada_por, publicada_por, publicada_en)
         values ('institucional', 1, 'publicada', $1, $2, $2, now())
         on conflict (nombre, version) do update
           set layout = excluded.layout,
               estado = 'publicada',
               publicada_por = excluded.publicada_por,
               publicada_en = excluded.publicada_en`,
        [JSON.stringify(layout), admin[0].id],
      );
    }
  }

  await cliente.query("commit");
} catch (error) {
  await cliente.query("rollback");
  console.error("Falló el seed:", error.message);
  process.exitCode = 1;
} finally {
  cliente.release();
  await pool.end();
}

console.log("\nDatos de desarrollo listos.\n");
console.log("Estudiantes");
for (const a of ALUMNOS) {
  const acceso = a.codigo ? `código ${a.codigo}` : `PIN ${a.pin}`;
  console.log(`  NIE ${a.nie}  ${acceso}   ${a.nombres} ${a.apellidos}`);
}
console.log("\nPersonal");
for (const p of PERSONAL) {
  console.log(`  ${p.email}  ${p.clave}   ${p.nombre} (${p.rol})`);
}
console.log("\nServicio social");
for (const p of PROYECTOS) {
  const estado = p.cerrado ? "cerrado" : "activo";
  const horas = p.participantes
    .map((x) => `${x.nie}: ${x.acreditadas} h`)
    .join(", ");
  console.log(`  ${p.nombre}  ${estado} · ${p.horas} h requeridas · ${horas}`);
}
console.log("");

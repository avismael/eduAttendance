import { NextRequest, NextResponse } from "next/server";
import { verificar } from "@/lib/auth";
import { pool } from "@/lib/db";
import { crearSesion } from "@/lib/sesion";

export const dynamic = "force-dynamic";

const MAX_INTENTOS = 5;

type Cuerpo = {
  tipo?: string;
  identificador?: string;
  secreto?: string;
};

type Credencial = {
  id: string;
  hash: string;
  intentos: number;
  bloqueado: string | null;
};

async function verificarCredencial(
  usuarioId: string,
  tipo: "pin" | "password",
  secreto: string,
): Promise<"ok" | "credencial" | "bloqueado"> {
  const { rows } = await pool.query<Credencial>(
    `select id, hash,
            intentos_fallidos as intentos,
            bloqueado_hasta   as bloqueado
       from credencial
      where usuario_id = $1 and tipo = $2`,
    [usuarioId, tipo],
  );

  const credencial = rows[0];
  if (!credencial) return "credencial";

  if (credencial.bloqueado && new Date(credencial.bloqueado) > new Date()) {
    return "bloqueado";
  }

  if (await verificar(secreto, credencial.hash)) {
    await pool.query(
      `update credencial set intentos_fallidos = 0, bloqueado_hasta = null where id = $1`,
      [credencial.id],
    );
    return "ok";
  }

  const intentos = credencial.intentos + 1;
  await pool.query(
    `update credencial
        set intentos_fallidos = $2::smallint,
            bloqueado_hasta = case
              when $2::int >= $3::int then now() + interval '15 minutes'
              else bloqueado_hasta
            end
      where id = $1`,
    [credencial.id, intentos, MAX_INTENTOS],
  );

  return "credencial";
}

export async function POST(req: NextRequest) {
  let cuerpo: Cuerpo;

  try {
    cuerpo = (await req.json()) as Cuerpo;
  } catch {
    return NextResponse.json({ error: "Cuerpo inválido" }, { status: 400 });
  }

  const esEstudiante = cuerpo.tipo !== "personal";
  const identificador = (cuerpo.identificador ?? "").trim();
  const secreto = cuerpo.secreto ?? "";

  if (!identificador || !secreto) {
    return NextResponse.json(
      { error: "Completá usuario y clave" },
      { status: 400 },
    );
  }

  const { rows } = esEstudiante
    ? await pool.query<{ id: string; nombre: string; rol: string }>(
        `select u.id, u.nombre, u.rol::text as rol
           from estudiante e
           join usuario u on u.estudiante_id = e.id
          where e.nie = $1 and e.activo and u.activo`,
        [identificador],
      )
    : await pool.query<{ id: string; nombre: string; rol: string }>(
        `select u.id, u.nombre, u.rol::text as rol
           from usuario u
          where lower(u.email) = lower($1)
            and u.rol <> 'estudiante'
            and u.activo`,
        [identificador],
      );

  const usuario = rows[0];

  // Mismo mensaje para usuario inexistente y clave incorrecta: no se
  // revela qué NIEs existen.
  if (!usuario) {
    return NextResponse.json(
      { error: "Usuario o clave incorrectos" },
      { status: 401 },
    );
  }

  const resultado = await verificarCredencial(
    usuario.id,
    esEstudiante ? "pin" : "password",
    secreto,
  );

  if (resultado === "bloqueado") {
    return NextResponse.json(
      { error: "Demasiados intentos. Probá en 15 minutos." },
      { status: 429 },
    );
  }

  if (resultado !== "ok") {
    return NextResponse.json(
      { error: "Usuario o clave incorrectos" },
      { status: 401 },
    );
  }

  await crearSesion(usuario.id, usuario.rol, {
    ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    agente: req.headers.get("user-agent"),
  });

  return NextResponse.json({
    ok: true,
    nombre: usuario.nombre,
    rol: usuario.rol,
  });
}

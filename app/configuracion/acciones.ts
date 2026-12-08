"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { guardarLogo } from "@/lib/archivos";
import { pool } from "@/lib/db";
import { requerirRol } from "@/lib/permisos";

const ROLES = ["direccion"];

async function guardar(
  clave: string,
  valor: string | number,
  usuario: string,
) {
  await pool.query(
    `insert into configuracion (clave, valor, actualizado_por)
     values ($1, to_jsonb($2::text), $3)
     on conflict (clave) do update
       set valor = excluded.valor,
           actualizado_por = excluded.actualizado_por,
           actualizado_en = now()`,
    [clave, String(valor), usuario],
  );
}

const TEXTOS: [string, string][] = [
  ["institucion.nombre", "El nombre del centro es obligatorio."],
  ["institucion.nombre_corto", ""],
  ["institucion.siglas", ""],
  ["institucion.codigo", ""],
  ["institucion.direccion", ""],
  ["institucion.telefono", ""],
  ["correo.dominio", ""],
];

export async function guardarInstitucion(formData: FormData) {
  const usuario = await requerirRol(ROLES);

  const nombre = String(formData.get("institucion.nombre") ?? "").trim();
  if (nombre.length < 3) redirect("/configuracion?error=nombre");

  for (const [clave] of TEXTOS) {
    const valor = String(formData.get(clave) ?? "").trim();
    await guardar(clave, valor, usuario.id);
  }

  revalidatePath("/configuracion");
  revalidatePath("/");
  redirect("/configuracion?ok=institucion");
}

export async function guardarParametros(formData: FormData) {
  const usuario = await requerirRol(ROLES);

  const apertura = Number(formData.get("horario.apertura_min"));
  const cierre = Number(formData.get("horario.cierre_min"));
  const horas = Number(formData.get("servicio.horas_requeridas"));
  const lectivos = Number(formData.get("calendario.dias_lectivos"));

  if (!Number.isInteger(apertura) || apertura < 0 || apertura > 60) {
    redirect("/configuracion?error=apertura");
  }
  if (!Number.isInteger(cierre) || cierre < 0 || cierre > 120) {
    redirect("/configuracion?error=cierre");
  }
  if (!Number.isInteger(horas) || horas < 1 || horas > 400) {
    redirect("/configuracion?error=horas");
  }
  if (!Number.isInteger(lectivos) || lectivos < 1 || lectivos > 365) {
    redirect("/configuracion?error=lectivos");
  }

  await guardar("horario.apertura_min", apertura, usuario.id);
  await guardar("horario.cierre_min", cierre, usuario.id);
  await guardar("servicio.horas_requeridas", horas, usuario.id);
  await guardar("calendario.dias_lectivos", lectivos, usuario.id);

  revalidatePath("/configuracion");
  revalidatePath("/dia");
  revalidatePath("/hoy");
  redirect("/configuracion?ok=parametros");
}

const LOGO: Record<string, "png" | "jpg"> = {
  "image/png": "png",
  "image/jpeg": "jpg",
};

export async function subirLogo(formData: FormData) {
  const usuario = await requerirRol(ROLES);
  const archivo = formData.get("logo");

  if (!(archivo instanceof File) || archivo.size === 0) {
    redirect("/configuracion?error=logo_vacio");
  }

  const extension = LOGO[archivo.type];
  if (!extension) redirect("/configuracion?error=logo_tipo");
  if (archivo.size > 2 * 1024 * 1024) redirect("/configuracion?error=logo_tamano");

  const nombre = await guardarLogo(
    Buffer.from(await archivo.arrayBuffer()),
    extension,
  );

  await guardar("institucion.logo", nombre, usuario.id);

  revalidatePath("/configuracion");
  revalidatePath("/");
  redirect("/configuracion?ok=logo");
}

export async function quitarLogo() {
  const usuario = await requerirRol(ROLES);
  await guardar("institucion.logo", "", usuario.id);

  revalidatePath("/configuracion");
  revalidatePath("/");
  redirect("/configuracion?ok=logo_quitado");
}

/** Guarda el centro y el radio del perímetro, capturados con GPS. */
export async function definirPerimetro(formData: FormData) {
  const usuario = await requerirRol(ROLES);

  const lat = Number(formData.get("lat"));
  const lng = Number(formData.get("lng"));
  const radio = Number(formData.get("radio"));

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  ) {
    redirect("/configuracion?error=perimetro");
  }
  if (!Number.isInteger(radio) || radio < 10 || radio > 1000) {
    redirect("/configuracion?error=radio");
  }

  await pool.query(
    `update lugar
        set geometria = ST_SetSRID(
              ST_MakePoint($1::double precision, $2::double precision),
              4326
            ),
            radio_m = $3
      where tipo = 'campus' and activo`,
    [lng, lat, radio],
  );

  revalidatePath("/configuracion");
  redirect("/configuracion?ok=perimetro");
}

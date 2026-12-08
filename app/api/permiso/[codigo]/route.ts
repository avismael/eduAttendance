import QRCode from "qrcode";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { leerLogo } from "@/lib/archivos";
import { textoConfig } from "@/lib/config";
import { pool } from "@/lib/db";
import { usuarioActual } from "@/lib/sesion";

export const dynamic = "force-dynamic";

type Permiso = {
  codigo: string;
  fecha: string;
  desde: string;
  hasta: string | null;
  motivo: string;
  nombres: string;
  apellidos: string;
  nie: string;
  grado: number | null;
  letra: string | null;
  seccion_nombre: string | null;
  autorizo: string | null;
  responsable_nombre: string | null;
  responsable_dui: string | null;
};

/**
 * PDF del permiso de salida, con formato de documento oficial: solo para
 * permisos propios, autorizados y vigentes.
 */
export async function GET(
  _peticion: Request,
  { params }: { params: Promise<{ codigo: string }> },
) {
  const usuario = await usuarioActual();
  if (!usuario?.estudiante_id) {
    return new NextResponse("Iniciá sesión como estudiante.", { status: 401 });
  }

  const { codigo } = await params;

  const { rows } = await pool.query<Permiso>(
    `select p.codigo,
            p.fecha::text as fecha,
            to_char(p.hora_desde, 'HH24:MI') as desde,
            to_char(p.hora_hasta, 'HH24:MI') as hasta,
            p.motivo,
            e.nombres, e.apellidos, e.nie,
            s.grado, s.letra, s.nombre as seccion_nombre,
            a.nombre as autorizo,
            p.responsable_nombre, p.responsable_dui
       from permiso_salida p
       join estudiante e on e.id = p.estudiante_id
       left join matricula m on m.estudiante_id = e.id and m.estado = 'activa'
       left join seccion s on s.id = m.seccion_id
       left join usuario a on a.id = p.autorizado_por
      where p.codigo = $1
        and p.estudiante_id = $2
        and p.estado = 'autorizado'`,
    [codigo.trim().toUpperCase(), usuario.estudiante_id],
  );

  const permiso = rows[0];
  if (!permiso) {
    return new NextResponse("No hay un permiso autorizado con ese código.", {
      status: 404,
    });
  }

  const fechaLarga = new Intl.DateTimeFormat("es-SV", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${permiso.fecha}T12:00:00Z`));

  const [colegio, siglas, logoNombre] = await Promise.all([
    textoConfig("institucion.nombre", "Centro educativo"),
    textoConfig("institucion.siglas", "CE"),
    textoConfig("institucion.logo", ""),
  ]);

  const cabeceras = await headers();
  const proto = cabeceras.get("x-forwarded-proto") ?? "http";
  const host = cabeceras.get("host") ?? "localhost:3000";
  const enlace = `${proto}://${host}/p/${permiso.codigo}`;

  const qrPng = await QRCode.toBuffer(enlace, {
    width: 320,
    margin: 1,
    errorCorrectionLevel: "M",
  });

  const pdf = await PDFDocument.create();
  pdf.setTitle(`Permiso de salida ${permiso.codigo}`);
  pdf.setSubject("Permiso de salida de estudiante");
  pdf.setProducer("EduAttendancePlus");

  const pagina = pdf.addPage([595.28, 841.89]);
  const normal = await pdf.embedFont(StandardFonts.TimesRoman);
  const negrita = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const cursiva = await pdf.embedFont(StandardFonts.TimesRomanItalic);
  const qr = await pdf.embedPng(qrPng);

  const logoDatos = logoNombre ? await leerLogo(logoNombre) : null;
  const logo = logoDatos
    ? logoNombre.endsWith(".png")
      ? await pdf.embedPng(logoDatos)
      : await pdf.embedJpg(logoDatos)
    : null;

  const tinta = rgb(0.1, 0.12, 0.15);
  const tenue = rgb(0.42, 0.45, 0.5);
  const linea = rgb(0.72, 0.75, 0.79);
  const margen = 56;
  const ancho = 595.28 - margen * 2;

  const centrar = (texto: string, fuente: PDFFont, tamano: number, y: number, color = tinta) =>
    pagina.drawText(texto, {
      x: (595.28 - fuente.widthOfTextAtSize(texto, tamano)) / 2,
      y,
      size: tamano,
      font: fuente,
      color,
    });

  const envolver = (texto: string, fuente: PDFFont, tamano: number, limite: number) => {
    const palabras = texto.split(/\s+/);
    const renglones: string[] = [];
    let actual = "";

    for (const palabra of palabras) {
      const prueba = actual ? `${actual} ${palabra}` : palabra;
      if (fuente.widthOfTextAtSize(prueba, tamano) > limite && actual) {
        renglones.push(actual);
        actual = palabra;
      } else {
        actual = prueba;
      }
    }

    if (actual) renglones.push(actual);
    return renglones;
  };

  const etiqueta = (texto: string, x: number, y: number) =>
    pagina.drawText(texto.toUpperCase(), {
      x,
      y,
      size: 7.5,
      font: negrita,
      color: tenue,
    });

  const valor = (texto: string, x: number, y: number, tamano = 11) =>
    pagina.drawText(texto, { x, y, size: tamano, font: normal, color: tinta });

  // Encabezado institucional
  let y = 792;
  centrar(colegio.toUpperCase(), negrita, 13, y);
  y -= 15;
  centrar("Dirección académica · Control de asistencia", normal, 8.5, y, tenue);
  y -= 14;
  pagina.drawLine({
    start: { x: margen, y },
    end: { x: margen + ancho, y },
    thickness: 1.2,
    color: tinta,
  });

  // Título del documento
  y -= 30;
  centrar("PERMISO DE SALIDA", negrita, 18, y);
  y -= 14;
  centrar("Salida anticipada del estudiante", cursiva, 9.5, y, tenue);
  y -= 12;
  centrar(`Código ${permiso.codigo}`, normal, 9, y, tenue);

  if (logo) {
    const escala = Math.min(48 / logo.width, 48 / logo.height);
    pagina.drawImage(logo, {
      x: margen,
      y: 768,
      width: logo.width * escala,
      height: logo.height * escala,
    });
  }

  // 1. Datos del estudiante
  y -= 34;
  etiqueta("1. Datos del estudiante", margen, y);
  y -= 6;
  pagina.drawLine({
    start: { x: margen, y },
    end: { x: margen + ancho, y },
    thickness: 0.6,
    color: linea,
  });

  y -= 18;
  etiqueta("Estudiante", margen, y);
  etiqueta("Ciclo escolar", margen + 300, y);
  y -= 14;
  valor(`${permiso.nie} - ${permiso.apellidos}, ${permiso.nombres}`, margen, y);
  valor(String(new Date().getFullYear()), margen + 300, y);

  y -= 22;
  etiqueta("Sección", margen, y);
  etiqueta("Fecha de la salida", margen + 300, y);
  y -= 14;
  valor(
    permiso.grado && permiso.letra
      ? `${permiso.grado}° ${permiso.letra}${permiso.seccion_nombre ? ` · ${permiso.seccion_nombre}` : ""}`
      : "Sin sección",
    margen,
    y,
  );
  valor(fechaLarga, margen + 300, y);

  // 2. Datos de la salida
  y -= 30;
  etiqueta("2. Datos de la salida", margen, y);
  y -= 6;
  pagina.drawLine({
    start: { x: margen, y },
    end: { x: margen + ancho, y },
    thickness: 0.6,
    color: linea,
  });

  y -= 18;
  etiqueta("Horario autorizado", margen, y);
  y -= 14;
  valor(
    permiso.hasta
      ? `de ${permiso.desde} a ${permiso.hasta}`
      : `desde ${permiso.desde}`,
    margen,
    y,
  );

  y -= 22;
  etiqueta("Motivo", margen, y);
  y -= 14;
  for (const renglon of envolver(permiso.motivo, normal, 11, ancho - 10)) {
    valor(renglon, margen, y);
    y -= 14;
  }

  // 3. Responsable
  y -= 16;
  etiqueta("3. Responsable del estudiante", margen, y);
  y -= 6;
  pagina.drawLine({
    start: { x: margen, y },
    end: { x: margen + ancho, y },
    thickness: 0.6,
    color: linea,
  });

  y -= 18;

  if (permiso.responsable_nombre) {
    etiqueta("Nombre completo", margen, y);
    y -= 14;
    valor(permiso.responsable_nombre, margen, y);

    y -= 22;
    etiqueta("Documento único de identidad (DUI)", margen, y);
    y -= 14;
    valor(permiso.responsable_dui ?? "—", margen, y);
  } else {
    // Sin datos cargados: renglones para completar a mano.
    for (const texto of ["Nombre completo", "Documento único de identidad (DUI)"]) {
      etiqueta(texto, margen, y);
      y -= 16;
      pagina.drawLine({
        start: { x: margen, y },
        end: { x: margen + ancho, y },
        thickness: 0.8,
        color: linea,
      });
      y -= 18;
    }
  }

  // Declaración
  y -= 18;
  const declaracion =
    "El presente permiso acredita que el estudiante identificado arriba está autorizado a retirarse de las instalaciones del centro educativo en la fecha y el horario señalados, por el motivo indicado. Su validez requiere la firma del responsable y la verificación del código en el portón.";
  for (const renglon of envolver(declaracion, normal, 9.5, ancho)) {
    pagina.drawText(renglon, {
      x: margen,
      y,
      size: 9.5,
      font: normal,
      color: rgb(0.25, 0.27, 0.3),
    });
    y -= 12;
  }

  // Firmas
  const baseFirma = 232;
  pagina.drawLine({
    start: { x: margen, y: baseFirma },
    end: { x: margen + 200, y: baseFirma },
    thickness: 0.9,
    color: tinta,
  });
  pagina.drawText("Firma del responsable", {
    x: margen,
    y: baseFirma - 12,
    size: 8.5,
    font: normal,
    color: tenue,
  });

  pagina.drawLine({
    start: { x: margen + 260, y: baseFirma },
    end: { x: margen + ancho, y: baseFirma },
    thickness: 0.9,
    color: tinta,
  });
  pagina.drawText(
    permiso.autorizo
      ? `Autorizó: ${permiso.autorizo}`
      : "Autorizó el centro educativo",
    {
      x: margen + 260,
      y: baseFirma - 12,
      size: 8.5,
      font: normal,
      color: tenue,
    },
  );

  pagina.drawText("Sello del centro educativo", {
    x: margen + 260,
    y: baseFirma - 24,
    size: 8.5,
    font: normal,
    color: tenue,
  });

  // QR y pie
  pagina.drawImage(qr, { x: margen + ancho - 74, y: 686, width: 66, height: 66 });
  pagina.drawText("Verificar en el portón", {
    x: margen + ancho - 74,
    y: 676,
    size: 6.5,
    font: normal,
    color: tenue,
  });

  pagina.drawLine({
    start: { x: margen, y: 78 },
    end: { x: margen + ancho, y: 78 },
    thickness: 0.6,
    color: linea,
  });

  pagina.drawText(
    `Documento generado por EduAttendancePlus · ${siglas}`,
    { x: margen, y: 64, size: 7.5, font: normal, color: tenue },
  );
  pagina.drawText(
    "Sin la firma del responsable este documento no autoriza la salida.",
    { x: margen, y: 54, size: 7.5, font: cursiva, color: tenue },
  );

  const bytes = await pdf.save();

  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="permiso-${permiso.codigo}.pdf"`,
      "cache-control": "no-store",
    },
  });
}

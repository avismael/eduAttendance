import type { CSSProperties } from "react";
import { esFuenteArchivo } from "@/lib/fuentes-carnet";
import type { Elemento } from "@/lib/plantilla";

const FAMILIAS = {
  sistema: "inherit",
  serif: 'Georgia, "Times New Roman", serif',
  sans: "Arial, sans-serif",
  mono: '"Courier New", monospace',
};

export type DatosCarnet = {
  nombre: string;
  seccion: string;
  nie: string;
  jornada: string | null;
  anio: number | null;
  iniciales: string;
  fotoUrl: string | null;
  codigo: string;
  siglas: string;
  institucion: string;
};

/**
 * Caja del elemento: posición, tamaño, giro y transparencia.
 * Sin `escala` se usa milímetros (el carnet); con `escala` se usa
 * píxeles por milímetro, que es como dibuja el editor.
 */
export function estiloElemento(el: Elemento, escala?: number): CSSProperties {
  const u = (valor: number) =>
    escala === undefined ? `${valor}mm` : `${valor * escala}px`;

  const base: CSSProperties = {
    position: "absolute",
    left: u(el.x),
    top: u(el.y),
    width: u(el.w),
    height: el.h === undefined ? undefined : u(el.h),
    transform: el.rotacion ? `rotate(${el.rotacion}deg)` : undefined,
    opacity: el.opacidad ?? 1,
  };

  if (el.tipo === "forma") {
    if (el.forma === "linea") {
      return {
        ...base,
        height: u(el.grosor ?? 0.4),
        background: el.relleno,
      };
    }
    return {
      ...base,
      background: el.relleno,
      border: el.grosorBorde ? `${u(el.grosorBorde)} solid ${el.colorBorde ?? "#14181d"}` : undefined,
      borderRadius: el.forma === "circulo" ? "50%" : u(el.radio ?? 0),
      boxSizing: "border-box",
    };
  }

  if (el.tipo === "imagen") {
    return { ...base, borderRadius: u(el.radio ?? 0), overflow: "hidden" };
  }

  return {
    ...base,
    fontSize: u(el.size ?? 2.4),
    fontWeight: el.peso ?? 400,
    fontFamily: esFuenteArchivo(el.fuente)
      ? `"${el.fuente}", sans-serif`
      : el.fuente ? FAMILIAS[el.fuente] : undefined,
    fontStyle: el.cursiva ? "italic" : undefined,
    textDecoration: el.subrayado ? "underline" : undefined,
    textAlign: el.align ?? "left",
    color: el.color ?? "inherit",
    lineHeight: 1.15,
    whiteSpace: el.tipo === "texto" ? "pre-wrap" : undefined,
    overflowWrap: el.tipo === "texto" ? "anywhere" : undefined,
    overflow: "hidden",
  };
}

export function Contenido({
  el,
  datos,
  sello,
  qrSvg,
}: {
  el: Elemento;
  datos: DatosCarnet;
  sello: string;
  qrSvg: string;
}) {
  if (el.tipo === "texto") return <>{el.texto}</>;
  if (el.tipo === "forma") return null;
  if (el.tipo === "imagen") {
    if (!el.archivo) return null;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="el-img" src={`/api/plantilla/${el.archivo}`} alt="" />
    );
  }

  switch (el.campo) {
    case "siglas":
      return (
        <span
          className="el-crest"
          style={{ borderColor: sello, color: sello }}
        >
          {datos.siglas}
        </span>
      );
    case "institucion":
      return <>{datos.institucion}</>;
    case "foto":
      return datos.fotoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="el-foto" src={datos.fotoUrl} alt="" />
      ) : (
        <span className="el-iniciales">{datos.iniciales}</span>
      );
    case "nombre":
      return <>{datos.nombre}</>;
    case "seccion":
      return <>{datos.seccion}</>;
    case "nie":
      return <>NIE {datos.nie}</>;
    case "jornada":
      return (
        <>
          {datos.jornada === "completa"
            ? "Mañana y tarde"
            : datos.jornada
              ? datos.jornada.charAt(0).toUpperCase() + datos.jornada.slice(1)
              : ""}
        </>
      );
    case "ciclo":
      return <>{datos.anio ? `Ciclo ${datos.anio}` : ""}</>;
    case "firma":
      return (
        <span className="el-firma" style={{ borderColor: sello }}>
          Dirección
        </span>
      );
    case "etiquetaCodigo":
      return <>Código</>;
    case "codigo":
      return <>{datos.codigo}</>;
    case "qr":
      return (
        <span
          className="el-qr"
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />
      );
    default:
      return null;
  }
}

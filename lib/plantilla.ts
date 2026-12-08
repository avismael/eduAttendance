import { esFuenteArchivo, type FuenteArchivo } from "./fuentes-carnet";

/** Diseño del carnet: elementos libres posicionados en milímetros sobre 54 × 85,6. */

export const ANCHO = 54;
export const ALTO = 85.6;

export type VariableId =
  | "siglas"
  | "institucion"
  | "foto"
  | "nombre"
  | "seccion"
  | "nie"
  | "jornada"
  | "ciclo"
  | "firma"
  | "etiquetaCodigo"
  | "codigo"
  | "qr";

export type Forma = "rectangulo" | "circulo" | "linea";

export const FUENTES = {
  sistema: "Sistema",
  serif: "Georgia",
  sans: "Arial",
  mono: "Courier New",
} as const;

export type Elemento = {
  id: string;
  tipo: "variable" | "texto" | "forma" | "imagen";
  x: number;
  y: number;
  w: number;
  h?: number;
  rotacion?: number;
  opacidad?: number;
  bloqueado?: boolean;
  // variable
  campo?: VariableId;
  // texto
  texto?: string;
  size?: number;
  peso?: number;
  align?: "left" | "center" | "right";
  color?: string;
  fuente?: keyof typeof FUENTES | FuenteArchivo;
  cursiva?: boolean;
  subrayado?: boolean;
  // imagen
  archivo?: string;
  // forma
  forma?: Forma;
  relleno?: string;
  colorBorde?: string;
  grosorBorde?: number;
  radio?: number;
  grosor?: number;
};

export type Cuadricula = { columnas: number; margen: number; separacion: number; visible: boolean };
export type Cara = "frente" | "reverso";

export type LayoutCara = {
  fondo: string;
  tinta: string;
  sello: string;
  fondoImagen: string | null;
  elementos: Elemento[];
  cuadricula?: Cuadricula;
};

export type Layout = LayoutCara & { reverso?: LayoutCara };

const CUADRICULA_BASE: Cuadricula = { columnas: 4, margen: 4, separacion: 2, visible: true };

export function normalizarCuadricula(valor: Partial<Cuadricula>): Cuadricula {
  const columnas = Math.min(12, Math.max(1, Math.round(num(valor.columnas, CUADRICULA_BASE.columnas))));
  const margen = Math.min(20, Math.max(0, num(valor.margen, CUADRICULA_BASE.margen)));
  const maxSeparacion = columnas > 1 ? (ANCHO - 2 * margen - columnas) / (columnas - 1) : 0;
  return {
    columnas,
    margen,
    separacion: Math.min(10, Math.floor(maxSeparacion * 100) / 100, Math.max(0, num(valor.separacion, CUADRICULA_BASE.separacion))),
    visible: valor.visible !== false,
  };
}

export function columnasDe({ columnas, margen, separacion }: Cuadricula) {
  const ancho = (ANCHO - margen * 2 - separacion * (columnas - 1)) / columnas;
  return Array.from({ length: columnas }, (_, i) => ({
    inicio: margen + i * (ancho + separacion),
    ancho,
  }));
}

export const ETIQUETAS: Record<VariableId, string> = {
  siglas: "Siglas",
  institucion: "Institución",
  foto: "Foto",
  nombre: "Nombre",
  seccion: "Sección",
  nie: "NIE",
  jornada: "Jornada",
  ciclo: "Ciclo",
  firma: "Línea de firma",
  etiquetaCodigo: "Etiqueta «Código»",
  codigo: "Código",
  qr: "QR",
};

const VARIABLES = Object.keys(ETIQUETAS) as VariableId[];

function variable(
  campo: VariableId,
  x: number,
  y: number,
  w: number,
  size: number,
  extra: Partial<Elemento> = {},
): Elemento {
  return { id: campo, tipo: "variable", campo, x, y, w, size, ...extra };
}

/** Carnet base: los doce datos del estudiante. */
export function elementosBase(): Elemento[] {
  return [
    variable("siglas", 4, 4, 6, 1.9, { h: 6 }),
    variable("institucion", 12, 5.5, 38, 2.1, { peso: 700 }),
    variable("foto", 4, 13, 21, 5, { h: 28 }),
    variable("nombre", 27.5, 14, 22.5, 2.9, { peso: 800 }),
    variable("seccion", 27.5, 20, 22.5, 2.1, { opacidad: 0.7 }),
    variable("nie", 27.5, 24, 22.5, 2.1, { opacidad: 0.7 }),
    variable("jornada", 27.5, 28, 22.5, 2, { opacidad: 0.55 }),
    variable("ciclo", 27.5, 31.5, 22.5, 2, { opacidad: 0.55 }),
    variable("firma", 22, 47, 28, 1.6, { align: "right" }),
    variable("qr", 4, 66, 13, 13, { h: 13 }),
    variable("etiquetaCodigo", 30, 68, 20, 1.7, {
      align: "right",
      opacidad: 0.55,
    }),
    variable("codigo", 30, 71, 20, 2.5, { align: "right", peso: 700 }),
  ];
}

export function layoutBase(): Layout {
  return {
    fondo: "#f7f4ec",
    tinta: "#14181d",
    sello: "#4B3AA0",
    fondoImagen: null,
    elementos: elementosBase(),
  };
}

export function reversoBase(): LayoutCara {
  return { fondo: "#102f52", tinta: "#ffffff", sello: "#9ce3fa", fondoImagen: null, elementos: [] };
}

const num = (valor: unknown, base: number): number =>
  typeof valor === "number" && Number.isFinite(valor) ? valor : base;

function limpiarElemento(bruto: unknown): Elemento | null {
  if (!bruto || typeof bruto !== "object") return null;
  const e = bruto as Partial<Elemento>;

  const tipo =
    e.tipo === "texto" ||
    e.tipo === "forma" ||
    e.tipo === "variable" ||
    e.tipo === "imagen"
      ? e.tipo
      : "texto";

  const id =
    typeof e.id === "string" && e.id
      ? e.id
      : `el-${Math.random().toString(36).slice(2, 9)}`;

  const base: Elemento = {
    id,
    tipo,
    x: num(e.x, 4),
    y: num(e.y, 4),
    w: Math.max(2, num(e.w, 20)),
    h: e.h === undefined ? undefined : Math.max(1, num(e.h, 5)),
    rotacion: num(e.rotacion, 0),
    opacidad: Math.min(1, Math.max(0, num(e.opacidad, 1))),
    bloqueado: e.bloqueado === true ? true : undefined,
  };

  const tipografia = {
    size: num(e.size, 2.4),
    peso: num(e.peso, 400),
    align: e.align ?? "left" as const,
    color: e.color,
    fuente: e.fuente && (Object.hasOwn(FUENTES, e.fuente) || esFuenteArchivo(e.fuente))
      ? e.fuente
      : undefined,
    cursiva: e.cursiva === true ? true : undefined,
    subrayado: e.subrayado === true ? true : undefined,
  };

  if (tipo === "variable") {
    const campo = VARIABLES.includes(e.campo as VariableId)
      ? (e.campo as VariableId)
      : "nombre";
    return {
      ...base,
      campo,
      ...tipografia,
    };
  }

  if (tipo === "imagen") {
    return {
      ...base,
      archivo: typeof e.archivo === "string" ? e.archivo : "",
      radio: num(e.radio, 0),
    };
  }

  if (tipo === "texto") {
    return {
      ...base,
      texto: typeof e.texto === "string" ? e.texto : "Texto",
      ...tipografia,
    };
  }

  return {
    ...base,
    forma: e.forma === "circulo" || e.forma === "linea" ? e.forma : "rectangulo",
    relleno: typeof e.relleno === "string" ? e.relleno : "#4B3AA0",
    colorBorde: typeof e.colorBorde === "string" && /^#[0-9a-f]{6}$/i.test(e.colorBorde)
      ? e.colorBorde
      : undefined,
    grosorBorde: e.grosorBorde === undefined ? undefined : Math.max(0, Math.min(10, num(e.grosorBorde, 0))),
    radio: num(e.radio, 0),
    grosor: num(e.grosor, 0.4),
  };
}

function normalizarCara(valor: unknown, base: LayoutCara): LayoutCara {
  const bruto = (valor ?? {}) as Partial<LayoutCara> & {
    campos?: Record<string, Record<string, unknown>>;
    mostrarJornada?: boolean;
  };

  let elementos: Elemento[] = [];

  if (Array.isArray(bruto.elementos)) {
    elementos = bruto.elementos
      .map(limpiarElemento)
      .filter((e): e is Elemento => Boolean(e));
  } else if (bruto.campos && typeof bruto.campos === "object") {
    // layout viejo: campos fijos con posiciones
    for (const campo of VARIABLES) {
      const c = bruto.campos[campo];
      if (!c || c.visible === false) continue;
      elementos.push(
        limpiarElemento({
          id: campo,
          tipo: "variable",
          campo,
          x: c.x,
          y: c.y,
          w: c.w,
          h: c.h,
          size: c.size,
          align: c.align,
        }) as Elemento,
      );
    }
  }

  if (!Array.isArray(bruto.elementos) && elementos.length === 0) {
    elementos = base.elementos;
  }

  return {
    fondo: typeof bruto.fondo === "string" ? bruto.fondo : base.fondo,
    tinta: typeof bruto.tinta === "string" ? bruto.tinta : base.tinta,
    sello: typeof bruto.sello === "string" ? bruto.sello : base.sello,
    fondoImagen:
      typeof bruto.fondoImagen === "string" ? bruto.fondoImagen : null,
    elementos,
    ...(bruto.cuadricula && typeof bruto.cuadricula === "object"
      ? { cuadricula: normalizarCuadricula(bruto.cuadricula) }
      : {}),
  };
}

/** Conserva el formato frontal previo y agrega un reverso solo si existe. */
export function normalizarLayout(valor: unknown): Layout {
  const frente = normalizarCara(valor, layoutBase());
  const reverso = (valor as Partial<Layout> | null)?.reverso;
  return reverso && typeof reverso === "object" && !Array.isArray(reverso)
    ? { ...frente, reverso: normalizarCara(reverso, reversoBase()) }
    : frente;
}

export function nuevoId(): string {
  return `el-${Math.random().toString(36).slice(2, 9)}`;
}

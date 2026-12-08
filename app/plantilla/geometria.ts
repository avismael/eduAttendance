import { ALTO, ANCHO, type Elemento } from "@/lib/plantilla";

export type Punto = { x: number; y: number };
export type Esquina = "nw" | "ne" | "sw" | "se";
export type Operacion = "mover" | "girar" | Esquina;
export type Guia = { x?: number; y?: number };

export function modificadorSeleccion({ shiftKey, ctrlKey, metaKey }: {
  shiftKey: boolean; ctrlKey: boolean; metaKey: boolean;
}) {
  return shiftKey || ctrlKey || metaKey;
}

export const ZOOM_MINIMO = 0.25;
export const ZOOM_MAXIMO = 4;

export const limitar = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));

export function altoElemento(el: Elemento) {
  if (el.tipo === "forma" && el.forma === "linea") return el.grosor ?? 0.4;
  return el.h ?? (el.size ?? 2.4) * 1.15;
}

export function alinearEnTarjeta(
  el: Elemento,
  eje: "x" | "y",
  posicion: "inicio" | "centro" | "fin",
  alto = altoElemento(el),
): Partial<Elemento> {
  const angulo = rad(el.rotacion ?? 0);
  const ancho = el.w;
  const horizontal = eje === "x";
  const tamano = horizontal ? ancho : alto;
  const cruzado = horizontal ? alto : ancho;
  const visible = tamano * Math.abs(Math.cos(angulo)) + cruzado * Math.abs(Math.sin(angulo));
  const tarjeta = horizontal ? ANCHO : ALTO;
  const espacio = tarjeta - visible;
  const desplazamiento = { inicio: 0, centro: espacio / 2, fin: espacio };
  return { [eje]: preciso(desplazamiento[posicion] + (visible - tamano) / 2) };
}

export function dimensiones(el: Elemento, w: number, h: number): Partial<Elemento> {
  return el.tipo === "forma" && el.forma === "linea" ? { w, grosor: h } : { w, h };
}

const preciso = (n: number) => Math.round(n * 100) / 100;
const rad = (grados: number) => grados * Math.PI / 180;
const angulo = (p: Punto) => Math.atan2(p.y, p.x);

function rotar(p: Punto, a: number): Punto {
  return { x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) };
}

function ajustar(pos: number, ancho: number, total: number, margen: number, rejilla: readonly number[] = []) {
  const puntos = [
    { destino: 0, desfase: 0 },
    { destino: total / 2, desfase: ancho / 2 },
    { destino: total, desfase: ancho },
    ...rejilla.flatMap((destino) => [{ destino, desfase: 0 }, { destino, desfase: ancho }]),
  ];
  const cercano = puntos.reduce<(typeof puntos)[number] | undefined>((mejor, punto) => {
    const distancia = Math.abs(pos + punto.desfase - punto.destino);
    return distancia <= margen && (!mejor || distancia < Math.abs(pos + mejor.desfase - mejor.destino))
      ? punto : mejor;
  }, undefined);
  return cercano
    ? { pos: cercano.destino - cercano.desfase, guia: cercano.destino }
    : { pos };
}

export function transformar(
  el: Elemento,
  operacion: Operacion,
  inicio: Punto,
  puntero: Punto,
  magnetismo: number,
  restringir: boolean,
  alto = altoElemento(el),
  columnas: readonly number[] = [],
): { cambio: Partial<Elemento>; guia?: Guia } {
  const dx = puntero.x - inicio.x;
  const dy = puntero.y - inicio.y;
  if (!dx && !dy) return { cambio: {} };

  if (operacion === "mover") {
    const x = ajustar(el.x + dx, el.w, ANCHO, magnetismo, columnas);
    const y = ajustar(el.y + dy, alto, ALTO, magnetismo);
    return {
      cambio: { x: preciso(x.pos), y: preciso(y.pos) },
      guia: { x: x.guia, y: y.guia },
    };
  }

  if (operacion === "girar") {
    const centro = { x: el.x + el.w / 2, y: el.y + alto / 2 };
    const anterior = angulo({ x: inicio.x - centro.x, y: inicio.y - centro.y });
    const nuevo = angulo({ x: puntero.x - centro.x, y: puntero.y - centro.y });
    const grados = (el.rotacion ?? 0) + (nuevo - anterior) * 180 / Math.PI;
    const unidad = restringir ? 15 : 1;
    const giro = Math.round(grados / unidad) * unidad;
    return { cambio: { rotacion: ((giro % 360) + 540) % 360 - 180 } };
  }

  const ejeX = operacion.endsWith("e") ? 1 : -1;
  const ejeY = operacion.startsWith("s") ? 1 : -1;
  const giro = rad(el.rotacion ?? 0);
  const delta = rotar({ x: dx, y: dy }, -giro);
  const anchoNuevo = limitar(el.w + delta.x * ejeX, 2, ANCHO * 2);
  const esLinea = el.tipo === "forma" && el.forma === "linea";
  const altoNuevo = limitar(restringir && !esLinea
    ? alto * anchoNuevo / el.w
    : alto + delta.y * ejeY, esLinea ? 0.2 : 1, ALTO * 2);
  const centro = rotar({ x: ejeX * (anchoNuevo - el.w) / 2, y: ejeY * (altoNuevo - alto) / 2 }, giro);

  return {
    cambio: {
      x: preciso(el.x + (el.w - anchoNuevo) / 2 + centro.x),
      y: preciso(el.y + (alto - altoNuevo) / 2 + centro.y),
      ...dimensiones(el, preciso(anchoNuevo), preciso(altoNuevo)),
    },
  };
}

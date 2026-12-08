"use client";

import { RotateCw } from "lucide-react";
import { memo, useEffect, useLayoutEffect, useRef, useState, type Dispatch, type PointerEvent, type SetStateAction } from "react";
import { ALTO, ANCHO, columnasDe, type Elemento, type LayoutCara } from "@/lib/plantilla";
import { Contenido, estiloElemento, type DatosCarnet } from "../carnet/elemento";
import { altoElemento, limitar, modificadorSeleccion, transformar, ZOOM_MAXIMO, ZOOM_MINIMO, type Guia, type Operacion, type Punto } from "./geometria";
import s from "./editor.module.css";

const MM = 96 / 25.4;
const ESQUINAS = ["nw", "ne", "sw", "se"] as const;

const Pieza = memo(function Pieza({ el, datos, sello, qrSvg, editandoTexto }: {
  el: Elemento; datos: DatosCarnet; sello: string; qrSvg: string; editandoTexto: boolean;
}) {
  return (
    <div
      className={`${s.pieza} carnet-el el-${el.tipo === "variable" ? el.campo : el.tipo}`}
      data-elemento={el.id}
      data-bloqueado={el.bloqueado || undefined}
      data-editando-texto={editandoTexto || undefined}
      style={estiloElemento(el)}
    >
      <Contenido el={el} datos={datos} sello={sello} qrSvg={qrSvg} />
    </div>
  );
});

type Gesto = {
  el: Elemento;
  grupo: Elemento[];
  operacion: Operacion;
  puntero: number;
  inicio: Punto;
  rect: DOMRect;
  escala: number;
  bordeX: number;
  bordeY: number;
  alto: number;
};

function punto(evento: PointerEvent, g: Gesto): Punto {
  return {
    x: (evento.clientX - g.rect.left) / g.escala - g.bordeX,
    y: (evento.clientY - g.rect.top) / g.escala - g.bordeY,
  };
}

export default function Lienzo({
  layout, datos, qrSvg, seleccionado, seleccionar, confirmar, zoom, cambiarZoom, guias, vistaPrevia,
  modoTexto, cancelarTexto, crearTexto, seleccion, seleccionarVarios, moverSeleccion,
}: {
  layout: LayoutCara;
  datos: DatosCarnet;
  qrSvg: string;
  seleccionado: Elemento | null;
  seleccionar: (id: string | null, alternar?: boolean) => void;
  seleccion: Elemento[];
  seleccionarVarios: (ids: string[]) => void;
  moverSeleccion: (ids: string[], dx: number, dy: number) => void;
  confirmar: (id: string, cambio: Partial<Elemento>) => void;
  zoom: number | "ajuste";
  cambiarZoom: Dispatch<SetStateAction<number | "ajuste">>;
  guias: boolean;
  vistaPrevia: boolean;
  modoTexto: boolean;
  cancelarTexto: () => void;
  crearTexto: (caja: CajaTexto, texto: string) => void;
}) {
  const area = useRef<HTMLDivElement>(null);
  const arte = useRef<HTMLDivElement>(null);
  const gesto = useRef<Gesto | null>(null);
  const trazo = useRef<{ id: number; inicio: Punto } | null>(null);
  const recuadro = useRef<{ id: number; inicio: Punto; sumar: boolean } | null>(null);
  const arrastre = useRef<{ id: number; cursor: Punto; scroll: Punto } | null>(null);
  const [mano, setMano] = useState(false);
  const [moviendo, setMoviendo] = useState(false);
  const [marco, setMarco] = useState<CajaTexto | null>(null);
  const [marcoSeleccion, setMarcoSeleccion] = useState<CajaTexto | null>(null);
  const [escritura, setEscritura] = useState<CajaTexto | null>(null);
  const [idTexto, setIdTexto] = useState<string | null>(null);
  const descartarTexto = useRef(false);
  const anclaZoom = useRef<{ tarjeta: Punto; cursor: Punto } | null>(null);
  const centradoInicial = useRef(false);
  const frame = useRef(0);
  const [ajuste, setAjuste] = useState(1.5);
  const [temporal, setTemporal] = useState<{ elementos: Elemento[]; guia?: Guia } | null>(null);
  const escala = zoom === "ajuste" ? ajuste : zoom;
  const dibujar = (el: Elemento) => temporal?.elementos.find((pieza) => pieza.id === el.id) ?? el;
  const textoActivo = !vistaPrevia && !modoTexto
    ? layout.elementos.find((el) => el.id === idTexto && el.tipo === "texto" && !el.bloqueado)
    : undefined;
  const columnas = !vistaPrevia && layout.cuadricula?.visible ? columnasDe(layout.cuadricula) : [];
  const bordes = columnas.flatMap((columna) => [columna.inicio, columna.inicio + columna.ancho]);

  useEffect(() => {
    const caja = area.current;
    if (!caja) return;
    const medir = () => setAjuste(limitar(Math.min(
      (caja.clientWidth - 40) / (ANCHO * MM),
      (caja.clientHeight - 56) / (ALTO * MM),
    ), ZOOM_MINIMO, ZOOM_MAXIMO));
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(caja);
    return () => observador.disconnect();
  }, []);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  useEffect(() => {
    function presionar(evento: KeyboardEvent) {
      if (evento.code !== "Space" || evento.ctrlKey || evento.metaKey || evento.altKey) return;
      if (evento.target instanceof Element && (
        evento.target.closest("input, textarea, select, [contenteditable]") ||
        (evento.target.closest("button, summary, a[href]") && !area.current?.matches(":hover"))
      )) return;
      evento.preventDefault();
      setMano(true);
    }
    function soltar(evento: KeyboardEvent) {
      if (evento.code === "Space") setMano(false);
    }
    function reiniciar() {
      setMano(false);
      arrastre.current = null;
      setMoviendo(false);
    }
    window.addEventListener("keydown", presionar);
    window.addEventListener("keyup", soltar);
    window.addEventListener("blur", reiniciar);
    return () => {
      window.removeEventListener("keydown", presionar);
      window.removeEventListener("keyup", soltar);
      window.removeEventListener("blur", reiniciar);
    };
  }, []);

  useLayoutEffect(() => {
    const caja = area.current;
    const tarjeta = arte.current;
    const ancla = anclaZoom.current;
    anclaZoom.current = null;
    if (!caja || !tarjeta) return;
    if (zoom === "ajuste" || !centradoInicial.current) {
      caja.scrollTo((caja.scrollWidth - caja.clientWidth) / 2, (caja.scrollHeight - caja.clientHeight) / 2);
      centradoInicial.current = true;
    } else if (ancla) {
      const rect = tarjeta.getBoundingClientRect();
      caja.scrollBy({
        left: rect.left + ancla.tarjeta.x * rect.width - ancla.cursor.x,
        top: rect.top + ancla.tarjeta.y * rect.height - ancla.cursor.y,
        behavior: "instant",
      });
    }
  }, [escala, zoom]);

  useEffect(() => {
    const caja = area.current;
    if (!caja) return;

    function acercarConRueda(evento: WheelEvent) {
      if (!evento.ctrlKey && !evento.metaKey) return;
      evento.preventDefault();
      const tarjeta = arte.current;
      if (!caja || !tarjeta || gesto.current || trazo.current || recuadro.current || arrastre.current || !evento.deltaY) return;

      const unidad = evento.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
        : evento.deltaMode === WheelEvent.DOM_DELTA_PAGE ? caja.clientHeight : 1;
      const factor = Math.exp(-evento.deltaY * unidad * 0.002);
      if (limitar(escala * factor, ZOOM_MINIMO, ZOOM_MAXIMO) === escala) return;

      const rect = tarjeta.getBoundingClientRect();
      anclaZoom.current = {
        cursor: { x: evento.clientX, y: evento.clientY },
        tarjeta: {
          x: (evento.clientX - rect.left) / rect.width,
          y: (evento.clientY - rect.top) / rect.height,
        },
      };
      cambiarZoom((anterior) => limitar(
        (anterior === "ajuste" ? ajuste : anterior) * factor, ZOOM_MINIMO, ZOOM_MAXIMO,
      ));
    }

    caja.addEventListener("wheel", acercarConRueda, { passive: false });
    return () => caja.removeEventListener("wheel", acercarConRueda);
  }, [ajuste, cambiarZoom, escala]);

  function iniciar(evento: PointerEvent<HTMLDivElement>) {
    const tarjeta = arte.current;
    if (!tarjeta || vistaPrevia || mano || !evento.isPrimary || evento.button !== 0 || gesto.current || recuadro.current) return;
    if (escritura || textoActivo) return;
    if (modoTexto) {
      evento.preventDefault();
      tarjeta.focus({ preventScroll: true });
      tarjeta.setPointerCapture(evento.pointerId);
      trazo.current = { id: evento.pointerId, inicio: puntoTexto(evento, tarjeta) };
      return;
    }
    const destino = evento.target as Element;
    const control = destino.closest<HTMLElement>("[data-operacion]");
    const pieza = destino.closest<HTMLElement>("[data-elemento]");
    const el = control ? seleccionado : layout.elementos.find((e) => e.id === pieza?.dataset.elemento);
    evento.preventDefault();
    tarjeta.focus({ preventScroll: true });
    if (!el) {
      iniciarRecuadro(evento, tarjeta);
      return;
    }
    if (!control && modificadorSeleccion(evento)) {
      seleccionar(el.id, true);
      return;
    }
    const conservaGrupo = !control && seleccion.some((e) => e.id === el.id);
    if (!conservaGrupo || el.bloqueado) seleccionar(el.id);
    if (el.bloqueado) return;

    (el.tipo === "texto" && !control && pieza ? pieza : tarjeta).setPointerCapture(evento.pointerId);
    const g: Gesto = {
      el,
      grupo: conservaGrupo ? seleccion.filter((e) => !e.bloqueado) : [el],
      puntero: evento.pointerId,
      operacion: (control?.dataset.operacion as Operacion | undefined) ?? "mover",
      inicio: { x: 0, y: 0 },
      rect: tarjeta.getBoundingClientRect(),
      escala: MM * escala,
      bordeX: tarjeta.clientLeft / MM,
      bordeY: tarjeta.clientTop / MM,
      alto: altoElemento(el),
    };
    g.inicio = punto(evento, g);
    gesto.current = g;
  }

  function resultado(evento: PointerEvent, g: Gesto) {
    return transformar(g.el, g.operacion, g.inicio, punto(evento, g),
      guias ? 6 / g.escala : 0, evento.shiftKey, g.alto, guias ? bordes : []);
  }

  function mover(evento: PointerEvent<HTMLDivElement>) {
    if (recuadro.current?.id === evento.pointerId && arte.current) {
      setMarcoSeleccion(rectanguloSeleccion(recuadro.current.inicio, puntoTexto(evento, arte.current)));
      return;
    }
    if (trazo.current?.id === evento.pointerId && arte.current) {
      setMarco(cajaTexto(trazo.current.inicio, puntoTexto(evento, arte.current)));
      return;
    }
    const g = gesto.current;
    if (g?.puntero !== evento.pointerId) return;
    const { cambio, guia } = resultado(evento, g);
    const elementos = g.grupo.length > 1
      ? g.grupo.map((el) => ({
        ...el, x: el.x + (cambio.x ?? g.el.x) - g.el.x, y: el.y + (cambio.y ?? g.el.y) - g.el.y,
      }))
      : [{ ...g.el, ...cambio }];
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => setTemporal({ elementos, guia }));
  }

  function terminar(evento: PointerEvent<HTMLDivElement>, aplicar: boolean) {
    const seleccionando = recuadro.current;
    if (seleccionando?.id === evento.pointerId) {
      recuadro.current = null;
      setMarcoSeleccion(null);
      if (aplicar && arte.current) completarRecuadro(evento, arte.current, seleccionando);
      return;
    }
    const boceto = trazo.current;
    if (boceto?.id === evento.pointerId) {
      trazo.current = null;
      setMarco(null);
      if (aplicar && arte.current && modoTexto) {
        descartarTexto.current = false;
        const caja = cajaTexto(boceto.inicio, puntoTexto(evento, arte.current));
        const x = limitar(boceto.inicio.x, 0, ANCHO - 2);
        setEscritura(caja ?? { x, y: limitar(boceto.inicio.y, 0, ALTO - 4), w: Math.min(34, ANCHO - x) });
      }
      return;
    }
    const g = gesto.current;
    if (g?.puntero !== evento.pointerId) return;
    gesto.current = null;
    cancelAnimationFrame(frame.current);
    setTemporal(null);
    if (!aplicar) return;
    const { cambio } = resultado(evento, g);
    if (!Object.keys(cambio).length && g.operacion === "mover") seleccionar(g.el.id);
    else if (g.grupo.length > 1) {
      moverSeleccion(g.grupo.map((el) => el.id), (cambio.x ?? g.el.x) - g.el.x, (cambio.y ?? g.el.y) - g.el.y);
    } else confirmar(g.el.id, cambio);
  }

  function iniciarRecuadro(evento: PointerEvent<HTMLDivElement>, tarjeta: HTMLDivElement) {
    evento.currentTarget.setPointerCapture(evento.pointerId);
    recuadro.current = { id: evento.pointerId, inicio: puntoTexto(evento, tarjeta), sumar: modificadorSeleccion(evento) };
  }

  function rectanguloSeleccion(inicio: Punto, fin: Punto): CajaTexto | null {
    const w = Math.abs(fin.x - inicio.x);
    const h = Math.abs(fin.y - inicio.y);
    if (Math.hypot(w, h) * MM * escala < 5) return null;
    return { x: Math.min(inicio.x, fin.x), y: Math.min(inicio.y, fin.y), w, h };
  }

  function completarRecuadro(evento: PointerEvent, tarjeta: HTMLDivElement, inicio: { inicio: Punto; sumar: boolean }) {
    const caja = rectanguloSeleccion(inicio.inicio, puntoTexto(evento, tarjeta));
    const ids = inicio.sumar ? new Set(seleccion.map((el) => el.id)) : new Set<string>();
    if (caja) {
      const rect = tarjeta.getBoundingClientRect();
      const factor = MM * escala;
      const x = rect.left + tarjeta.clientLeft * escala + caja.x * factor;
      const y = rect.top + tarjeta.clientTop * escala + caja.y * factor;
      for (const pieza of tarjeta.querySelectorAll<HTMLElement>("[data-elemento]:not([data-bloqueado])")) {
        const limites = pieza.getBoundingClientRect();
        if (limites.left <= x + caja.w * factor && limites.right >= x &&
            limites.top <= y + (caja.h ?? 0) * factor && limites.bottom >= y && pieza.dataset.elemento) {
          ids.add(pieza.dataset.elemento);
        }
      }
    }
    seleccionarVarios([...ids]);
  }

  function puntoTexto(evento: PointerEvent, tarjeta: HTMLDivElement): Punto {
    const rect = tarjeta.getBoundingClientRect();
    return {
      x: limitar((evento.clientX - rect.left) / (MM * escala) - tarjeta.clientLeft / MM, 0, ANCHO),
      y: limitar((evento.clientY - rect.top) / (MM * escala) - tarjeta.clientTop / MM, 0, ALTO),
    };
  }

  function cajaTexto(inicio: Punto, fin: Punto): CajaTexto | null {
    const w = Math.abs(fin.x - inicio.x);
    const h = Math.abs(fin.y - inicio.y);
    if (Math.hypot(w, h) * MM * escala < 5) return null;
    const x = Math.min(inicio.x, fin.x, ANCHO - 2);
    const y = Math.min(inicio.y, fin.y, ALTO - 4);
    return { x, y, w: Math.max(2, w), h: Math.max(4, h) };
  }

  function terminarArea(evento: PointerEvent<HTMLDivElement>, aplicar: boolean) {
    if (evento.target === evento.currentTarget && recuadro.current) terminar(evento, aplicar);
    if (arrastre.current?.id !== evento.pointerId) return;
    arrastre.current = null;
    setMoviendo(false);
  }

  return (
    <div className={s.lienzo} ref={area} aria-label="Área de trabajo del carnet"
      data-modo={moviendo ? "moviendo" : mano ? "mano" : modoTexto && !escritura ? "texto" : undefined}
      onPointerDownCapture={(evento) => {
        if (!mano || !evento.isPrimary || evento.button !== 0 || gesto.current || trazo.current || recuadro.current) return;
        evento.preventDefault();
        evento.stopPropagation();
        const caja = evento.currentTarget;
        caja.setPointerCapture(evento.pointerId);
        arrastre.current = {
          id: evento.pointerId,
          cursor: { x: evento.clientX, y: evento.clientY },
          scroll: { x: caja.scrollLeft, y: caja.scrollTop },
        };
        setMoviendo(true);
      }}
      onPointerMove={(evento) => {
        if (evento.target === evento.currentTarget && recuadro.current) mover(evento);
        const g = arrastre.current;
        if (g?.id !== evento.pointerId) return;
        evento.currentTarget.scrollTo(g.scroll.x + g.cursor.x - evento.clientX, g.scroll.y + g.cursor.y - evento.clientY);
      }}
      onPointerDown={(evento) => {
        const tarjeta = arte.current;
        if (!tarjeta || tarjeta.contains(evento.target as Node) || vistaPrevia || mano || modoTexto ||
            escritura || textoActivo || gesto.current || recuadro.current ||
            !evento.isPrimary || evento.pointerType !== "mouse" || evento.button !== 0) return;
        evento.preventDefault();
        tarjeta.focus({ preventScroll: true });
        iniciarRecuadro(evento, tarjeta);
      }}
      onPointerUp={(evento) => terminarArea(evento, true)}
      onPointerCancel={(evento) => terminarArea(evento, false)}
      onLostPointerCapture={(evento) => terminarArea(evento, false)}
    >
      <div className={s.centrado}>
        <div className={s.medida} style={{ width: ANCHO * MM * escala, height: ALTO * MM * escala }}>
          <div
            className={`carnet ${s.arte}`}
            ref={arte}
            role="region"
            aria-label="Lienzo del carnet"
            tabIndex={vistaPrevia ? undefined : 0}
            data-preview={vistaPrevia || undefined}
            style={{
              width: `${ANCHO}mm`,
              height: `${ALTO}mm`,
              transform: `scale(${escala})`,
              background: layout.fondo,
              color: layout.tinta,
              borderColor: layout.sello,
            }}
            onPointerDown={iniciar}
            onContextMenu={(evento) => {
              if (!vistaPrevia && evento.ctrlKey && (evento.target as Element).closest("[data-elemento]")) {
                evento.preventDefault();
              }
            }}
            onDoubleClick={(evento) => {
              if (vistaPrevia || modoTexto || mano || textoActivo) return;
              const pieza = (evento.target as Element).closest<HTMLElement>("[data-elemento]");
              const el = layout.elementos.find((elemento) => elemento.id === pieza?.dataset.elemento);
              if (el?.tipo !== "texto" || el.bloqueado) return;
              descartarTexto.current = false;
              seleccionar(el.id);
              setIdTexto(el.id);
            }}
            onKeyDown={(evento) => {
              if (evento.target !== evento.currentTarget || vistaPrevia || escritura) return;
              if (!modoTexto && evento.key === "Enter" && seleccionado?.tipo === "texto" && !seleccionado.bloqueado) {
                evento.preventDefault();
                descartarTexto.current = false;
                setIdTexto(seleccionado.id);
                return;
              }
              if (!modoTexto || !["Enter", "Escape"].includes(evento.key)) return;
              evento.preventDefault();
              if (evento.key === "Escape") cancelarTexto();
              else {
                descartarTexto.current = false;
                setEscritura({ x: (ANCHO - 34) / 2, y: (ALTO - 4) / 2, w: 34 });
              }
            }}
            onPointerMove={mover}
            onPointerUp={(evento) => terminar(evento, true)}
            onPointerCancel={(evento) => terminar(evento, false)}
            onLostPointerCapture={(evento) => terminar(evento, false)}
          >
            {layout.fondoImagen && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="carnet-fondo" src={`/api/plantilla/${layout.fondoImagen}`} alt="" draggable={false} />
            )}
            {layout.elementos.map((el) => (
              <Pieza key={el.id} el={dibujar(el)} datos={datos} sello={layout.sello} qrSvg={qrSvg}
                editandoTexto={textoActivo?.id === el.id} />
            ))}
            {columnas.length > 0 && (
              <div className={s.columnas} aria-hidden="true" data-columnas="">
                {columnas.map(({ inicio, ancho }) => (
                  <span key={inicio} style={{ left: `${inicio}mm`, width: `${ancho}mm` }} />
                ))}
              </div>
            )}
            {!vistaPrevia && !modoTexto && !textoActivo && seleccion.map(dibujar).map((sel) => (
              <div key={sel.id} className={s.seleccion} data-bloqueado={sel.bloqueado || undefined} style={{
                left: `${sel.x}mm`, top: `${sel.y}mm`, width: `${sel.w}mm`,
                height: `${altoElemento(sel)}mm`, transform: `rotate(${sel.rotacion ?? 0}deg)`,
                "--editor-escala": escala,
              } as React.CSSProperties}>
                {seleccionado && !sel.bloqueado && ESQUINAS.map((esquina) => <span key={esquina} data-operacion={esquina} />)}
                {seleccionado && !sel.bloqueado && <span data-operacion="girar"><RotateCw size={12} aria-hidden="true" /></span>}
              </div>
            ))}
            {marcoSeleccion && <div className={s.marcoTexto} aria-hidden="true" style={posicionTexto(marcoSeleccion)} />}
            {modoTexto && marco && <div className={s.marcoTexto} style={posicionTexto(marco)} />}
            {textoActivo && (
              <textarea
                key={textoActivo.id}
                autoFocus
                rows={1}
                aria-label="Editar texto en el lienzo"
                className={`${s.escribirTexto} ${s.editarTexto}`}
                style={estiloElemento(textoActivo)}
                defaultValue={textoActivo.texto ?? ""}
                onFocus={(evento) => {
                  const entrada = evento.currentTarget;
                  entrada.setSelectionRange(entrada.value.length, entrada.value.length);
                }}
                onPointerDown={(evento) => evento.stopPropagation()}
                onKeyDown={(evento) => {
                  if (evento.nativeEvent.isComposing) return;
                  const cancelar = evento.key === "Escape";
                  if (!cancelar && !(evento.key === "Enter" && (evento.ctrlKey || evento.metaKey))) return;
                  evento.preventDefault();
                  descartarTexto.current = cancelar;
                  arte.current?.focus({ preventScroll: true });
                }}
                onBlur={(evento) => {
                  if (!descartarTexto.current) confirmar(textoActivo.id, { texto: evento.currentTarget.value });
                  setIdTexto(null);
                }}
              />
            )}
            {modoTexto && escritura && (
              <textarea
                autoFocus
                aria-label={escritura.h ? "Escribir párrafo" : "Escribir texto"}
                className={s.escribirTexto}
                rows={escritura.h ? undefined : 1}
                style={posicionTexto(escritura)}
                onPointerDown={(e) => e.stopPropagation()}
                onKeyDown={(evento) => {
                  if (evento.nativeEvent.isComposing) return;
                  if (evento.key === "Escape") {
                    descartarTexto.current = true;
                    evento.currentTarget.blur();
                  } else if (evento.key === "Enter" && (!escritura.h || evento.ctrlKey || evento.metaKey)) {
                    evento.preventDefault();
                    evento.currentTarget.blur();
                  }
                }}
                onBlur={(evento) => {
                  const texto = evento.currentTarget.value;
                  setEscritura(null);
                  if (!descartarTexto.current && texto.trim()) crearTexto(escritura, texto);
                  else cancelarTexto();
                }}
              />
            )}
            {temporal?.guia?.x !== undefined && <span className={s.guiaVertical} style={{ left: `${temporal.guia.x}mm` }} />}
            {temporal?.guia?.y !== undefined && <span className={s.guiaHorizontal} style={{ top: `${temporal.guia.y}mm` }} />}
          </div>
        </div>
      </div>
    </div>
  );
}

type CajaTexto = { x: number; y: number; w: number; h?: number };

function posicionTexto({ x, y, w, h }: CajaTexto) {
  return { left: `${x}mm`, top: `${y}mm`, width: `${w}mm`, height: `${h ?? 4}mm` };
}

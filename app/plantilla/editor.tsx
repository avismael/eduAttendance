"use client";

import {
  ArrowDown, ArrowLeft, ArrowUp, ChevronDown, Circle, Copy, Eye, EyeOff,
  Columns3, FileType, ImagePlus, Layers, Lock, Magnet, Maximize, Minus, Palette,
  PanelRightClose, PanelRightOpen, Redo2, Save, Shapes, Square, Trash2,
  Type, Undo2, Unlock, Move,
} from "lucide-react";
import { useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import {
  ETIQUETAS, elementosBase, normalizarCuadricula, nuevoId, reversoBase,
  type Cara, type Cuadricula, type Elemento, type Forma, type Layout, type LayoutCara, type VariableId,
} from "@/lib/plantilla";
import { quitarFondoPorColor, reducirImagen } from "@/lib/imagen";
import { esFuenteArchivo, estiloFuentes, type FuenteArchivo } from "@/lib/fuentes-carnet";
import type { DatosCarnet } from "../carnet/elemento";
import { subirFondo } from "./acciones";
import { useDiseno } from "./diseno";
import { alinearEnTarjeta, modificadorSeleccion, ZOOM_MAXIMO, ZOOM_MINIMO } from "./geometria";
import BibliotecaFuentes from "./fuentes";
import Lienzo from "./lienzo";
import { Alineacion, AparienciaForma, Numero, Propiedades, TamanoElemento, Tipografia } from "./propiedades";
import s from "./editor.module.css";

const EJEMPLO = {
  nombre: "Méndez, Karla",
  seccion: "1° A · Contaduría",
  nie: "12583047",
  jornada: "completa",
  iniciales: "KM",
  fotoUrl: null,
  codigo: "M3F8-MGMC",
};

const FORMAS = [
  ["rectangulo", "Rectángulo", Square],
  ["circulo", "Círculo", Circle],
  ["linea", "Línea", Minus],
] as const;

const HERRAMIENTAS = [
  ["elementos", "Elementos", Shapes],
  ["fondo", "Fondo", Palette],
  ["fuentes", "Fuentes", FileType],
  ["guias", "Guías", Columns3],
] as const;
type Herramienta = (typeof HERRAMIENTAS)[number][0];

function nombreDe(el: Elemento): string {
  if (el.tipo === "texto") return (el.texto ?? "").trim() || "Texto";
  if (el.tipo === "imagen") return "Imagen";
  if (el.tipo === "forma") return FORMAS.find(([forma]) => forma === el.forma)?.[1] ?? "Forma";
  return ETIQUETAS[el.campo ?? "nombre"];
}

export default function Editor({ inicial, plantillaId, revision, qrSvg, institucion, siglas, anio, fuentesIniciales }: {
  inicial: Layout; plantillaId: string | null; revision: string; qrSvg: string;
  institucion: string; siglas: string; anio: number;
  fuentesIniciales: FuenteArchivo[];
}) {
  const datos = useMemo<DatosCarnet>(() => ({ ...EJEMPLO, institucion, siglas, anio }), [institucion, siglas, anio]);
  const { layout: diseno, editar: editarDiseno, deshacer, rehacer, puedeDeshacer, puedeRehacer, modificado, guardado, guardar } =
    useDiseno(inicial, plantillaId, revision);
  const [cara, setCara] = useState<Cara>("frente");
  const layout = cara === "frente" ? diseno : diseno.reverso;
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [zoom, setZoom] = useState<number | "ajuste">("ajuste");
  const [guias, setGuias] = useState(true);
  const [vistaPrevia, setVistaPrevia] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [errorImagen, setErrorImagen] = useState("");
  const [modoTexto, setModoTexto] = useState(false);
  const [colorFondoImagen, setColorFondoImagen] = useState("#ffffff");
  const [toleranciaFondo, setToleranciaFondo] = useState(36);
  const [herramienta, setHerramienta] = useState<Herramienta | null>("elementos");
  const [inspectorAbierto, setInspectorAbierto] = useState(true);
  const [fuentes, setFuentes] = useState(fuentesIniciales);
  const estudio = useRef<HTMLElement>(null);
  const archivoImagen = useRef<HTMLInputElement>(null);
  const archivoFondo = useRef<HTMLInputElement>(null);
  const capaArrastrada = useRef<string | null>(null);

  const visible = layout ?? reversoBase();
  const seleccionados = visible.elementos.filter((el) => seleccion.includes(el.id));
  const sel = seleccionados.length === 1 ? seleccionados[0] : null;
  const indice = sel ? visible.elementos.indexOf(sel) : -1;
  const editable = !vistaPrevia && !!plantillaId && guardado.estado !== "conflicto";
  const editando = editable && !!layout;
  const historialEditable = editable && !subiendo;
  const puedeEditar = editando && !!sel && !sel.bloqueado;
  const puedeBorrar = editando && seleccionados.some((el) => !el.bloqueado);
  const esTexto = sel?.tipo === "texto" || sel?.tipo === "variable";
  const libres = (Object.keys(ETIQUETAS) as VariableId[]).filter(
    (campo) => !visible.elementos.some((el) => el.campo === campo),
  );
  const estilosDeFuentes = estiloFuentes([
    ...fuentes,
    ...visible.elementos.map((el) => el.fuente).filter(esFuenteArchivo),
  ]);

  function editar(cambiar: (l: LayoutCara) => LayoutCara) {
    editarDiseno((d) => {
      if (cara === "frente") return cambiar(d) as Layout;
      if (!d.reverso) return d;
      const reverso = cambiar(d.reverso);
      return reverso === d.reverso ? d : { ...d, reverso };
    });
  }

  function cambiarCara(nueva: Cara) {
    if (nueva === cara) return;
    setCara(nueva);
    setModoTexto(false);
    seleccionar(null);
  }

  function seleccionar(id: string | null, alternar = false) {
    setSeleccion((actual) => {
      if (!id) return [];
      if (!alternar) return [id];
      return actual.includes(id) ? actual.filter((valor) => valor !== id) : [...actual, id];
    });
  }

  function moverSeleccion(ids: readonly string[], dx: number, dy: number) {
    if (!dx && !dy) return;
    editar((l) => ({
      ...l,
      elementos: l.elementos.map((el) => ids.includes(el.id) && !el.bloqueado
        ? { ...el, x: Math.round((el.x + dx) * 100) / 100, y: Math.round((el.y + dy) * 100) / 100 }
        : el),
    }));
  }

  function cambiarCuadricula(cambio: Partial<Cuadricula>) {
    editar((l) => ({
      ...l,
      cuadricula: normalizarCuadricula({ ...l.cuadricula, ...cambio }),
    }));
  }

  function actualizar(id: string, cambio: Partial<Elemento>) {
    editar((l) => {
      const actual = l.elementos.find((el) => el.id === id);
      if (!actual || Object.entries(cambio).every(([clave, valor]) => actual[clave as keyof Elemento] === valor)) return l;
      return { ...l, elementos: l.elementos.map((el) => el.id === id ? { ...el, ...cambio } : el) };
    });
  }

  function agregar(el: Omit<Elemento, "id">) {
    const nuevo = { ...el, id: nuevoId() };
    editar((l) => ({ ...l, elementos: [...l.elementos, nuevo] }));
    seleccionar(nuevo.id);
  }

  function agregarForma(forma: Forma) {
    agregar({
      tipo: "forma", forma, x: 6, y: 38, w: forma === "circulo" ? 12 : 24,
      h: forma === "linea" ? undefined : 12, relleno: visible.sello, radio: 1, grosor: 0.4,
    });
  }

  function agregarVariable(campo: VariableId) {
    const base = elementosBase().find((el) => el.campo === campo);
    if (base) agregar(base);
  }

  function duplicar() {
    if (!sel || !puedeEditar) return;
    agregar({ ...sel, x: sel.x + 2, y: sel.y + 2 });
  }

  function eliminar() {
    if (!puedeBorrar) return;
    editar((l) => ({ ...l, elementos: l.elementos.filter((el) => el.bloqueado || !seleccion.includes(el.id)) }));
    setSeleccion(seleccionados.filter((el) => el.bloqueado).map((el) => el.id));
  }

  function ordenar(id: string, destino: number) {
    editar((l) => {
      const elementos = [...l.elementos];
      const desde = elementos.findIndex((el) => el.id === id);
      if (desde < 0 || destino < 0 || destino >= elementos.length ||
          desde === destino || elementos[desde].bloqueado) return l;
      elementos.splice(destino, 0, ...elementos.splice(desde, 1));
      return { ...l, elementos };
    });
  }

  async function cargar(evento: ChangeEvent<HTMLInputElement>, fondo: boolean) {
    const img = evento.target.files?.[0];
    evento.target.value = "";
    if (!img || subiendo) return;
    setSubiendo(true);
    setErrorImagen("");
    try {
      const reducida = await reducirImagen(img, 2048, true);
      const form = new FormData();
      form.append("fondo", new File([reducida], "imagen", { type: reducida.type }));
      const respuesta = await subirFondo(null, form);
      if (!respuesta?.archivo) {
        setErrorImagen(respuesta?.error ?? "No se pudo subir la imagen.");
        return;
      }
      const archivo = respuesta.archivo;
      if (fondo) editar((l) => ({ ...l, fondoImagen: archivo }));
      else agregar({ tipo: "imagen", archivo, x: 6, y: 38, w: 24, h: 18 });
    } catch {
      setErrorImagen("No se pudo cargar la imagen.");
    } finally {
      setSubiendo(false);
    }
  }

  async function quitarFondoImagen() {
    if (!puedeEditar || !sel?.archivo || sel.tipo !== "imagen" || subiendo) return;
    const { id, archivo } = sel;
    setSubiendo(true);
    setErrorImagen("");
    try {
      const respuesta = await fetch(`/api/plantilla/${encodeURIComponent(archivo)}`);
      if (!respuesta.ok) throw new Error("No se pudo leer la imagen");
      const recorte = await quitarFondoPorColor(await respuesta.blob(), colorFondoImagen, toleranciaFondo);
      if (!recorte) {
        setErrorImagen("No se encontró ese color en el borde. Prueba otro color o ajusta la tolerancia.");
        return;
      }
      const form = new FormData();
      form.append("fondo", recorte, "recorte.png");
      const resultado = await subirFondo(null, form);
      if (!resultado?.archivo) {
        setErrorImagen(resultado?.error ?? "No se pudo guardar el recorte.");
        return;
      }
      editar((l) => ({
        ...l,
        elementos: l.elementos.map((el) =>
          el.id === id && el.archivo === archivo && !el.bloqueado ? { ...el, archivo: resultado.archivo } : el),
      }));
    } catch {
      setErrorImagen("No se pudo quitar el fondo de la imagen.");
    } finally {
      setSubiendo(false);
    }
  }

  function teclado(evento: KeyboardEvent<HTMLElement>) {
    if (!editable) return;
    const blanco = evento.target as HTMLElement;
    if (blanco.closest("input, textarea, select, [contenteditable]")) return;
    const tecla = evento.key.toLowerCase();
    const comando = evento.ctrlKey || evento.metaKey;

    if (comando && tecla === "z") {
      if (!historialEditable) return;
      evento.preventDefault();
      if (evento.shiftKey) rehacer();
      else deshacer();
    } else if (comando && tecla === "d" && puedeEditar) {
      evento.preventDefault();
      duplicar();
    } else if (tecla === "escape") {
      setModoTexto(false);
      seleccionar(null);
    } else if (puedeBorrar && (tecla === "delete" || tecla === "backspace")) {
      evento.preventDefault();
      eliminar();
    } else if (puedeBorrar && blanco.getAttribute("role") === "region" && tecla.startsWith("arrow")) {
      const paso = evento.shiftKey ? 2 : 0.5;
      const dx = tecla === "arrowleft" ? -paso : tecla === "arrowright" ? paso : 0;
      const dy = tecla === "arrowup" ? -paso : tecla === "arrowdown" ? paso : 0;
      evento.preventDefault();
      moverSeleccion(seleccion, dx, dy);
    }
  }

  const mensaje = !plantillaId
    ? "No hay una plantilla publicada."
    : guardado.estado === "guardando"
      ? "Guardando…"
      : guardado.error ?? (modificado ? "Cambios pendientes" : "Plantilla guardada");

  return (
    <main className={s.editor} ref={estudio} onKeyDown={teclado}>
      {estilosDeFuentes && <style>{estilosDeFuentes}</style>}
      <header className={s.cabecera}>
        <a href="/" className={s.volver}><ArrowLeft size={18} aria-hidden="true" /><span>Panel</span></a>
        <div className={s.titulo}>
          <h1>Plantilla del carnet</h1>
          <p>{institucion}</p>
        </div>
        <div className={s.grupo} role="group" aria-label="Historial">
          <button type="button" disabled={!historialEditable || !puedeDeshacer} onClick={deshacer} title="Deshacer (Ctrl/⌘+Z)" aria-label="Deshacer"><Undo2 size={19} /></button>
          <button type="button" disabled={!historialEditable || !puedeRehacer} onClick={rehacer} title="Rehacer (Ctrl/⌘+Mayús+Z)" aria-label="Rehacer"><Redo2 size={19} /></button>
        </div>
        <div className={s.guardado}>
          <span role={guardado.error ? "alert" : "status"}>{mensaje}</span>
          <button type="button" className={s.primario} onClick={guardar} disabled={!plantillaId || !modificado || guardado.estado === "guardando" || guardado.estado === "conflicto"}>
            <Save size={17} aria-hidden="true" /> Guardar plantilla
          </button>
        </div>
      </header>

      <div
        className={s.taller}
        data-preview={vistaPrevia || undefined}
        data-herramientas={herramienta ? "abierto" : undefined}
        data-inspector={inspectorAbierto ? "abierto" : undefined}
      >
        <div className={s.riel} role="group" aria-label="Paneles de herramientas">
          {HERRAMIENTAS.map(([id, titulo, Icono]) => (
            <button
              key={id}
              type="button"
              aria-expanded={herramienta === id}
              aria-controls={`herramienta-${id}`}
              title={titulo}
              onClick={() => setHerramienta(herramienta === id ? null : id)}
            >
              <Icono size={19} aria-hidden="true" /> {titulo}
            </button>
          ))}
        </div>

        <aside className={s.herramientas} aria-label="Herramientas del diseño" hidden={!herramienta}>
          <fieldset id="herramienta-elementos" hidden={herramienta !== "elementos"} className={s.seccion} disabled={!editando}>
            <legend>Agregar al carnet</legend>
            <div className={s.elementos}>
              <button type="button" aria-pressed={modoTexto} onClick={() => {
                setModoTexto(!modoTexto);
                estudio.current?.querySelector<HTMLElement>('[aria-label="Lienzo del carnet"]')?.focus({ preventScroll: true });
              }}><Type size={17} /> Texto</button>
              <button type="button" disabled={subiendo} onClick={() => archivoImagen.current?.click()}><ImagePlus size={17} /> Imagen</button>
              {FORMAS.map(([forma, etiqueta, Icono]) => (
                <button key={forma} type="button" onClick={() => agregarForma(forma)}><Icono size={17} /> {etiqueta}</button>
              ))}
            </div>
            <div className={s.campo}>
              <label htmlFor="dato-carnet">Datos del carnet</label>
              <select id="dato-carnet" value="" disabled={!libres.length} onChange={(e) => agregarVariable(e.target.value as VariableId)}>
                <option value="">Agregar dato…</option>
                {libres.map((campo) => <option key={campo} value={campo}>{ETIQUETAS[campo]}</option>)}
              </select>
            </div>
          </fieldset>

          <fieldset id="herramienta-fondo" hidden={herramienta !== "fondo"} className={s.seccion} disabled={!editando}>
            <legend>Fondo y marca</legend>
            <div className={s.colores}>
              {([["fondo", "Fondo"], ["tinta", "Tinta"], ["sello", "Sello"]] as const).map(([clave, etiqueta]) => (
                <label key={clave} className={s.campo}>{etiqueta}
                  <input type="color" value={visible[clave]} onChange={(e) => {
                    const color = e.target.value;
                    editar((l) => ({ ...l, [clave]: color }));
                  }} />
                </label>
              ))}
            </div>
            <button type="button" disabled={subiendo} onClick={() => archivoFondo.current?.click()}><ImagePlus size={17} /> {visible.fondoImagen ? "Cambiar fondo" : "Subir fondo"}</button>
            {visible.fondoImagen && <button type="button" onClick={() => editar((l) => ({ ...l, fondoImagen: null }))}>Quitar imagen de fondo</button>}
          </fieldset>
          <div id="herramienta-fuentes" hidden={herramienta !== "fuentes"}>
            <BibliotecaFuentes
              archivos={fuentes}
              instalada={(archivo) => setFuentes((actuales) => actuales.includes(archivo)
                ? actuales : [...actuales, archivo].sort((a, b) => a.localeCompare(b)))}
              aplicar={sel && esTexto && puedeEditar
                ? (fuente) => actualizar(sel.id, { fuente })
                : undefined}
            />
          </div>
          <fieldset id="herramienta-guias" className={s.seccion} hidden={herramienta !== "guias"} disabled={!editando}>
            <legend>Columnas de diseño</legend>
            <label className={s.check}>
              <input
                type="checkbox"
                checked={visible.cuadricula?.visible ?? false}
                onChange={(evento) => cambiarCuadricula({ visible: evento.target.checked })}
              />
              Mostrar columnas
            </label>
            {visible.cuadricula?.visible && (
              <>
                <Numero etiqueta="Cantidad" valor={visible.cuadricula.columnas} min={1} max={12} paso={1} cambiar={(columnas) => cambiarCuadricula({ columnas })} />
                <Numero etiqueta="Margen (mm)" valor={visible.cuadricula.margen} min={0} max={20} cambiar={(margen) => cambiarCuadricula({ margen })} />
                <Numero etiqueta="Separación (mm)" valor={visible.cuadricula.separacion} min={0} max={10} cambiar={(separacion) => cambiarCuadricula({ separacion })} />
              </>
            )}
            <p className={s.ayuda}>Las columnas son propias de esta cara y no aparecen en las descargas.</p>
          </fieldset>
          <input ref={archivoImagen} type="file" accept="image/*" hidden onChange={(e) => cargar(e, false)} />
          <input ref={archivoFondo} type="file" accept="image/*" hidden onChange={(e) => cargar(e, true)} />
        </aside>

        <section className={s.centro} aria-label="Editor de plantilla">
          <div className={s.caras} role="group" aria-label="Cara del carnet">
            <button type="button" disabled={subiendo} aria-pressed={cara === "frente"} onClick={() => cambiarCara("frente")}>Frente</button>
            <button type="button" disabled={subiendo} aria-pressed={cara === "reverso"} onClick={() => cambiarCara("reverso")}>Reverso</button>
          </div>
          <div className={s.contextual} aria-label="Barra de edición">
            {modoTexto && editando ? (
              <p role="status">Haz clic para ubicar texto o arrastra para dibujar un párrafo. Esc cancela.</p>
            ) : sel && editando ? (
              <fieldset className={s.ajustesElemento} key={`${cara}:${sel.id}`} disabled={sel.bloqueado}>
                <legend className="sr-only">Tamaño y apariencia de {nombreDe(sel)}</legend>
                <TamanoElemento el={sel} cambiar={(cambio) => actualizar(sel.id, cambio)} />
                {sel.tipo === "forma" && (
                  <AparienciaForma el={sel} sello={visible.sello} cambiar={(cambio) => actualizar(sel.id, cambio)} />
                )}
                {esTexto && (
                  <Tipografia el={sel} tinta={visible.tinta} fuentes={fuentes} cambiar={(cambio) => actualizar(sel.id, cambio)} />
                )}
                {sel.tipo === "imagen" && (
                  <>
                    <label className={s.campo}>Color a quitar
                      <input type="color" value={colorFondoImagen} onChange={(e) => setColorFondoImagen(e.target.value)} />
                    </label>
                    <label className={s.campo}>Tolerancia · {toleranciaFondo}
                      <input type="range" min={0} max={100} value={toleranciaFondo}
                        onChange={(e) => setToleranciaFondo(Number(e.target.value))} />
                    </label>
                    <button type="button" title="Quita un color de fondo conectado al borde" disabled={subiendo}
                      onClick={quitarFondoImagen}>Quitar fondo</button>
                  </>
                )}
              </fieldset>
            ) : (
              <p>{vistaPrevia ? "Vista previa con datos de ejemplo" : seleccionados.length > 1
                ? `${seleccionados.length} elementos seleccionados`
                : sel ? nombreDe(sel) : "Selecciona un elemento o arrastra desde un espacio vacío"}</p>
            )}
            {!vistaPrevia && (
              <button
                className={s.plegarInspector}
                type="button"
                aria-label={inspectorAbierto ? "Ocultar inspector" : "Mostrar inspector"}
                title={inspectorAbierto ? "Ocultar inspector" : "Mostrar inspector"}
                aria-expanded={inspectorAbierto}
                aria-controls="inspector-plantilla"
                onClick={() => setInspectorAbierto(!inspectorAbierto)}
              >
                {inspectorAbierto ? <PanelRightClose size={18} aria-hidden="true" /> : <PanelRightOpen size={18} aria-hidden="true" />}
              </button>
            )}
            {(subiendo || errorImagen) && (
              <p className={s.estadoImagen} role={errorImagen ? "alert" : "status"}>
                {errorImagen || "Procesando imagen…"}
              </p>
            )}
          </div>

          {layout ? <Lienzo
            key={cara} layout={visible} datos={datos} qrSvg={qrSvg} seleccionado={sel} seleccionar={seleccionar}
            confirmar={actualizar} zoom={zoom} cambiarZoom={setZoom} guias={guias} vistaPrevia={!editando}
            seleccion={seleccionados} seleccionarVarios={setSeleccion} moverSeleccion={moverSeleccion}
            modoTexto={modoTexto && editando}
            cancelarTexto={() => setModoTexto(false)}
            crearTexto={(caja, texto) => {
              agregar({ tipo: "texto", ...caja, texto, size: 3, peso: 400 });
              setModoTexto(false);
            }}
          /> : (
            <div className={s.sinCara}>
              <p>Este carnet todavía no tiene reverso.</p>
              {editable && (
                <button type="button" className={s.primario} onClick={() => editarDiseno((d) => d.reverso ? d : { ...d, reverso: reversoBase() })}>
                  Crear reverso
                </button>
              )}
            </div>
          )}

          <div className={s.pie}>
            <span>54 × 85,6 mm</span>
            <div className={s.grupo} role="group" aria-label="Vista del lienzo">
              <button type="button" onClick={() => setGuias(!guias)} aria-pressed={guias} aria-label="Guías magnéticas" title="Guías magnéticas"><Magnet size={17} /></button>
              <button type="button" onClick={() => { setModoTexto(false); setVistaPrevia(!vistaPrevia); }} aria-pressed={vistaPrevia} aria-label="Vista previa" title="Vista previa">
                {vistaPrevia ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
              <button type="button" onClick={() => setZoom("ajuste")} aria-pressed={zoom === "ajuste"} title="Ajustar al lienzo"><Maximize size={16} aria-hidden="true" /> Ajustar</button>
              <div className={s.zoom}>
                <label className="sr-only" htmlFor="zoom-carnet">Zoom</label>
                <input
                  id="zoom-carnet"
                  type="range"
                  min={ZOOM_MINIMO * 100}
                  max={ZOOM_MAXIMO * 100}
                  value={zoom === "ajuste" ? 100 : Math.round(zoom * 100)}
                  onChange={(e) => setZoom(Number(e.target.value) / 100)}
                  title="Ctrl + rueda sobre el lienzo para acercar o alejar"
                />
                <output>{zoom === "ajuste" ? "Auto" : `${Math.round(zoom * 100)}%`}</output>
              </div>
            </div>
          </div>
        </section>

        <aside id="inspector-plantilla" className={s.inspector} aria-label="Capas y propiedades" hidden={!inspectorAbierto}>
          <details className={s.plegable} open>
            <summary><Layers size={17} aria-hidden="true" /> Capas <ChevronDown size={16} aria-hidden="true" /></summary>
            <div className={s.seccion}>
            <ul className={s.capas}>
              {[...visible.elementos].reverse().map((el) => (
                <li key={el.id}
                  draggable={editando && !el.bloqueado}
                  onDragStart={(evento) => {
                    capaArrastrada.current = el.id;
                    seleccionar(el.id);
                    evento.dataTransfer.effectAllowed = "move";
                    evento.dataTransfer.setData("text/plain", el.id);
                  }}
                  onDragOver={(evento) => {
                    if (capaArrastrada.current) {
                      evento.preventDefault();
                      evento.dataTransfer.dropEffect = "move";
                    }
                  }}
                  onDrop={(evento) => {
                    const origen = capaArrastrada.current;
                    capaArrastrada.current = null;
                    if (!origen || !editando) return;
                    evento.preventDefault();
                    ordenar(origen, visible.elementos.indexOf(el));
                  }}
                  onDragEnd={() => { capaArrastrada.current = null; }}
                >
                   <button type="button" title={nombreDe(el)} aria-pressed={seleccion.includes(el.id)}
                     onClick={(evento) => seleccionar(el.id, modificadorSeleccion(evento))}>
                    {el.bloqueado && <Lock size={14} aria-label="Capa bloqueada" />}
                    <span>{nombreDe(el)}</span>
                  </button>
                </li>
              ))}
            </ul>
            {visible.elementos.length === 0 && <p className={s.ayuda}>Todavía no hay elementos.</p>}
            <div className={s.grupo} role="group" aria-label="Acciones de capa">
              <button type="button" disabled={!puedeEditar || indice === visible.elementos.length - 1} onClick={() => sel && ordenar(sel.id, indice + 1)} aria-label="Subir capa" title="Subir capa"><ArrowUp size={17} /></button>
              <button type="button" disabled={!puedeEditar || indice < 1} onClick={() => sel && ordenar(sel.id, indice - 1)} aria-label="Bajar capa" title="Bajar capa"><ArrowDown size={17} /></button>
              <button type="button" disabled={!editando || !sel} onClick={() => sel && actualizar(sel.id, { bloqueado: !sel.bloqueado })} aria-label={sel?.bloqueado ? "Desbloquear capa" : "Bloquear capa"} title={sel?.bloqueado ? "Desbloquear capa" : "Bloquear capa"}>{sel?.bloqueado ? <Unlock size={17} /> : <Lock size={17} />}</button>
              <button type="button" disabled={!puedeEditar} onClick={duplicar} aria-label="Duplicar capa" title="Duplicar capa"><Copy size={17} /></button>
              <button type="button" disabled={!puedeBorrar} onClick={eliminar} aria-label="Eliminar selección" title="Eliminar selección"><Trash2 size={17} /></button>
            </div>
            </div>
          </details>

          <details className={s.plegable} open>
            <summary><Move size={17} aria-hidden="true" /> Posición y propiedades <ChevronDown size={16} aria-hidden="true" /></summary>
            <div className={s.seccion}>
            {sel ? (
              <>
                <p className={s.ayuda}>{nombreDe(sel)}</p>
                <Alineacion
                  deshabilitado={!puedeEditar}
                  alinear={(eje, posicion) => {
                    const pieza = estudio.current?.querySelector<HTMLElement>(`[data-elemento="${CSS.escape(sel.id)}"]`);
                    const alto = pieza && pieza.offsetHeight ? pieza.offsetHeight * 25.4 / 96 : undefined;
                    actualizar(sel.id, alinearEnTarjeta(sel, eje, posicion, alto));
                  }}
                />
                {editando && <Propiedades key={sel.id} el={sel} cambiar={(cambio) => actualizar(sel.id, cambio)} />}
              </>
            ) : (
              <p className={s.ayuda}>Elige una capa o selecciona un elemento en la tarjeta.</p>
            )}
            </div>
          </details>
        </aside>
      </div>
    </main>
  );
}

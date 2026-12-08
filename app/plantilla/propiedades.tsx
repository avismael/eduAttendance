"use client";

import {
  AlignCenter, AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal,
  AlignEndVertical, AlignLeft, AlignRight, AlignStartHorizontal, AlignStartVertical,
  Bold, Italic, Underline,
} from "lucide-react";
import { nombreFuente, type FuenteArchivo } from "@/lib/fuentes-carnet";
import { useState } from "react";
import { ALTO, ANCHO, FUENTES, type Elemento } from "@/lib/plantilla";
import { altoElemento, limitar } from "./geometria";
import s from "./editor.module.css";

type Cambiar = (cambio: Partial<Elemento>) => void;

export function Alineacion({ alinear, deshabilitado }: {
  alinear: (eje: "x" | "y", posicion: "inicio" | "centro" | "fin") => void;
  deshabilitado: boolean;
}) {
  const ejes = [
    ["x", "Horizontal", [
      ["inicio", "Alinear a la izquierda", AlignStartVertical],
      ["centro", "Centrar horizontalmente", AlignCenterVertical],
      ["fin", "Alinear a la derecha", AlignEndVertical],
    ]],
    ["y", "Vertical", [
      ["inicio", "Alinear arriba", AlignStartHorizontal],
      ["centro", "Centrar verticalmente", AlignCenterHorizontal],
      ["fin", "Alinear abajo", AlignEndHorizontal],
    ]],
  ] as const;

  return (
    <div className={s.alineaciones}>
      {ejes.map(([eje, titulo, opciones]) => (
        <div key={eje} className={s.alineacion} role="group" aria-label={`Alineación ${titulo.toLowerCase()} en el carnet`}>
          <span>{titulo}</span>
          <div className={s.grupo}>
            {opciones.map(([posicion, etiqueta, Icono]) => (
              <button
                key={posicion}
                type="button"
                disabled={deshabilitado}
                aria-label={etiqueta}
                title={etiqueta}
                onClick={() => alinear(eje, posicion)}
              >
                <Icono size={17} aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Numero({ etiqueta, valor, cambiar, min, max, paso = 0.5 }: {
  etiqueta: string; valor: number; cambiar: (valor: number) => void;
  min?: number; max?: number; paso?: number;
}) {
  const mostrado = Math.round(valor * 100) / 100;

  return (
    <label className={s.campo}>
      {etiqueta}
      <input
        key={mostrado}
        type="number"
        defaultValue={mostrado}
        min={min}
        max={max}
        step={paso}
        onBlur={(evento) => {
          const input = evento.currentTarget;
          const numero = Math.round(input.valueAsNumber * 100) / 100;
          const valorNuevo = Number.isFinite(numero)
            ? limitar(numero, min ?? -Infinity, max ?? Infinity)
            : mostrado;
          input.value = String(valorNuevo);
          if (valorNuevo !== mostrado) cambiar(valorNuevo);
        }}
        onKeyDown={(evento) => {
          if (evento.key === "Enter") evento.currentTarget.blur();
        }}
      />
    </label>
  );
}

export function TamanoElemento({ el, cambiar }: { el: Elemento; cambiar: Cambiar }) {
  const esLinea = el.tipo === "forma" && el.forma === "linea";

  return (
    <>
      <Numero etiqueta="Ancho (mm)" valor={el.w} min={2} max={ANCHO * 2} paso={0.1} cambiar={(w) => cambiar({ w })} />
      <Numero
        etiqueta={esLinea ? "Grosor (mm)" : "Alto (mm)"}
        valor={altoElemento(el)}
        min={esLinea ? 0.2 : 1}
        max={ALTO * 2}
        paso={0.1}
        cambiar={(h) => cambiar(esLinea ? { grosor: h } : { h })}
      />
    </>
  );
}

export function AparienciaForma({ el, sello, cambiar }: { el: Elemento; sello: string; cambiar: Cambiar }) {
  const esLinea = el.forma === "linea";

  return (
    <>
      <label className={s.campo}>
        {esLinea ? "Color de línea" : "Relleno"}
        <input type="color" value={el.relleno ?? sello} onChange={(e) => cambiar({ relleno: e.currentTarget.value })} />
      </label>
      {!esLinea && (
        <>
          <label className={s.campo}>
            Color del borde
            <input
              type="color"
              value={el.colorBorde ?? "#14181d"}
              onChange={(e) => cambiar({ colorBorde: e.currentTarget.value, grosorBorde: el.grosorBorde || 0.4 })}
            />
          </label>
          <Numero
            etiqueta="Grosor del borde (mm)"
            valor={el.grosorBorde ?? 0}
            min={0}
            max={10}
            paso={0.1}
            cambiar={(grosorBorde) => cambiar({ grosorBorde })}
          />
        </>
      )}
    </>
  );
}

export function Tipografia({ el, tinta, fuentes, cambiar }: {
  el: Elemento; tinta: string; fuentes: readonly FuenteArchivo[]; cambiar: Cambiar;
}) {
  return (
    <>
      <div className={s.campo}>
        <label htmlFor="fuente-elemento">Fuente</label>
        <select id="fuente-elemento" value={el.fuente ?? "sistema"} onChange={(e) => cambiar({ fuente: e.target.value as Elemento["fuente"] })}>
          {Object.entries(FUENTES).map(([id, fuente]) => <option key={id} value={id}>{fuente}</option>)}
          {fuentes.length > 0 && (
            <optgroup label="Fuentes instaladas">
              {fuentes.map((archivo) => <option key={archivo} value={archivo}>{nombreFuente(archivo)}</option>)}
            </optgroup>
          )}
        </select>
      </div>
      <TamanoFuente valor={el.size ?? 2.4} cambiar={(size) => cambiar({ size })} />
      <label className={s.campo}>
        Color
        <input type="color" value={el.color ?? tinta} onChange={(e) => cambiar({ color: e.target.value })} />
      </label>
      <div className={s.grupo} role="group" aria-label="Estilo del texto">
        <button type="button" title="Negrita" aria-label="Negrita" aria-pressed={(el.peso ?? 400) >= 600} onClick={() => cambiar({ peso: (el.peso ?? 400) >= 600 ? 400 : 700 })}><Bold size={17} /></button>
        <button type="button" title="Cursiva" aria-label="Cursiva" aria-pressed={!!el.cursiva} onClick={() => cambiar({ cursiva: !el.cursiva })}><Italic size={17} /></button>
        <button type="button" title="Subrayado" aria-label="Subrayado" aria-pressed={!!el.subrayado} onClick={() => cambiar({ subrayado: !el.subrayado })}><Underline size={17} /></button>
      </div>
      <div className={s.grupo} role="group" aria-label="Alineación del texto">
        {([
          ["left", "A la izquierda", AlignLeft],
          ["center", "Centrar texto", AlignCenter],
          ["right", "A la derecha", AlignRight],
        ] as const).map(([align, etiqueta, Icono]) => (
          <button key={align} type="button" title={etiqueta} aria-label={etiqueta} aria-pressed={(el.align ?? "left") === align} onClick={() => cambiar({ align })}><Icono size={17} /></button>
        ))}
      </div>
    </>
  );
}

const TAMANOS_FUENTE = [0.5, 1, 1.5, 2, 2.4, 3, 3.5, 4, 5, 6, 8, 10, 12, 16, 20, 25];

function TamanoFuente({ valor, cambiar }: { valor: number; cambiar: (valor: number) => void }) {
  const [personalizado, setPersonalizado] = useState(false);
  const opciones = TAMANOS_FUENTE.includes(valor)
    ? TAMANOS_FUENTE
    : [...TAMANOS_FUENTE, valor].sort((a, b) => a - b);

  return (
    <>
      <div className={s.campo}>
        <label htmlFor="tamano-fuente-elemento">Tamaño de fuente (mm)</label>
        <select id="tamano-fuente-elemento" value={personalizado ? "personalizado" : valor} onChange={(evento) => {
          const elegido = evento.currentTarget.value;
          setPersonalizado(elegido === "personalizado");
          if (elegido !== "personalizado") cambiar(Number(elegido));
        }}>
          {opciones.map((tamano) => <option key={tamano} value={tamano}>{tamano.toLocaleString("es-SV")}</option>)}
          <option value="personalizado">Personalizar…</option>
        </select>
      </div>
      {personalizado && (
        <Numero etiqueta="Tamaño personalizado (mm)" valor={valor} min={0.5} max={25} paso={0.1} cambiar={cambiar} />
      )}
    </>
  );
}

export function Propiedades({ el, cambiar }: { el: Elemento; cambiar: Cambiar }) {
  const esTexto = el.tipo === "texto" || el.tipo === "variable";

  return (
    <fieldset className={s.propiedades} disabled={el.bloqueado}>
      <legend className="sr-only">Propiedades del elemento</legend>
      {el.tipo === "texto" && (
        <div className={s.campo}>
          <label htmlFor="contenido-elemento">Contenido</label>
          <textarea
            id="contenido-elemento"
            value={el.texto ?? ""}
            rows={3}
            onChange={(e) => cambiar({ texto: e.target.value })}
          />
        </div>
      )}
      <div className={s.numeros}>
        <Numero etiqueta="X (mm)" valor={el.x} paso={0.1} cambiar={(x) => cambiar({ x })} />
        <Numero etiqueta="Y (mm)" valor={el.y} paso={0.1} cambiar={(y) => cambiar({ y })} />
        <Numero etiqueta="Rotación (°)" valor={el.rotacion ?? 0} paso={1} cambiar={(rotacion) => cambiar({ rotacion })} />
        {el.tipo === "imagen" || (el.tipo === "forma" && el.forma === "rectangulo") ? (
          <Numero etiqueta="Radio (mm)" valor={el.radio ?? 0} min={0} cambiar={(radio) => cambiar({ radio })} />
        ) : null}
      </div>
      <label className={s.campo}>
        Opacidad · {Math.round((el.opacidad ?? 1) * 100)}%
        <input type="range" min={0} max={100} value={Math.round((el.opacidad ?? 1) * 100)} onChange={(e) => cambiar({ opacidad: Number(e.target.value) / 100 })} />
      </label>
      {esTexto && (
        <div className={s.grupo}>
          <div className={s.campo}>
            <label htmlFor="peso-elemento">Peso</label>
            <select id="peso-elemento" value={el.peso ?? 400} onChange={(e) => cambiar({ peso: Number(e.target.value) })}>
              {[400, 600, 700, 800].map((peso) => <option key={peso} value={peso}>{peso}</option>)}
            </select>
          </div>
          <button type="button" onClick={() => cambiar({ color: undefined })}>Heredar tinta</button>
        </div>
      )}
    </fieldset>
  );
}

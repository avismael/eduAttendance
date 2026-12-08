"use client";

import { Download, FileType, Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { LIMITE_FUENTE, nombreFuente, type FuenteArchivo } from "@/lib/fuentes-carnet";
import { instalarFuente } from "./acciones";
import s from "./editor.module.css";

const SUGERENCIAS = ["Inter", "Lato", "Montserrat", "Open Sans", "Playfair Display", "Poppins", "Roboto"];

export default function BibliotecaFuentes({ archivos, instalada, aplicar }: {
  archivos: readonly FuenteArchivo[];
  instalada: (archivo: FuenteArchivo) => void;
  aplicar?: (archivo: FuenteArchivo) => void;
}) {
  const entrada = useRef<HTMLInputElement>(null);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState<{ texto: string; error?: boolean } | null>(null);

  async function instalar(datos: FormData) {
    if (ocupado) return;
    setOcupado(true);
    setMensaje(null);
    try {
      const resultado = await instalarFuente(datos);
      if (resultado.archivo) {
        instalada(resultado.archivo);
        setMensaje({ texto: `Fuente instalada: ${nombreFuente(resultado.archivo)}.` });
      } else {
        setMensaje({ texto: resultado.error, error: true });
      }
    } catch {
      setMensaje({ texto: "No se pudo instalar la fuente. Inténtalo de nuevo.", error: true });
    } finally {
      setOcupado(false);
    }
  }

  function agregarGoogle(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    void instalar(new FormData(evento.currentTarget));
  }

  async function cargarArchivo(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.currentTarget.files?.[0];
    evento.currentTarget.value = "";
    if (!archivo) return;
    if (archivo.size > LIMITE_FUENTE) {
      setMensaje({ texto: "La fuente supera los 950 KB.", error: true });
      return;
    }

    setMensaje(null);
    try {
      await new FontFace("ValidacionCarnet", await archivo.arrayBuffer()).load();
    } catch {
      setMensaje({ texto: "El archivo no contiene una fuente que el navegador pueda abrir.", error: true });
      return;
    }
    const datos = new FormData();
    datos.set("fuente", archivo);
    await instalar(datos);
  }

  return (
    <div className={s.seccion}>
      <h2><FileType size={17} aria-hidden="true" /> Biblioteca de fuentes</h2>
      <form className={s.seccion} onSubmit={agregarGoogle}>
        <label className={s.campo}>
          Familia de Google Fonts
          <input name="familia" list="fuentes-google" placeholder="Ej. Montserrat" maxLength={60} required />
        </label>
        <datalist id="fuentes-google">
          {SUGERENCIAS.map((familia) => <option key={familia} value={familia} />)}
        </datalist>
        <button type="submit" disabled={ocupado}>
          <Download size={17} aria-hidden="true" /> Instalar desde Google
        </button>
      </form>
      <button type="button" disabled={ocupado} onClick={() => entrada.current?.click()}>
        <Upload size={17} aria-hidden="true" /> Cargar archivo
      </button>
      <input ref={entrada} type="file" aria-label="Archivo de fuente" accept=".woff2,.woff,.ttf,.otf" hidden onChange={cargarArchivo} />
      <p className={s.ayuda}>WOFF2, WOFF, TTF u OTF · hasta 950 KB.</p>
      {ocupado && <p className={s.ayuda} role="status">Instalando fuente…</p>}
      {mensaje && <p className={s.ayuda} role={mensaje.error ? "alert" : "status"}>{mensaje.texto}</p>}
      {archivos.length > 0 && (
        <>
          <h3 className={s.subtitulo}>Instaladas</h3>
          {!aplicar && <p className={s.ayuda}>Selecciona una capa de texto para aplicar una fuente.</p>}
          <ul className={s.capas}>
            {archivos.map((archivo) => (
              <li key={archivo}>
                <button
                  type="button"
                  aria-label={`Aplicar ${nombreFuente(archivo)}`}
                  disabled={!aplicar}
                  onClick={() => aplicar?.(archivo)}
                  style={{ fontFamily: `"${archivo}", sans-serif` }}
                >
                  <span>{nombreFuente(archivo)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

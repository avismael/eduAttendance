"use client";

import { type FormEvent, useRef, useState, startTransition, useActionState } from "react";
import { Button } from "@/components/ui/button";
import { subirFoto } from "../acciones";
import { reducirImagen } from "@/lib/imagen";
import Camara from "./camara";

export default function SubirFoto({
  estudianteId,
  nombre,
  fotoUrl,
}: {
  estudianteId: string;
  nombre: string;
  fotoUrl: string | null;
}) {
  const [estado, accion, pendiente] = useActionState(subirFoto, null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vista, setVista] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [camara, setCamara] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);

  function elegir(evento: React.ChangeEvent<HTMLInputElement>) {
    const elegido = evento.target.files?.[0] ?? null;
    setArchivo(elegido);
    setError(null);
    setVista(elegido ? URL.createObjectURL(elegido) : null);
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!archivo) return;

    setError(null);

    try {
      const reducida = await reducirImagen(archivo);
      const datos = new FormData();
      datos.append("estudianteId", estudianteId);
      datos.append(
        "foto",
        new File([reducida], `${estudianteId}.jpg`, { type: "image/jpeg" }),
      );

      startTransition(() => accion(datos));
      setArchivo(null);
    } catch {
      setError("No se pudo leer la imagen. Probá con otra.");
    }
  }

  function usarCaptura(blob: Blob) {
    setArchivo(new File([blob], "camara.jpg", { type: "image/jpeg" }));
    setVista(URL.createObjectURL(blob));
    setError(null);
    setCamara(false);
  }

  const mostrada = vista ?? fotoUrl;

  return (
    <div className="flex flex-col gap-3">
      <div className="aspect-3/4 w-44 overflow-hidden rounded-xl border bg-secondary">
        {mostrada ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mostrada}
            alt={`Foto de ${nombre}`}
            className="size-full object-cover"
          />
        ) : (
          <span className="grid h-full place-items-center text-xs text-muted-foreground">
            Sin foto
          </span>
        )}
      </div>

      <input
        ref={entrada}
        type="file"
        accept="image/*"
        hidden
        onChange={elegir}
      />

      <form onSubmit={enviar} className="flex flex-col gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => entrada.current?.click()}
        >
          {mostrada ? "Cambiar foto" : "Elegir foto"}
        </Button>

        <Button
          type="button"
          variant="ghost"
          onClick={() => setCamara(true)}
        >
          Tomar foto
        </Button>

        <Button type="submit" disabled={!archivo || pendiente}>
          {pendiente ? "Guardando…" : "Guardar foto"}
        </Button>

        {estado?.ok && (
          <span className="text-xs font-semibold text-emerald-700">
            Foto guardada
          </span>
        )}
        {(estado?.error || error) && (
          <span className="text-xs text-destructive" role="alert">
            {estado?.error ?? error}
          </span>
        )}
      </form>

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Se guarda en 3:4 y se reduce a 900 px. La foto no se publica: solo la ve
        el personal con sesión.
      </p>

      {camara && (
        <Camara onCerrar={() => setCamara(false)} onFoto={usarCaptura} />
      )}
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { marcarServicio } from "../acciones";

export default function MarcarSesion({
  participacionId,
  abierta,
  deshabilitado,
  motivo,
}: {
  participacionId: string;
  abierta: boolean;
  deshabilitado: boolean;
  motivo: string | null;
}) {
  const router = useRouter();
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);

  async function enviar() {
    setCargando(true);
    setError(null);
    setHecho(null);

    try {
      const datos = new FormData();
      datos.append("participacionId", participacionId);

      const resultado = await marcarServicio(datos);

      if (!resultado.ok) {
        setError(resultado.error);
        return;
      }

      setHecho(
        resultado.abierta
          ? "Entrada marcada"
          : `Salida: ${resultado.minutos} min`,
      );
      router.refresh();
    } catch {
      setError("No se pudo marcar. Inténtalo otra vez.");
    } finally {
      setCargando(false);
    }
  }

  if (deshabilitado) {
    return (
      <p className="m-0 rounded-xl bg-secondary px-3 py-2 text-center text-sm text-muted-foreground">
        {motivo}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Button
        type="button"
        size="lg"
        className="est-accion h-11 w-full rounded-xl text-sm font-bold"
        onClick={enviar}
        disabled={cargando}
      >
        {cargando
          ? "Marcando…"
          : abierta
            ? "Marcar salida"
            : "Marcar entrada"}
      </Button>

      {hecho && (
        <span className="text-center text-sm font-semibold text-emerald-800" role="status">
          {hecho}
        </span>
      )}
      {error && (
        <span className="text-center text-sm text-destructive" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

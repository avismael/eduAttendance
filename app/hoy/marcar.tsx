"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { marcar } from "./acciones";

type Estado = "listo" | "ubicando" | "enviando";

export default function BotonMarca({
  bloque,
  tipo,
  etiqueta,
}: {
  bloque: number;
  tipo: "entrada" | "salida";
  etiqueta: string;
}) {
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>("listo");
  const [error, setError] = useState<string | null>(null);

  async function enviar(coordenadas: GeolocationCoordinates) {
    const datos = new FormData();
    datos.append("bloque", String(bloque));
    datos.append("tipo", tipo);
    datos.append("lat", String(coordenadas.latitude));
    datos.append("lng", String(coordenadas.longitude));
    datos.append("precision", String(coordenadas.accuracy));

    const respuesta = await marcar(datos);

    if (respuesta?.ok) {
      router.refresh();
      return;
    }

    setError(respuesta?.error ?? "No se pudo marcar.");
    setEstado("listo");
  }

  function pedirUbicacion() {
    setError(null);

    if (!navigator.geolocation) {
      setError("Tu navegador no soporta GPS.");
      return;
    }

    setEstado("ubicando");

    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        setEstado("enviando");
        enviar(posicion.coords).catch(() => {
          setError("No se pudo completar la marca.");
          setEstado("listo");
        });
      },
      () => {
        setError("Activá el GPS y permití el acceso a la ubicación.");
        setEstado("listo");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Button
        type="button"
        size="lg"
        className="est-accion h-12 w-full rounded-xl text-sm font-bold shadow-sm"
        onClick={pedirUbicacion}
        disabled={estado !== "listo"}
      >
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11z" />
          <circle cx="12" cy="10" r="2.6" />
        </svg>
        {estado === "ubicando"
          ? "Ubicando…"
          : estado === "enviando"
            ? "Marcando…"
            : etiqueta}
      </Button>

      {error && (
        <span className="text-sm leading-relaxed text-destructive" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

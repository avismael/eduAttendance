"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parsearCoordenadas } from "@/lib/coordenadas";
import { definirPerimetro } from "./acciones";

const Mapa = dynamic(() => import("./mapa"), {
  ssr: false,
  loading: () => (
    <div className="grid h-64 w-full place-items-center rounded-xl border bg-secondary text-xs text-muted-foreground">
      Cargando el mapa…
    </div>
  ),
});

const RESPALDO = { lat: 13.6929, lng: -89.2182 };

/** Seis decimales: lo que muestra Google Maps y lo que acepta el campo. */
const seis = (valor: number) => Math.round(valor * 1e6) / 1e6;

export default function Perimetro({
  centro,
  radio,
}: {
  centro: { lat: number; lng: number } | null;
  radio: number | null;
}) {
  const [lat, setLat] = useState(centro?.lat ?? RESPALDO.lat);
  const [lng, setLng] = useState(centro?.lng ?? RESPALDO.lng);
  const [metros, setMetros] = useState(radio ?? 140);
  const [ubicando, setUbicando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pegado, setPegado] = useState("");
  const [errorPegado, setErrorPegado] = useState<string | null>(null);

  function aplicarPegado() {
    const punto = parsearCoordenadas(pegado);

    if (!punto) {
      setErrorPegado(
        "No se entiende. Pegá grados/minutos/segundos o decimales.",
      );
      return;
    }

    setLat(seis(punto.lat));
    setLng(seis(punto.lng));
    setErrorPegado(null);
  }

  function capturar() {
    setError(null);

    if (!navigator.geolocation) {
      setError("Este navegador no soporta GPS.");
      return;
    }

    setUbicando(true);

    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        setLat(seis(posicion.coords.latitude));
        setLng(seis(posicion.coords.longitude));
        setUbicando(false);
      },
      () => {
        setError("No se pudo obtener la ubicación. Permití el acceso al GPS.");
        setUbicando(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }

  return (
    <form action={definirPerimetro} className="grid gap-4">
      <input type="hidden" name="lat" value={lat} />
      <input type="hidden" name="lng" value={lng} />

      <Mapa
        lat={lat}
        lng={lng}
        radio={metros}
        onCambio={(la, ln) => {
          setLat(seis(la));
          setLng(seis(ln));
        }}
      />

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Tocá el mapa o arrastrá el pin para mover el centro. También podés
        escribir las coordenadas.
      </p>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid gap-2">
          <Label htmlFor="latitud">Latitud</Label>
          <Input
            id="latitud"
            type="number"
            step="any"
            min={-90}
            max={90}
            value={lat}
            onChange={(e) => setLat(Number(e.target.value))}
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="longitud">Longitud</Label>
          <Input
            id="longitud"
            type="number"
            step="any"
            min={-180}
            max={180}
            value={lng}
            onChange={(e) => setLng(Number(e.target.value))}
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="radio">Radio (metros)</Label>
          <Input
            id="radio"
            name="radio"
            type="number"
            min={10}
            max={1000}
            step={5}
            value={metros}
            onChange={(e) => setMetros(Number(e.target.value))}
          />
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="pegado">Pegar coordenadas</Label>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            id="pegado"
            value={pegado}
            onChange={(e) => {
              setPegado(e.target.value);
              setErrorPegado(null);
            }}
            placeholder={`13°22'27.4"N 88°24'54.4"W  ·  13.374278, -88.415111`}
            className="min-w-64 flex-1 font-mono text-xs"
          />
          <Button type="button" variant="ghost" onClick={aplicarPegado}>
            Aplicar
          </Button>
        </div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Sirve lo que copia Google Maps: grados, minutos y segundos; el par
          decimal; o el enlace del mapa.
        </p>
        {errorPegado && (
          <span className="text-xs text-destructive" role="alert">
            {errorPegado}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" onClick={capturar} disabled={ubicando}>
          {ubicando ? "Ubicando…" : "Usar mi ubicación"}
        </Button>

        <Button type="submit">Guardar perímetro</Button>

        {error && (
          <span className="text-xs text-destructive" role="alert">
            {error}
          </span>
        )}
      </div>
    </form>
  );
}

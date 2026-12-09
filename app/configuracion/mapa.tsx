"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

/**
 * Mapa del perímetro: el pin se arrastra o se hace clic para moverlo.
 * Sin API key: los mosaicos son de OpenStreetMap.
 */
export default function Mapa({
  lat,
  lng,
  radio,
  onCambio,
}: {
  lat: number;
  lng: number;
  radio: number;
  onCambio: (lat: number, lng: number) => void;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const pin = useRef<L.Marker | null>(null);
  const circulo = useRef<L.Circle | null>(null);
  const cambio = useRef(onCambio);
  cambio.current = onCambio;

  useEffect(() => {
    if (!caja.current || mapa.current) return;

    const instancia = L.map(caja.current, {
      center: [lat, lng],
      zoom: 18,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 20,
      attribution: "© OpenStreetMap",
    }).addTo(instancia);

    const icono = L.divIcon({
      className: "mapa-pin",
      html: "<span></span>",
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    const marcador = L.marker([lat, lng], {
      icon: icono,
      draggable: true,
    }).addTo(instancia);

    marcador.on("dragend", () => {
      const punto = marcador.getLatLng();
      cambio.current(punto.lat, punto.lng);
    });

    const area = L.circle([lat, lng], {
      radius: radio,
      color: "#4b3aa0",
      weight: 1.5,
      fillColor: "#4b3aa0",
      fillOpacity: 0.12,
    }).addTo(instancia);

    instancia.on("click", (evento) => {
      cambio.current(evento.latlng.lat, evento.latlng.lng);
    });

    mapa.current = instancia;
    pin.current = marcador;
    circulo.current = area;

    // el contenedor a veces arranca sin alto: se recalcula
    setTimeout(() => instancia.invalidateSize(), 250);

    return () => {
      instancia.remove();
      mapa.current = null;
    };
    // se crea una sola vez; los cambios se aplican en el efecto de abajo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    pin.current?.setLatLng([lat, lng]);
    circulo.current?.setLatLng([lat, lng]).setRadius(radio);
  }, [lat, lng, radio]);

  return (
    <div
      ref={caja}
      /* `isolate` contiene los z-index de Leaflet (400+): sin eso el mapa se
         dibuja encima de la barra superior fija al scrollear en móvil. */
      className="relative isolate z-0 h-64 w-full overflow-hidden rounded-xl border"
      aria-label="Mapa del perímetro"
    />
  );
}

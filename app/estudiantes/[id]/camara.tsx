"use client";

import { useEffect, useRef, useState } from "react";

/** Silueta guía: cabeza y hombros para centrar al estudiante. */
function Guia() {
  return (
    <svg className="camara-guia" viewBox="0 0 300 400" aria-hidden="true">
      {/* trazo oscuro debajo: la guía se ve sobre fondos claros */}
      <g
        fill="none"
        stroke="rgba(10, 12, 16, 0.55)"
        strokeWidth="4"
        strokeLinecap="round"
      >
        <path d="M14 46 L14 14 L46 14 M254 14 L286 14 L286 46 M286 354 L286 386 L254 386 M46 386 L14 386 L14 354" />
        <ellipse cx="150" cy="158" rx="54" ry="68" />
        <path d="M50 400 C50 314 100 280 150 280 C200 280 250 314 250 400" />
      </g>

      <g fill="none" strokeWidth="2" strokeLinecap="round" stroke="white">
        <path
          d="M14 46 L14 14 L46 14 M254 14 L286 14 L286 46 M286 354 L286 386 L254 386 M46 386 L14 386 L14 354"
          strokeOpacity="0.9"
        />
        <ellipse
          cx="150"
          cy="158"
          rx="54"
          ry="68"
          strokeOpacity="0.95"
          strokeDasharray="8 7"
        />
        <path
          d="M50 400 C50 314 100 280 150 280 C200 280 250 314 250 400"
          strokeOpacity="0.8"
          strokeDasharray="8 7"
        />
      </g>

      <rect
        x="62"
        y="8"
        width="176"
        height="24"
        rx="12"
        fill="rgba(10, 12, 16, 0.6)"
      />
      <text
        x="150"
        y="24.5"
        textAnchor="middle"
        fill="white"
        fontSize="12"
        fontFamily="inherit"
      >
        Centrá la cara en el óvalo
      </text>
    </svg>
  );
}

export default function Camara({
  onFoto,
  onCerrar,
}: {
  onFoto: (blob: Blob) => void;
  onCerrar: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [listo, setListo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [captura, setCaptura] = useState<{ url: string; blob: Blob } | null>(
    null,
  );

  // Cerrar con Escape
  useEffect(() => {
    function tecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") onCerrar();
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onCerrar]);

  useEffect(() => {
    if (captura) return;

    let stream: MediaStream | null = null;
    let cancelado = false;

    async function abrir() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("sin cámara");
        }

        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: facing,
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });

        if (cancelado) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setListo(true);
        }
      } catch {
        setError(
          "No se pudo abrir la cámara. Revisá los permisos del navegador o usá Elegir foto.",
        );
      }
    }

    abrir();

    return () => {
      cancelado = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [facing, captura]);

  function capturar() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    // Recorte 3:4 centrado, el mismo que se ve en pantalla.
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const objetivo = 3 / 4;

    let sw = vw;
    let sh = sw / objetivo;
    if (sh > vh) {
      sh = vh;
      sw = sh * objetivo;
    }
    const sx = (vw - sw) / 2;
    const sy = (vh - sh) / 2;

    const lienzo = document.createElement("canvas");
    lienzo.width = 900;
    lienzo.height = 1200;

    const ctx = lienzo.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, 900, 1200);

    lienzo.toBlob(
      (blob) => {
        if (!blob) return;
        setCaptura({ url: URL.createObjectURL(blob), blob });
      },
      "image/jpeg",
      0.85,
    );
  }

  return (
    <div className="camara-overlay" role="dialog" aria-modal="true" aria-label="Tomar foto">
      <div className="camara-caja">
        <div className="camara-vista">
          {captura ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={captura.url} alt="Foto tomada" />
          ) : (
            <video ref={videoRef} playsInline muted />
          )}

          {!captura && !error && <Guia />}

          {error && <p className="camara-error">{error}</p>}
        </div>

        <div className="camara-acciones">
          {captura ? (
            <>
              <button
                type="button"
                className="boton"
                onClick={() => onFoto(captura.blob)}
              >
                Usar esta foto
              </button>
              <button
                type="button"
                className="boton-sec"
                onClick={() => setCaptura(null)}
              >
                Repetir
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="boton"
                onClick={capturar}
                disabled={!listo}
              >
                Capturar
              </button>
              <button
                type="button"
                className="boton-sec"
                onClick={() =>
                  setFacing((f) => (f === "user" ? "environment" : "user"))
                }
              >
                {facing === "user" ? "Cámara trasera" : "Cámara frontal"}
              </button>
            </>
          )}

          <button type="button" className="boton-sec" onClick={onCerrar}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

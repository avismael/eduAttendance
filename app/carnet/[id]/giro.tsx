"use client";

import { Maximize, Rotate3D, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ALTO, ANCHO } from "@/lib/plantilla";
import styles from "./giro.module.css";

export default function Giro({ frente, reverso, vistaPersonal = false }: {
  frente: ReactNode;
  reverso?: ReactNode;
  vistaPersonal?: boolean;
}) {
  const [girado, setGirado] = useState(false);
  const [animar, setAnimar] = useState(false);
  const [escala, setEscala] = useState(1);
  const dialogo = useRef<HTMLDialogElement>(null);
  const escenario = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const elemento = escenario.current;
    if (!elemento) return;
    const observador = new ResizeObserver(([{ contentRect }]) => {
      if (!contentRect.width || !contentRect.height) return;
      setEscala(Math.min(contentRect.width / ANCHO, contentRect.height / ALTO) * 25.4 / 96);
    });
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  function girar(evento: React.MouseEvent<HTMLButtonElement>) {
    setAnimar(evento.detail > 0);
    setGirado((actual) => !actual);
  }

  function tarjeta(ampliada = false) {
    return (
      <div className={`${ampliada ? "" : "carnet-ampliado"} ${styles.giro}`} data-reverso={girado} data-animar={animar}>
        <div className={styles.frente} aria-hidden={girado}>{frente}</div>
        {reverso && <div className={styles.reverso} aria-hidden={!girado}>{reverso}</div>}
      </div>
    );
  }

  const siguienteCara = girado ? "Ver frente" : "Ver reverso";
  const controles = reverso && (
    <div className={styles.controles}>
      <span role="status">{girado ? "Reverso" : "Frente"}</span>
      <button type="button" onClick={girar}>
        <Rotate3D size={17} aria-hidden="true" /> {siguienteCara}
      </button>
    </div>
  );

  function abrir(cara?: "frente" | "reverso") {
    if (cara) {
      setAnimar(false);
      setGirado(cara === "reverso");
    }
    dialogo.current?.showModal();
  }

  return (
    <div className={styles.visor}>
      {vistaPersonal ? (
        <div className={`${styles.previsualizaciones} flex flex-wrap justify-center gap-4 rounded-2xl border bg-card p-6`}>
          {(["frente", "reverso"] as const).map((cara) => {
            const contenido = cara === "frente" ? frente : reverso;
            const etiqueta = cara === "frente" ? "Frente" : "Reverso";
            if (!contenido) return null;
            return (
              <div key={cara} className={styles.previsualizacion}>
                <span>{etiqueta}</span>
                <div className={styles.tarjeta}>
                  {contenido}
                  <button className={styles.toque} type="button" onClick={() => abrir(cara)}>
                    <span><Maximize size={16} aria-hidden="true" /> Ampliar {cara}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          {controles}
          <div className={styles.tarjeta}>
            {tarjeta()}
            <button className={styles.toque} type="button" onClick={() => abrir()}>
              <span><Maximize size={16} aria-hidden="true" /> Ampliar carnet</span>
            </button>
          </div>
        </>
      )}
      <dialog ref={dialogo} className={styles.pantalla} aria-label="Carnet en pantalla completa">
        <div className={styles.cabecera}>
          <h2>{vistaPersonal ? "Carnet del estudiante" : "Mi carnet"}</h2>
          <div className={styles.controles}>
            <button type="button" autoFocus onClick={() => dialogo.current?.close()}>
              <X size={18} aria-hidden="true" /> Cerrar
            </button>
          </div>
        </div>
        <div ref={escenario} className={styles.escenario}>
          <div className={styles.tarjeta} style={{ zoom: escala }}>
            {tarjeta(true)}
            {reverso && <button className={styles.toque} aria-label={`Girar carnet: ${siguienteCara}`} type="button" onClick={girar} />}
          </div>
        </div>
        {controles}
      </dialog>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Layout } from "@/lib/plantilla";
import { guardarDiseno } from "./acciones";

type Historial = { anteriores: Layout[]; actual: Layout; siguientes: Layout[] };
type Guardado = { estado: "listo" | "guardando" | "error" | "conflicto"; error?: string };

export function useDiseno(inicial: Layout, plantillaId: string | null, revisionInicial: string) {
  const [historial, setHistorial] = useState<Historial>({
    anteriores: [],
    actual: inicial,
    siguientes: [],
  });
  const [guardado, setGuardado] = useState<Guardado>({ estado: "listo" });
  const [respaldo, setRespaldo] = useState(inicial);
  const revision = useRef(revisionInicial);
  const ocupado = useRef(false);
  const conflicto = useRef(false);
  const layout = historial.actual;
  const modificado = layout !== respaldo;

  function editar(cambio: (actual: Layout) => Layout) {
    setHistorial((h) => {
      const nuevo = cambio(h.actual);
      if (nuevo === h.actual) return h;
      return { anteriores: [...h.anteriores.slice(-59), h.actual], actual: nuevo, siguientes: [] };
    });
  }

  function deshacer() {
    setHistorial((h) => {
      const actual = h.anteriores.at(-1);
      return actual
        ? { anteriores: h.anteriores.slice(0, -1), actual, siguientes: [h.actual, ...h.siguientes] }
        : h;
    });
  }

  function rehacer() {
    setHistorial((h) => {
      const [actual, ...siguientes] = h.siguientes;
      return actual
        ? { anteriores: [...h.anteriores, h.actual], actual, siguientes }
        : h;
    });
  }

  const guardar = useCallback(async (copia: Layout) => {
    if (!plantillaId || ocupado.current || conflicto.current) return;
    ocupado.current = true;
    setGuardado({ estado: "guardando" });

    try {
      const respuesta = await guardarDiseno(plantillaId, revision.current, copia);
      if ("revision" in respuesta) {
        revision.current = respuesta.revision;
        setRespaldo(copia);
        setGuardado({ estado: "listo" });
      } else {
        conflicto.current = true;
        setGuardado({ estado: "conflicto", error: `${respuesta.error} Recarga para abrir la última versión.` });
      }
    } catch {
      setGuardado({ estado: "error", error: "No se pudo guardar. Vuelve a intentarlo." });
    } finally {
      ocupado.current = false;
    }
  }, [plantillaId]);

  useEffect(() => {
    if (!modificado || !plantillaId || guardado.estado !== "listo") return;
    const espera = window.setTimeout(() => void guardar(layout), 850);
    return () => window.clearTimeout(espera);
  }, [guardado.estado, guardar, layout, modificado, plantillaId]);

  useEffect(() => {
    if (!modificado && guardado.estado !== "guardando") return;
    const advertir = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", advertir);
    return () => window.removeEventListener("beforeunload", advertir);
  }, [guardado.estado, modificado]);

  return {
    layout,
    editar,
    deshacer,
    rehacer,
    puedeDeshacer: historial.anteriores.length > 0,
    puedeRehacer: historial.siguientes.length > 0,
    modificado,
    guardado,
    guardar: () => guardar(layout),
  };
}

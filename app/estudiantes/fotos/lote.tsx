"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { subirFoto } from "../acciones";
import { reducirImagen } from "@/lib/imagen";
import { nieDelNombre } from "../imagen";

type Estudiante = { id: string; nie: string; nombre: string; foto: boolean };

type Estado =
  | "listo"
  | "sin-nie"
  | "no-encontrado"
  | "ya-tiene"
  | "duplicado";

type Item = {
  clave: string;
  archivo: File;
  vista: string;
  nie: string | null;
  estudiante: Estudiante | null;
  estado: Estado;
};

const ETIQUETA: Record<Estado, string> = {
  listo: "Lista",
  "sin-nie": "Sin NIE en el nombre",
  "no-encontrado": "NIE no encontrado",
  "ya-tiene": "Ya tiene foto",
  duplicado: "Archivo repetido",
};

export default function LoteFotos({
  estudiantes,
}: {
  estudiantes: Estudiante[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [asignando, setAsignando] = useState(false);
  const [progreso, setProgreso] = useState({ hechas: 0, total: 0 });
  const [resultado, setResultado] = useState<{ ok: number; fallos: number } | null>(
    null,
  );

  const listos = items.filter((i) => i.estado === "listo").length;

  function elegir(evento: React.ChangeEvent<HTMLInputElement>) {
    const archivos = Array.from(evento.target.files ?? []);
    const porNie = new Map(estudiantes.map((e) => [e.nie, e]));
    const vistos = new Set<string>();

    const nuevos: Item[] = archivos.map((archivo, indice) => {
      const nie = nieDelNombre(archivo.name);
      const estudiante = nie ? (porNie.get(nie) ?? null) : null;

      let estado: Estado = "listo";
      if (!nie) estado = "sin-nie";
      else if (!estudiante) estado = "no-encontrado";
      else if (estudiante.foto) estado = "ya-tiene";
      else if (vistos.has(nie)) estado = "duplicado";

      if (estado === "listo" && nie) vistos.add(nie);

      return {
        clave: `${archivo.name}-${indice}`,
        archivo,
        vista: URL.createObjectURL(archivo),
        nie,
        estudiante,
        estado,
      };
    });

    setItems(nuevos);
    setResultado(null);
    setProgreso({ hechas: 0, total: 0 });
  }

  async function asignar() {
    const pendientes = items.filter(
      (i) => i.estado === "listo" && i.estudiante,
    );
    if (pendientes.length === 0) return;

    setAsignando(true);
    setProgreso({ hechas: 0, total: pendientes.length });

    const subidos = new Set<string>();
    let ok = 0;
    let fallos = 0;

    for (const item of pendientes) {
      const estudiante = item.estudiante!;

      try {
        const reducida = await reducirImagen(item.archivo);
        const datos = new FormData();
        datos.append("estudianteId", estudiante.id);
        datos.append(
          "foto",
          new File([reducida], `${estudiante.id}.jpg`, { type: "image/jpeg" }),
        );

        const respuesta = await subirFoto(null, datos);

        if (respuesta?.ok) {
          ok += 1;
          subidos.add(estudiante.id);
        } else {
          fallos += 1;
        }
      } catch {
        fallos += 1;
      }

      setProgreso((p) => ({ ...p, hechas: p.hechas + 1 }));
    }

    setItems((prev) =>
      prev.map((i) =>
        i.estudiante && subidos.has(i.estudiante.id)
          ? { ...i, estado: "ya-tiene" as Estado }
          : i,
      ),
    );

    setResultado({ ok, fallos });
    setAsignando(false);
    router.refresh();
  }

  return (
    <div className="lote">
      <div className="lote-top">
        <label className="campo-archivo lote-elegir">
          <span>Elegir fotos</span>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={elegir}
            disabled={asignando}
          />
        </label>

        <button
          type="button"
          className="boton"
          onClick={asignar}
          disabled={listos === 0 || asignando}
        >
          {asignando
            ? `Asignando ${progreso.hechas} de ${progreso.total}…`
            : `Asignar ${listos} ${listos === 1 ? "foto" : "fotos"}`}
        </button>
      </div>

      <p className="nota">
        El nombre del archivo empieza con el NIE: <code>12583047.jpg</code> o{" "}
        <code>12583047_karla.jpg</code>. Un número en medio del nombre no
        cuenta: preferimos no adivinar antes que asignar mal.
      </p>

      {resultado && (
        <div className="resultado ok">
          <p>
            <b>{resultado.ok}</b>{" "}
            {resultado.ok === 1 ? "foto asignada" : "fotos asignadas"}
            {resultado.fallos > 0 && (
              <>
                {" "}
                · <b>{resultado.fallos}</b> con error
              </>
            )}
            .
          </p>
        </div>
      )}

      {items.length > 0 && (
        <div className="tabla-scroll">
        <table className="tabla tabla-lote">
          <thead>
            <tr>
              <th></th>
              <th>Archivo</th>
              <th>NIE</th>
              <th>Estudiante</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.clave}>
                <td className="foto-celda">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="foto-mini" src={item.vista} alt="" />
                </td>
                <td className="archivo">{item.archivo.name}</td>
                <td className="mono">{item.nie ?? "—"}</td>
                <td>{item.estudiante?.nombre ?? "—"}</td>
                <td>
                  {item.estado === "listo" ? (
                    <span className="chip ok">{ETIQUETA[item.estado]}</span>
                  ) : (
                    <span className="chip warn">{ETIQUETA[item.estado]}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}

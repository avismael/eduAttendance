"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { BLOQUES, DIAS, aHora12, ventanaDia, type Bloque } from "@/lib/horario";
import { guardarHorario } from "../acciones";

type Fila = {
  dia: number;
  bloque: number;
  entrada: string;
  salida: string;
  tolerancia: number;
};

const clave = (dia: number, bloque: number) => `${dia}-${bloque}`;

export default function FormularioHorario({
  seccionId,
  inicial,
  apertura,
  cierre,
}: {
  seccionId: string;
  inicial: Bloque[];
  apertura: number;
  cierre: number;
}) {
  const [valor, setValor] = useState<Record<string, Fila>>(() => {
    const mapa: Record<string, Fila> = {};

    for (let dia = 1; dia <= 5; dia += 1) {
      for (let bloque = 1; bloque <= 2; bloque += 1) {
        const guardado = inicial.find(
          (b) => b.dia === dia && b.bloque === bloque,
        );
        mapa[clave(dia, bloque)] = guardado
          ? {
              dia,
              bloque,
              entrada: guardado.entrada,
              salida: guardado.salida,
              tolerancia: guardado.tolerancia,
            }
          : { dia, bloque, entrada: "", salida: "", tolerancia: 10 };
      }
    }

    return mapa;
  });

  const [estado, accion, pendiente] = useActionState(guardarHorario, null);

  function cambiar(
    dia: number,
    bloque: number,
    campo: keyof Fila,
    v: string | number,
  ) {
    setValor((prev) => ({
      ...prev,
      [clave(dia, bloque)]: { ...prev[clave(dia, bloque)], [campo]: v },
    }));
  }

  return (
    <form action={accion} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="seccionId" value={seccionId} />

      <Card>
        <CardContent className="pt-6">
          <div className="hidden grid-cols-[90px_1fr_1fr] gap-4 px-1 pb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:grid">
            <span>Día</span>
            <span>Mañana</span>
            <span>Tarde</span>
          </div>

          {DIAS.map((nombre, indice) => {
            const dia = indice + 1;

            return (
              <div
                key={dia}
                className="grid gap-3 border-b py-3 last:border-0 sm:grid-cols-[90px_1fr_1fr] sm:items-start"
              >
                <span className="pt-2 text-sm font-semibold">{nombre}</span>

                {[1, 2].map((bloque) => {
                  const fila = valor[clave(dia, bloque)];
                  const completa = fila.entrada !== "" && fila.salida !== "";
                  const ventana = completa
                    ? ventanaDia(
                        fila.entrada,
                        fila.salida,
                        fila.tolerancia,
                        apertura,
                        cierre,
                      )
                    : null;

                  return (
                    <div
                      key={bloque}
                      className="flex min-w-0 flex-col gap-1"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Input
                          type="time"
                          name={`entrada-${dia}-${bloque}`}
                          value={fila.entrada}
                          aria-label={`Entrada del ${nombre}, ${BLOQUES[bloque - 1]}`}
                          onChange={(e) =>
                            cambiar(dia, bloque, "entrada", e.target.value)
                          }
                          onBlur={(e) => {
                            // Un valor a medio escribir no se puede enviar:
                            // se limpia para que el bloque quede vacío.
                            if (e.target.validity.badInput) {
                              cambiar(dia, bloque, "entrada", "");
                            }
                          }}
                          className="h-8 w-[104px] text-xs"
                        />
                        <span className="text-muted-foreground">–</span>
                        <Input
                          type="time"
                          name={`salida-${dia}-${bloque}`}
                          value={fila.salida}
                          aria-label={`Salida del ${nombre}, ${BLOQUES[bloque - 1]}`}
                          onChange={(e) =>
                            cambiar(dia, bloque, "salida", e.target.value)
                          }
                          onBlur={(e) => {
                            if (e.target.validity.badInput) {
                              cambiar(dia, bloque, "salida", "");
                            }
                          }}
                          className="h-8 w-[104px] text-xs"
                        />
                        <label className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          tol.
                          <Input
                            type="number"
                            name={`tolerancia-${dia}-${bloque}`}
                            min={0}
                            max={60}
                            value={fila.tolerancia}
                            onChange={(e) =>
                              cambiar(
                                dia,
                                bloque,
                                "tolerancia",
                                Number(e.target.value),
                              )
                            }
                            className="h-8 w-14 text-xs"
                          />
                        </label>
                      </div>

                      <span className="text-[10.5px] tabular-nums text-muted-foreground">
                        {ventana ? (
                          <>
                            Abre <b className="text-foreground">{aHora12(ventana.abre)}</b>{" "}
                            · Tarde{" "}
                            <b className="text-foreground">{aHora12(ventana.tarde)}</b>{" "}
                            · Cierra{" "}
                            <b className="text-foreground">{aHora12(ventana.cierra)}</b>
                          </>
                        ) : (
                          "Sin clase"
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pendiente}>
          {pendiente ? "Guardando…" : "Guardar horario"}
        </Button>

        {estado?.ok && (
          <span className="text-sm font-semibold text-emerald-700">
            Horario guardado
          </span>
        )}
        {estado?.error && (
          <span className="text-sm text-destructive" role="alert">
            {estado.error}
          </span>
        )}
      </div>
    </form>
  );
}

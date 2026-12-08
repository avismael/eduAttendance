"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { crearEstudiante } from "./acciones";

type Seccion = { id: string; etiqueta: string };

export default function FormularioEstudiante({
  secciones,
}: {
  secciones: Seccion[];
}) {
  const [estado, accion, pendiente] = useActionState(crearEstudiante, null);

  const [nie, setNie] = useState("");
  const [nombres, setNombres] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [seccionId, setSeccionId] = useState("");

  useEffect(() => {
    if (estado?.ok) {
      setNie("");
      setNombres("");
      setApellidos("");
      setSeccionId("");
    }
  }, [estado]);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Nuevo estudiante</Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nuevo estudiante</DialogTitle>
          <DialogDescription>
            Al matricularlo se genera su código de activación.
          </DialogDescription>
        </DialogHeader>

        <form action={accion} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="nie">NIE</Label>
            <Input
              id="nie"
              name="nie"
              inputMode="numeric"
              maxLength={12}
              value={nie}
              onChange={(e) => setNie(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="nombres">Nombres</Label>
              <Input
                id="nombres"
                name="nombres"
                maxLength={80}
                value={nombres}
                onChange={(e) => setNombres(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="apellidos">Apellidos</Label>
              <Input
                id="apellidos"
                name="apellidos"
                maxLength={80}
                value={apellidos}
                onChange={(e) => setApellidos(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="seccionId">Sección</Label>
            <select
              id="seccionId"
              name="seccionId"
              required
              value={seccionId}
              onChange={(e) => setSeccionId(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <option value="" disabled>
                Elegí una
              </option>
              {secciones.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.etiqueta}
                </option>
              ))}
            </select>
          </div>

          {estado?.ok && (
            <div className="rounded-md border bg-secondary/60 p-3 text-sm">
              <p>
                <b>{estado.nombre}</b> quedó matriculado.
              </p>
              <p className="mt-1">
                Código de activación:{" "}
                <b className="font-mono tracking-wider">{estado.codigo}</b>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Entregalo en persona: con ese código elige su PIN en /activar.
              </p>
            </div>
          )}

          {estado?.error && (
            <p
              className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive"
              role="alert"
            >
              {estado.error}
            </p>
          )}

          <Button type="submit" disabled={pendiente}>
            {pendiente ? "Creando…" : "Matricular"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

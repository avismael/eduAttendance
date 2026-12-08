"use client";

import { useActionState } from "react";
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
import { importarEstudiantes } from "./acciones";

export default function Importar() {
  const [estado, accion, pendiente] = useActionState(importarEstudiantes, null);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Importar CSV</Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Importar CSV</DialogTitle>
          <DialogDescription>
            Formato: nie,nombres,apellidos,seccion. La sección se escribe 1A o
            1° A. Las filas malas se rechazan sin frenar al resto.
          </DialogDescription>
        </DialogHeader>

        <form action={accion} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="archivo">Archivo</Label>
            <Input id="archivo" name="archivo" type="file" accept=".csv" required />
          </div>

          <Button type="submit" disabled={pendiente}>
            {pendiente ? "Importando…" : "Importar"}
          </Button>
        </form>

        {estado?.error && (
          <p
            className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive"
            role="alert"
          >
            {estado.error}
          </p>
        )}

        {estado && !estado.error && (
          <div className="rounded-md border p-3 text-sm">
            <p>
              <b>{estado.importados}</b>{" "}
              {estado.importados === 1 ? "importado" : "importados"} ·{" "}
              <b>{estado.rechazados.length}</b>{" "}
              {estado.rechazados.length === 1 ? "rechazado" : "rechazados"}
            </p>

            {estado.codigos.length > 0 && (
              <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
                {estado.codigos.map((c) => (
                  <li key={c.nie}>
                    {c.nombre} · NIE {c.nie} ·{" "}
                    <b className="font-mono text-foreground">{c.codigo}</b>
                  </li>
                ))}
              </ul>
            )}

            {estado.rechazados.length > 0 && (
              <ul className="mt-2 space-y-0.5 text-xs text-destructive">
                {estado.rechazados.map((r) => (
                  <li key={r.linea}>
                    Línea {r.linea}: {r.motivo}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

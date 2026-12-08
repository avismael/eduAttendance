"use client";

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
import { editarSeccion, estadoSeccion } from "./acciones";

const CAMPO =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

type Seccion = {
  id: string;
  grado: number;
  letra: string;
  jornada: string;
  nombre: string | null;
  docenteId: string | null;
  activa: boolean;
};

export default function EditarSeccion({
  seccion,
  docentes,
}: {
  seccion: Seccion;
  docentes: { id: string; nombre: string }[];
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          Editar
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {seccion.grado}° {seccion.letra}
          </DialogTitle>
          <DialogDescription>
            Si cambiás la jornada se rehacen los bloques de horario y se pierden
            los ajustes hechos día por día.
          </DialogDescription>
        </DialogHeader>

        <form action={editarSeccion} className="grid gap-4">
          <input type="hidden" name="seccionId" value={seccion.id} />

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor={`grado-${seccion.id}`}>Grado</Label>
              <Input
                id={`grado-${seccion.id}`}
                name="grado"
                type="number"
                min={1}
                max={12}
                required
                defaultValue={seccion.grado}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor={`letra-${seccion.id}`}>Letra</Label>
              <Input
                id={`letra-${seccion.id}`}
                name="letra"
                maxLength={1}
                required
                defaultValue={seccion.letra}
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`jornada-${seccion.id}`}>Jornada</Label>
            <select
              id={`jornada-${seccion.id}`}
              name="jornada"
              defaultValue={seccion.jornada}
              className={CAMPO}
            >
              <option value="completa">Mañana y tarde</option>
              <option value="matutino">Solo matutino</option>
              <option value="vespertino">Solo vespertino</option>
            </select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`nombre-${seccion.id}`}>Nombre o especialidad</Label>
            <Input
              id={`nombre-${seccion.id}`}
              name="nombre"
              maxLength={60}
              defaultValue={seccion.nombre ?? ""}
              placeholder="Contaduría (opcional)"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`docente-${seccion.id}`}>Docente orientador</Label>
            <select
              id={`docente-${seccion.id}`}
              name="docenteId"
              required
              defaultValue={seccion.docenteId ?? ""}
              className={CAMPO}
            >
              <option value="" disabled>
                {docentes.length === 0
                  ? "No hay docentes registrados"
                  : "Elegí al docente…"}
              </option>
              {docentes.map((docente) => (
                <option key={docente.id} value={docente.id}>
                  {docente.nombre}
                </option>
              ))}
            </select>
          </div>

          <Button type="submit">Guardar cambios</Button>
        </form>

        <form
          action={estadoSeccion}
          className="grid gap-2 border-t border-border pt-4"
        >
          <input type="hidden" name="seccionId" value={seccion.id} />
          <input
            type="hidden"
            name="accion"
            value={seccion.activa ? "eliminar" : "reactivar"}
          />
          <Button type="submit" variant="outline">
            {seccion.activa ? "Eliminar o desactivar" : "Reactivar sección"}
          </Button>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {seccion.activa
              ? "Si la sección tiene matrículas o resúmenes diarios se desactiva en vez de borrarse, para no perder historia."
              : "La sección está desactivada: no se ofrece para matrícula."}
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
}

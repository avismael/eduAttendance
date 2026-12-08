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
import {
  cambiarSeccionEstudiante,
  editarEstudiante,
  estadoEstudiante,
} from "./acciones";

const CAMPO =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export default function EditarEstudiante({
  estudiante,
  secciones,
  puedeBorrar,
}: {
  estudiante: {
    id: string;
    nie: string;
    nombres: string;
    apellidos: string;
    email: string;
    fechaNacimiento: string | null;
    activo: boolean;
    seccionId: string | null;
  };
  secciones: { id: string; etiqueta: string }[];
  puedeBorrar: boolean;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          Editar
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {estudiante.apellidos}, {estudiante.nombres}
          </DialogTitle>
          <DialogDescription>
            {estudiante.activo
              ? `NIE ${estudiante.nie}`
              : `NIE ${estudiante.nie} · estudiante desactivado`}
          </DialogDescription>
        </DialogHeader>

        <form action={editarEstudiante} className="grid gap-4">
          <input type="hidden" name="estudianteId" value={estudiante.id} />

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor={`nombres-${estudiante.id}`}>Nombres</Label>
              <Input
                id={`nombres-${estudiante.id}`}
                name="nombres"
                required
                defaultValue={estudiante.nombres}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor={`apellidos-${estudiante.id}`}>Apellidos</Label>
              <Input
                id={`apellidos-${estudiante.id}`}
                name="apellidos"
                required
                defaultValue={estudiante.apellidos}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor={`nie-${estudiante.id}`}>NIE</Label>
              <Input
                id={`nie-${estudiante.id}`}
                name="nie"
                required
                inputMode="numeric"
                defaultValue={estudiante.nie}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor={`nacimiento-${estudiante.id}`}>
                Fecha de nacimiento
              </Label>
              <Input
                id={`nacimiento-${estudiante.id}`}
                name="fechaNacimiento"
                type="date"
                defaultValue={estudiante.fechaNacimiento ?? ""}
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`email-${estudiante.id}`}>Correo</Label>
            <Input
              id={`email-${estudiante.id}`}
              name="email"
              type="email"
              required
              defaultValue={estudiante.email}
            />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              El NIE es el usuario de acceso: al cambiarlo, el correo
              institucional y el acceso del estudiante cambian con él.
            </p>
          </div>

          <Button type="submit">Guardar cambios</Button>
        </form>

        <form action={cambiarSeccionEstudiante} className="grid gap-2 border-t border-border pt-4">
          <input type="hidden" name="estudianteId" value={estudiante.id} />
          <Label htmlFor={`seccion-${estudiante.id}`}>Cambiar de sección</Label>
          <select
            id={`seccion-${estudiante.id}`}
            name="seccionId"
            required
            defaultValue={estudiante.seccionId ?? ""}
            className={CAMPO}
          >
            <option value="" disabled>
              {secciones.length === 0
                ? "No hay secciones activas"
                : "Elegí la sección…"}
            </option>
            {secciones.map((seccion) => (
              <option key={seccion.id} value={seccion.id}>
                {seccion.etiqueta}
              </option>
            ))}
          </select>
          <Button type="submit" variant="outline">
            Cambiar de sección
          </Button>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Cierra la matrícula actual y abre una nueva. El historial de
            asistencia del estudiante se conserva.
          </p>
        </form>

        {puedeBorrar && (
        <form action={estadoEstudiante} className="grid gap-2 border-t border-border pt-4">
          <input type="hidden" name="estudianteId" value={estudiante.id} />
          <input
            type="hidden"
            name="accion"
            value={estudiante.activo ? "eliminar" : "reactivar"}
          />
          <Button type="submit" variant="outline">
            {estudiante.activo ? "Eliminar o desactivar" : "Reactivar estudiante"}
          </Button>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {estudiante.activo
              ? "Si el estudiante tiene marcas, matrículas, proyectos o carnet, se desactiva en vez de borrarse."
              : "Está desactivado: no puede entrar y no se ofrece para matrícula."}
          </p>
        </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

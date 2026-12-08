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
import { crearSeccion } from "./acciones";

export default function NuevaSeccion({
  docentes,
}: {
  docentes: { id: string; nombre: string }[];
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Nueva sección</Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nueva sección</DialogTitle>
          <DialogDescription>
            Se crean los cinco días con el horario de la jornada. Después se
            ajusta día por día.
          </DialogDescription>
        </DialogHeader>

        <form action={crearSeccion} className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="grado">Grado</Label>
              <Input
                id="grado"
                name="grado"
                type="number"
                min={1}
                max={12}
                defaultValue={1}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="letra">Letra</Label>
              <Input
                id="letra"
                name="letra"
                maxLength={1}
                defaultValue="A"
                className="uppercase"
                required
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="jornada">Jornada</Label>
            <select
              id="jornada"
              name="jornada"
              defaultValue="completa"
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <option value="completa">Mañana y tarde</option>
              <option value="matutino">Solo matutino</option>
              <option value="vespertino">Solo vespertino</option>
            </select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="docenteId">Docente orientador</Label>
            <select
              id="docenteId"
              name="docenteId"
              required
              defaultValue=""
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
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
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Solo aparecen docentes ya registrados en Personal. Este docente
              queda a cargo de los proyectos de la sección.
            </p>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="nombre">Nombre o especialidad</Label>
            <Input
              id="nombre"
              name="nombre"
              maxLength={60}
              placeholder="Contaduría (opcional)"
            />
          </div>

          <Button type="submit">Crear sección</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

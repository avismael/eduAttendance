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
import { crearPersonal } from "./acciones";

const CAMPO =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

const ROLES = [
  { valor: "direccion", etiqueta: "Dirección" },
  { valor: "subdirector", etiqueta: "Subdirección" },
  { valor: "coordinacion", etiqueta: "Coordinación" },
  { valor: "docente", etiqueta: "Docente" },
  { valor: "encargado", etiqueta: "Encargado de proyecto" },
];

export default function NuevaCuenta() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Nueva cuenta</Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nueva cuenta</DialogTitle>
          <DialogDescription>
            La contraseña inicial la entregás vos: la persona entra con su
            correo y esa clave.
          </DialogDescription>
        </DialogHeader>

        <form action={crearPersonal} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="nombre">Nombre completo</Label>
            <Input id="nombre" name="nombre" required autoComplete="off" />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="email">Correo</Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="off"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="rol">Rol</Label>
            <select
              id="rol"
              name="rol"
              required
              defaultValue=""
              className={CAMPO}
            >
              <option value="" disabled>
                Elegí un rol…
              </option>
              {ROLES.map((rol) => (
                <option key={rol.valor} value={rol.valor}>
                  {rol.etiqueta}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="clave">Contraseña inicial</Label>
            <Input
              id="clave"
              name="clave"
              type="text"
              required
              minLength={10}
              autoComplete="off"
            />
          </div>

          <Button type="submit">Crear cuenta</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

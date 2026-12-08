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
import { editarPersonal, estadoPersonal } from "./acciones";

const CAMPO =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

const ROLES = [
  { valor: "direccion", etiqueta: "Dirección" },
  { valor: "subdirector", etiqueta: "Subdirección" },
  { valor: "coordinacion", etiqueta: "Coordinación" },
  { valor: "docente", etiqueta: "Docente" },
  { valor: "encargado", etiqueta: "Encargado de proyecto" },
];

type Cuenta = {
  id: string;
  nombre: string;
  email: string | null;
  rol: string;
  activo: boolean;
  secciones: string | null;
};

export default function EditarCuenta({ cuenta }: { cuenta: Cuenta }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          Editar
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{cuenta.nombre}</DialogTitle>
          <DialogDescription>
            {cuenta.email ?? "Sin correo"}
            {cuenta.secciones && ` · orienta ${cuenta.secciones}`}
            {!cuenta.activo && " · cuenta desactivada"}
          </DialogDescription>
        </DialogHeader>

        <form action={editarPersonal} className="grid gap-4">
          <input type="hidden" name="usuarioId" value={cuenta.id} />

          <div className="grid gap-2">
            <Label htmlFor={`nombre-${cuenta.id}`}>Nombre completo</Label>
            <Input
              id={`nombre-${cuenta.id}`}
              name="nombre"
              required
              defaultValue={cuenta.nombre}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`email-${cuenta.id}`}>Correo</Label>
            <Input
              id={`email-${cuenta.id}`}
              name="email"
              type="email"
              required
              defaultValue={cuenta.email ?? ""}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`rol-${cuenta.id}`}>Rol</Label>
            <select
              id={`rol-${cuenta.id}`}
              name="rol"
              required
              defaultValue={cuenta.rol}
              className={CAMPO}
            >
              {ROLES.map((rol) => (
                <option key={rol.valor} value={rol.valor}>
                  {rol.etiqueta}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`clave-${cuenta.id}`}>Contraseña nueva</Label>
            <Input
              id={`clave-${cuenta.id}`}
              name="clave"
              type="text"
              minLength={10}
              autoComplete="off"
              placeholder="Dejar vacío para no cambiarla"
            />
          </div>

          <Button type="submit">Guardar cambios</Button>
        </form>

        <form action={estadoPersonal} className="grid gap-2 border-t border-border pt-4">
          <input type="hidden" name="usuarioId" value={cuenta.id} />
          <input
            type="hidden"
            name="accion"
            value={cuenta.activo ? "desactivar" : "activar"}
          />
          <Button type="submit" variant="outline">
            {cuenta.activo ? "Desactivar cuenta" : "Activar cuenta"}
          </Button>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {cuenta.activo
              ? "Una cuenta desactivada no puede entrar, ni siquiera con una sesión abierta."
              : "La cuenta está desactivada: al activarla vuelve a poder entrar."}
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
}

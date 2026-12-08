import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Shell from "../shell";
import { pool } from "@/lib/db";
import { requerirSesion } from "@/lib/permisos";

export const dynamic = "force-dynamic";
export const metadata = { title: "Lugares · EduAttendancePlus" };

const ROLES = ["direccion", "coordinacion", "docente", "subdirector"];

export default async function Aula() {
  const usuario = await requerirSesion();

  if (!ROLES.includes(usuario.rol)) {
    return (
      <Shell usuario={usuario} activo="aula">
        <p className="text-sm text-muted-foreground">
          Solo el personal puede mostrar el QR del aula.
        </p>
      </Shell>
    );
  }

  const { rows } = await pool.query<{
    id: string;
    nombre: string;
    tipo: string;
    radio_m: number | null;
  }>(
    `select id, nombre, tipo::text as tipo, radio_m
       from lugar
      where activo
      order by nombre`,
  );

  return (
    <Shell usuario={usuario} activo="aula">
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-extrabold tracking-tight">Lugares</h1>
          <p className="text-sm text-muted-foreground">
            El QR del lugar se usa para marcar el servicio social.
          </p>
        </header>

        <Card>
          <CardHeader>
            <CardTitle className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Lugares activos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lugar</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Radio</TableHead>
                  <TableHead className="text-right"> </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((lugar) => (
                  <TableRow key={lugar.id}>
                    <TableCell className="font-semibold">
                      {lugar.nombre}
                    </TableCell>
                    <TableCell className="capitalize text-muted-foreground">
                      {lugar.tipo}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {lugar.radio_m ? `${lugar.radio_m} m` : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/qr/${lugar.id}?d=servicio`}>Mostrar QR</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}

                {rows.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      No hay lugares cargados.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}

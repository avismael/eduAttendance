"use client";

import { Download, FileImage, FileText } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function Descargas({ id, dosCaras, impresion }: { id: string; dosCaras: boolean; impresion: boolean }) {
  const [ppp, setPpp] = useState("300");
  const ruta = `/api/carnet/${id}/exportar`;
  const pdf = (
    <Button asChild className="min-h-11">
      <a href={`${ruta}?formato=pdf`} download>
        <FileText aria-hidden="true" /> Descargar PDF
      </a>
    </Button>
  );

  if (!impresion) return <div>{pdf}</div>;

  return (
    <div className="grid gap-2">
      <p className="m-0 text-sm font-semibold">Impresión PVC · 54 × 85,6 mm</p>
      <div className="flex flex-wrap items-center gap-2">
        {pdf}
        <label className="flex items-center gap-2 text-sm">
          Resolución PNG
          <select className="min-h-11 rounded-md border bg-card px-2" value={ppp} onChange={(e) => setPpp(e.target.value)}>
            <option value="300">300 ppp</option>
            <option value="600">600 ppp</option>
          </select>
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" className="min-h-11 bg-card">
          <a href={`${ruta}?formato=png&cara=frente&ppp=${ppp}`} download>
            <FileImage aria-hidden="true" /> PNG frente
          </a>
        </Button>
        {dosCaras && (
          <Button asChild variant="outline" className="min-h-11 bg-card">
            <a href={`${ruta}?formato=png&cara=reverso&ppp=${ppp}`} download>
              <Download aria-hidden="true" /> PNG reverso
            </a>
          </Button>
        )}
      </div>
      <p className="m-0 text-sm text-muted-foreground">
        {dosCaras ? "El PDF lleva primero el frente y después el reverso. " : ""}
        En el controlador de la impresora, usa tamaño real (100 %).
      </p>
    </div>
  );
}

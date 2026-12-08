"use client";

import { Button } from "@/components/ui/button";

export default function Imprimir({
  etiqueta = "Imprimir",
  clase,
}: {
  etiqueta?: string;
  clase?: string;
}) {
  return (
    <Button type="button" onClick={() => window.print()} className={clase}>
      {etiqueta}
    </Button>
  );
}

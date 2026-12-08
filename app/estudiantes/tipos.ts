export type Rechazo = { linea: number; motivo: string };

export type ConCodigo = { nombre: string; nie: string; codigo: string };

export type ResultadoImportacion = {
  importados: number;
  codigos: ConCodigo[];
  rechazados: Rechazo[];
  error?: string;
};

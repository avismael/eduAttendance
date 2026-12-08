/** Utilidades de horario: todo se calcula en minutos desde medianoche. */

export function aMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function aHora(minutos: number): string {
  const m = ((minutos % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, "0");
  const mm = String(m % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

/** Hora para mostrar: 6:45 a.m. Es como habla el centro. */
export function aHora12(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const sufijo = h < 12 ? "a.m." : "p.m.";
  const hora = h % 12 === 0 ? 12 : h % 12;
  return `${hora}:${String(m).padStart(2, "0")} ${sufijo}`;
}

export type Ventana = {
  /** Cuándo se puede marcar la entrada */
  abre: string;
  /** Desde cuándo la marca cuenta como tarde */
  tarde: string;
  /** Cuándo se cierra el día y quién no marcó salida queda pendiente */
  cierra: string;
};

/**
 * La ventana no se guarda: se deriva del horario (R06).
 * - abre: `apertura` minutos antes de clases
 * - tarde: `tolerancia` minutos después de la entrada
 * - cierra: `cierre` minutos después de la salida
 */
export function ventanaDia(
  entrada: string,
  salida: string,
  tolerancia: number,
  apertura: number,
  cierre: number,
): Ventana {
  const e = aMinutos(entrada);
  const s = aMinutos(salida);

  return {
    abre: aHora(e - apertura),
    tarde: aHora(e + tolerancia),
    cierra: aHora(s + cierre),
  };
}

export const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
export const BLOQUES = ["Mañana", "Tarde"];

export type Bloque = {
  dia: number;
  bloque: number;
  entrada: string;
  salida: string;
  tolerancia: number;
};

/** Bloques con los que nace una sección según su jornada (R31). */
export const HORAS_POR_JORNADA: Record<
  string,
  { bloque: number; entrada: string; salida: string }[]
> = {
  matutino: [{ bloque: 1, entrada: "07:00", salida: "12:00" }],
  // en el turno vespertino el bloque es el de la tarde, no el primero
  vespertino: [{ bloque: 2, entrada: "13:00", salida: "16:15" }],
  completa: [
    { bloque: 1, entrada: "07:00", salida: "12:00" },
    { bloque: 2, entrada: "13:00", salida: "16:15" },
  ],
};

/**
 * Ventana del día completo: de la primera entrada a la última salida.
 * Con dos turnos, la marca del mediodía queda dentro de la ventana.
 */
export function ventanaJornada(
  bloques: Bloque[],
  apertura: number,
  cierre: number,
): Ventana | null {
  if (bloques.length === 0) return null;

  const primero = bloques.reduce((a, b) =>
    aMinutos(a.entrada) <= aMinutos(b.entrada) ? a : b,
  );
  const ultimo = bloques.reduce((a, b) =>
    aMinutos(a.salida) >= aMinutos(b.salida) ? a : b,
  );

  return {
    abre: aHora(aMinutos(primero.entrada) - apertura),
    tarde: aHora(aMinutos(primero.entrada) + primero.tolerancia),
    cierra: aHora(aMinutos(ultimo.salida) + cierre),
  };
}

/** Anillo de progreso: el sello que marca cuánto llevás. */
export default function Anillo({
  valor,
  tamano = 84,
  sufijo = "%",
}: {
  valor: number;
  tamano?: number;
  sufijo?: string;
}) {
  const radio = 26;
  const circunferencia = 2 * Math.PI * radio;
  const recorte = Math.min(100, Math.max(0, valor));
  const largo = (circunferencia * recorte) / 100;

  return (
    <span
      className="relative grid flex-none place-items-center"
      style={{ width: tamano, height: tamano }}
    >
      <svg viewBox="0 0 56 56" className="size-full -rotate-90" aria-hidden="true">
        <circle
          cx="28"
          cy="28"
          r={radio}
          fill="none"
          stroke="var(--est-borde)"
          strokeWidth="5"
        />
        <circle
          cx="28"
          cy="28"
          r={radio}
          fill="none"
          stroke="var(--est-azul)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={`${largo} ${circunferencia}`}
        />
      </svg>

      <span className="absolute flex flex-col items-center leading-none">
        <span className="est-num text-[22px] font-bold">
          {Math.round(valor)}
          <span className="text-[12px] text-muted-foreground">{sufijo}</span>
        </span>
      </span>
    </span>
  );
}

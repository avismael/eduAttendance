import { LogOut } from "lucide-react";

export default function CerrarSesion({
  compacto = false,
}: {
  compacto?: boolean;
}) {
  return (
    <form action="/api/auth/logout" method="post">
      <button
        type="submit"
        className="cerrar inline-flex items-center gap-1.5"
        aria-label={compacto ? "Cerrar sesión" : undefined}
        title={compacto ? "Cerrar sesión" : undefined}
      >
        <LogOut size={17} strokeWidth={1.8} aria-hidden="true" className="shrink-0" />
        {!compacto && "Cerrar sesión"}
      </button>
    </form>
  );
}

import { redirect } from "next/navigation";
import { textoConfig } from "@/lib/config";
import { usuarioActual } from "@/lib/sesion";
import MarcoAcceso from "../marco-acceso";
import Formulario from "./formulario";

export const dynamic = "force-dynamic";
export const metadata = { title: "Activar cuenta · EduAttendancePlus" };

export default async function Activar() {
  if (await usuarioActual()) redirect("/");

  const [logo, institucion, codigo] = await Promise.all([
    textoConfig("institucion.logo", ""),
    textoConfig("institucion.nombre", "Centro educativo"),
    textoConfig("institucion.codigo", ""),
  ]);

  return (
    <MarcoAcceso
      logo={logo}
      institucion={institucion}
      codigo={codigo}
      titulo="Activa tu cuenta"
      descripcion="Usa tu NIE y el código que te dio tu centro educativo."
    >
      <Formulario />
    </MarcoAcceso>
  );
}

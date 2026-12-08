import { redirect } from "next/navigation";
import { textoConfig } from "@/lib/config";
import { usuarioActual } from "@/lib/sesion";
import Formulario from "./formulario";

export const dynamic = "force-dynamic";

export default async function Entrar() {
  if (await usuarioActual()) redirect("/");

  const [logo, institucion, codigo] = await Promise.all([
    textoConfig("institucion.logo", ""),
    textoConfig("institucion.nombre", "Centro educativo"),
    textoConfig("institucion.codigo", ""),
  ]);

  return <Formulario logo={logo} institucion={institucion} codigo={codigo} />;
}

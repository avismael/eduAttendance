import { ALTO, ANCHO, type LayoutCara } from "@/lib/plantilla";
import { esFuenteArchivo, estiloFuentes } from "@/lib/fuentes-carnet";
import { Contenido, estiloElemento, type DatosCarnet } from "../elemento";

/** Carnet vertical: los elementos van donde dice la plantilla. */
export default function Tarjeta({
  datos,
  layout,
  qrSvg,
}: {
  datos: DatosCarnet;
  layout: LayoutCara;
  qrSvg: string;
}) {
  const fuentes = estiloFuentes(layout.elementos.map((el) => el.fuente).filter(esFuenteArchivo));

  return (
    <article
      className="carnet"
      style={{
        background: layout.fondo,
        color: layout.tinta,
        borderColor: layout.sello,
        width: `${ANCHO}mm`,
        height: `${ALTO}mm`,
      }}
    >
      {fuentes && <style>{fuentes}</style>}
      {layout.fondoImagen && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="carnet-fondo"
          src={`/api/plantilla/${layout.fondoImagen}`}
          alt=""
        />
      )}

      {layout.elementos.map((el) => (
        <div
          key={el.id}
          className={`carnet-el ${
            el.tipo === "variable" ? `el-${el.campo}` : `el-${el.tipo}`
          }`}
          style={estiloElemento(el)}
        >
          <Contenido el={el} datos={datos} sello={layout.sello} qrSvg={qrSvg} />
        </div>
      ))}
    </article>
  );
}

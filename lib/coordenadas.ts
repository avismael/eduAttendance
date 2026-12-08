/**
 * Acepta coordenadas como las copia la gente:
 *   13°22'27.4"N 88°24'54.4"W
 *   13.374278, -88.415111
 *   https://www.google.com/maps/@13.374278,-88.415111,17z
 * Devuelve null si no se entiende.
 */
export function parsearCoordenadas(
  texto: string,
): { lat: number; lng: number } | null {
  const limpio = texto.trim();
  if (!limpio) return null;

  const acotar = (lat: number, lng: number) => {
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    ) {
      return null;
    }
    return { lat, lng };
  };

  // enlace de Google Maps
  const enlace =
    limpio.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/) ??
    limpio.match(/[?&]q=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (enlace) return acotar(Number(enlace[1]), Number(enlace[2]));

  // grados, minutos y segundos
  const dms = [
    ...limpio.matchAll(
      /(\d{1,3})\s*[°º]\s*(\d{1,2})\s*['′’]\s*(\d{1,2}(?:[.,]\d+)?)\s*(?:"|″|”)?\s*([NSEWnsew])/g,
    ),
  ];

  if (dms.length === 2) {
    const aDecimal = (parte: RegExpMatchArray) => {
      const grados =
        Number(parte[1]) +
        Number(parte[2]) / 60 +
        Number(parte[3].replace(",", ".")) / 3600;
      const hemisferio = parte[4].toUpperCase();
      return hemisferio === "S" || hemisferio === "W" ? -grados : grados;
    };

    const uno = aDecimal(dms[0]);
    const dos = aDecimal(dms[1]);
    const primeroEsLat = /[NS]/.test(dms[0][4]);

    return acotar(primeroEsLat ? uno : dos, primeroEsLat ? dos : uno);
  }

  // par decimal separado por coma, punto y coma o espacio
  const par = limpio.match(
    /(-?\d{1,3}(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:[.,]\d+)?)/,
  );

  if (par) {
    const lat = Number(par[1].replace(",", "."));
    const lng = Number(par[2].replace(",", "."));
    return acotar(lat, lng);
  }

  return null;
}

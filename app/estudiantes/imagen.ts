/**
 * El NIE sale del **inicio** del nombre del archivo:
 *   12583047.jpg        ✔
 *   12583047_karla.jpg  ✔
 *   IMG_20260101.jpg    ✘ (ese número no es un NIE)
 *
 * La regla es estricta a propósito: un número en medio del nombre suele
 * ser una fecha o un contador, y adivinar mal deja la foto en el
 * expediente de otro.
 */
export function nieDelNombre(nombre: string): string | null {
  const base = nombre.replace(/\.[^.]+$/, "").trim();
  const encontrado = base.match(/^(\d{6,12})(?:\D|$)/);
  return encontrado ? encontrado[1] : null;
}

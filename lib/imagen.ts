/**
 * Reduce una imagen en el navegador: lado mayor en `max`.
 * Con `conservarAlfa` conserva la transparencia: si la imagen tiene
 * píxeles transparentes se guarda en PNG; si no, en JPEG.
 * Vive del lado del cliente porque usa canvas.
 */
export async function reducirImagen(
  archivo: File,
  max = 900,
  conservarAlfa = false,
): Promise<Blob> {
  const bitmap = await createImageBitmap(archivo);
  const escala = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const ancho = Math.max(1, Math.round(bitmap.width * escala));
  const alto = Math.max(1, Math.round(bitmap.height * escala));

  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;

  const ctx = lienzo.getContext("2d");
  if (!ctx) throw new Error("Sin canvas");

  ctx.drawImage(bitmap, 0, 0, ancho, alto);

  let tipo = "image/jpeg";

  if (conservarAlfa) {
    const pixeles = ctx.getImageData(0, 0, ancho, alto).data;
    for (let i = 3; i < pixeles.length; i += 4) {
      if (pixeles[i] < 250) {
        tipo = "image/png";
        break;
      }
    }
  }

  return new Promise((resolver) => {
    lienzo.toBlob(
      (blob) => resolver(blob ?? new Blob([], { type: tipo })),
      tipo,
      tipo === "image/jpeg" ? 0.85 : undefined,
    );
  });
}

/** Hace transparente el color indicado solo donde está conectado al borde. */
export async function quitarFondoPorColor(imagen: Blob, color: string, tolerancia: number): Promise<Blob | null> {
  const bitmap = await createImageBitmap(imagen);
  const lienzo = document.createElement("canvas");
  lienzo.width = bitmap.width;
  lienzo.height = bitmap.height;
  const { width, height } = lienzo;
  const ctx = lienzo.getContext("2d");
  try {
    if (!ctx) throw new Error("Sin canvas");
    ctx.drawImage(bitmap, 0, 0);
  } finally {
    bitmap.close();
  }
  const pixeles = ctx.getImageData(0, 0, width, height);
  const datos = pixeles.data;
  const [rojo, verde, azul] = [1, 3, 5].map((inicio) => parseInt(color.slice(inicio, inicio + 2), 16));
  const distanciaMaxima = 3 * (255 * tolerancia / 100) ** 2;
  const visitados = new Uint8Array(width * height);
  const cola = new Uint32Array(visitados.length);
  let total = 0;
  let modificado = false;

  function agregar(pixel: number) {
    if (visitados[pixel]) return;
    visitados[pixel] = 1;
    const i = pixel * 4;
    if (datos[i + 3] !== 0) {
      const distancia = (datos[i] - rojo) ** 2 + (datos[i + 1] - verde) ** 2 + (datos[i + 2] - azul) ** 2;
      if (distancia > distanciaMaxima) return;
      datos[i + 3] = 0;
      modificado = true;
    }
    cola[total++] = pixel;
  }

  for (let x = 0; x < width; x++) {
    agregar(x);
    agregar((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    agregar(y * width);
    agregar(y * width + width - 1);
  }
  for (let i = 0; i < total; i++) {
    const pixel = cola[i];
    const x = pixel % width;
    if (x > 0) agregar(pixel - 1);
    if (x < width - 1) agregar(pixel + 1);
    if (pixel >= width) agregar(pixel - width);
    if (pixel < width * (height - 1)) agregar(pixel + width);
  }

  if (!modificado) return null;
  ctx.putImageData(pixeles, 0, 0);
  return new Promise((resolver, rechazar) => {
    lienzo.toBlob((blob) => {
      if (blob) resolver(blob);
      else rechazar(new Error("No se pudo generar el PNG"));
    }, "image/png");
  });
}

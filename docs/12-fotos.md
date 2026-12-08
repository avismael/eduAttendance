# Fotos

La foto del estudiante: se elige, se reduce, se guarda y se muestra en la lista y en su ficha. Se puede cargar de a una o por lote.

La foto **no bloquea la matrícula** (R33). Un estudiante sin foto existe y puede entrar; lo que queda pendiente es el carnet.

---

## Cómo funciona

1. En **Estudiantes**, tocás el nombre y abrís su ficha.
2. **Elegir foto** abre la cámara en el teléfono (`capture="environment"`) o el archivo en la computadora.
3. La imagen se reduce a 900 px de lado mayor y se convierte a JPEG en el navegador.
4. **Guardar foto** la sube; queda asociada al estudiante.
5. La lista muestra la miniatura y la ficha la foto completa.

En la lista, quien no tiene foto muestra sus iniciales.

### Carga por lote

Para cuando ya existen los archivos y no hay que fotografiar a nadie.

1. **Estudiantes → Cargar fotos por lote.**
2. Elegís varias imágenes a la vez.
3. El sistema lee el NIE del **nombre del archivo** y cruza con la matrícula.
4. Aparece una tabla: cada archivo con su estudiante y su estado.
5. Recién ahí, **Asignar**.

| Estado | Qué significa |
|---|---|
| Lista | El NIE existe y no tiene foto: se va a asignar |
| Sin NIE en el nombre | El archivo no empieza con 6 a 12 dígitos |
| NIE no encontrado | No hay estudiante con ese NIE |
| Ya tiene foto | Se salta; no se reemplaza sin querer |
| Archivo repetido | Dos archivos con el mismo NIE en el mismo lote |

**El nombre propone, la persona confirma.** No se asigna nada sin pasar por la revisión: una foto en el expediente equivocado es peor que una foto pendiente.

### Cámara

Sin archivos de por medio: se fotografía al estudiante ahí mismo.

1. En la ficha, **Tomar foto**.
2. Se abre la cámara con la silueta guía: esquinas del encuadre, óvalo de la cabeza y curva de los hombros.
3. **Capturar** congela el recorte 3:4 centrado, que es exactamente lo que se veía.
4. **Usar esta foto** la deja en la vista previa; **Guardar foto** la sube.
5. **Cambiar cámara** alterna frontal y trasera.

La guía está dibujada con doble trazo —oscuro abajo, blanco arriba— para que se lea sobre fondos claros y oscuros.

> La cámara del navegador solo funciona en **HTTPS o localhost**. Si el sistema se abre por la IP del servidor en HTTP, el navegador la bloquea y queda «Elegir foto».

---

## Cambiar la foto

La foto nueva **reemplaza** a la anterior: se escribe el mismo archivo `<uuid>.jpg`. Nunca quedan dos versiones ni se acumula espacio.

Lo único que cambia es la marca `foto_actualizada_en`, que viaja en la URL (`/api/fotos/:id?v=…`). Así el navegador no sigue mostrando la foto vieja después de cambiarla.

## Dónde se guarda

- Un volumen Docker (`uploads`) montado en `/app/uploads`.
- La variable `UPLOADS_DIR` define la carpeta; en desarrollo es `./uploads`.
- Solo se guardan nombres generados por el sistema (`<uuid>.jpg`): nunca una ruta que venga del cliente.

La foto **no se publica**: `GET /api/fotos/:id` exige sesión. La página pública de verificación del carnet no la muestra (R26).

---

## Cómo probarlo

1. Entrá como `ana.vega@clases.edu.sv` / `Directora2026`.
2. **Estudiantes** → tocá **Méndez, Karla**.
3. Elegí una foto y guardá. Aparece «Foto guardada» y la miniatura en la lista.
4. Cerrá sesión y abrí `/api/fotos/<id>` directo: responde **401**.

Para el lote:

1. Renombrá dos o tres fotos con el NIE al inicio: `11802344.jpg`, `20000001.jpg`.
2. Sumá una mal nombrada, por ejemplo `foto.jpg`.
3. **Cargar fotos por lote** → elegilas todas → mirá la tabla → **Asignar**.

Comprobar el archivo:

```bash
docker compose exec web ls -l /app/uploads
```

---

## Reglas

| Regla | Qué dice |
|---|---|
| R33 | La foto no bloquea la matrícula, solo el carnet |
| R52 | El logo se incrusta; la foto se sirve desde el volumen |
| R56 | La foto de un menor se sirve solo con sesión |
| R57 | La carga por lote nunca asigna por nombre sin revisión |
| R58 | La foto se reemplaza, no se versiona: un archivo por estudiante |

---

## Lo que todavía no hace

- **Ajuste manual del recorte.** La cámara recorta 3:4 al centro y la foto cargada se muestra con recorte automático.
- **Fotos en el carnet.** El carnet todavía no las consume.
- **Borrar la foto** o reemplazarla queda registrado solo por la fecha del archivo.

> Las imágenes HEIC de iPhone pueden no abrirse en el navegador. Si aparece un error al leer la imagen, conviene convertirla a JPEG antes de subirla.

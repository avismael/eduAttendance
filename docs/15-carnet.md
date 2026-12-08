# Carnet

La tarjeta de identificación del estudiante: vertical, 54 × 85,6 mm, con foto y un QR que **no marca asistencia**.

El QR del carnet es de verificación; el de la asistencia es el del aula, que rota. Son dos cosas distintas a propósito.

---

## Qué muestra

| Zona | Contenido |
|---|---|
| Arriba | Siglas del centro y nombre de la institución |
| Centro | Foto 3:4, apellidos y nombres, sección, NIE, jornada y ciclo |
| Medio | Línea de firma de Dirección |
| Abajo | QR de verificación y el código del carnet |

El código es opaco (8 caracteres, `M3F8-MGMC`), no contiene el NIE ni la fecha de nacimiento, y se puede revocar.

---

## La página pública

`/v/<código>` no pide sesión. Muestra:

- **Carnet vigente**, **Carnet revocado** o **Carnet no encontrado**.
- Si está vigente, nombre, sección y NIE **enmascarado** (`•••• 3047`).
- El código.

No muestra la foto, ni el NIE completo, ni la asistencia (R26).

Configura `CARNET_PUBLIC_URL` con la dirección que debe abrir el escáner. Para una prueba desde el teléfono, usa una dirección de la red local alcanzable desde el teléfono; para verificar desde fuera de esa red, usa el dominio público de la app. `localhost` apunta al dispositivo que escanea. Después de cambiar el origen, vuelve a descargar o imprimir los carnets anteriores: su QR ya estaba incrustado.

---

## Emisión y revocación

- Al abrir el carnet se emite si no existe: usa la plantilla publicada y un código nuevo.
- Un estudiante tiene **un solo carnet vigente** (índice único en `carnet`).
- Revocar no borra: marca `revocado_en` y deja emitir otro. La página pública pasa a decir «Revocado».

---

## Plantilla

`plantilla_carnet.layout` guarda el diseño: colores, imagen de fondo y la posición de cada elemento en milímetros. Se edita en **Plantilla**, arrastrando los elementos sobre la tarjeta. Ver [`16-plantilla.md`](16-plantilla.md).

---

## Cómo probarlo

1. Entra con una cuenta de Dirección de [desarrollo](09-acceso-dev.md).
2. En **Estudiantes**, abre una ficha y selecciona **Ver carnet**.
3. Haz clic en el frente o el reverso para ampliarlo. Si existen ambas caras, el visor permite girarlo.
4. Descarga el PDF a tamaño real o, como Dirección, el PNG de cada cara. Comprueba el QR con **Abrir verificación** o escaneándolo desde otro dispositivo.
5. Como estudiante, abre **Mi carnet**: toca la tarjeta para ampliarla y vuelve a tocarla para girarla si hay reverso. En esta vista solo se ofrece **Descargar PDF**.

---

## Lo que todavía no hace

- **Impresión por lotes.** Hoy es de a una; falta una hoja con varios carnets.

---

## Descargas

- **PDF:** se genera en el servidor a **54 × 85,6 mm**, con una página por cara, primero el frente.
- **PNG:** Dirección descarga cada cara a **300 o 600 ppp**. El servidor también exige ese rol si se abre el enlace de descarga directamente.

## Revocar

En la pantalla del carnet, dirección o coordinación puede **revocar y emitir
otro**: se pide un motivo, el carnet viejo queda `revocado` y, al volver a
cargar, se emite uno nuevo con otro código. El QR del anterior muestra
«Revocado» y deja de servir como identificación.

Es el caso del carnet extraviado o del que se emitió con el diseño equivocado.

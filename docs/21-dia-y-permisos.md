# El día y los permisos de salida

Dos pantallas para la operación del portón: cerrar el día y manejar las salidas anticipadas.

---

## El día

`/dia` está para dirección, coordinación y subdirección.

| Pieza | Qué hace |
|---|---|
| Pendientes de salida | Estudiantes con entrada marcada, sin salida y con la ventana ya cerrada (R11) |
| Cierre del día | Guarda el resumen de cada estudiante con clase en `resumen_diario` |
| Resumen guardado | Compara el estado calculado con el guardado |
| Salidas sin permiso | Quien salió antes de la hora del bloque sin un permiso validado (R12) |

El estado sale de las marcas: sin entrada es ausente; con entrada después de la
tolerancia es tarde; el resto presente. Se puede cerrar cualquier fecha, no solo
hoy.

**Una salida sin marcar no es falta**: el estudiante aparece en pendientes y no
entra al resumen hasta que se resuelva.

**Una salida sin permiso no anula la marca**: la tarjeta de alerta lista quién
salió antes de la hora del bloque sin un permiso validado que la cubra. Si
dirección autoriza uno retroactivo con esa hora, la alerta desaparece.

---

## Los permisos

`/permisos`. Autoriza dirección, coordinación o docencia; valida subdirección.

1. Se elige estudiante, fecha, hora desde (y hasta, opcional) y motivo.
2. El sistema entrega un **código** de ocho caracteres.
3. En el portón, subdirección escribe el código y el permiso queda validado.
4. Se puede anular mientras no haya vencido.

Estados: `autorizado`, `validado`, `vencido`, `anulado`.

La lista se pagina de a diez, con «Anterior» y «Siguiente» y el rango visible
(«11–20 de 34»). Si se pide una página fuera de rango, cae en la última.

---

## Cómo probarlo

1. Entrá como `ana.vega@clases.edu.sv`.
2. **Día**, fecha 6 de noviembre: el resumen muestra 5 presentes y 2 ausentes.
3. **Cerrar el día**: guarda los siete.
4. **Permisos**: autorizá una salida y copiá el código.
5. Con el mismo usuario, **Validar en el portón**: el permiso pasa a validado.

---

## El permiso: solicitud, aprobación e impresión

1. **El estudiante pide la salida** en *Perfil → Permisos de salida*: fecha, desde/hasta,
   motivo, nombre y DUI del responsable. Queda en estado `solicitado` y no se puede imprimir.
2. **Quien autoriza lo ve** en `/permisos`, bloque «Solicitudes pendientes», y elige
   **Aprobar** o **Rechazar**. Autorizan dirección, coordinación y docentes.
3. **Al aprobar** el permiso queda `autorizado` y registra quién lo aprobó y cuándo.
4. **Recién entonces** el estudiante descarga el PDF. La solicitud recién aprobada también
   se puede autorizar en el momento desde el formulario «Autorizar salida».

---

## El permiso impreso

El estudiante descarga el permiso desde **Perfil → Permisos de salida** (`/permisos/mio`),
solo para permisos propios y autorizados, y lo imprime.

- El PDF trae los datos del permiso, el QR y el código, y deja renglones en blanco para
  escribir a mano el motivo, el nombre del responsable, su DUI y la firma.
- Antes de descargarlo, el estudiante escribe en la app el nombre y el DUI de quien firma:
  quedan en el registro y los muestra el QR.
- El portón escanea el QR y abre `/p/<código>`, que confirma el estado del permiso, la
  salida autorizada, el motivo, **quién lo autorizó**, quién lo validó y los datos del
  responsable. No muestra foto ni NIE.
- Solo se genera un PDF si el permiso es del estudiante, está autorizado y vigente.

---

## Lo que todavía no hace

- **Aviso por correo o mensaje**: la alerta vive en la pantalla del día; nadie
  recibe un aviso fuera de ella.
- **Vencimiento**: los permisos autorizados vencidos se marcan con el botón «Marcar vencidos»; no pasa solo por reloj.
- **Firma digital**: el permiso se firma a mano sobre el papel; no hay firma electrónica.

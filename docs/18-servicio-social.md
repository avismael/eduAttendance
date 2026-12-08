# Servicio social

Los proyectos, sus participantes y las horas que cuentan para graduarse.

**Solo cuentan las horas acreditadas**: sesiones dentro de un cierre aprobado (R17). Una sesión confirmada pero sin cierre no aparece en la constancia.

---

## Qué hace

| Pieza | Dónde |
|---|---|
| Proyectos | `/servicio`: lista y alta con periodo, horas y días |
| Participantes | `/servicio/<id>`: se agrega una sección completa |
| Sesiones | El encargado registra fecha y horario; quedan confirmadas |
| Cierre | «Cerrar y acreditar»: aprueba el periodo y acredita las sesiones |
| Marcado | El estudiante marca entrada y salida con el QR del lugar |
| Horas | Por estudiante: sesiones, confirmadas y acreditadas |
| Constancia | `/servicio/estudiante/<id>`: documento, ajustes y QR |
| Verificación | `/c/<código>`: pública, sin NIE |

---

## El flujo

1. **Coordinación crea el proyecto**: nombre, horas requeridas, periodo, días de la semana y franja horaria.
2. **Agrega participantes** por sección: cada estudiante activo queda con su participación.
3. **El encargado registra sesiones**: estudiante, fecha, desde y hasta. La duración sale de las horas y no puede pasar de 6 horas por sesión.
4. **Cerrar y acreditar** crea un cierre aprobado con la suma de las sesiones confirmadas, las pasa a `acreditada` y deja el proyecto cerrado.
5. Las horas acreditadas son las que cuentan.
6. **Rectificar** un cierre devuelve las sesiones a confirmadas y reabre el proyecto para corregir. El cierre viejo queda como `rectificado` y se crea uno nuevo que lo referencia.

---

## El encargado del proyecto

El orientador —el docente que está con los estudiantes durante el servicio— tiene cuenta
propia con rol `encargado` y entra desde **Servicio social**.

- Ve **solo los proyectos donde figura como encargado** (`proyecto.encargado_id`).
- Ve el listado de estudiantes con horas acreditadas y confirmadas por persona.
- Abre **QR para marcar** y lo proyecta en el lugar: es el mismo QR del lugar del
  proyecto, y solo le funciona para los lugares donde tiene proyecto.
- **No escribe**: no registra sesiones, no crea ajustes, no cierra ni acredita. Las
  horas que cuentan para graduarse siguen decidiéndose en coordinación y dirección.

Las cuentas de personal, incluido el encargado, se crean en **Personal** (`/personal`) y
solo las da de alta dirección. Para que un encargado vea un proyecto, hay que elegirlo
como encargado al crear el proyecto.

---

## Constancia

El documento para graduarse, en `/servicio/estudiante/<id>`:

- Proyectos con sus horas acreditadas.
- Total acreditado, horas requeridas y saldo.
- Código y QR de verificación.
- Firmas de coordinación y dirección.

Se emite al abrirla y se actualiza con el total del momento. El QR lleva a `/c/<código>`, que confirma que existe, las horas y el estado, **sin NIE ni foto**.

## Ajustes de horas

Desde la misma pantalla: saldo inicial, rectificación o exoneración, con horas a favor o en contra y un motivo obligatorio. Quedan aprobados por quien los registra y entran al total.

---

## El marcado del estudiante

Es el mismo QR del aula, con otro destino:

1. El encargado abre **QR para marcar** en el proyecto y lo proyecta en el lugar.
2. El estudiante escanea con su teléfono: el código valida el lugar y lo deja en **Mi servicio social** (desde Hoy, «Mi servicio»).
3. **Marcar entrada** abre una sesión (`estado = abierta`). Una sola por participación.
4. **Marcar salida** la cierra: calcula los minutos, la deja `confirmada` y con tope de 6 horas.
5. Al cerrar el periodo, esas sesiones pasan a `acreditada` y cuentan.

El botón solo aparece con el QR vigente (60 s) y con el proyecto activo. Si el
estudiante olvida la salida, la sesión queda abierta y no suma hasta que
coordinación la cierre o la anule.

---

## La tabla que manda

`v_horas_acreditadas` suma las sesiones en estado `acreditada` más los ajustes aprobados. El total es `horas_sesiones + horas_ajustes`, y es la única fuente para el perfil, «Mi servicio social» y la constancia.

Las horas requeridas de un estudiante son la **suma de las horas de sus proyectos**; la
configuración `servicio.horas_requeridas` solo aplica cuando no tiene proyectos con horas
definidas.

---

## Reglas

| Regla | Qué dice |
|---|---|
| R17 | Solo cuentan las sesiones dentro de un cierre aprobado |
| R22 | Los ajustes aprobados suman o restan |
| R24 | Una sesión sin cierre no aparece en la constancia |
| R25 | Total = sesiones acreditadas + ajustes |

---

## Cómo probarlo

1. Entrá como `ana.vega@clases.edu.sv` / `Directora2026`.
2. **Servicio social → Nuevo proyecto**: 100 horas, del 1 de noviembre al 15 de diciembre, lunes a viernes de 8 a 12.
3. En el proyecto, **Agregar toda una sección** (1° A).
4. **Registrar sesión** para dos estudiantes el 7 de noviembre, 8:00 a 12:00.
5. **Cerrar y acreditar**: las sesiones pasan a acreditadas y el proyecto queda cerrado.

---

## Lo que todavía no hace

- **Reemitir una constancia**: desde la misma pantalla, con motivo; el código anterior deja de verificar y se emite otro.
- **Constancia con el detalle de sesiones**: muestra el total por proyecto, no cada sesión.
- **Cerrar sesiones olvidadas** automáticamente: si no marcan la salida, queda abierta.
- **Objetar una sesión** desde la interfaz: el estado existe, el botón no.

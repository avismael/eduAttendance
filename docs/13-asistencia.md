# Asistencia

El estudiante marca entrada y salida de cada bloque del día desde su teléfono, dentro del centro.

Con dos turnos, el día tiene hasta **cuatro marcas**: entrada y salida de la mañana, entrada y salida de la tarde. Retirarse al mediodía y volver exige marcar la salida y la entrada de nuevo.

---

## Qué hace

- **Hoy** muestra los bloques de la sección del estudiante para el día de la semana.
- Cada bloque tiene su **ventana** y su estado: pendiente, marcado o fuera de ventana.
- Para marcar hay que estar **dentro del perímetro del centro**: el teléfono manda su ubicación y la app valida la geocerca.
- La marca se valida contra la **geocerca** si el teléfono da ubicación.
- Una entrada después de la tolerancia queda como **tarde**.

Cada marca guarda: bloque, tipo, hora del servidor, método (`geo`), punto, precisión, lugar y si es sospechosa (precisión mayor a 150 m).

---

## Ventanas

| Marca | Abre | Cierra |
|---|---|---|
| Entrada | entrada − 15 min | cuando termina el bloque |
| Salida | cuando empieza el bloque | salida + 30 min |

Los 15 y los 30 son configuración global; la tolerancia es de cada bloque.

Una entrada marcada después de `entrada + tolerancia` es **tarde**. La hora que vale es la del servidor, no la del teléfono.

---

## Geocerca

- Hay un lugar de tipo `campus` con un punto y un radio (140 m en el seed).
- Al marcar, el servidor calcula la distancia y rechaza si está afuera: «Estás a 3926 m del centro».
- Si el centro no tiene ubicación configurada, **no se puede marcar**: el sistema falla cerrado a propósito.

El punto del seed (13.6929, −89.2182) es un lugar de partida en San Salvador. El centro tiene que reemplazarlo por el suyo.

---

## Cómo probarlo

1. Entrá como `12583047` / `246810` (Karla Méndez).
2. El sistema la lleva directo a **Hoy**.
3. Si hay un bloque en su ventana, aparece **Marcar entrada**.
4. El navegador pide ubicación; si estás lejos del campus, lo rechaza con la distancia.
5. Al marcar, queda la hora y la etiqueta **A tiempo** o **Tarde**.

> El horario del seed es de lunes a viernes. Para probar un domingo hay que tener un bloque ese día.

---

## Reglas

| Regla | Qué dice |
|---|---|
| R06 | La ventana se deriva del horario, por bloque |
| R07 | Nunca se marca ausente con el día abierto |
| R59 | El día tiene hasta cuatro marcas, una por bloque y tipo |
| R61 | La marca exige estar dentro del perímetro del centro |
| R26 | La página pública del carnet no muestra datos de asistencia |

Una sola marca vigente por estudiante, día, bloque y tipo: un índice único lo garantiza. Si se anula, se puede volver a marcar.

---

## Lo que todavía no hace

- **Permisos de salida.** Retirarse antes de tiempo todavía no se registra como permiso.
- **Resumen diario.** El estado del día se calcula al leer las marcas; `resumen_diario` se llena con el cierre.
- **Anulación.** La tabla lo permite (`anulada_en`), pero no hay pantalla para hacerlo.

# Secciones y horarios

Crear secciones y definir su horario. De acá sale la ventana en la que se puede marcar la entrada.

**Una sección puede tener clases en los dos turnos.** No es «la sección matutina» y «la sección vespertina»: es `1° A`, que puede tener un bloque en la mañana y otro en la tarde, el mismo día.

---

## Qué hace

- **Lista** de secciones del año escolar con estudiantes y estado del horario.
- **Alta** de una sección: grado, letra, jornada y **nombre o especialidad**. Se crean sus cinco días con los bloques que correspondan (R31).
- **Edición** por día y por turno: entrada, salida y tolerancia de cada bloque.
- **Ventana derivada** en vivo por bloque: a qué hora abre la marca, desde cuándo es tarde y cuándo cierra.

Solo dirección y coordinación administran secciones. Un estudiante que abra `/secciones` vuelve al panel.

---

## Jornadas

| Jornada | Bloques que genera |
|---|---|
| Matutino | Uno, 07:00–12:00 |
| Vespertino | Uno, 13:00–16:15 |
| Mañana y tarde | Dos, 07:00–12:00 y 13:00–16:15 |

La jornada es un punto de partida. Después se puede vaciar un bloque en un día concreto (por ejemplo, un viernes sin clase en la tarde) dejando sus horas en blanco.

---

## Nombre o especialidad

Cada sección puede llevar un nombre libre de hasta 60 caracteres. Es lo que
distingue a dos secciones del mismo grado cuando el centro tiene
especialidades: *Contaduría*, *Electrónica*, *Turismo*.

- Se escribe al crear la sección, o después en **Editar nombre o especialidad**.
- Si queda vacío, la sección se muestra como `1° A`.
- En la lista, el nombre va primero y el grado y la letra debajo.
- No es un catálogo: es texto libre, para que el centro lo escriba como lo usa.

## Cómo probarlo

1. Entrá como `ana.vega@clases.edu.sv` / `Directora2026`.
2. En el menú, **Secciones**: vas a ver **1° A** con dos bloques y **1° B** con uno.
3. Abrí **1° A · Contaduría**: cada día tiene columna de mañana y de tarde, con su propia ventana. Ahí mismo podés cambiar el nombre en **Editar nombre o especialidad**.
4. Cambiá la entrada de la tarde del lunes a las 14:00: la ventana de ese bloque pasa a **1:45 p.m. · 2:10 p.m. · 4:45 p.m.**
5. Guardá: «Horario guardado».
6. Creá **2° C** con jornada «Mañana y tarde» y mirá que nace con los dos bloques en los cinco días.

---

## De dónde salen los números

| Dato | Fórmula | Dónde se configura |
|---|---|---|
| Abre la marca | entrada − 15 min | `horario.apertura_min` |
| Es tarde desde | entrada + tolerancia | `horario_seccion.tolerancia_min` |
| Cierra el bloque | salida + 30 min | `horario.cierre_min` |

Cada bloque tiene su ventana. La **ventana del día** va de la primera entrada a la última salida: en 1° A, de 6:45 a.m. a 4:45 p.m., con el hueco del mediodía adentro.

La **entrada es el inicio de clases**, no la apertura de la marca. Por eso 1° A guarda 07:00 y la ventana empieza 6:45.

---

## Validaciones

| Caso | Respuesta |
|---|---|
| Grado fuera de 1–12 | «El grado tiene que ir de 1 a 12» |
| Letra que no es A–Z | «La letra tiene que ser una sola, de A a Z» |
| Sección repetida | «Esa sección ya existe en el año escolar» |
| Salida anterior a la entrada | «La salida del lunes debe ser posterior a la entrada» |
| Bloques que se pisan el mismo día | «Los bloques del lunes se solapan» |
| Semana sin ningún bloque | «La sección necesita al menos un bloque de clases» |
| Tolerancia fuera de 0–60 | «La tolerancia va de 0 a 60 minutos» |

Nada se guarda a medias: el alta crea la sección y sus bloques en una transacción; el horario se reemplaza completo en otra.

---

## Lo que todavía no hace

- Asignar estudiantes a la sección (eso es la matrícula, siguiente etapa).
- Materias y bloques dentro de la jornada.
- Eliminar secciones: se desactivan, no se borran, para no romper el histórico.

---

## Marcado con dos turnos

Con jornada de mañana y tarde, el día tiene hasta cuatro marcas: entrada y salida de la mañana, entrada y salida de la tarde. Si el estudiante se retira al mediodía y vuelve, marca las dos.

El detalle está en [`13-asistencia.md`](13-asistencia.md).

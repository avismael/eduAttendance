# CRUD de estudiantes y edición de personal en modal

Las cuentas del personal se editan en un diálogo desde el listado, y los estudiantes tienen
CRUD completo: editar datos, cambiar de sección, desactivar y eliminar cuando no tienen
historia.

## Specs

**S1.** Los formularios de modificación del personal se abren en un modal desde el listado
de `/personal`, sin cambiar de página.

**S2.** El estudiante se puede editar: nombres, apellidos, correo, fecha de nacimiento y
NIE. Cambiar el NIE cambia el usuario de acceso y, si el correo era el institucional, se
rehace con el NIE nuevo.

**S3.** El estudiante se puede cambiar de sección con una acción explícita: cierra la
matrícula actual y abre una nueva, conservando la asistencia.

**S4.** El estudiante se puede eliminar. Si no tiene marcas, matrículas, participaciones ni
carnet, se borra; si tiene historia, se desactiva y se avisa. Un estudiante desactivado se
puede reactivar.

**S5.** El alta de estudiante queda como está: formulario en la página, con la importación
CSV al lado.

**S6.** Coordinación edita estudiantes; solo dirección borra o desactiva.

## Tasks

| ID | Qué | Specs | Estado |
|---|---|---|---|
| T1 | Edición de cuentas del personal en modal y retiro de la página `/personal/<id>` | S1 | hecho |
| T2 | `editarEstudiante` con recálculo del correo institucional | S2 | hecho |
| T3 | `cambiarSeccionEstudiante`: cierra la matrícula y abre la nueva | S3 | hecho |
| T4 | `estadoEstudiante`: borra sin historia, desactiva con historia, reactiva | S4, S6 | hecho |
| T5 | Modal de estudiante en el listado, con el botón de borrar solo para dirección | S1-S6 | hecho |
| T6 | Verificación con evidencia de base y navegador | S1-S6 | hecho |

## Log

**L1.** «los formularios de modificacion los quiero en un modal, esto es para el modulo del
personal, y tambien requiere CRUD en estudiantes ya que solamente se pueden crear»

**L2.** Decisiones: editar todo incluida la sección (con acción explícita de cambio de
sección); borrar solo cuando no hay historia, desactivar cuando la hay; el alta de
estudiante queda donde está.

**L3.** Estado encontrado: `estudiante.activo` ya existía y el módulo solo tenía alta,
importación CSV y fotos. `marca`, `matricula`, `participacion` y `carnet` cuelgan del
estudiante con borrado en cascada, de ahí la regla de "sin historia" antes de borrar.

**L4.** Verificación observada en el stack real:
- Modal de personal: abre desde el listado, precarga nombre, correo y rol, tiene el botón de
  desactivar, no cambia de URL y `/personal/<id>` responde 404.
- Estudiante: la fecha de nacimiento de Diego quedó en `2008-03-15`; Luis Ramírez pasó a
  1° B con dos matrículas en su historial (una cerrada y la activa); Karla se desactivó y se
  reactivó (`activo = t`); el estudiante sin historia se borró.
- Permisos: dirección ve el botón de eliminar y coordinación no, aunque ambas ven "Guardar
  cambios".

**L5.** Falso negativo del arnés: el script de verificación llamaba a `anota` con tres
argumentos y descartaba el resultado al imprimir; la evidencia se completó con la base y una
corrida específica del punto de permisos.

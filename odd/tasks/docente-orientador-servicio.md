# Docente orientador de sección y responsable de proyectos

Cada sección tiene un docente orientador registrado. Ese docente queda como responsable
de los proyectos de servicio social de su sección, y desde su cuenta ve el grupo, el
avance por estudiante y el QR con el que se marca. Los proyectos pueden sumar estudiantes
de varias secciones de a uno.

## Specs

**S1.** Al crear una sección, Dirección elige el docente que la orienta. Tiene que ser un
docente ya registrado, así que el docente se crea antes que la sección.

**S2.** Al crear un proyecto de servicio social se asigna como responsable al docente
orientador de la sección.

**S3.** Ese docente, desde su cuenta, puede mostrar el QR del proyecto, ver el listado de
estudiantes y ver el avance de cada estudiante en el proyecto.

**S4.** Un proyecto puede tener estudiantes de distintas secciones, y se tienen que poder
agregar de a uno: hoy solo se puede agregar la sección completa.

**S5.** Un docente con uno o dos proyectos ve esos grupos y esos proyectos en servicio
social.

**S6.** Las cuentas del personal, docentes incluidos, se crean antes en `/personal`.

**S7.** Decisiones: un docente por sección (`seccion.docente_id`); el responsable se elige
entre los docentes que orientan al menos una sección, mostrando cuáles; la inscripción
manual de estudiantes queda para dirección y coordinación; el trabajo va en la rama
`feat/docente-orientador-servicio` con un commit base.

## Tasks

| ID | Qué | Specs | Estado |
|---|---|---|---|
| T1 | Migración: `seccion.docente_id` con referencia a `usuario` | S1 | hecho |
| T2 | Alta y listado de secciones con docente orientador validado | S1, S6 | hecho |
| T3 | Proyecto: responsable elegido entre docentes orientadores, con sus secciones | S2 | hecho |
| T4 | El docente responsable entra a sus proyectos en modo lectura (QR incluido) | S3, S5 | hecho |
| T5 | Inscripción manual de estudiantes sueltos, con cupo | S4 | hecho |
| T6 | Seed: 1° A y 1° B orientadas por el docente y Huerto escolar a su cargo | S1, S2, S5 | hecho |
| T7 | Verificación: typecheck, build, e2e y matriz de roles | S1-S5 | hecho |

## Log

**L1.** «veras haremos unas modificaciones ya que cuando el director crea una seccion
tiene que elegir al docente que orienta esa seccion, tendria que ser un docente
registrado, por logica el docente se tendria que registrar antes de crear las secciones,
tambien tengo que decirte que cuando se crean los proyectos de servicio social se asigna
al docente orientador de la seccion como responsable de ese proyecto, por lo tanto ese
docente podra tener en su perfil los permisos mencionados anteriromente de poder mostrar
el qr del proyecto, tambien poder ver el listado de los estudiantes de la seccion y poder
ver el avance de cada estudiante sobre el proyecto. mencionar tambien que pueden crearse
proyectos donde podran haber estudiantes de direntes secciones donte se tendran que
agregar a los estudiantes de manera manual ya que de la manera en que esta por el momento
solamente se puede agregar a la seccion completa. osea que al docente que se le encargue
un proyecto o dos podra tener la informacion de estos grupos y proyectos en servicio
social. antes de hacer algo recuerda crear una rama para esta feture, para no romper el
proyecto.»

**L2.** Rama `feat/docente-orientador-servicio` creada y commit base `95e5c62` con el
estado previo del proyecto.

**L3.** Decisiones de diseño: un docente por sección; responsable elegido de la lista de
docentes orientadores con las secciones que orienta cada uno; inscripción manual reservada
a dirección y coordinación; el docente responsable conserva el modo lectura (no registra
sesiones ni acredita).

**L4.** Corte de commits en `feat/docente-orientador-servicio`:
- `95e5c62` chore: estado previo del proyecto (98 archivos heredados de sesiones
  anteriores; no es parte de esta feature).
- `d5ba79b` feat: cada sección se crea con su docente orientador.
- `a4a98e2` feat: el docente orientador queda a cargo de los proyectos de servicio social
  (incluye la inscripción por NIE).

La feature son los dos últimos commits. El commit base es grande a propósito: separa el
trabajo previo del cambio nuevo. La forma de entrega (PR única o PR encadenadas) queda
para cuando se publique.

**L5.** Verificación observada: `typecheck` limpio y `next build` con las rutas; migración
`0012` aplicada y `0011` ya en la base; el selector de responsable muestra `Luis Portillo —
1° A · 1° B` bajo "Docentes orientadores" y a Rosa Herrera bajo "Encargados externos";
el docente ve solo Huerto escolar, con estudiantes y QR, sin formularios de escritura; la
inscripción por NIE agrega, avisa y rechaza el duplicado (`?error=yaEsta`); el cupo es el
tope; `e2e/acceso.spec.ts` 12/12. La base quedó con 2 participantes en Huerto tras borrar
el estudiante de prueba.

**L6.** Pendiente: el verificador independiente no está disponible (los subagentes fallan
con `invalid_request` del proveedor). 1° B quedó orientada por el mismo docente que 1° A;
si el centro quiere otro orientador, se cambia desde la base o se agrega la edición de
sección.

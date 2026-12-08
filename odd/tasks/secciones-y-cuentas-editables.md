# Secciones y cuentas de personal editables

Las secciones se pueden editar y eliminar, y las cuentas del personal se pueden editar,
cambiar de contraseña y desactivar.

## Specs

**S1.** Una sección se puede editar: grado, letra, jornada, nombre y docente orientador.
Al cambiar la jornada se regeneran los bloques de horario y se avisa que se pierden los
ajustes día por día.

**S2.** Una sección se puede eliminar. Si no tiene matrículas ni resúmenes diarios, se
borra; si tiene historia, se desactiva (`activa = false`) y se avisa por qué. Una sección
desactivada se puede reactivar.

**S3.** Una cuenta de personal se puede editar: nombre, correo, rol y contraseña.

**S4.** Una cuenta de personal se puede desactivar (`activo = false`) y reactivar. Una
cuenta desactivada no puede entrar, ni siquiera con una sesión abierta.

## Tasks

| ID | Qué | Specs | Estado |
|---|---|---|---|
| T1 | Acciones: editar sección (con regeneración de horario) y eliminar/desactivar/reactivar | S1, S2 | pendiente |
| T2 | Diálogo de edición por fila en el listado de secciones | S1, S2 | pendiente |
| T3 | Cuentas: editar, restablecer contraseña y desactivar/reactivar | S3, S4 | pendiente |
| T4 | La sesión abierta de una cuenta desactivada deja de valer | S4 | pendiente |
| T5 | Verificación: typecheck, build, e2e y prueba de cada acción | S1-S4 | pendiente |

## Log

**L1.** «Mira tambien veo que no tengo la posibilidad de editar o borrar la seccion esto
tendra que ser posible, al igual que cuando creamos las cuentas del personal no hay manera
de editar.»

**L2.** Decisiones: borrar = `DELETE` si la sección no tiene matrículas ni resúmenes
diarios, y `activa = false` con aviso si tiene historia; editar todo incluido jornada,
regenerando horario; cuentas con nombre, correo, rol, contraseña y desactivar/reactivar
(sin borrado).

**L3.** Estado encontrado: `seccion.activa` y `usuario.activo` ya existen; `matricula` y
`resumen_diario` referencian `seccion` sin cascada, así que el borrado real solo es posible
en secciones vacías; el login ya filtra `u.activo` (`app/api/auth/login/route.ts:92,100`)
pero `lib/sesion.ts` no, así que una sesión abierta sobrevivía a la desactivación.

**L4.** Corte de commits en `feat/editar-secciones-y-cuentas`: `3d25a82` editar y eliminar
secciones, `43dbadb` cuentas del personal con clave y desactivación, `fecaa73`
documentación. La feature son esos tres; lo anterior viene de las ramas previas.

**L5.** Verificación observada en el stack real:
- Secciones: crear 3° Z lleva a su horario; editar nombre y jornada devuelve `ok=horario` y
  regenera los bloques; eliminar la sección vacía devuelve `ok=eliminada`; eliminar 1° A
  devuelve `ok=desactivada&matriculas=3` y luego `ok=reactivada`.
- Cuentas: crear devuelve `ok=1`; editar nombre y clave devuelve `ok=editada` y el login con
  la clave nueva responde 200; desactivar devuelve `ok=desactivar`, la sesión abierta cae a
  `/entrar`, el login responde 401 y tras reactivar vuelve a 200; desactivarse a sí misma
  devuelve `error=propia`.
- `typecheck` limpio, `next build` con sus rutas.

**L6.** Falso negativo del arnés, no de la app: la primera corrida del recorrido rellenó el
formulario antes de que React hidratara y el POST perdió la acción; con `waitUntil:
"networkidle"` la misma acción persistió. Queda como lección para las pruebas de este
repo: esperar la hidratación antes de enviar un formulario con server action.

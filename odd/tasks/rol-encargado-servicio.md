# Rol del encargado de proyecto (servicio social)

Rol `encargado` operativo: cuenta propia, alcance limitado a los proyectos que orienta,
solo lectura sobre horas y sesiones, y capacidad de proyectar el QR con el que los
estudiantes marcan su tiempo.

## Specs

**S1.** El encargado es el docente orientador de la sección, quien está con los
estudiantes supervisando que se cumpla el servicio social y los tiempos.

**S2.** El encargado presenta el código QR del proyecto en el que los estudiantes están
trabajando, para que puedan marcar su tiempo.

**S3.** El encargado tiene una cuenta donde ve el listado de estudiantes del proyecto y
el resumen de horas por estudiante.

**S4.** El rol es propio (`encargado`), no una capacidad sobre `docente`.

**S5.** Alcance: solo los proyectos donde figura como encargado (`proyecto.encargado_id`).
Ningún otro proyecto, ninguna sección, ningún estudiante fuera de sus proyectos.

**S6.** Solo consulta: ve listado, horas y QR. No registra sesiones, no crea ajustes, no
cierra ni acredita.

**S7.** Las cuentas de personal se crean desde una pantalla de Dirección con nombre,
correo, rol y contraseña.

**S8.** El QR de un lugar deja de estar disponible para cualquier usuario con sesión:
solo personal y el encargado de un proyecto de ese lugar pueden proyectarlo.

## Tasks

| ID | Qué | Specs | Estado |
|---|---|---|---|
| T1 | Permisos y alcance por proyecto: `requerirProyectoDeServicio()` | S4, S5, S6 | hecho |
| T2 | Menú y armazón: `encargado` entra al panel con Servicio social | S3, S5 | hecho |
| T3 | Pantalla `/personal`: alta de cuentas de personal (Dirección) | S7 | hecho |
| T4 | QR del lugar habilitado para el encargado de ese lugar | S2, S8 | hecho |
| T5 | Seed con `rosa.herrera@clases.edu.sv` y documentación | S1, S3 | hecho |

## Log

**L1.** «veras vamos a crear el rol del encargado del proyecto del servicio social, este el el docente orientador de la seccion quien estara con ellos supervisando que se cumpla el servicion social, y los tiempos, este les presentara el codigo qr del proyecto en el cual estaran trabajando para que se pueda marcar el time, por lo tanto tienen que tener un a cuenta donde pueda tener el listado de los estudiantes en el proyecto y el resumen de las horas por estudiante.»

**L2.** Decisiones del ítem anterior: rol propio `encargado` (no capacidad sobre
`docente`); solo consultar y mostrar el QR; alta de cuentas en pantalla de Dirección.

**L3.** Estado encontrado en el código: `encargado` ya existe en el enum `rol`
(`db/migrations/0001_esquema_inicial.sql:21`) y en las etiquetas de `app/page.tsx:17`,
`app/shell.tsx:92`, `app/cabecera.tsx:12`, con sesión de 720 min (`lib/sesion.ts:26`),
pero ninguna guarda lo admite y no hay alta de cuentas de personal. El listado con horas
por estudiante ya existe en `app/servicio/[id]/page.tsx:101-102`, hoy reservado a
`direccion` y `coordinacion` (`:59`). El QR del lugar solo exige sesión iniciada
(`app/qr/[id]/page.tsx:24`).

**L4.** Corrección al L3: el QR del lugar no estaba abierto a cualquier usuario, ya
limitaba a `direccion`, `coordinacion`, `docente` y `prefecto` (`app/qr/[id]/page.tsx:15,25`).
El hueco real era el encargado, que no estaba incluido, y el personal que podía proyectar
cualquier lugar sin relación con sus proyectos.

**L5.** Verificación observada con cuatro sesiones distintas contra el stack local:
encargado ve solo su proyecto (el ajeno da 404), sin formularios de escritura y con el QR
solo de su lugar (el ajeno da 404); `docente` sin proyectos va a `/`; dirección ve ambos
proyectos, las acciones de cierre y `/personal`; estudiante rebota a `/hoy` en
`/servicio`, `/personal` y `/qr`. Además `typecheck` limpio, `next build` con las rutas y
`e2e/acceso.spec.ts` 12/12. Las acciones de escritura mantienen su guarda propia
(`app/servicio/acciones.ts:11`, `app/personal/acciones.ts:10`), así que ocultar botones no
es la única defensa.

**L6.** Pendientes conocidos: no se puede borrar ni desactivar una cuenta desde
`/personal`; el encargado no puede cambiar su contraseña; y la revisión nativa quedó
bloqueada porque el candidato tiene archivos sin declarar (todo el trabajo de la sesión
sigue sin commit) y los subagentes de verificación fallan con `invalid_request` del
proveedor.

**L7.** Hueco cerrado después de L5: `crearProyecto` ponía como encargado a quien creaba
el proyecto, así que asignar a otra persona requería SQL. Ahora el formulario de alta
tiene un selector `encargadoId` (dirección, coordinación, docentes y encargados) que cae
en la persona que crea cuando no se elige. Verificado creando un proyecto real asignado a
Rosa Herrera: quedó con `encargado_id` de ella, ella lo vio en su lista, el proyecto ajeno
siguió invisible, y después se borró el proyecto de prueba (vuelta a 2 proyectos).

# Estado técnico de EduAttendancePlus

## Retomar el proyecto

1. Ejecuta `git status --short --branch` antes de editar. Al documentar esta entrega, `HEAD` era `12b2299` y los cambios recientes estaban en el árbol de trabajo, sin commit ni push. Si abres otra copia, verifica que incluya esos cambios.
2. Lee [`AGENTS.md`](../AGENTS.md) para arrancar y probar, y [`01-dominio.md`](01-dominio.md) para las reglas del producto. Si tienes Engram, consulta `globalattendance` para recuperar decisiones, comprobaciones y resúmenes de sesión; contrasta las notas con el código actual.
3. Trabaja desde la raíz. Para desarrollo en Docker con recarga automática: `docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build`. Comprueba `/api/health` antes de probar. Los cambios de dependencias o variables de entorno requieren reconstruir o recrear el servicio según corresponda.

### Estado reciente

| Área | Qué existe y dónde continuar |
|---|---|
| Acceso y portal | Inicio de sesión y activación comparten presentación; el portal estudiantil tiene interfaz propia y cierre de sesión por formulario. Ver [`05-acceso.md`](05-acceso.md) y [`app/marco-estudiante.tsx`](../app/marco-estudiante.tsx). |
| Carnet | Estudiante y personal pueden ampliar y girar la tarjeta. El estudiante descarga su PDF; Dirección tiene además PNG y opciones de impresión. La verificación pública está en `/v/<código>`. Ver [`15-carnet.md`](15-carnet.md). |
| Editor | Frente y reverso opcional, guardado automático con revisión, deshacer/rehacer, columnas por cara, tipografía instalada, edición de texto sobre el lienzo, zoom, mano y recorte de fondos uniformes. Ver [`16-plantilla.md`](16-plantilla.md). |
| Exportaciones | El PDF y el PNG salen del mismo diseño del carnet, renderizado con Chromium. Los permisos se comprueban en el [handler de exportación](../app/api/carnet/%5Bid%5D/exportar/route.ts). `CARNET_PUBLIC_URL` define el origen del QR; en producción debe ser accesible para quien escanee. |

**Verificación reciente:** pasaron `npm run typecheck`, la compilación Docker y los seis casos de `e2e/acceso.spec.ts` durante el trabajo del visor. Pruebas específicas en una base desechable comprobaron el editor, el giro, el PDF, los PNG y la lectura del QR. Esto no equivale a volver a ejecutar toda la suite.

**Pendientes comprobables:** `scripts/seed.mjs` todavía intenta crear el campus sin `secreto_qr` si la base está vacía; las pruebas recientes usaron un campus preparado en una base desechable. Queda comprobar la orientación del reverso en una impresora PVC física. No resembres la base habitual para probar cambios del editor.

## Revisión de referencia: `12b2299`

Lo que sigue describe el diagnóstico original de la versión `0.50.0`. Los resultados y comportamientos de esa revisión son históricos; para el carnet y la plantilla, usa las guías actualizadas y el estado reciente de arriba.

## Qué se ejecutó

Las comprobaciones usaron una copia del commit, Node `26.13.0`, Next `16.4.5`, Playwright `1.65.0` y un contenedor desechable con PostgreSQL 16 y PostGIS `3.4.3`. No se usaron el `.env`, la base ni los volúmenes habituales.

| Comprobación | Resultado |
|---|---|
| `npm run typecheck` | Pasó. |
| `npm run build` | Pasó sin `DATABASE_URL`; generó el artefacto standalone. |
| `docker compose --env-file .env.example config --quiet` | Pasó la validación de configuración. No equivale a reconstruir la imagen de producción, que usa Node 22. |
| `npm run migrate` | Aplicó las 10 migraciones en una base vacía; al repetirlo no hubo migraciones pendientes. |
| `node scripts/seed.mjs` en base limpia | Falló: `null value in column "secreto_qr" of relation "lugar" violates not-null constraint`. |
| Standalone, `/api/health` y `/entrar` | La aplicación arrancó en modo producción. Ambas rutas devolvieron HTTP 200; salud informó 10 migraciones. |
| `npm run e2e` | **13 pasaron y 2 fallaron** en Chromium (20,2 s), después de precargar el campus en la base temporal para completar el seed. |

**Por qué falla el seed:** [la migración 0007](../db/migrations/0007_qr_lugar.sql#L9-L13) rellena `secreto_qr` en lugares existentes y lo declara obligatorio, sin valor por defecto. [El seed](../scripts/seed.mjs#L94-L99) crea el campus sin ese campo cuando no existe. La transacción se revierte, pero [el script igual imprime el mensaje de éxito y los accesos de prueba](../scripts/seed.mjs#L284-L296). Para medir la suite sin modificar el repositorio, se preparó un campus con un secreto aleatorio en una segunda base desechable, sin tocar el esquema.

**Los dos fallos de navegador fueron selectores ambiguos**, no errores de arranque o navegación:

- [Carnet ampliado](../e2e/acceso.spec.ts#L37-L45): el código se veía tanto en el carnet como en el panel informativo. La aserción encontró ambos y no llegó a verificar el botón «Guardar PDF». Conviene limitarla al carnet.
- [Justificaciones en el reporte individual](../e2e/estudiantes.spec.ts#L28-L38): la búsqueda parcial coincidió con el título y el texto del estado vacío. Un selector exacto comprueba la sección; para comprobar una justificación real hace falta preparar un registro y verificar su efecto en el reporte.

## Cómo está armado

Una sola aplicación Next.js App Router sirve a estudiantes y personal. Las páginas y acciones de servidor comparten el pool de PostgreSQL de [`lib/db.ts`](../lib/db.ts); PostGIS resuelve las consultas de geocerca. [`app/shell.tsx`](../app/shell.tsx) filtra el menú, pero las restricciones se aplican en páginas, acciones y handlers. `prototype/` es una referencia visual, no parte de la aplicación servida.

| Bloque | Implementación actual y punto de entrada |
|---|---|
| Acceso y activación | `/entrar` acepta NIE/PIN o correo/contraseña. [`lib/sesion.ts`](../lib/sesion.ts) guarda el hash del token en la base y usa una cookie HttpOnly; [`lib/permisos.ts`](../lib/permisos.ts) comprueba roles. [`/activar`](../app/activar/acciones.ts) consume el código de matrícula y establece el PIN. `/` redirige al estudiante a `/hoy`. |
| Matrícula, secciones y horarios | [`/estudiantes`](../app/estudiantes/acciones.ts) gestiona altas, importación CSV y códigos. La base permite una matrícula activa por estudiante. [`/secciones`](../app/secciones/acciones.ts) configura los bloques de cada día de la semana. |
| Asistencia, cierre y permisos | [`/hoy`](../app/hoy/acciones.ts) registra por bloque con matrícula activa, ventana horaria y GPS; el servidor usa la hora de El Salvador y valida el perímetro con PostGIS. [`/dia`](../app/dia/acciones.ts) guarda un resumen del día; [`/permisos`](../app/permisos/acciones.ts) gestiona autorización, validación y revocación de salidas. |
| Reportes y justificaciones | [`lib/reportes.ts`](../lib/reportes.ts) calcula el mensual por sección y el anual individual a partir de horarios, marcas y justificaciones. [`/reportes`](../app/reportes/acciones.ts) permite registrar o anular justificaciones y adjuntar archivos. |
| Servicio social | [`/servicio`](../app/servicio/acciones.ts) gestiona proyectos, inscripciones, sesiones, acreditación y rectificación. [`/qr`](../app/qr/route.ts) redirige al flujo de marca del estudiante. El personal también puede cargar sesiones manuales; la constancia se verifica en `/c/[codigo]`. |
| Carnet, plantilla y archivos | [`/carnet/[id]`](../app/carnet/[id]/page.tsx) emite el carnet si no hay uno vigente; `/v/[codigo]` lo verifica. [`/plantilla`](../app/plantilla/acciones.ts) edita el diseño institucional. Fotos, logos, fondos y adjuntos se guardan bajo `uploads` y se sirven por handlers con reglas distintas según el recurso. Carnets, constancias y reportes usan impresión del navegador. |
| Operación | [`docker-compose.yml`](../docker-compose.yml) separa PostGIS, migrador, web y seed; ofrece un perfil HTTPS con Caddy para GPS y cámara desde el teléfono. [`scripts/backup.sh`](../scripts/backup.sh) respalda tanto la base como `uploads`. |

## Qué conviene desarrollar después

1. **P0 — Arranque reproducible y verificación automática.** Corregir el seed para que inicialice una base recién migrada y no anuncie éxito si revierte. Corregir los dos selectores sin cambiar la UI solo para satisfacer las pruebas. Verificar `migrate → seed → health → e2e` sin preparación manual y comprobar por separado que la imagen de producción se construye y arranca con Node 22.
2. **P1 — Hacer que cierre y reportes cuenten la misma historia.** El cierre [guarda un resumen diario](../app/dia/acciones.ts#L19-L37), incluso con pendientes de salida; el reporte [recalcula desde los registros](../lib/reportes.ts#L181-L261) y el individual puede omitir un mes sin marcas. Acordar si un día cerrado queda congelado, cómo se corrige y cómo cuentan las justificaciones. Probar un día sin marcas, dos bloques, una salida pendiente y un cambio de sección.
3. **P1 — Precisar las reglas del piloto de asistencia y permisos.** Hoy la marca exige GPS; el README también describe QR de aula y el backlog plantea otro umbral y forma de geocerca. Acordar qué evidencia se acepta y si una salida anticipada debe bloquearse o registrarse con alerta. Verificar en dispositivos reales GPS, cámara y HTTPS, y probar autorización por rol, permisos vencidos y alcance por sección. En matrícula, revisar el año de la sección al importar CSV: [la búsqueda actual usa grado y letra](../app/estudiantes/acciones.ts#L177-L188).
4. **P1 — Cerrar las reglas de servicio social.** El recorrido del estudiante consume un QR válido y confirma la sesión al salir; el [cierre operativo](../app/servicio/acciones.ts#L241-L261) acredita las sesiones confirmadas del proyecto sin filtrar un período. Definir si el QR debe corresponder al proyecto, quién confirma y cuál es la unidad de cierre y rectificación. Agregar una prueba de marca del estudiante y otra de rectificación; las pruebas actuales cubren la carga manual.
5. **P2 — Alinear identidad, carnets y documentación con el alcance aprobado.** El README aún menciona Argon2, sincronización offline y PDF en servidor. El código usa [scrypt](../lib/auth.ts), impresión del navegador y no se encontró una cola offline en las fuentes relevadas. Confirmar si MFA, vínculo de dispositivo, borrador/publicación de plantillas y foto obligatoria son requisitos del piloto o mejoras posteriores. Actualizar README y backlog después de esa decisión, no al revés.

## Límites de esta revisión

- Los cinco specs existentes cubren acceso, carnet del estudiante, panel y horarios, ficha y justificaciones, acreditación manual, constancia y autorización/validación de permisos. El caso de `/dia` que menciona cerrar el día verifica la interfaz, pero [no ejecuta el cierre](../e2e/dia.spec.ts#L5-L12).
- No hay cobertura E2E observada para marcas GPS o QR del estudiante, activación, importación CSV, carga de fotos/adjuntos, verificación pública, edición de plantillas ni cálculos de reportes.
- No se probaron un teléfono real, el perfil HTTPS de LAN, la restauración de respaldos ni un despliegue. El relevamiento no equivale a una auditoría de seguridad.

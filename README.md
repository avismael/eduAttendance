# EduAttendancePlus

Sistema de asistencia, servicio social e identificación para un centro educativo de El Salvador.

> **Estado:** la aplicación ya incluye flujos de asistencia, servicio social y carnets. Para retomar el desarrollo, consulta el [estado técnico y los pendientes](docs/23-estado-tecnico.md#retomar-el-proyecto).

---

## El problema

En el portón entran cientos de estudiantes en quince minutos, dos veces al día. La lista se canta en el aula y se pierde. Las salidas anticipadas no se controlan. Y las horas de servicio social —requisito de graduación— se suman a mano en un cuaderno.

> El número total de estudiantes del centro es un supuesto de trabajo (~1,000) hasta confirmarlo. El único dato aportado es que servicio social mueve 100–400 estudiantes.

Tres problemas distintos que comparten una sola identidad: el estudiante, su NIE y su sección.

## Los tres módulos

| Módulo | Qué resuelve | Estado |
|---|---|---|
| **Asistencia** | Registro por bloque con geocerca y gestión de salidas | Implementado; quedan reglas por validar para el piloto |
| **Servicio social** | Proyectos, sesiones y acreditación | Implementado; quedan reglas por validar para el piloto |
| **Carnets** | Identificación verificable con editor de ambas caras y descargas | Implementado |

## Inicio rápido

```bash
cp .env.example .env                        # cambiá POSTGRES_PASSWORD
docker compose up -d --build
docker compose --profile dev run --rm seed  # usuarios de prueba
curl localhost:3000/api/health
```

Abrí <http://localhost:3000> y entrá con un usuario de prueba: NIE `12583047`, PIN `246810` (Karla Méndez), o el correo `ana.vega@clases.edu.sv` con `Directora2026`. La lista completa está en [`docs/09-acceso-dev.md`](docs/09-acceso-dev.md).

**Qué se puede hacer hoy**

| Módulo | Estado |
|---|---|
| Acceso con NIE + PIN y correo institucional | Listo |
| Secciones y horario por día, con ventana derivada | Listo |
| Matrícula: alta, importación CSV y código | Listo |
| Fotos: cámara con guía, archivo y lote con revisión | Listo |
| Asistencia: marcas por bloque, geocerca y QR del aula | Listo |
| Activación con código de un solo uso | Listo |
| QR del aula con código rotativo | Listo |
| Carnet vertical con verificación pública | Listo |
| Editor libre: fondo, textos, formas y capas | Listo |
| Reportes: mensual por sección e individual | Listo |
| Servicio social: proyectos, sesiones, cierre y constancia | Listo |
| Justificaciones de ausencia | Listo |
| Día: pendientes de salida y cierre | Listo |
| Permisos de salida, alerta y revocaciones | Listo |
| Adjuntos en justificaciones | Listo |
| Respaldos y operación | Listo |
| Configuración del centro y logo | Listo |
| Pruebas de recorrido (Playwright) | Listo |

El compose levanta la base con PostGIS, aplica las migraciones y arranca la aplicación. `GET /api/health` devuelve `200` solo si la base responde y el esquema está al día. Detalle en [`docs/07-despliegue.md`](docs/07-despliegue.md).

Para desarrollo local: `npm install`, `npm run migrate`, `npm run dev`. Ver [`docs/08-desarrollo.md`](docs/08-desarrollo.md).

## Principios

1. **La geocerca quita la fila; el aula hace confiable el registro.** La marca no compite por un portón. La confiabilidad la pone el docente resolviendo excepciones, no cantando lista.
2. **La fricción va donde importa.** Cero fricción al entrar; fricción deliberada y con humano al salir antes de hora.
3. **El sello solo aparece cuando algo quedó validado.** Ni la app ni el carnet acreditan nada por sí solos.
4. **El código que rota es del lugar; el fijo es de la persona.** El QR rotativo prueba presencia; el del carnet prueba identidad.
5. **Un solo renderizador.** El carnet se define una vez y ese HTML es el lienzo del editor, el PDF y la pantalla del estudiante.

## Alcance v1

- Un centro educativo, dos turnos, del orden de 1,000 estudiantes.
- El módulo de servicio social arranca con 100–400 estudiantes y 20–40 proyectos.
- Un portón, dos ventanas de entrada, dos de salida.
- Servicio social con proyectos dentro y fuera del centro.
- Sin horario de materias: lo que se configura es la jornada de cada sección, por día.

### Ventanas

| | Clases | Marca desde | Tarde desde | Salida | Cierre del día |
|---|---|---|---|---|---|
| Matutino | 07:00 – 12:00 | 06:45 | 07:10 | 12:00 – 12:30 | 12:30 |
| Vespertino | 13:00 – 16:15 | 12:45 | 13:10 | 16:15 – 16:45 | 16:45 |

Son valores por defecto. El administrador define el horario de cada sección **por día de la semana** (R31); la ventana de marcado abre 15 minutos antes de clases y el día cierra 30 minutos después de la salida.

## Roles

| Rol | Puede |
|---|---|
| **Estudiante** | Marcar entrada y salida, ver su historial, ver y descargar su carnet |
| **Docente** | Resolver «sin registro» de su sección, autorizar salidas anticipadas, registrar a quien no trae teléfono |
| **Dirección / Subdirección** | Lo anterior sobre cualquier sección, **mantener la matrícula**, **editar la identidad institucional**, corregir días cerrados y publicar la plantilla del carnet |
| **Prefecto** | Validar permisos en el portón, escanear carnets, ver pendientes de salida. No autoriza |
| **Coordinación** (administrador) | Secciones y horarios, fotos, proyectos, cierres de servicio social y plantilla en borrador |
| **Encargado de proyecto** | Mostrar el QR del proyecto, confirmar sesiones. Puede ser externo, entra con teléfono + OTP |

## Arquitectura

```
PWA (Next.js + React)          →  estudiante, docente, prefecto, encargado
Panel (mismo Next.js)          →  coordinación y dirección
API (route handlers)           →  reglas y validación
PostgreSQL + PostGIS           →  geocercas, marcas, horas, auditoría
Chromium headless en servidor  →  PDF del carnet desde el mismo HTML
```

- **Acceso:** NIE + PIN (Argon2) para estudiantes; correo institucional + contraseña (con segundo factor para dirección y coordinación) para el personal; teléfono + código para encargados externos. Detalle en [`docs/05-acceso.md`](docs/05-acceso.md).
- **Dispositivo vinculado:** uno por estudiante; el reset lo hace docente o dirección y queda auditado.
- **Offline:** las marcas se encolan en IndexedDB y se sincronizan con hora del servidor.
- **PDF:** se genera en el servidor con el mismo HTML del lienzo. Nunca en el cliente.
- **Hosting:** un VPS de 2 vCPU / 4 GB. ~1,000 estudiantes × 200 días × 2 marcas ≈ 400,000 filas al año, más ~8,000 sesiones de servicio. Nada para Postgres.

## Estructura del repositorio

```
.
├── app/                      aplicación Next.js (App Router)
│   ├── entrar/               ingreso con NIE + PIN o correo
│   ├── secciones/            alta de secciones y horario por día
│   ├── estudiantes/          matrícula, alta, importación y foto
│   ├── hoy/                  marcar entrada y salida
│   ├── aula/ y qr/           QR del lugar y validación del escaneo
│   ├── carnet/ y v/          carnet del estudiante y verificación pública
│   ├── plantilla/            editor del diseño del carnet
│   ├── reportes/             registro mensual y asistencia individual
│   ├── servicio/             proyectos, sesiones y cierre de horas
│   ├── permisos/             salidas anticipadas y permisos del estudiante
│   ├── personal/             cuentas del equipo y orientadores
│   ├── p/ y c/ y v/          verificación pública de permiso, constancia y carnet
│   ├── shell.tsx             barra lateral y armazón del panel
│   ├── components/ui/        componentes de shadcn copiados al repo
│   └── api/                  salud, login, fotos, carnet y permiso en PDF
├── db/migrations/            esquema versionado en SQL
├── lib/                      acceso a datos
├── scripts/                  runner de migraciones y seed de desarrollo
├── docs/
│   ├── 01-dominio.md         glosario, actores, reglas de negocio R01–R52
│   ├── 02-modelo-datos.md    entidades, relaciones e invariantes
│   ├── 03-backlog.md         fase 0 y fase 1 con criterios de aceptación
│   ├── 04-decisiones.md      registro de decisiones y alternativas descartadas
│   ├── 05-acceso.md          cómo entra cada rol, sesión y recuperación
│   ├── 06-reportes.md        registro mensual y constancia de horas
│   ├── 07-despliegue.md      Docker, variables, respaldo y problemas
│   ├── 08-desarrollo.md      ramas, commits, migraciones y verificación
│   ├── 09-acceso-dev.md      usuarios de prueba y qué probar
│   ├── 10-secciones.md       secciones, horarios y ventana de marca
│   ├── 11-matricula.md       alta, importación CSV y PIN inicial
│   ├── 12-fotos.md           captura, reducción y almacenamiento
│   ├── 13-asistencia.md      marcas por bloque, ventana y geocerca
│   ├── 14-qr.md              código rotativo del lugar
│   ├── 15-carnet.md          carnet, verificación y emisión
│   ├── 16-plantilla.md       editor del diseño y fondo
│   ├── 17-panel.md           armazón del panel y menú por rol
│   ├── 18-servicio-social.md proyectos, sesiones y cierre
│   ├── 19-ui.md              shadcn, tema y qué está migrado
│   ├── 20-justificaciones.md días justificados y cómo cuentan
│   ├── 21-dia-y-permisos.md  cierre del día y salidas anticipadas
│   ├── 22-operacion.md       respaldos, pruebas, restauración y actualización
│   └── 23-estado-tecnico.md  estado actual y cómo retomar el proyecto
├── odd/tasks/                ficha de cada feature con specs, tareas y registro
├── e2e/                      pruebas de recorrido con Playwright
├── public/marca/             logo, iconos y manifiesto de la aplicación
├── Dockerfile                imagen multi-etapa (deps, build, migrator, runner)
├── docker-compose.yml        desarrollo y operación directa con Compose
├── docker-compose.dokploy.yml producción en Dokploy: db + migraciones + bootstrap + web
└── package.json
```

## Decisiones abiertas

Estas no están definidas y el código no debe inventarlas:

| # | Falta | Impacto | Propuesta |
|---|---|---|---|
| 1 | Quién toma las fotos y cuándo | Media | Durante la matrícula, con pantalla de captura por lotes |
| 2 | Horario de materias | Media | Fuera de v1; en v1 se valida contra el horario de la sección |
| 3 | Nombre y número real de estudiantes del centro | Media | Los prototipos usan «C.E. República de Chile» y ~1,000 como marcadores |
| 4 | ¿Un estudiante en dos secciones o turnos? | Media | Supuesto: no, una matrícula activa a la vez |
| 5 | Costo de OTP y quién lo paga | Baja | WhatsApp o SMS; ~30 encargados, centavos al mes |
| 6 | Dominio y responsable del hosting | Baja | Definir antes del piloto |

Las cuatro decisiones cerradas —matrícula, retención, horas requeridas y formato de reporte— están en [`docs/04-decisiones.md`](docs/04-decisiones.md) y [`docs/06-reportes.md`](docs/06-reportes.md).

## Fases

1. **Fase 0 — Núcleo.** Identidad, roles, lugares, dispositivos, matrícula, auditoría, motor de marcas.
2. **Fase 1 — Servicio social.** El piloto: pocos usuarios, supervisado, valida el motor con riesgo bajo.
3. **Fase 2 — Carnets.** Emisión, PDF, verificación y editor. Va antes de la asistencia masiva porque es el respaldo del grupo sin teléfono.
4. **Fase 3 — Asistencia masiva.** El riesgo operativo grande, ya con el motor y los carnets probados.
5. **Fase 4 — Reportes y avisos.** Exportaciones, constancias y notificaciones a familias.

El detalle de las fases 0 y 1 está en [`docs/03-backlog.md`](docs/03-backlog.md); las siguientes se desglosan al cerrar la anterior.

## Licencia

MIT. Ver [LICENSE](LICENSE). El código se publica como referencia y para que el
centro pueda mantenerlo; los datos de estudiantes, las fotografías y los
documentos emitidos no forman parte del repositorio.

## Contribuir

Ramas, commits, migraciones y verificación antes de integrar están en
[CONTRIBUTING.md](CONTRIBUTING.md).

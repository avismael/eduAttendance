# Cómo contribuir

El proyecto es un sistema en operación para un centro educativo: los datos de
estudiantes son reales y las reglas del dominio no son negociables. Antes de
escribir código conviene leer [`docs/01-dominio.md`](docs/01-dominio.md) y el
documento del módulo que se va a tocar.

## Preparar el entorno

```bash
cp .env.example .env          # cambiá POSTGRES_PASSWORD
docker compose up -d --build
docker compose --profile dev run --rm seed
curl localhost:3000/api/health
```

Las cuentas de prueba están en [`docs/09-acceso-dev.md`](docs/09-acceso-dev.md).

## Ramas y commits

- Una rama por cambio: `feat/`, `fix/`, `chore/` o `docs/` con un nombre corto en
  español (`feat/permiso-pdf-qr`).
- Commits en *Conventional Commits*, en español, con el "por qué" en el cuerpo:
  el mensaje tiene que explicar qué se rompía o qué faltaba, no repetir el diff.
- Un commit por unidad revisable: comportamiento, pruebas y documentación del
  mismo cambio juntos. Si el cambio pasa de ~400 líneas, partilo.
- Nunca se edita una migración ya aplicada. El siguiente cambio de esquema es un
  archivo nuevo en `db/migrations/`.

## Verificación antes de integrar

```bash
npm run typecheck
npm run build
docker compose up -d --build
curl -fsS localhost:3000/api/health
```

Esto comprueba que la aplicación compila y que la base responde; no comprueba
que cada migración del repositorio se haya ejecutado. Para eso, `GET /api/health`
informa el número de migraciones aplicadas.

Las pruebas de navegador no levantan la aplicación ni siembran la base:

```bash
docker compose --profile dev run --rm seed
npx playwright install chromium
npm run e2e                      # o: npm run e2e -- e2e/panel.spec.ts
```

Se ejecutan con un solo worker porque comparten el estado sembrado: algunas
escriben datos reales (el spec del panel crea una sección) y la resiembra no
limpia todo.

## Reglas que no se negocian

- **Las fechas de asistencia son de El Salvador**, no del host. Cualquier cálculo
  de día pasa por `lib/dia.ts`.
- **El horario de la sección manda** sobre las ventanas de marcado; un día sin
  bloques no es día hábil.
- **Solo las horas acreditadas cuentan** para el servicio social: sesiones dentro
  de un cierre aprobado, más los ajustes aprobados.
- **El permiso de salida lo imprime el estudiante** y solo después de que alguien
  lo autorice en el sistema.
- Las credenciales de prueba del seed no pueden existir en producción, y ningún
  dato de estudiante sale del repositorio ni de los registros.

## Cómo reportar un problema

Abrí un issue con: qué esperabas, qué pasó, los pasos para reproducirlo y el
módulo afectado (`asistencia`, `servicio social`, `carnet`, `permisos`,
`secciones`, `cuentas`). Si es un error de cálculo, agregá los números que ves y
los que esperabas.

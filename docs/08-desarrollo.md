# Desarrollo

Cómo se trabaja el repositorio: ramas, commits, migraciones y verificación antes de integrar.

---

## Ramas

**`main` es la rama principal y siempre debe estar desplegable.** No se trabaja directo sobre ella.

Cada implementación va en su propia rama, creada desde `main`:

| Prefijo | Para qué | Ejemplo |
|---|---|---|
| `feat/` | Funcionalidad nueva | `feat/autenticacion` |
| `fix/` | Corrección de un error | `fix/migracion-duplicada` |
| `docs/` | Solo documentación | `docs/despliegue` |
| `chore/` | Infraestructura, dependencias | `chore/actualizar-next` |

```bash
git checkout main
git pull
git checkout -b feat/autenticacion
```

Al terminar:

```bash
git checkout main
git merge --no-ff feat/autenticacion -m "feat: autenticación por NIE y PIN"
```

El `--no-ff` deja el merge como un commit propio: se ve que hubo una rama y qué trajo.

---

## Commits

Formato: `tipo(alcance): resumen en presente`

```
feat(acceso): login con NIE y PIN
fix(horarios): ventana de marca para el turno vespertino
docs(despliegue): respaldo y restauración
chore(docker): healthcheck de la base
```

Tipos: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `perf`.

Un commit por cambio lógico. Si el mensaje necesita «y» para explicarse, probablemente son dos commits.

---

## Migraciones

Las migraciones son la única fuente de verdad del esquema. Viven en `db/migrations/` y se aplican en orden alfabético.

```bash
npm run migrate
```

Reglas:

1. **Una migración aplicada no se edita.** Se crea la siguiente.
2. Cada archivo corre en su propia transacción.
3. Nombres con número y descripción: `0002_marcas_del_dia.sql`.
4. Todo lo que toque la base va en una migración, no en la aplicación.
5. Si una migración falla, no deja el esquema a medias: se revierte y el contenedor `migrate` termina con error.

Probar una migración nueva:

```bash
docker compose down -v        # base limpia
docker compose up -d --build
docker compose logs migrate
```

---

## Entorno local

Con Docker, para desarrollo de la base:

```bash
docker compose up -d db
```

Y la aplicación en el host:

```bash
cp .env.example .env          # ajustá la contraseña
export DATABASE_URL="postgresql://asistencia:la-clave@localhost:5432/asistencia"
```

Pero el servicio `db` no publica el puerto al host. Para desarrollo, descomentá el bloque `ports` de `db` en `docker-compose.yml` o levantá solo la base:

```bash
docker run --rm -p 5432:5432 -e POSTGRES_PASSWORD=dev postgis/postgis:16-3.4-alpine
```

```bash
npm install
npm run migrate
npm run dev
```

Para tener usuarios con los que entrar: `docker compose --profile dev run --rm seed`. Credenciales en [`09-acceso-dev.md`](09-acceso-dev.md).

---

## Verificación antes de integrar

Ninguna rama se mergea sin pasar esto:

```bash
npm run typecheck     # errores de tipos
npm run build         # compila
docker compose up -d --build
curl -sf localhost:3000/api/health | grep '"estado":"ok"'
```

Si tocaste el esquema, además:

```bash
docker compose down -v && docker compose up -d --build
docker compose logs migrate
```

---

## Estructura

```
app/                 rutas y pantallas (App Router)
  api/health/        salud del sistema
lib/                 acceso a datos
scripts/migrate.mjs  runner de migraciones
db/migrations/       esquema versionado
docs/                diseño, dominio y operación
prototype/           pantallas de referencia, sin build
```

Los prototipos de `prototype/` son la referencia visual. No se sirven desde la aplicación: son documentación.

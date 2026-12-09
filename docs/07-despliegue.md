# Despliegue

La aplicación se levanta completa con Docker Compose: base de datos con PostGIS, migraciones y servidor Next.js. No hay pasos manuales ni instalación de dependencias en el host.

---

## Requisitos

- Docker Engine 24 o superior
- Docker Compose v2 (`docker compose`, no `docker-compose`)
- 1 GB de RAM libre y 2 GB de disco

No hace falta Node ni PostgreSQL en la máquina: todo corre en contenedores.

---

## Configuración

```bash
cp .env.example .env
```

Editá `.env` y cambiá **`POSTGRES_PASSWORD`** por una contraseña real. Ese archivo no se versiona.

| Variable | Para qué | Por defecto |
|---|---|---|
| `POSTGRES_DB` | Nombre de la base | `asistencia` |
| `POSTGRES_USER` | Usuario de la base | `asistencia` |
| `POSTGRES_PASSWORD` | Contraseña de la base | **obligatoria** |
| `PORT` | Puerto del host donde se publica la app | `3000` |
| `APP_VERSION` | Etiqueta que devuelve `/api/health` | `0.1.0` |

---

## Levantar

```bash
docker compose up -d --build
```

El orden lo garantiza compose:

1. **`db`** arranca y responde `pg_isready`.
2. **`migrate`** aplica las migraciones pendientes y termina con código 0.
3. **`web`** arranca solo si las migraciones salieron bien.

Verificar:

```bash
curl -s localhost:3000/api/health
```

```json
{
  "estado": "ok",
  "db": "conectada",
  "migraciones": 1,
  "latencia_ms": 4,
  "version": "0.1.0",
  "entorno": "production"
}
```

Si `estado` es `error`, la base no responde o las migraciones no corrieron: el contenedor devuelve `503` y el healthcheck lo marca como no saludable.

---

## Operación

| Comando | Qué hace |
|---|---|
| `docker compose ps` | Estado de los tres servicios |
| `docker compose logs -f web` | Logs del servidor |
| `docker compose logs migrate` | Resultado de las migraciones |
| `docker compose restart web` | Reinicia la aplicación |
| `docker compose down` | Detiene todo y conserva los datos |
| `docker compose down -v` | Detiene todo y **borra la base** |

---

## Actualizar

```bash
git pull
docker compose up -d --build
```

Las migraciones se aplican solas al recrear el contenedor `migrate`, porque el runner es idempotente: solo ejecuta lo que falta según la tabla `migraciones`.

---

## Datos y respaldo

La base vive en el volumen `db_data`. No se borra con `down`, solo con `down -v`.

Respaldo:

```bash
docker compose exec -T db pg_dump -U asistencia -Fc asistencia > respaldo-$(date +%F).dump
```

Restauración:

```bash
cat respaldo-2026-11-08.dump | docker compose exec -T db pg_restore -U asistencia -d asistencia --clean --if-exists
```

Un respaldo sin probar no es un respaldo: restauralo en una base vacía antes de confiar en él.

---

## Puesta en producción

El compose publica la aplicación en el puerto `3000` del host. Para exponerla a internet:

1. Poné un proxy inverso con TLS delante (Caddy, Nginx o Traefik).
2. No publiques el puerto de la base: ya está fuera de la red del host por defecto.
3. Programá el respaldo diario y verificá que se pueda restaurar.
4. Configurá el reinicio automático: `restart: unless-stopped` ya está puesto en `db` y `web`.

### Dokploy en Hostinger

La configuración específica está en [`docker-compose.dokploy.yml`](../docker-compose.dokploy.yml). Usa PostGIS, aplica las migraciones, crea la primera cuenta de Dirección en una instalación vacía y después levanta la aplicación. No ejecuta el seed ni publica PostgreSQL hacia internet.

#### 1. DNS

En la zona DNS de `quizappinse.online`, creá un registro:

| Tipo | Nombre | Destino | TTL |
|---|---|---|---|
| `A` | `eduatt` | IP pública del VPS de Hostinger | 300 o automático |

Eliminá un registro `AAAA` del mismo nombre si apunta a otro servidor. La propagación se comprueba con `dig +short eduatt.quizappinse.online`.

#### 2. Proyecto de Compose

En Dokploy:

1. Creá un proyecto y un servicio **Docker Compose**.
2. Fuente: `https://github.com/avismael/eduAttendance.git`.
3. Rama: `main`.
4. Ruta de Compose: `docker-compose.dokploy.yml`.
5. Activá **Isolated Deployments** y revisá **Preview Compose** antes del primer despliegue.

#### 3. Variables del panel

Ingresalas en **Environment** de Dokploy, nunca en Git:

```dotenv
POSTGRES_DB=asistencia
POSTGRES_USER=asistencia
POSTGRES_PASSWORD=<secreto-hexadecimal-largo>
INITIAL_ADMIN_NAME=<nombre-de-la-persona-de-direccion>
INITIAL_ADMIN_EMAIL=<correo-de-direccion>
INITIAL_ADMIN_PASSWORD=<clave-inicial-de-al-menos-10-caracteres>
APP_VERSION=0.50.0
```

Generá la contraseña de PostgreSQL con `openssl rand -hex 24`. El formato hexadecimal evita romper la URL interna de conexión. La contraseña de Dirección puede usar otros caracteres y debe tener al menos 10.

No agregues `DATABASE_URL`: el Compose la construye dentro de la red privada. Tampoco agregues el archivo de entorno al repositorio.

#### 4. Dominio y HTTPS

En **Domains**, agregá:

- dominio: `eduatt.quizappinse.online`;
- servicio: `web`;
- puerto interno: `3000`;
- HTTPS/Let's Encrypt: activado.

Dokploy agrega las etiquetas de Traefik. No hace falta exponer el puerto `3000` del VPS ni agregar Caddy: el servicio solo declara el puerto interno.

#### 5. Primer despliegue

El orden es deliberado:

1. `db` crea o abre el volumen `eduattendance_db_data`;
2. `migrate` aplica las migraciones pendientes;
3. `bootstrap` crea una única cuenta `direccion` si todavía no existe;
4. `web` arranca y responde en `/api/health`.

Comprobá:

```bash
curl -fsS https://eduatt.quizappinse.online/api/health
```

Después entrá con la cuenta inicial, cambiá su contraseña desde **Personal** y quitá `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL` e `INITIAL_ADMIN_PASSWORD` del panel. En despliegues posteriores, `bootstrap` detecta la cuenta existente y no cambia ninguna credencial.

#### 6. Persistencia y copias

Respaldá siempre juntos estos volúmenes nombrados desde Dokploy:

- `eduattendance_db_data`: base PostgreSQL/PostGIS;
- `eduattendance_uploads`: fotos, logos, fondos y adjuntos.

No uses **Delete volumes** al redesplegar. Una copia de solo uno de los dos volúmenes deja registros o archivos huérfanos.

---

## Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| «Perímetro guardado» pero el mapa vuelve al punto por defecto | La instalación no tenía fila `campus` y el guardado solo editaba una existente (corregido) | Actualizá a la versión con `lib/perimetro.ts` y guardá el perímetro una vez: la app crea el campus |
| El estudiante no puede marcar: «No hay un perímetro definido» | Nunca se guardó el perímetro del centro | Configuración → Perímetro → **Guardar perímetro** |
| `migrate` falla con «password authentication failed» | `.env` desactualizado respecto al volumen | `docker compose down -v` y volver a levantar (borra datos) |
| `migrate` falla con «extension postgis» | Se usó una imagen de Postgres sin PostGIS | Usar `postgis/postgis:16-3.4-alpine` |
| `web` unhealthy pero responde desde el host | Next standalone se ata al `HOSTNAME` del contenedor | La imagen fija `HOSTNAME=0.0.0.0`; no lo sobrescribas |
| `web` unhealthy pero responde lento | La base tardó en arrancar | Revisar `docker compose logs db` |
| `docker compose` no reconoce `condition` | Compose v1 | Actualizar a Compose v2 |
| Los cambios no aparecen | Se levantó sin `--build` | `docker compose up -d --build` |

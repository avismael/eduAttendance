# Operación

Lo que hay que hacer para que esto siga en pie: respaldos, restauración y las
cosas que se rompen.

---

## Respaldo

```bash
scripts/backup.sh              # deja todo en ./respaldos
scripts/backup.sh /ruta/copias # o donde se quiera
```

Deja dos archivos con la fecha:

| Archivo | Qué es |
|---|---|
| `base_AAAA-MM-DD_HHMM.dump` | La base en formato custom de `pg_dump` |
| `uploads_AAAA-MM-DD_HHMM.tar.gz` | Fotos, adjuntos de justificación e imágenes de la plantilla |

**Conviene programarlo** con `cron` una vez al día y llevarse las copias fuera
del servidor. Una copia en el mismo disco no protege de nada.

---

## Restauración

```bash
# la base
docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' \
  < respaldos/base_2026-11-09_1430.dump

# los archivos
docker compose exec -T web sh -c 'tar -xzf - -C /app' < respaldos/uploads_2026-11-09_1430.tar.gz

docker compose restart web
```

Restaurar los archivos sin la base deja fotos sin estudiante; restaurar la base
sin los archivos deja enlaces rotos. Van juntos.

---

## El seed

`scripts/seed.mjs` **borra y vuelve a crear** los datos de demostración, y con
ellos **el diseño del carnet guardado**. No lo corras en un entorno con datos
reales ni en producción.

---

## Actualizar

```bash
git pull
docker compose up -d --build
```

Las migraciones corren solas en el servicio `migrate` antes de levantar `web`.
Si una migración falla, `web` no arranca: `docker compose logs migrate`.

---

## Qué revisar si algo no anda

| Síntoma | Dónde mirar |
|---|---|
| La app responde 500 | `docker compose logs web` |
| No entran los códigos QR | La hora del servidor; el código vive 30 s |
| Las fotos no cargan | El volumen `uploads` y `docker compose logs web` |
| El carnet sale sin diseño | Si se corrió el seed, hay que volver a publicar la plantilla |

---

## Pruebas

```bash
npm run e2e
```

Catorce pruebas de recorrido con Playwright, contra la app levantada:

| Archivo | Qué cubre |
|---|---|
| `e2e/acceso.spec.ts` | Entrar como estudiante y como personal; PIN equivocado; el estudiante no llega al panel |
| `e2e/panel.spec.ts` | Accesos del rol, alta de sección en el diálogo, ventana del horario |
| `e2e/estudiantes.spec.ts` | Búsqueda, ficha, carnet con código y reporte con justificaciones |
| `e2e/servicio.spec.ts` | Alta de proyecto, sección, sesión, cierre y constancia |
| `e2e/dia.spec.ts` | Resumen del día y permiso autorizado y validado |

**Antes de correrlas**: `docker compose up -d` y el seed aplicado. Las pruebas
escriben datos de demostración (una sección con letra al azar, un proyecto con
nombre único, un permiso), así que conviene sembrar de nuevo cuando molesten.

No cubren el marcado con QR ni la subida de fotos: esas dos dependen del
teléfono y de la cámara, y se verifican a mano.

---

## Configuración

`/configuracion`, solo dirección.

| Bloque | Qué cambia |
|---|---|
| Institución | Nombre, nombre corto, siglas, código del centro, dirección, teléfono y dominio de correo |
| Logo | PNG o JPG hasta 2 MB; aparece en la cabecera, la barra lateral, la constancia y los reportes |
| Perímetro | Centro y radio en un mapa: pin, coordenadas pegadas (grados/minutos/segundos o decimales), a mano o GPS; el marcado del estudiante lo valida |
| Operación | Minutos que abre antes la marcación, minutos que cierra después, horas de servicio de la constancia y **días lectivos del año** (con ese total se mide la asistencia del estudiante) |

Lo de institución sale en el carnet, la constancia, los reportes y la
verificación pública. Los parámetros cambian la ventana de marcado y el total
que pide la constancia. Se aplican al guardar, sin reiniciar.

Los valores viven en la tabla `configuracion` (clave y valor JSON), así que
también se pueden cambiar por base sin tocar código.

---

## Quién administra

El **docente encargado** es el dueño del hosting y de la administración: la
máquina, el dominio, las credenciales y las copias. Dirección usa la aplicación;
el docente encargado la sostiene.

Eso implica que:

- Las copias de `scripts/backup.sh` las programa y las guarda él, fuera del
  servidor.
- Las migraciones se aplican al desplegar; si algo falla, revisa
  `docker compose logs migrate` antes que nadie.
- La cuenta de dirección no es administradora del servidor: puede cambiar la
  configuración del centro, no la infraestructura.

---

## Fotografías

Las toman **dirección y coordinación**. Coordinación ve estudiantes, fichas y
sube fotos, pero no matricula: el alta y la importación quedan en dirección.

---

## Probar desde la red

La app escucha en todas las interfaces, así que se abre desde un teléfono o
una computadora de la misma red:

```bash
scripts/ip.sh          # imprime, por ejemplo, http://192.168.1.6:3000
```

Abrí esa dirección en el otro equipo. **No uses `localhost`**: en el teléfono
apunta al propio teléfono, y además el QR del servicio social se arma con el
host de la barra de direcciones, así que el enlace quedaría roto.

### GPS y cámara necesitan HTTPS

Los navegadores solo entregan geolocalización y cámara en un **contexto
seguro**: `https://` o `localhost`. Sobre `http://192.168.1.6:3000` el teléfono
bloquea las dos cosas, y con eso no se puede probar el marcado por geocerca.

Por eso está el perfil `https`: un Caddy con CA propia y certificado para la IP.

```bash
scripts/https.sh
```

Deja la app en `https://192.168.1.6:8443` y el certificado en `certs/ca.crt`.
Después, en el teléfono:

1. Abrí `http://192.168.1.6:3000/api/ca` y descargá el certificado.
2. Instalalo:
   - **Android**: Ajustes → Seguridad → Cifrado y credenciales → Instalar
     certificado → Certificado de CA.
   - **iPhone**: Ajustes → General → VPN y dispositivos → Instalar perfil; y
     después Ajustes → General → Información → Ajustes de confianza → habilitar
     la confianza plena.
3. Abrí `https://192.168.1.6:8443`.

La IP sale de `LAN_IP` en `.env`; si cambia, actualizala y corré
`docker compose --profile https restart https`. El perfil no arranca solo:
`docker compose --profile https stop https` lo apaga.

Caddy lleva `default_sni` porque los navegadores **no mandan SNI cuando el
destino es una IP**; sin eso el saludo TLS falla y el teléfono no conecta.

Si no querés instalar el certificado, en **Android + Chrome** alcanza con
`chrome://flags/#unsafely-treat-insecure-origin-as-secure` sobre el `http`; en
iPhone no hay atajo.

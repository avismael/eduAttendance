# Despliegue de EduAttendancePlus en Dokploy/Hostinger
Objetivo: preparar y verificar una instalación nueva de producción en `eduatt.quizappinse.online`. Rama: `chore/dokploy-hostinger`. Estrategia de entrega: `ask-on-risk`. Verificación: Docker Compose, migraciones, health check y comprobación estructural de la configuración.

## Specs

S1. Solicitud exacta: «quiero hacer un deploy de esta app en un dockploy en hostinger». Aceptación: el repositorio debe incluir una configuración reproducible para desplegar la aplicación con Dokploy sobre Hostinger.
S2. Dominio exacto: «eduatt.quizappinse.online». Aceptación: la configuración y la guía deben usar HTTPS y ese origen público para los enlaces y códigos QR.
S3. Decisión exacta: «Instalación nueva y vacía». Aceptación: PostgreSQL/PostGIS debe iniciar con almacenamiento persistente y las migraciones deben aplicarse automáticamente sin ejecutar el seed de demostración.
S4. Decisión exacta: «Ya tengo dominio o subdominio». Aceptación: documentar el registro DNS requerido y la asociación del dominio al servicio web y puerto interno correctos en Dokploy.
S5. Restricción de seguridad: las contraseñas y secretos se ingresan únicamente en Dokploy; no se guardan en Git ni se solicitan por la conversación.

## Tasks

T1 [S1-S5] [parent-inline] [done] Auditar el arranque limpio, la creación de la primera cuenta y el contrato de variables de producción. Evidencia: 14 migraciones aplicadas en PostGIS desechable; 0 cuentas `direccion` después de migrar; bootstrap de producción requerido.
T2 [S1-S5] [parent-inline] [done] Agregar configuración de Dokploy y guía operativa con DNS, dominio, secretos, volúmenes y recuperación. Evidencia: `node --check` y `docker compose -f docker-compose.dokploy.yml config --quiet` pasaron; dominio, cookie segura y volúmenes nombrados confirmados. Commit: `24908575`.
T3 [S1-S3] [parent-inline + gentle-ai-verify] [done] Verificar Compose, build, migraciones, arranque limpio, persistencia y health check. Evidencia: build Node 22, PostGIS saludable, 14 migraciones, 1 cuenta Dirección con hash `v1`, `/api/health` OK, bootstrap idempotente y volúmenes persistentes. Verificador independiente no disponible (`invalid_request`). Commit: `24908575`.
T4 [S1-S5] [parent-inline] [done] Publicar la configuración verificada en el repositorio público y entregar los pasos finales del panel. Evidencia: el contenido de despliegue se publicó en `7b28eb2d`; los cinco blobs coincidieron con la rama local y un commit documental posterior cerró esta ficha. Commit local de implementación: `24908575`.

## Log

L1. Solicitud original: «quiero hacer un deploy de esta app en un dockploy en hostinger».
L2. Dominio indicado: «eduatt.quizappinse.online».
L3. Decisiones del usuario: «Ya tengo dominio o subdominio» e «Instalación nueva y vacía».
L4. 2026-12-08: la documentación oficial de Dokploy confirma que las variables del panel se escriben en `.env` y deben referenciarse mediante `${VAR_NAME}`; los dominios se configuran en el panel y Dokploy agrega las etiquetas de Traefik; los respaldos automáticos requieren volúmenes Docker nombrados.
L5. 2026-12-08: el explorador independiente no estuvo disponible por `invalid_request`; la auditoría continúa inline y la limitación se conserva para el cierre.
L6. 2026-12-08: RED observado en PostgreSQL/PostGIS desechable: se aplicaron las 14 migraciones y la consulta de cuentas con rol `direccion` devolvió 0; una instalación vacía no puede iniciar sesión sin un bootstrap separado del seed de demostración.
L7. 2026-12-08: se agregó un bootstrap idempotente y transaccional de la primera cuenta de Dirección, un Compose específico de Dokploy sin puertos ni bind mounts de desarrollo, y la guía de DNS, HTTPS, secretos y respaldos. La validación estructural de Compose pasó.
L8. 2026-12-08: GREEN observado en despliegue desechable: `web` saludable, `/api/health` informó base conectada y 14 migraciones, se creó una cuenta Dirección con hash `v1`, una segunda ejecución no cambió el hash y los volúmenes de base y uploads conservaron datos tras `down`/`up`. El verificador independiente se intentó una vez y no estuvo disponible por `invalid_request`.
L9. 2026-12-08: `eduatt.quizappinse.online` todavía no resolvía por DNS durante la preparación; el registro `A` debe apuntar a la IP pública del VPS antes de activar Let's Encrypt.
L10. 2026-12-08: commit local `24908575` (`chore(deploy): preparar despliegue en Dokploy`). La evaluación nativa clasificó el cambio como riesgo alto, item 5, y requirió revisión. La revisión `review-e9cdc233cf2d3d36` quedó bloqueada antes de ejecutar revisores porque no hay modelo configurado para `review-risk`; no se realizó ninguna mutación ni se reintentó. Pronóstico informado: transporte `pi_host_relay`, 4 ejecuciones, lentes `review-risk`, `review-resilience`, `review-readability` y `review-reliability`.
L11. Decisión exacta del usuario: «Desactivar RDD en este clon y subir ahora». Se ejecutó `gentle-ai review mode disable --scope clone`; el estado confirmó `off (decided by clone_local)`. La publicación continúa con la verificación funcional observada y sin revisión externa.
L12. Autorización exacta: «Sí, publicar solo los cinco archivos». Se publicó el contenido de despliegue en `7b28eb2d`; la comparación de blobs confirmó coincidencia para `README.md`, `docs/07-despliegue.md`, `docker-compose.dokploy.yml`, `scripts/bootstrap-admin.mjs` y este documento. No se inspeccionaron ni publicaron otros archivos durante esa operación. Un commit documental posterior registró el cierre sin cambiar la configuración desplegable.

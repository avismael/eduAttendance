# Acceso en desarrollo

Cómo probar el ingreso mientras el sistema está en desarrollo.

---

## Cargar los datos de prueba

```bash
docker compose --profile dev run --rm seed
```

El script es idempotente: se puede correr las veces que haga falta. Crea la
institución, una sección con horario, dos estudiantes, tres cuentas de personal
y sus credenciales. También deja **dos proyectos de servicio social** para
probar el flujo completo sin llenar la lista del panel:

| Proyecto | Cupo | Horas | Encargado | Participantes |
|---|---:|---:|---|---|
| Huerto escolar | 20 | 40 | docente | Karla Méndez y Diego Argueta |
| Alfabetización comunitaria | 15 | 60 | coordinación | ninguno |

Si un proyecto con ese nombre ya existe, el seed no lo toca: nunca pisa datos
que el centro haya creado.

---

## Usuarios

**Estudiantes** — entran con NIE y PIN de seis dígitos.

| NIE | PIN | Nombre | Sección |
|---|---|---|---|
| `12583047` | `246810` | Karla Méndez | 1° A · Matutino |
| `11802344` | `135791` | Diego Argueta | 1° A · Matutino |

**Personal** — entra con correo institucional y contraseña.

| Correo | Contraseña | Nombre | Rol |
|---|---|---|---|
| `ana.vega@clases.edu.sv` | `Directora2026` | Ana Vega | Dirección |
| `luis.portillo@clases.edu.sv` | `Docente2026` | Luis Portillo | Docente |
| `marta.canas@clases.edu.sv` | `Coordina2026` | Marta Cañas | Coordinación |
| `rosa.herrera@clases.edu.sv` | `Encargada2026` | Rosa Herrera | Encargado de proyecto (Huerto escolar) |

> Estas credenciales son de desarrollo. No deben existir en producción.

---

## Qué probar

1. **Entrar como estudiante.** Pestaña «Estudiante», NIE `12583047`, PIN
   `246810`. Cae directo en **Hoy**, con su nombre y «1° A · Contaduría».
2. **Entrar como personal.** Pestaña «Personal», correo y contraseña. La
   portada muestra el rol.
3. **Clave incorrecta.** Cualquier PIN equivocado devuelve «Usuario o clave
   incorrectos», sin decir si el NIE existe.
4. **Bloqueo por intentos.** Cinco PIN equivocados seguidos bloquean la cuenta
   15 minutos; el sexto intento responde «Demasiados intentos».
5. **Cerrar sesión.** El botón revoca la sesión en la base y vuelve a `/entrar`.
6. **Ruta protegida.** Con la sesión cerrada, abrir `/` redirige a `/entrar`.
7. **Activación.** Cerrá sesión, abrí `/activar`, NIE `20000009` y código
   `DEMO-1234`; elegí un PIN y entrás a marcar. El código queda usado.

Para desbloquear una cuenta sin esperar:

```bash
docker compose --profile dev run --rm seed
```

---

## Cómo funciona

- La contraseña y el PIN se guardan con **scrypt** (`v1$sal$hash`), nunca en claro.
- La sesión es un token de 32 bytes en una cookie `httpOnly`; en la base solo
  queda su **hash SHA-256**.
- Duración: 30 días para estudiantes, 8 horas para el personal.
- La cookie va con `SameSite=Lax`. `COOKIE_SECURE=true` solo con HTTPS.
- Cada sesión guarda IP y agente para poder auditar.

---

## Si algo no funciona

| Síntoma | Causa | Solución |
|---|---|---|
| «Usuario o clave incorrectos» con las credenciales de la tabla | No se corrió el seed | `docker compose --profile dev run --rm seed` |
| La sesión no persiste | `COOKIE_SECURE=true` sobre HTTP | Poner `false` en `.env` y reiniciar |
| El login responde 503 | La base no responde | `docker compose ps` y `docker compose logs db` |
| «Demasiados intentos» | Cinco fallos seguidos | Volver a correr el seed o esperar 15 minutos |

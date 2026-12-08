# Acceso

Cómo entra cada persona, qué credencial usa, cuánto dura la sesión y cómo se recupera. El correo **no** es una puerta: es un dato del perfil.

---

## Las tres puertas

| Rol | Credencial | Segundo factor | Sesión | Si pierde el acceso |
|---|---|---|---|---|
| **Estudiante** | NIE + PIN de 6 dígitos | — | 30 días en un dispositivo | Docente o dirección emite un PIN temporal |
| **Docente** | correo institucional + contraseña | Solo desde un equipo nuevo | 8 h (30 días si recuerda el equipo) | Clave provisional de dirección (72 h) |
| **Dirección / Coordinación** | correo institucional + contraseña | TOTP siempre | 8 h | Clave provisional de dirección (72 h) y re-inscribir TOTP |
| **Prefecto** | correo institucional + contraseña | Solo desde un equipo nuevo | 8 h, con desbloqueo por PIN al inicio del turno | Clave provisional de dirección (72 h) |
| **Encargado externo** | teléfono + código de un solo uso | — | Duración del proyecto | Se le envía un código nuevo |

El correo identifica al personal; el estudiante nunca lo escribe. No hay auto-registro, ni Google/Microsoft en v1.

---

## Alta del personal

No hay auto-registro tampoco para el personal.

1. Dirección o coordinación crea la cuenta con el **correo institucional** del docente.
2. El sistema genera una **contraseña temporal** de cambio obligatorio.
3. En el primer ingreso, el docente la cambia y —si es dirección o coordinación— inscribe su segundo factor.
4. Sin correo institucional no se puede crear la cuenta: es el identificador, no un adorno.

## Activación del estudiante

El estudiante no se registra: el colegio lo inscribe.

1. Al matricular, el sistema genera un **código de activación de 8 caracteres** (`ABCD-2345`) por estudiante.
2. Dirección lo entrega impreso, en la misma hoja de matrícula o junto al carnet.
3. Primer ingreso en `/activar`: NIE + código → el estudiante **elige su PIN** → entra directo a marcar.
4. El código expira a los 30 días, es de un solo uso y se guarda hasheado; nadie puede volver a leerlo.

El PIN lo elige el estudiante, no se le asigna. Un PIN impuesto se olvida o se anota en la mochila; uno elegido se recuerda y no se comparte.

---

## Por qué el estudiante no entra con correo

- **El correo no siempre existe.** Un campo de correo que nadie revisa es una puerta que no abre.
- **Un estudiante de 12 años no maneja contraseñas complejas** ni las rota.
- **El PIN se dicta y se recuerda.** Seis dígitos, sin mayúsculas ni símbolos.
- **La seguridad no está en el PIN.** Está en que el teléfono está vinculado, en el bloqueo por intentos y en la auditoría.

---

## Sesión y dispositivo

- Un estudiante tiene **un** dispositivo activo (R43).
- La sesión dura 30 días con token rotativo: en la práctica el estudiante entra una vez al mes, no todos los días.
- Cambiar de teléfono lo autoriza docente o dirección, y queda en `auditoria`.
- Se puede revocar el dispositivo desde el panel; la sesión muere en el siguiente request.

El caso del **subdirector con dispositivo compartido** es distinto: el equipo vive en el portón y la sesión se bloquea sola a los 5 minutos. Para validar una salida, el subdirector se desbloquea con su PIN, de modo que la auditoría siempre sabe quién fue.

---

## Bloqueo

| Intentos fallidos | Consecuencia |
|---|---|
| 5 | Bloqueo de 15 minutos |
| 10 | Bloqueo hasta que un adulto lo libere, con registro |

---

## Restablecimiento del personal

**R47.** Aunque el centro ya tenga correo institucional, no se manda un enlace de restablecimiento.

1. La persona avisa a dirección o coordinación.
2. El administrador genera una **clave provisional** de 8 caracteres.
3. Se muestra **una sola vez** y se entrega en persona, no por mensaje.
4. Caduca a las 72 horas y el sistema obliga a cambiarla al entrar.
5. Queda registrado quién la generó y cuándo.

El correo existe, pero el restablecimiento con una persona en medio deja rastro y no depende de un proveedor de envío.

## Recuperación del estudiante sin correo

**R44.** No se manda un enlace: lo resuelve una persona.

1. El estudiante avisa a su profesor guía.
2. Docente o dirección genera un **PIN temporal de un solo uso**, válido 24 horas.
3. El estudiante entra y el sistema lo obliga a cambiarlo.
4. Queda registrado quién lo emitió y cuándo.

Es más lento que un correo, pero funciona el día que el buzón no existe y deja rastro de quién ayudó.

---

## Encargado externo

No tiene contraseña ni cuenta de correo.

1. Coordinación lo invita con su número de teléfono.
2. Recibe un código de un solo uso.
3. Al validarlo, su teléfono queda asociado al proyecto.
4. La sesión dura lo que dura el proyecto; si cambia de teléfono, se le invita de nuevo.

---

## Lo que no se hace

- Inicio de sesión con correo.
- Auto-registro de estudiantes.
- Recuperación por correo.
- Inicio de sesión con Google o Microsoft.
- Preguntas de seguridad.

---

## Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| PIN compartido entre compañeros | Dispositivo vinculado + bloqueo + auditoría |
| Teléfono prestado | El dispositivo es de un solo NIE; cambiarlo lo autoriza un adulto |
| Prefecto deja la sesión abierta | Bloqueo automático a los 5 minutos y PIN por turno |
| Docente comparte su contraseña | 2FA desde equipo nuevo y sesiones auditadas |
| Encargado pierde el teléfono | Se revoca la sesión del proyecto y se re-invita |

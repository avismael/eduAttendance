# Backlog

Fase 0 (núcleo) y fase 1 (servicio social, el piloto). Cada historia tiene criterios de aceptación verificables; una historia sin criterios no está lista.

Tamaño relativo: **S** (horas), **M** (un par de días), **L** (una semana o más).

---

## Fase 0 · Núcleo

Todo lo demás cuelga de aquí. No se empieza la fase 1 sin cerrar la fase 0.

### E0.1 · Acceso y sesiones — L

- Estudiante: NIE + PIN de 6 dígitos. Personal: correo institucional + contraseña. Encargado: teléfono + código.
- **Criterios**
  - [ ] Argon2 para PIN y contraseñas; nunca en claro ni en logs.
  - [ ] PIN de 6 dígitos, bloqueo de 15 minutos a los 5 intentos y liberación auditada a los 10 (R40).
  - [ ] Activación con código de un solo uso y PIN elegido por el estudiante (R41).
  - [ ] Segundo factor obligatorio para dirección y coordinación; opcional para el resto desde equipo nuevo (R43).
  - [ ] Un dispositivo activo por estudiante; el cambio lo autoriza un adulto y se audita (R42).
  - [ ] Recuperación sin correo: PIN temporal de un solo uso emitido por docente o dirección (R44).
  - [ ] El encargado entra con teléfono y código; sin contraseña (R45).
  - [ ] El personal se crea con correo institucional y contraseña temporal de cambio obligatorio (R46).
  - [ ] Dirección o coordinación restablecen con una clave provisional de un solo uso, 72 h y cambio forzado (R47).
  - [ ] La sesión expira a los 30 días en dispositivo vinculado y a las 8 horas en el panel.

### E0.2 · Dispositivo vinculado — S

- **Criterios**
  - [ ] Un estudiante tiene como máximo un dispositivo activo (R03).
  - [ ] Un segundo dispositivo no puede marcar: la API responde `dispositivo_no_vinculado`.
  - [ ] El reset lo hacen docente o dirección y guarda quién y cuándo.
  - [ ] La pantalla de reset muestra el modelo y la fecha de vinculación para evitar errores.

### E0.3 · Lugares y geocercas — M

- **Criterios**
  - [ ] Un lugar puede ser polígono (campus) o punto + radio (proyecto).
  - [ ] El panel permite dibujar el polígono sobre un mapa y editarlo.
  - [ ] La API valida `ST_Contains` y devuelve la distancia al borde.
  - [ ] Precisión declarada > 50 m en campus o > 100 m en proyecto → marca rechazada con motivo.

### E0.4 · Estructura académica y matrícula — L

- **Criterios**
  - [ ] Importación CSV con previsualización, validación de NIE duplicado y de sección inexistente.
  - [ ] Una matrícula activa por estudiante (R02); el cambio de sección cierra la anterior con fecha.
  - [ ] La importación es idempotente: correrla dos veces no duplica.
  - [ ] Reporte de filas rechazadas con motivo, descargable.
- [ ] Solo dirección y subdirección importan y corrigen la matrícula.
- [ ] Genera el correo `NIE@dominio` al importar; sin dominio configurado la importación no corre (R36).

### E0.5 · Roles y permisos — S

- [ ] Los seis roles de `docs/01-dominio.md` con la matriz de capacidades.
- [ ] Toda ruta del panel verifica rol en servidor, no solo en la interfaz.
- [ ] Un docente no puede resolver excepciones de una sección que no es suya.

### E0.6 · Auditoría — S

- [ ] Marca manual, corrección, autorización, revocación, publicación y reset de dispositivo dejan fila con actor, antes y después.
- [ ] La auditoría es de solo lectura desde la aplicación; no hay endpoint de borrado.

### E0.7 · Motor de marcas — M

- [ ] Toda marca guarda `ocurrida_en` y `recibida_en`; si difieren más de 10 minutos queda `sospechosa`.
- [ ] Idempotencia: reintentos del cliente no duplican marcas.
- [ ] Cola offline en IndexedDB con reintento exponencial.
- [ ] La API responde con el estado resultante, no solo `200 OK`.

### E0.8 · Secciones y horarios — M

- [ ] Crear secciones por año escolar; al crearlas se generan sus cinco horarios desde el turno (R31).
- [ ] Editar el horario por día: entrada, salida y tolerancia.
- [ ] Una sección sin horario para un día no permite marcar ese día, y el panel lo señala.
- [ ] El editor muestra la ventana derivada: «marca desde 6:45 · tarde 7:10» (R06).

### E0.9 · Fotos — M

- [ ] Captura por lotes: NIE o carnet escaneado, cámara, recorte 3:4, siguiente.
- [ ] Contador de pendientes por sección.
- [ ] La falta de foto no bloquea la matrícula, solo la emisión del carnet (R33).
- [ ] Consentimiento de imagen registrado en la matrícula.

### E0.10 · Puesta en marcha — S

- [ ] Panel con los cinco pasos y su estado: secciones, estudiantes, fotos, horarios, horas sociales.
- [ ] El estado se calcula desde los datos, no se marca a mano.
- [ ] Cada paso enlaza a su pantalla y muestra qué falta.

### E0.11 · Identidad institucional — S

- [ ] Nombre completo, nombre corto y siglas (R51).
- [ ] Logo con validación de formato y tamaño mínimo; si falta, monograma con las siglas (R52).
- [ ] Vista previa en app, carnet y encabezado de reporte antes de guardar.
- [ ] El logo se incrusta en los PDF; no se enlaza desde una URL.

### E0.12 · Correo institucional — S

- [ ] Configurar el dominio con vista previa de los correos resultantes (R36).
- [ ] Cambiar el dominio reescribe los correos y avisa de los enlaces anulados (R37).
- [ ] El correo se muestra en el perfil del estudiante y no se usa para entrar (R38).
- [ ] El correo no se usa para iniciar sesión (R38).

---

## Fase 1 · Servicio social (piloto)

### E1.1 · Proyectos — M

- [ ] Alta, edición y cierre de proyecto con encargado, lugar, cupo y horas requeridas.
- [ ] Bloques de horario por día; sin al menos uno el proyecto no se activa (R34).
- [ ] El bloque de horario define el auto-cierre de sesiones (R19).
- [ ] Un proyecto no se puede activar sin lugar con geocerca válida.
- [ ] El cupo se respeta al inscribir.

### E1.2 · Participación — S

- [ ] Inscripción por coordinación; el estudiante no se autoinscribe en v1.
- [ ] Las horas requeridas salen de la configuración, el proyecto las sobrescribe y la participación las ajusta por estudiante (R50).
- [ ] Retirar una participación no borra sus sesiones.

### E1.3 · Sesiones — L

- [ ] Iniciar y finalizar con evidencia (punto, precisión, dispositivo, token del lugar).
- [ ] Duración mínima 30 min y máxima 6 h por día (R18).
- [ ] Sin solape con el turno escolar ni con otra sesión abierta (R20).
- [ ] Auto-cierre a horario + 15 min como `auto_cerrada` (R19).

### E1.4 · Modo encargado — M

- [ ] QR rotativo firmado, visible en el teléfono del encargado, con cuenta regresiva.
- [ ] Lista de sesiones del día con confirmación individual y en bloque.
- [ ] Objeción con motivo obligatorio.
- [ ] Funciona con una sola mano y sin menús anidados.

### E1.5 · Cierres — L

- [ ] Cierre por proyecto y rango; coordinación aprueba en bloque (R22).
- [ ] Un cierre aprobado es inmutable; se corrige con rectificación de horas negativas.
- [ ] El panel muestra «cierres pendientes» y horas por aprobar.

### E1.6 · Saldo inicial — S

- [ ] Carga CSV de horas previas con referencia de acta.
- [ ] Requiere aprobación de coordinación antes de contar.
- [ ] Se muestra separado en el desglose del estudiante, nunca sumado a escondidas.

### E1.7 · Progreso del estudiante — S

- [ ] Desglose: acreditadas, en proceso, objetadas, saldo inicial.
- [ ] El total nunca incluye sesiones sin cierre aprobado.
- [ ] Al completar las horas requeridas, el estado cambia a `completada`.

### E1.8 · Constancia — M

- [ ] PDF con horas, proyecto, encargado, fechas y QR de verificación.
- [ ] La página pública no expone datos del menor más allá de lo acordado.
- [ ] Se emite solo con horas acreditadas.

### E1.9 · Panel de morosidad — S

- [ ] Sesiones sin confirmar por encargado y días de antigüedad.
- [ ] Recordatorio semanal automático al encargado.
- [ ] Coordinación puede ver y escalar.

---

## Fuera de alcance v1

- Horario de materias y asistencia por período de clase.
- Notificaciones a familias.
- Multi-colegio.
- Reconocimiento facial o cualquier biometría.
- App nativa en tiendas.

---

## Métricas del piloto

| Métrica | Meta |
|---|---|
| Sesiones registradas sin intervención | > 85% |
| Sesiones confirmadas por el encargado | > 90% |
| Tiempo del coordinador por cierre | < 10 min |
| Diferencia entre horas del sistema y el cuaderno | < 2% |
| Sesiones abiertas sin cerrar al final del día | < 5% |

---

## Definición de terminado

1. Criterios de aceptación en verde.
2. Reglas citadas por número (`R##`) en el código o en la prueba.
3. Caso borde cubierto si la historia toca marcas o horas.
4. `auditoria` escribiendo en las acciones sensibles.
5. Sin datos personales en logs.

# Modelo de datos

Referencia para el esquema de `db/migrations/0001_esquema_inicial.sql`. Las entidades están en singular y los nombres de columna en `snake_case`.

---

## Relaciones

```
estudiante 1──1 usuario (solo si tiene acceso)
     │
     ├──1──N matricula N──1 seccion 1──N horario_seccion
     ├──1──N dispositivo
     ├──1──N marca ──N──1 lugar
     ├──1──N resumen_diario        (uno por día)
     ├──1──N permiso_salida
     ├──1──N participacion N──1 proyecto
     │            ├──1──N sesion_servicio
     │            └──1──N ajuste_horas
     └──1──N carnet N──1 plantilla_carnet

proyecto 1──N cierre
proyecto 1──N horario_proyecto
auditoria  (polimórfica: entidad + entidad_id)
configuracion  (clave-valor: dominio de correo, ventanas de marcado)
```

---

## Entidades

### `estudiante`

| Campo | Tipo | Nota |
|---|---|---|
| `id` | uuid | Clave |
| `nie` | text | Único, nunca se reutiliza |
| `email` | text | `NIE@dominio`, generado, único, en minúsculas |
| `nombres`, `apellidos` | text | |
| `fecha_nacimiento` | date | Opcional |
| `foto_key` | text | Objeto en almacenamiento, no una URL externa |
| `activo` | boolean | |

### `configuracion`

`clave`, `valor` (jsonb), `actualizado_por`, `actualizado_en`. Claves esperadas: `institucion.nombre`, `institucion.nombre_corto`, `institucion.siglas`, `institucion.logo_key`, `correo.dominio`, `horario.apertura_min`, `horario.cierre_min`, `servicio.horas_requeridas`.

### `usuario`

| Campo | Tipo | Nota |
|---|---|---|
| `id` | uuid | |
| `rol` | enum | estudiante, docente, direccion, subdirector, coordinacion, encargado |
| `estudiante_id` | uuid | Obligatorio si el rol es estudiante |
| `nombre` | text | |
| `email` | text | Identificador de acceso del personal; obligatorio salvo estudiante y encargado |
| `telefono` | text | Encargados externos: teléfono + código |
| `mfa_secreto` | text | Semilla TOTP; obligatoria para dirección y coordinación |
| `activo` | boolean | |

### `credencial`

`usuario_id`, `tipo` (`pin`, `password`), `hash` (Argon2), `debe_cambiar`, `expira_en`, `intentos_fallidos`, `bloqueado_hasta`. Una por usuario y tipo. `expira_en` solo aplica a credenciales provisionales.

### `codigo_activacion`

`usuario_id`, `hash`, `expira_en`, `usado_en`, `creado_por`. Uno vigente por usuario; el estudiante lo canjea por su PIN.

### `seccion`

`anio_escolar`, `grado`, `letra`, `jornada` (`matutino`, `vespertino`, `completa`) y `nombre` (especialidad, opcional hasta 60 caracteres). Única por `(anio_escolar, grado, letra)`: la jornada es un atributo, no la identidad.

### `horario_seccion`

`seccion_id`, `dia_semana` (1 = lunes), `bloque` (1 = mañana, 2 = tarde), `entrada`, `salida`, `tolerancia_min`. Hasta dos bloques por día: una sección puede tener clases en los dos turnos.

`entrada` es el **inicio de clases**, no la apertura de la ventana: los 15 minutos de marcado se derivan (R06). Así la tolerancia de 10 minutos no se confunde con la ventana.

### `matricula`

Vínculo estudiante ↔ sección: `desde`, `hasta`, `estado` (`activa`, `cerrada`, `retirada`).

### `dispositivo`

`estudiante_id`, `huella`, `vinculado_en`, `revocado_en`, `revocado_por`.

### `lugar`

`nombre`, `tipo` (`campus`, `proyecto`), `geometria` (polígono o punto), `radio_m`.

### `marca`

Evento inmutable de entrada o salida.

| Campo | Nota |
|---|---|
| `tipo` | entrada / salida |
| `ocurrida_en` | Reloj del dispositivo |
| `recibida_en` | Reloj del servidor |
| `metodo` | geo, qr, docente, subdirector |
| `punto`, `precision_m` | Coordenadas y precisión declarada |
| `dispositivo_id`, `registrado_por` | Quién y con qué |
| `sospechosa` | Diferencia de reloj > 10 min |
| `anulada_en`, `anulada_por`, `motivo_anulacion` | Nunca se borra: se anula |

### `resumen_diario`

Derivado, recalculable. `estudiante_id`, `fecha`, `seccion_id`, `estado`, `automatico`, `resuelto_por`, `resuelto_en`.

### `permiso_salida`

`fecha`, `hora_desde`, `hora_hasta`, `motivo`, `autorizado_por`, `validado_por`, `estado`, `codigo`.

### `proyecto`

`nombre`, `encargado_id`, `lugar_id`, `cupo`, `horas_requeridas`, `desde`, `hasta`, `estado`.

### `horario_proyecto`

`proyecto_id`, `dia_semana`, `desde`, `hasta`. Varios bloques por día si hace falta.

### `participacion`

`proyecto_id`, `estudiante_id`, `desde`, `hasta`, `horas_requeridas` (hereda del proyecto si es nulo), `estado`.

### `sesion_servicio`

| Campo | Nota |
|---|---|
| `participacion_id` | |
| `inicio`, `fin`, `duracion_min` | Duración calculada, no confiada al cliente |
| `metodo` | geo_qr, geo, manual |
| `punto`, `precision_m`, `dispositivo_id` | Evidencia |
| `estado` | abierta, cerrada, auto_cerrada, confirmada, objetada, anulada, acreditada |
| `confirmado_por`, `confirmado_en` | Encargado |
| `motivo_objecion` | |

### `cierre`

`proyecto_id`, `desde`, `hasta`, `horas`, `estado`, `aprobado_por`, `aprobado_en`, `rectifica_a`.

### `ajuste_horas`

`participacion_id`, `tipo` (saldo_inicial, rectificacion, exoneracion), `horas` (puede ser negativo), `motivo`, `referencia`, `aprobado_por`.

### `plantilla_carnet`

`nombre`, `version`, `estado` (borrador, en_revision, publicada, retirada), `layout` (jsonb), `creada_por`, `publicada_por`.

El `layout` es una lista de elementos:

```json
[
  { "tipo": "foto",    "x": 18.0, "y": 30.0, "w": 20.0, "h": 26.0 },
  { "tipo": "qr",      "x": 5.0,  "y": 64.0, "w": 18.0, "h": 18.0, "obligatorio": true },
  { "tipo": "texto",   "campo": "nombre", "x": 2.0, "y": 58.0, "w": 50.0, "tam": 9 }
]
```

### `carnet`

`estudiante_id`, `codigo` (aleatorio, único), `plantilla_id`, `emitido_en`, `revocado_en`, `motivo_revocacion`.

### `auditoria`

`actor_id`, `accion`, `entidad`, `entidad_id`, `antes` (jsonb), `despues` (jsonb), `ip`, `creada_en`.

---

## Invariantes

1. Un estudiante tiene **una** matrícula activa a la vez.
2. Un estudiante tiene **un** dispositivo activo a la vez.
3. Un estudiante tiene **un** carnet vigente a la vez.
4. Existe **una** plantilla publicada a la vez.
5. Un resumen diario por `(estudiante, fecha)`.
6. Una sesión `abierta` por participación.
7. Un cierre `aprobado` no se modifica: se rectifica.
8. **Horas acreditadas = sesiones en `acreditada` + ajustes aprobados.** Nunca `fin − inicio` en vivo.
9. Una marca nunca se borra: se anula con autor y motivo.
10. Todo cambio de estado sensible deja fila en `auditoria`.
11. Un horario por sección y día; un bloque por proyecto, día y hora de inicio.
12. Un correo por estudiante, único y en minúsculas; se deriva del NIE y del dominio.
13. Un código de activación vigente por usuario y una credencial por tipo.

---

## Vista de acreditación

```sql
create view v_horas_acreditadas as
select
  pa.id                                   as participacion_id,
  pa.estudiante_id,
  pa.proyecto_id,
  coalesce(sum(s.duracion_min) filter (where s.estado = 'acreditada'), 0) / 60.0 as horas_sesiones,
  coalesce((select sum(a.horas) from ajuste_horas a where a.participacion_id = pa.id), 0) as horas_ajustes
from participacion pa
left join sesion_servicio s on s.participacion_id = pa.id
group by pa.id, pa.estudiante_id, pa.proyecto_id;
```

El total que ve el estudiante es `horas_sesiones + horas_ajustes`, siempre contra las horas requeridas de su participación.

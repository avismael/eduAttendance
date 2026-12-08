# Dominio

Glosario, actores, máquinas de estado y reglas de negocio. Las reglas están numeradas para que el código y las pruebas las citen sin ambigüedad.

---

## Glosario

| Término | Significado |
|---|---|
| **NIE** | Número de Identificación Estudiantil. Identifica a la persona, no a la matrícula |
| **Sección** | Grupo de estudiantes de un grado y turno en un año escolar (ej. `1° A`, matutino) |
| **Turno** | Matutino (06:45–12:00) o vespertino (12:45–16:15) |
| **Matrícula** | Vínculo entre un estudiante y una sección en un año escolar |
| **Horario de sección** | Entrada y salida por día de la semana. Manda sobre la ventana de marca |
| **Correo institucional** | `NIE@dominio`, generado por el sistema. No es el usuario de acceso |
| **Bloque de horario** | Franja de un proyecto donde se admite servicio social |
| **Lugar** | Terreno delimitado donde se puede marcar: el campus o un sitio de proyecto |
| **Marca** | Evento de entrada o salida, con hora, método, coordenadas y dispositivo |
| **Resumen diario** | Estado derivado de un estudiante en un día: presente, tarde, ausente o sin resolver |
| **Permiso de salida** | Autorización para retirarse antes del final de la jornada |
| **Proyecto** | Actividad de servicio social con encargado, lugar, horario y cupo |
| **Participación** | Vínculo entre un estudiante y un proyecto |
| **Sesión** | Bloque de servicio social con inicio y fin |
| **Cierre** | Corte de horas de un proyecto en un rango de fechas, aprobado por coordinación |
| **Ajuste** | Corrección de horas con motivo: saldo inicial, rectificación o exoneración |
| **Carnet** | Credencial del estudiante, con código propio e independiente del NIE |
| **Plantilla** | Diseño del carnet como dato (posiciones, tamaños y propiedades) |
| **Encargado** | Responsable de un proyecto de servicio social. Puede ser externo |
| **Profesor guía** | Docente responsable de una sección |
| **Prefecto** | Personal de portón: valida permisos y escanea carnets |

---

## Actores y capacidades

| Acción | Estudiante | Docente | Dirección | Prefecto | Coordinación | Encargado |
|---|:--:|:--:|:--:|:--:|:--:|:--:|
| Marcar entrada/salida | ✓ | | | | | |
| Registrar por otro estudiante | | ✓ | ✓ | ✓ | | |
| Resolver «sin registro» | | ✓ | ✓ | | | |
| Autorizar salida anticipada | | ✓ | ✓ | | | |
| Validar permiso en portón | | | | ✓ | | |
| Iniciar/cerrar sesión de servicio | ✓ | | | | | |
| Confirmar u objetar sesión | | | | | | ✓ |
| Aprobar cierre de horas | | | | | ✓ | |
| Editar plantilla del carnet | | | | | ✓ | |
| Publicar plantilla | | | ✓ | | | |
| Importar y corregir la matrícula | | | ✓ | | | |
| Crear secciones y horarios | | | ✓ | | ✓ | |
| Editar la identidad institucional | | | ✓ | | | |
| Cargar fotos | | | | | ✓ | |
| Corregir día cerrado | | | ✓ | | | |

---

## Máquinas de estado

### Marca

```
           ┌──────────────┐
  evento → │    válida    │ ──(anulada por docente/dirección)──→ anulada
           └──────────────┘
                  │
        (diferencia de reloj > 10 min)
                  ↓
             sospechosa ──(resuelta)──→ válida | anulada
```

### Resumen diario

```
sin_resolver ──(marca válida dentro de ventana)──→ presente
             ──(marca válida después del umbral)──→ tarde
             ──(docente confirma ausencia)────────→ ausente
             ──(medianoche sin resolver)──────────→ ausente (automático)
```

### Sesión de servicio social

```
abierta ──(fin marcado)──────────→ cerrada
        ──(horario + 15 min)─────→ auto_cerrada
        ──(anulada)──────────────→ anulada

cerrada | auto_cerrada ──(encargado confirma)──→ confirmada
                       ──(encargado objeta)────→ objetada

confirmada ──(cierre aprobado)──→ acreditada
```

### Cierre de horas

```
borrador ──(coordinación aprueba)──→ aprobado
aprobado ──(corrección)───────────→ rectificado (horas negativas)
```

### Carnet

```
vigente ──(pérdida, retiro o cambio de sección)──→ revocado
```

### Plantilla del carnet

```
borrador ──(coordinación envía)──→ en_revision ──(dirección publica)──→ publicada
                                              └──(dirección devuelve)──→ borrador
publicada ──(se reemplaza)──→ retirada
```

---

## Reglas de negocio

### Identidad y acceso

**R01.** El NIE identifica a la persona y es único e inmutable.

**R02.** Un estudiante tiene como máximo una matrícula activa a la vez. Al terminar el año se marca como cerrada, no se borra.

**R03.** Un estudiante tiene como máximo un dispositivo activo. El reset lo hacen docente o dirección y queda auditado.

**R04.** El personal entra con usuario y contraseña. El encargado externo entra con teléfono y OTP de un solo uso, con límite de intentos.

**R05.** Toda marca guarda dos tiempos: `ocurrida_en` (reloj del dispositivo) y `recibida_en` (reloj del servidor). Si difieren en más de 10 minutos, la marca queda como sospechosa y la resuelve un humano.

### Asistencia

**R06.** Cada sección tiene un horario por día y por bloque. La ventana de entrada abre 15 minutos antes de clases (configuración global); la tolerancia —10 minutos por defecto— marca el paso a `tarde`; la salida se puede marcar hasta 30 minutos después. La entrada de un bloque cierra cuando ese bloque termina.

**R07.** Estados del día: `presente`, `tarde`, `ausente`, `sin_resolver`. Nunca se marca ausente mientras el día esté abierto.

**R08.** Idempotencia: la primera entrada válida del día y la última salida válida del día. Las repeticiones se ignoran sin error.

**R09.** Una marca es válida si está dentro del polígono del lugar, con precisión declarada ≤ 50 m, desde un dispositivo vinculado, con matrícula activa en una sección con horario para ese día y dentro del día operativo.

**R10.** El estado se deriva de la hora: dentro de la ventana es `presente`; después del umbral de tardanza, `tarde`.

**R11.** La salida es declarativa. Si no se marca, no es falta: a la hora de cierre el estudiante aparece en «pendientes de salida» y luego se registra como `salida_no_registrada`.

**R12.** La salida anticipada requiere permiso autorizado por docente o dirección y validado por el subdirector. Sin permiso, se genera una alerta a dirección.

**R13.** Quien no trae teléfono se registra por otra vía: el docente en el aula o el subdirector escaneando el carnet. La marca guarda quién la registró.

**R14.** El docente resuelve los «sin registro» de su sección antes de las 07:15 (matutino) y 13:15 (vespertino).

**R15.** Cierre del día a las 12:30 y 16:45. A medianoche, lo no resuelto se fija como `ausente` automático. Dirección puede corregirlo hasta 5 días después.

**R16.** Toda corrección guarda autor, motivo y hora, y recalcula el resumen diario.

### Servicio social

**R17.** Una sesión solo suma horas cuando está dentro de un cierre aprobado.

**R18.** Duración mínima de 30 minutos y máxima de 6 horas por estudiante al día.

**R19.** Si no se marca el fin, la sesión se cierra automáticamente al terminar el bloque de horario del proyecto para ese día más 15 minutos, queda como `auto_cerrada` y requiere confirmación del encargado.

**R20.** Una sesión no se solapa con la jornada de la sección del estudiante para ese día ni con otra sesión abierta.

**R21.** El encargado confirma individualmente o en bloque y puede objetar con motivo.

**R22.** El cierre es por proyecto y rango de fechas. Coordinación lo aprueba; una vez aprobado es inmutable y se corrige con un cierre de rectificación de horas negativas.

**R23.** El saldo inicial se carga con referencia de acta y aprobación de coordinación.

### Carnet y plantilla

**R24.** El código del carnet es aleatorio, único y no se deriva del NIE.

**R25.** Un carnet revocado deja de verificar. Se emite uno nuevo con código nuevo.

**R26.** La página pública de verificación muestra nombre, sección y estado. Nunca foto, NIE completo, ubicación ni historial.

**R27.** La plantilla tiene campos obligatorios —foto, nombre, NIE, sección, QR y vigencia— que se mueven y redimensionan, pero no se eliminan ni se ocultan.

**R28.** El QR mide al menos 18 mm, respeta un margen de seguridad de 3 mm y mantiene contraste ≥ 4.5:1. Sin eso, no se publica.

**R29.** Solo dirección publica. El flujo es borrador → en revisión → publicada.

### Auditoría

**R30.** Toda acción sensible —marca manual, corrección, autorización, revocación, publicación— guarda actor, estado anterior, estado nuevo y hora.

### Configuración y puesta en marcha

**R31.** Una sección se identifica por grado y letra, y su jornada puede incluir los dos turnos. Al crearla se generan sus cinco días con los bloques de la jornada —mañana, tarde o ambas— y el administrador los ajusta día por día. Una sección no puede quedar sin ningún bloque.

**R32.** La importación es por fila: una fila inválida se rechaza con motivo y no aborta el archivo ni crea registro a medias. El resultado muestra fila, NIE y motivo.

**R33.** La foto se carga después de la importación. Un estudiante sin foto queda pendiente y su carnet no se puede emitir; su matrícula es válida igual.

**R34.** Un proyecto necesita al menos un bloque de horario para poder activarse.

**R35.** Una sesión de servicio solo es válida dentro de un bloque de horario del proyecto para ese día de la semana.

### Correo institucional

**R36.** Todo estudiante tiene un correo `NIE@dominio`, en minúsculas, generado por el sistema y único. No se captura a mano ni lo edita el estudiante.

**R37.** El dominio es una configuración global y debe existir antes de la primera importación. Cambiarlo reescribe todos los correos de una vez y exige confirmación de dirección con el año en curso.

**R38.** El correo del estudiante es un dato de perfil: no autentica ni recupera el acceso. El correo del personal es su identificador de acceso y debe existir.

### Acceso

**R39.** El acceso es por rol: estudiante con NIE y PIN; personal con su correo institucional y contraseña; encargado externo con teléfono y código.

**R40.** El PIN es de 6 dígitos y se guarda con Argon2. A los 5 intentos fallidos se bloquea 15 minutos; a los 10, hasta que un adulto lo libere.

**R41.** El primer ingreso del estudiante exige un código de activación de un solo uso y el PIN lo elige el propio estudiante.

**R42.** Un estudiante tiene una sesión activa en un solo dispositivo. Vincular otro lo autoriza docente o dirección y queda auditado.

**R43.** Dirección y coordinación usan segundo factor siempre; el resto del personal, solo desde un equipo nuevo.

**R44.** La recuperación del PIN no usa correo: docente o dirección emiten un PIN temporal de un solo uso, válido 24 horas y auditado.

**R45.** El encargado externo entra con su teléfono y un código de un solo uso. No tiene contraseña y su sesión dura el proyecto.

**R46.** El personal se da de alta con su correo institucional y una contraseña temporal que debe cambiar en el primer ingreso.

**R47.** El restablecimiento del personal lo hace dirección o coordinación con una clave provisional que se muestra una sola vez, caduca a las 72 horas y obliga al cambio. No se envía un enlace por correo.

### Datos y configuración

**R48.** Los datos operativos —marcas, coordenadas, sesiones y dispositivos— se conservan durante el año escolar en curso. El administrador puede purgarlos antes o extender el plazo; ambas decisiones quedan registradas.

**R49.** El registro académico —resumen diario, horas acreditadas, constancias y carnets emitidos— sigue al expediente del estudiante y no se purga con la operativa. Las fotos se eliminan al egreso o retiro.

**R50.** Las horas requeridas de servicio social son configurables: hay un valor por defecto en la configuración, que el proyecto puede sobrescribir y la participación puede ajustar por estudiante.

**R51.** El nombre completo, el nombre corto, las siglas y el logo son configuración global. Se editan en un solo lugar y de ahí los consumen la app, el carnet y los PDF.

**R52.** El logo se incrusta en los documentos: nunca se enlaza una URL externa. Mínimo 600 × 600 px; si no hay logo, el monograma se arma con las siglas.

**R53.** Una sección puede llevar un nombre o especialidad libre, de hasta 60 caracteres. Si está vacío, se muestra como grado y letra.

**R54.** La matrícula la mantiene dirección. El alta crea estudiante, cuenta, PIN y matrícula en una sola transacción: no puede quedar a medias.

**R55.** El PIN inicial lo define quien matricula o lo genera el sistema, y se muestra una sola vez. Queda marcado para cambio obligatorio en la activación.

**R56.** La foto del estudiante se guarda fuera de la imagen de la aplicación y se sirve solo con sesión iniciada. Nunca es pública.

**R57.** La carga por lote propone una asignación según el NIE del nombre del archivo, pero no la ejecuta: una persona revisa y confirma.

**R58.** La foto se reemplaza, no se versiona: un solo archivo por estudiante. La marca de actualización invalida la caché.

**R59.** El día tiene hasta cuatro marcas: entrada y salida de cada bloque. Retirarse al mediodía y volver exige marcar la salida y la entrada de la tarde.

**R60.** El código de activación es de un solo uso, dura 30 días y se guarda hasheado: no se puede volver a mostrar.

**R61.** La marca exige el QR vigente del lugar: sin él no se registra entrada ni salida, aunque la ventana esté abierta.

**R62.** El QR del carnet es de verificación, nunca de marcado: no registra asistencia. Un estudiante tiene un solo carnet vigente a la vez.

**R63.** El carnet se dibuja desde la plantilla publicada: una lista de elementos —datos, textos y formas— con posición, tamaño, giro y transparencia en milímetros sobre 54 × 85,6.

---

## Casos borde

| Caso | Comportamiento |
|---|---|
| Llega antes de que abra la ventana | La marca se rechaza con un mensaje claro; no se guarda |
| Llega a las 07:11 | Se acepta como `tarde`, sin intervención del docente |
| Marca dos veces | La segunda se ignora; no duplica ni falla |
| Se le descargó el teléfono | El docente o el subdirector registran; la marca guarda quién |
| No trae teléfono | El subdirector escanea el carnet impreso; el docente puede registrarlo en el aula |
| Se retira a las 10:00 sin permiso | Alerta a dirección con nombre, hora y sección |
| Sale y no marca | Aparece en «pendientes de salida»; no es falta |
| Marca desde la casa | Falla la geocerca y, si hay QR, el código del lugar |
| Presta el teléfono a un compañero | El dispositivo está vinculado a un NIE; el cambio de dispositivo lo autoriza un adulto |
| Se cambia de sección | Se revoca el carnet y se emite otro; la matrícula anterior se cierra con fecha |
| El encargado no confirma | La sesión no acredita; el panel de morosidad lo escala |
| El proyecto se cancela | Las sesiones confirmadas se acreditan en el cierre final; las abiertas se anulan |
| Se cambia el dominio | Los 248 correos se reescriben de una vez; nadie pierde el acceso |
| El estudiante olvidó su PIN | Docente o dirección emiten un PIN temporal de un solo uso |

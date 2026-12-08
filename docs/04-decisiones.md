# Decisiones

Registro de lo que se decidió y, sobre todo, de lo que se descartó. La alternativa descartada es la que evita volver a discutir lo mismo en tres meses.

| # | Decisión | Por qué | Alternativa descartada |
|---|---|---|---|
| D01 | La geocerca es el flujo principal; el QR del portón es refuerzo | 1,000 estudiantes en 15 minutos no pasan por un lector uno a uno | Torniquete o escaneo obligatorio en la entrada |
| D02 | Un solo centro, no multi-tenant | El piloto es un colegio; la multi-tenencia se paga en complejidad desde el día uno | SaaS multi-colegio desde el inicio |
| D03 | PWA en v1 | Sin tiendas, se actualiza sola, funciona en Android barato | App nativa iOS + Android |
| D04 | El respaldo del 10% sin teléfono es el aula, no un kiosco | 150 personas × 10 s en un kiosco = 25 min de fila, justo el dolor que se quiere quitar | Kiosco de autoservicio en el portón |
| D05 | La salida es declarativa; solo las salidas anticipadas exigen permiso | Pedir QR a 1,000 personas a las 12:00 sería un cuello de botella peor que la entrada | Escaneo obligatorio en cada salida |
| D06 | Tolerancia de 10 minutos y tardanza automática | Quita la discusión «llegué a tiempo» sin intervención humana | Tolerancia cero o decisión manual del docente |
| D07 | Dos firmas en servicio social, pero por **cierre** y no por sesión | Aprobar sesión por sesión son cientos de clics al mes | Validación automática o una sola firma |
| D08 | El cierre aprobado es inmutable y se rectifica | Es contabilidad: un total que cambia sin rastro no es defendible | Edición directa del cierre |
| D09 | El saldo inicial se reconoce con acta | El primer día del sistema todos parecerían empezar en cero | Arrancar en cero y perder el histórico |
| D10 | Una matrícula activa por estudiante | Simplifica sección, carnet y reportes | Permitir dos secciones o dos turnos |
| D11 | Un dispositivo por NIE | Sube el costo de marcar por un compañero sin bloquear a nadie | Sesión libre en cualquier teléfono |
| D12 | Carnet vertical, 54 × 85.6 mm | Cuelga del cuello y se lee a 60 cm; la foto y el código mandan | Carnet horizontal tamaño tarjeta de bolsillo |
| D13 | El QR del carnet es fijo; el rotativo es del lugar | Un código fijo se fotografía y se comparte: no puede marcar nada | QR rotativo en el carnet descargable |
| D14 | Código de carnet aleatorio, independiente del NIE | Si se filtra, no se filtra la identidad; se revoca sin tocar al estudiante | Usar el NIE como código |
| D15 | La página pública no muestra foto ni NIE completo | Es un menor y la página la abre cualquiera que escanee | Verificación con foto y datos completos |
| D16 | Una sola plantilla institucional, versionada | El centro no necesita un sistema de diseño; necesita su carnet | Varias plantillas por sección o turno |
| D17 | Solo dirección publica; el resto edita borrador | Evita que un cambio a medias llegue a la imprenta | Cualquier administrador publica |
| D18 | El editor bloquea lo que rompe el carnet | Campos obligatorios, QR ≥ 18 mm, margen 3 mm, contraste 4.5:1 | Editor libre sin validaciones |
| D19 | Un solo renderizador: HTML → PDF en servidor | Si el PDF se genera aparte, el lienzo y el impreso divergen | Renderizador de PDF propio en paralelo |
| D20 | PostgreSQL + PostGIS | Las geocercas son geometría, no coordenadas sueltas | MySQL con cálculos de distancia en la aplicación |
| D21 | El piloto es servicio social, no la asistencia masiva | Pocos usuarios, supervisado, mismo motor, riesgo operativo bajo | Piloto con las 1,000 marcas del portón |
| D22 | Sin biometría | Guardar una foto para reconocer a ojo no es lo mismo que reconocimiento facial | Reconocimiento facial en el portón |
| D23 | Sin avisos a familias en v1 | Es otro producto con costo por mensaje y datos de contacto | WhatsApp desde el primer día |
| D24 | Sin horario de materias en v1 | La validación contra el turno alcanza; el horario real es v2 | Modelar el horario completo desde el inicio |
| D25 | Reporte por día, no por horas | Es como se lleva hoy la asistencia en el centro | Asistencia por período de clase |
| D26 | El carnet se imprime igual aunque exista el digital | El 10% sin teléfono necesita un objeto físico que el subdirector pueda escanear | Solo carnet digital |
| D27 | El horario es de la sección (jornada por día), no de materias | Resuelve las ventanas reales sin modelar el horario académico completo | Horario de materias desde v1 (D24) |
| D28 | La importación rechaza la fila mala y sigue | Un archivo de 250 filas no se puede perder por dos errores | Abortar el archivo completo |
| D29 | La foto no bloquea la matrícula; bloquea el carnet | La foto se toma después, en otra jornada y por otra persona | Exigir foto al importar |
| D30 | El correo se deriva del NIE; no se captura | Un campo que se puede escribir a mano se escribe mal | Capturar el correo por estudiante |
| D31 | El correo del estudiante no autentica; el del personal sí | El estudiante no tiene buzón real; el docente lo usa a diario | Un solo método de acceso para todos |
| D32 | El correo es un dato de perfil, no un canal | Gestionar buzones es otro sistema y otro responsable | Aprovisionar cuentas de correo desde la plataforma |
| D33 | Estudiante con NIE + PIN; personal con correo institucional | Cada rol entra con lo que ya usa y recuerda | Correo para todos |
| D34 | El PIN lo elige el estudiante con un código de activación | Un PIN impuesto se olvida o se anota en la mochila | PIN inicial asignado por el colegio |
| D35 | Segundo factor solo para dirección y coordinación | Son quienes publican carnets y aprueban horas | 2FA para todo el personal |
| D36 | La recuperación la hace un adulto, no un enlace | Funciona el día que el buzón no existe, deja rastro y no depende de un proveedor de envío | Enlace de restablecimiento por correo |
| D37 | El encargado externo entra con teléfono y código | No tiene correo institucional ni quiere otra contraseña | Invitación con contraseña temporal |
| D38 | La matrícula la mantiene dirección y subdirección | Es quien responde por el registro académico ante el ministerio | Coordinación, que ya carga con proyectos y cierres |
| D39 | Retención: el año en curso o lo que decida el administrador | El dato operativo se puede purgar; el académico sigue al expediente | Purga automática a los 12 meses |
| D40 | Las horas requeridas son configurables | Cambian por promoción y por proyecto; fijarlas sería inventar | Horas fijas por año escolar |
| D41 | El formato de reporte lo define el sistema | No hay formato oficial; dos documentos firmables cubren el expediente | Esperar un formato del ministerio |
| D42 | El nombre y el logo son configuración, no código | Cambiar el nombre del centro no puede requerir un despliegue | Escribirlo en cada plantilla |
| D43 | Una sección puede tener clases en los dos turnos | Es como funciona el centro: la sección no es «matutina» o «vespertina», tiene bloques en ambas | Una sección por turno, con el mismo nombre duplicado |
| D44 | La sección lleva un nombre libre, no un catálogo de especialidades | Las especialidades cambian y el colegio las nombra a su manera | Tabla de especialidades administrada aparte |
| D45 | El PIN inicial se genera y se muestra una sola vez | El colegio lo entrega en persona; no queda guardado en claro en ningún lado | PIN fijo por defecto para todos |
| D46 | La foto se reduce en el navegador y se guarda en un volumen | Sin dependencias nativas de imagen y sobrevive a reconstruir la imagen Docker | Guardar el original y procesarlo en el servidor |
| D47 | El nombre del archivo propone y la revisión decide | Asignar en silencio por nombre deja fotos en expedientes ajenos; revisar cuesta un clic | Asignación automática por nombre |
| D48 | La foto se sobrescribe en vez de guardar versiones | Una foto vigente por estudiante; no se acumula espacio ni quedan archivos huérfanos | Nombres versionados y borrado del anterior |
| D49 | Se registra salida y entrada al mediodía | Es lo que hace el centro: el estudiante sale y vuelve, y eso se quiere saber | Un día = una entrada y una salida |
| D50 | El alta entrega un código de activación, no un PIN | El PIN lo elige el estudiante; un PIN impuesto se olvida o se comparte | PIN generado y obligar a cambiarlo |
| D51 | El QR del lugar se firma con HMAC por período, sin tabla de códigos | No hace falta rotar ni guardar nada: se recalcula y se valida al instante | Tabla de códigos rotativos con un proceso que los genere |
| D52 | El carnet se emite al abrirse y se revoca, no se borra | El código es opaco y la página pública puede decir «revocado» sin exponer datos | Regenerar códigos o borrar filas |
| D53 | La plantilla es una lista de elementos libres sobre la tarjeta | El colegio necesita fondo propio, textos y formas, no solo mover doce campos | Campos fijos con posiciones |
| D54 | Un estudiante pertenece a una sola sección | Es como funciona el centro: la sección es la unidad de horario y de reporte | Matrícula en varias secciones |
| D55 | El horario por materia queda para después | Hoy el horario es por sección y alcanza | Horario por materia desde el principio |
| D56 | Los datos del centro viven en Configuración, no en el código | El nombre, el código, el logo y la ventana cambian sin desplegar | Valores fijos en variables de entorno |
| D57 | Las fotos las toman dirección y coordinación; el hosting lo administra un docente encargado | Separa el uso de la aplicación de la administración del servidor | Dirección administrando el servidor |
| D58 | El marcado de asistencia valida la geocerca (GPS), no el QR | El estudiante marca desde su dashboard y la app verifica que esté dentro del perímetro | QR como puerta del marcado diario |

---

## Notas de las decisiones que más discusión costaron

**D04 y D21 comparten la misma lógica.** Se elige el camino que no reproduce el problema: un kiosco en el portón vuelve a concentrar a todos en un punto, y un piloto de asistencia masiva arriesga la operación completa antes de saber si el motor funciona.

**D13 y D14 son la misma idea desde dos ángulos.** El carnet identifica; el lugar marca. Si esa separación se rompe, el carnet se vuelve un pase y el sistema pierde la única prueba dura que tiene: un adulto viendo a una persona en un lugar a una hora.

**D19 no es una preferencia técnica.** Es la única forma de que «lo que ves es lo que se imprime» sea cierto. Todo lo demás termina en dos diseños que alguien tiene que mantener sincronizados a mano.

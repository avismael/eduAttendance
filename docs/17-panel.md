# Panel

El inicio del personal, en `/`. Saludo, fecha y centro arriba; debajo una sola
hoja con cuatro datos del día —estudiantes, secciones, marcas y quiénes quedaron
sin salida— y los accesos del rol. El pie dice si la base responde, el motor, las
migraciones y la versión.

El violeta se usa solo en el foco y el hover de los accesos: los datos van en
tinta y la serif.

La aplicación del personal usa un armazón de panel: barra lateral fija a la izquierda y contenido a todo el ancho.

El estudiantes no ve esto: al entrar cae directo en **Hoy**.

---

## El armazón

| Zona | Qué tiene |
|---|---|
| Barra lateral | Siglas, nombre de la institución y el menú |
| Menú | Solo los módulos que el rol puede usar |
| Pie | Persona con sesión, rol, sección y «Cerrar sesión» |
| Contenido | Ancho completo, sin columna angosta |
| Plegado | El botón « del borde pliega la barra a 72 px, solo iconos |

En pantallas de menos de 860 px la barra se vuelve una franja arriba y el menú se desplaza en horizontal.

El plegado se recuerda en el navegador: si dejás el menú en iconos, sigue así en la próxima visita.

---

## El menú por rol

| Módulo | Dirección | Coordinación | Docente / Subdirección |
|---|---|---|---|
| Panel | ✓ | ✓ | ✓ |
| Secciones | ✓ | ✓ | |
| Estudiantes | ✓ | | |
| QR del aula | ✓ | ✓ | ✓ |
| Plantilla | ✓ | | |

Un módulo que el rol no tiene no aparece en el menú, y si se escribe la URL a mano la página lo devuelve.

---

## Qué hay en cada página

- **Panel**: estado del sistema, accesos rápidos y estado de los módulos.
- **Secciones**: la lista y el editor de horarios, a todo el ancho.
- **Estudiantes**: búsqueda, alta, importación y la tabla con fotos.
- **QR del aula**: los lugares y la pantalla del código rotativo.
- **Plantilla**: el editor del carnet en tres columnas.

Las vistas fuera del panel —`/hoy`, `/carnet`, `/qr/[id]` y `/v/[código]`— conservan el encabezado simple, porque son de estudiante, de impresión o públicas.

---

## Por qué

El panel es una herramienta de escritorio: tablas largas, listas y el editor de carnets necesitan ancho. La barra lateral deja el menú siempre a mano sin gastar una franja superior en cada página.

# Matrícula

Listar, crear e importar estudiantes, y asignarlos a una sección. Es el paso que conecta a una persona con un grupo y le da acceso al sistema.

La mantiene **dirección** (D38); coordinación no entra a esta pantalla.

---

## Qué hace

- **Listado** con búsqueda por NIE, nombres o apellidos.
- **Alta individual**: NIE, nombres, apellidos y sección.
- **Importación CSV** con rechazo por fila y motivo.
- **Cuenta y código de activación** creados en la misma transacción que la matrícula.

Cada estudiante queda con su correo `NIE@dominio`, una cuenta de acceso, un **código de activación** de un solo uso y una matrícula activa en su sección. El PIN lo elige él al activar (R41).

---

## Cómo probarlo

1. Entrá como `ana.vega@clases.edu.sv` / `Directora2026`.
2. En el menú, **Estudiantes**.
3. **Nuevo estudiante**: NIE `20000010`, nombres, apellidos y sección.
4. Al matricular aparece el **código de activación**, una sola vez. Anotalo.
5. Cerrá sesión, abrí `/activar`, poné el NIE y el código, y elegí un PIN.
6. Entrás directo a **Hoy**, listo para marcar.
6. Volvé a dirección y probá **Importar CSV**.

---

## Formato del CSV

```csv
nie,nombres,apellidos,seccion
20000002,Diego,Alvarado,1A
20000003,Rosa,Mejía,1B
```

- **nie**: de 6 a 12 dígitos. Si ya existe, la fila se rechaza.
- **seccion**: `1A`, `1° A` o `1 A`. Tiene que existir.
- Las columnas de más se ignoran: el PIN ya no se carga por CSV, lo elige el estudiante.
- La cabecera se detecta sola: si la primera celda dice «nie», se salta.

La importación es **por fila**: una fila mala se rechaza con motivo y no frena al resto. Cada fila que entra lo hace completa —estudiante, cuenta, código y matrícula— o no entra.

---

## Reglas

| Regla | Qué dice |
|---|---|
| R32 | La importación rechaza la fila mala y sigue |
| R33 | La foto no bloquea la matrícula |
| R02 | Una matrícula activa por estudiante |
| R36 | El correo se deriva del NIE y el dominio |
| R41 | El PIN lo elige el estudiante al activar |

El código se guarda hasheado, con vencimiento a 30 días y un solo uso. Al activar, el código se marca como usado y se crea la credencial con el PIN elegido.

---

## Lo que todavía no hace

- **Fotos.** Es la siguiente pieza: captura por lotes y recorte 3:4.
- **Reemitir el código.** Si se vence o se pierde, hoy hay que correr el seed; falta la pantalla de dirección.
- **Cambiar de sección.** La matrícula se crea, no se edita todavía.
- **Retirar o egresar** a un estudiante.

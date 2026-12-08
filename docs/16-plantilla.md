# Editor de plantilla

El diseñador del carnet: fondo propio, datos del estudiante, textos y formas, todo sobre una tarjeta de 54 × 85,6 mm.

## Diseñar e imprimir por ambas caras

1. En el menú de Dirección, **Plantilla** abre el editor en una pestaña nueva.
2. Edita el **Frente** o elige **Reverso → Crear reverso**. Cada cara tiene sus propios elementos, fondo y colores. Los diseños anteriores siguen siendo de una cara hasta que se agregue un reverso.
3. En **Guías**, activa **Mostrar columnas** y configura cantidad, margen y separación en milímetros para la cara seleccionada. Las columnas ayudan a alinear al arrastrar cuando el imán está activado. No aparecen en vista previa ni en descargas.
4. Una vez guardada la plantilla, abre el carnet de un estudiante para descargarlo. El estudiante también puede ver ambas caras y girar su carnet desde su cuenta.

| Descarga | Uso |
|---|---|
| PDF | Una página por cara, primero el frente, a **54 × 85,6 mm**. El texto y el QR se conservan como vectores cuando Chromium los genera como tales. |
| PNG, 300 ppp | **638 × 1011 px** por cara, con densidad incluida en el archivo. |
| PNG, 600 ppp | **1276 × 2022 px** por cara. Selecciona 600 ppp solo si el equipo lo admite y los originales tienen suficiente resolución. |

En el controlador de la impresora PVC, selecciona el tamaño de la tarjeta, **escala 100 %** y **dúplex** si el equipo lo permite. Comprueba la orientación del reverso con una tarjeta de prueba. Si el controlador pide dos imágenes, usa el PNG de cada cara por separado.

Las descargas se generan con Chromium, incluido en las imágenes Docker. Fuera de Docker se puede indicar el ejecutable con `CHROMIUM_PATH`. Para que el QR impreso funcione fuera de la red local, establece `CARNET_PUBLIC_URL` con la URL pública de EduAttendancePlus antes de exportar.

---

## Qué se puede hacer

| Acción | Cómo |
|---|---|
| Fondo | Subir una imagen diseñada aparte o elegir un color |
| Datos | Los doce del carnet (foto, nombre, sección, NIE, QR…) |
| Textos libres | **Elementos → Texto**: haz clic para ubicar texto o arrastra para dibujar una caja de párrafo |
| Imágenes | **Agregar → Imagen**: foto o gráfico propio, con transparencia y giro |
| Formas | Relleno y borde independientes para rectángulos, círculos y óvalos; color y grosor para líneas |
| Mover | Arrastrar sobre la tarjeta |
| Seleccionar varios | **Mayús/Ctrl/⌘ + clic** para agregar o quitar elementos, o arrastrar un recuadro desde un espacio vacío. Arrastra la selección para moverla junta. |
| Redimensionar | Arrastrar las esquinas |
| Medidas exactas | Ancho y alto en la barra sobre el lienzo; X, Y y giro en el inspector |
| Transparencia | Control de 0 a 100 % |
| Tipografía | Tamaño, peso (normal a extra bold), alineación y color |
| Capas | Arrastrar para reordenar, o usar ↑ ↓ |
| Acciones de capa | Duplicar, eliminar, bloquear o reordenar desde el inspector |
| Guardado | Automático, tras una pausa breve; también con **Guardar plantilla** |
| Zoom | **Ajustar**, usar el control de 25 % a 400 % o presionar **Ctrl + rueda** sobre el lienzo |
| Desplazar el lienzo | Mantén **Espacio** y arrastra con el mouse |

Cada elemento es una caja con posición y tamaño en milímetros. Se puede girar con el campo «giro» y bajar la opacidad para que el fondo respire.

### Disposición

El editor abre en una pestaña independiente:

- **Izquierda**: paneles plegables de elementos, fondo, fuentes y guías.
- **Centro**: la tarjeta, grande, con su propio scroll.
- **Derecha**: capas, posición y propiedades del elemento elegido.

El botón **Guardar plantilla** está en el encabezado; el zoom, debajo del lienzo.

### Zoom

Por defecto está en **Ajustar**: el editor mide el área y elige el mayor tamaño en el que la tarjeta entra completa. Al ampliar manualmente, el lienzo permite desplazarse.

Con una imagen de fondo oscura, cambiá la **tinta** a un color claro para que los datos se lean.

---

## Tipos de elemento

- **Dato**: se completa solo con el estudiante (nombre, NIE, QR, foto…). No se escribe a mano.
- **Texto**: escribe directamente sobre el lienzo. Confirma un texto corto con **Enter** o un párrafo con **Ctrl/⌘ + Enter**. También puedes confirmar haciendo clic afuera o cancelar con **Esc**.
- **Editar texto existente**: haz doble clic sobre un texto libre en el lienzo. Haz clic afuera o pulsa **Ctrl/⌘ + Enter** para aplicar el cambio; **Esc** lo descarta. La edición conserva posición, dimensiones y estilo.
- **Forma**: rectángulo, círculo o línea, útil para bandas, marcos y separadores.
- **Imagen**: un gráfico o una foto; se sube desde el panel y se limita a 2048 px en su lado mayor. Si tiene transparencia se guarda en PNG.

Para transparentar un fondo uniforme, selecciona la imagen, elige el **Color a quitar**, ajusta la **Tolerancia** y pulsa **Quitar fondo**. Solo se elimina el color conectado al borde; **Deshacer** recupera la imagen anterior.

En el inspector, las capas que aparecen primero están encima. Reordénalas arrastrando o con los botones de subir y bajar. Para duplicar o eliminar, selecciona la capa y usa los iconos debajo de la lista.

---

## La imagen de fondo

- Se limita en el navegador a 2048 px en su lado mayor para permitir un fondo de alta resolución.
- Se guarda en el volumen de subidas y se sirve por `/api/plantilla/<archivo>` a usuarios con sesión.
- Tapa el color de fondo; los textos siguen usando la tinta y el sello.

---

## Cómo se guarda

**Se guarda solo**: tras una pausa breve, el diseño viaja a la base. El encabezado indica si hay cambios pendientes, si se está guardando o si ya se guardó. **Guardar plantilla** fuerza el guardado en el momento.

Antes de cerrar la pestaña, confirma que indique «Plantilla guardada».

`plantilla_carnet.layout` (jsonb) guarda una lista de elementos:

```json
{
  "fondo": "#faf7ef",
  "tinta": "#14181d",
  "sello": "#4B3AA0",
  "fondoImagen": "plantilla-….jpg",
  "elementos": [
    { "id": "nombre", "tipo": "variable", "campo": "nombre", "x": 27.5, "y": 14, "w": 22.5, "size": 2.9, "peso": 800 },
    { "id": "el-a1b2c3", "tipo": "texto", "texto": "Becado 2026", "x": 6, "y": 38, "w": 30, "size": 3.2, "opacidad": 0.65 },
    { "id": "el-d4e5f6", "tipo": "forma", "forma": "rectangulo", "x": 2, "y": 60, "w": 50, "h": 20, "relleno": "#4B3AA0", "opacidad": 0.18, "radio": 1 }
  ]
}
```

`normalizarLayout` completa lo que falte y convierte los diseños viejos (campos fijos) a elementos, así un carnet guardado antes sigue funcionando.

---

## Cómo probarlo

1. Entrá como `ana.vega@clases.edu.sv` / `Directora2026`.
2. En el menú, **Plantilla**.
3. **Agregar → Texto**, escribí «Becado 2026» y bajá la transparencia.
4. **Agregar → Rectángulo**, ponelo abajo y mandalo al fondo con «↓».
5. Arrastrá el nombre y cambiá el tamaño desde las esquinas.
6. **Guardar plantilla** y abrí el carnet de un estudiante.

> El seed restablece la plantilla a la base. Si diseñás algo que querés conservar, no corras el seed.

---

## Lo que todavía no hace

- **Borrador y publicación.** Guardar publica directo.

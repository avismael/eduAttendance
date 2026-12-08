# EduAttendancePlus · Iconos de aplicación

El paquete utiliza el diseño original de la opción 2 (EA+), sin el texto inferior para optimizar su legibilidad. El monograma se recortó del PNG original y se procesó para obtener transparencia. Son recursos rasterizados, no SVG vectorial.

## Web / PWA
Copia el contenido de `web/` en tu directorio público (por ejemplo `public/` en Vite/React). Integra las etiquetas de `head.html` en tu HTML. Si tu aplicación ya tiene manifest, conserva su configuración y copia solo los iconos y sus rutas. El ejemplo supone despliegue en la raíz `/`; adapta las rutas y `start_url` si usas una subruta. Incluye iconos normales y maskable de 192 y 512 px. La versión maskable reserva un margen que mantiene el símbolo en la zona central segura.

## Android
Copia las carpetas `android/res/mipmap-*` en `app/src/main/res/`. Configura `android:icon="@mipmap/ic_launcher"` y `android:roundIcon="@mipmap/ic_launcher_round"` en el manifest de la app. Si ya tienes un icono adaptativo XML en mipmap-anydpi-v26, debes actualizarlo o retirarlo para que no prevalezca sobre los PNG. Los iconos de launcher incluidos son tradicionales, no capas adaptativas. `play-store-512.png` sirve como arte de la ficha de Google Play.

## iOS
En un proyecto moderno de Xcode, incorpora `ios/AppIcon.appiconset` al catálogo Assets.xcassets (sustituye el existente si corresponde). Icono universal de 1024 px, RGB sin transparencia. Para versiones antiguas de Xcode pueden ser necesarios tamaños adicionales.

## Otros usos
`png/`: iconos transparentes cuadrados de 16 a 1024 px. `monograma-transparente.png`: símbolo recortado a su tamaño nativo. `app-icon-1024.png`: icono principal con fondo blanco. `logo-original.png`: propuesta original completa.

La paleta azul, turquesa y naranja procede de la propuesta seleccionada. Los formatos pequeños se generan a partir de la misma imagen, de modo que los detalles más finos pueden perder legibilidad a 16 px. No se ha probado el paquete en un proyecto real.

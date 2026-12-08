# Reportes

No hay formato oficial, así que el formato es este. Dos documentos cubren el expediente: el registro mensual de asistencia y la constancia de horas de servicio social.

Ambos se generan en el servidor desde los datos, nunca a mano, y salen en A4 vertical listos para firmar.

---

## Registro mensual de asistencia

**Qué es:** una página por sección y por mes. Es el documento que se firma, se archiva y se muestra si alguien pregunta.

**Columnas**

| Columna | Origen |
|---|---|
| NIE | `estudiante.nie` |
| Estudiante | `apellidos, nombres` |
| Días hábiles | Días del mes con horario de sección |
| Presente | `resumen_diario.estado = 'presente'` |
| Tarde | `resumen_diario.estado = 'tarde'` |
| Ausente | `resumen_diario.estado = 'ausente'` |
| Justificado | Ausencias con justificación aprobada |
| % | `(presente + tarde) ÷ días hábiles` |

**Cálculo.** El porcentaje mide asistencia efectiva: tarde cuenta como asistencia, justificado no. Es la definición que el centro debe sostener frente a una familia, así que va escrita al pie del documento con la leyenda.

**Encabezado.** Días hábiles, cantidad de estudiantes, asistencia de la sección y días sin resolver. Ese último número en cero es la señal de que el mes está listo para cerrar.

**Sin fila de totales.** Sumar los días de todos los estudiantes da 24 × 28 = 672 «días», un número que no se lee ni se usa. El agregado que importa —el porcentaje de la sección— ya está en el encabezado. Los totales viven donde significan algo: en el reporte individual.

**Cierre.** Al cerrarse el mes, el documento queda marcado con el sello *Cerrado*. Corregir después exige reabrir con autor y motivo (R15, R16); el reporte se reemite con fecha nueva.

**Firmas.** Profesor guía y dirección.

---

## Asistencia individual del estudiante

**Qué es:** el mismo dato, contado por estudiante y por mes. Es el documento que se le muestra a una familia.

**Columnas**

| Columna | Origen |
|---|---|
| Mes | Del calendario escolar |
| Días | Días hábiles del mes |
| Presente, Tarde, Ausente, Justificado | `resumen_diario` agregado por mes |
| % | `(presente + tarde) ÷ días hábiles del mes` |

**Totales del año.** Acá sí suman: 200 días hábiles, 190 presentes, 4 tardes, 3 ausencias. El porcentaje anual se calcula sobre el total, no promediando porcentajes mensuales.

**Distribución.** Una barra proporcional del año completo: cuánto fue presente, tarde, ausente y justificado. Sirve para ver de un vistazo si el problema es puntual o sostenido.

**Observaciones.** Un espacio en blanco para que el profesor guía anote lo que el número no dice.

**Firmas.** Profesor guía y dirección.

---

## Constancia de horas de servicio social

**Qué es:** el documento que el estudiante necesita para graduarse.

**Contenido**

- Nombre, NIE, sección y turno.
- Detalle por proyecto: nombre y periodo.
- Total acreditado.
- Horas requeridas y saldo inicial reconocido.
- Código y QR de verificación.

**Regla dura.** Solo entran las **horas acreditadas**: sesiones dentro de un cierre aprobado más ajustes aprobados (R17, R22). Una sesión confirmada pero sin cierre no aparece.

**Verificación.** El QR lleva a una página pública que confirma que la constancia es válida, sin exponer datos del menor más allá de lo acordado (R26).

**Firmas.** Coordinación del programa y dirección.

---

## Reglas comunes

1. **Un solo renderizador.** El mismo HTML que se ve en pantalla produce el PDF; no hay dos diseños que mantener.
2. **Emitido, no editado.** Cada documento lleva fecha y hora de emisión. Si hay que corregirlo, se reemite con código nuevo.
3. **El sello no es decorativo.** *Cerrado* y *Cumplido* indican que el documento no admite cambios sin dejar rastro.
4. **Formato numérico.** Un decimal, coma decimal (`92,6 %`, `48,0 h`).
5. **Nada de datos que no estén en el modelo.** Si un campo no existe en la base, no se inventa en el reporte.

---

## Exportación

| Formato | Para qué |
|---|---|
| **PDF** | Imprimir, firmar y archivar |
| **CSV** | Trabajar los datos en otra herramienta |

El CSV mantiene los mismos nombres de columna que el PDF, para que no haya que traducir nada al pasarlo a otra planilla. Si algún día aparece un formato oficial, se agrega como una plantilla de exportación más: los datos no cambian.

---

## Lo que no se hace

- Reportes editables en pantalla.
- Totales calculados en el cliente.
- Un PDF distinto al que se ve.
- Campos vacíos con guiones: si no hay dato, la fila no existe.

---

## Implementación

| Documento | Dónde |
|---|---|
| Registro mensual | `/reportes`, con sección y mes |
| Asistencia individual | `/reportes/estudiante/<id>`, o «Reporte de asistencia» en la ficha |

**De dónde salen los números.** El estado de cada día se calcula desde `marca`: sin ninguna entrada es *ausente*; con entrada después de la entrada del bloque más la tolerancia es *tarde*; el resto, *presente*. Los días hábiles son los que tienen horario de sección y ya pasaron.

**Lo que falta para cerrar el círculo:** `resumen_diario` todavía no se llena —eso llega con el proceso de cierre del día— y *justificado* está en cero porque no existe el flujo de justificaciones. El documento ya reserva la columna.

**Impresión.** A4 vertical. El botón «Imprimir» está fuera del documento, y la barra lateral no se imprime.

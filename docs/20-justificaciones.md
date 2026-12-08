# Justificaciones de ausencia

Un rango de días justificados para un estudiante. El día deja de contar como ausencia y pasa a la columna de justificados.

---

## Qué hace

| Pieza | Dónde |
|---|---|
| Registrar | Reporte individual del estudiante → Justificaciones |
| Anular | La misma lista, botón «Anular» |
| Reporte | Las columnas y el porcentaje de los dos reportes |

---

## Cómo se calcula

1. El día se clasifica como antes: con entrada es presente o tarde, sin entrada es ausente.
2. Si es **ausente** y cae dentro de una justificación activa, pasa a **justificado**.
3. El porcentaje se calcula sobre los días **no justificados**: `(presente + tarde) / (días − justificados)`.

Un día con entrada no se toca: si el estudiante vino, la justificación no cambia nada.

---

## Reglas

| Regla | Qué dice |
|---|---|
| Rango | `hasta` no puede ir antes de `desde` |
| Motivo | Obligatorio, mínimo tres caracteres |
| Tipos | Enfermedad, permiso, institucional, otro |
| Anular | No borra: marca `anulada_en` y deja de contar |
| Solapamientos | Se permiten; el día cuenta una sola vez |

---

## Cómo probarlo

1. Entrá como `ana.vega@clases.edu.sv`.
2. **Reportes → estudiante Karla Méndez**.
3. Justificá el 9 de noviembre con motivo «Cita médica».
4. El total pasa de «6 días, 1 ausente, 83 %» a «6 días, 1 justificado, 100 %».
5. En el reporte de la sección, la fila de Karla muestra el justificado.

---

## Lo que todavía no hace

- **Adjuntar el documento** (constancia médica, permiso firmado). El motivo es texto.
- **Aprobación**: se registra directo, sin flujo de revisión.
- **Notificar** a nadie: ni al estudiante ni a dirección.
- **Justificar desde la ficha** del estudiante: hoy solo desde su reporte.

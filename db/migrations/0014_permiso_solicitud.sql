-- El permiso nace como solicitud del estudiante y queda pendiente hasta que
-- alguien con permiso lo apruebe o lo rechace. Por eso el autorizador deja de
-- ser obligatorio al crear la fila.
alter type estado_permiso add value if not exists 'solicitado';
alter type estado_permiso add value if not exists 'rechazado';

alter table permiso_salida alter column autorizado_por drop not null;
alter table permiso_salida alter column autorizado_en drop not null;
alter table permiso_salida alter column autorizado_en drop default;

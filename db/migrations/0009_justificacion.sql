-- =============================================================
--  Migración 0009 · justificaciones de ausencia
--
--  Un rango de días justificados para un estudiante. El reporte
--  deja de contarlos como ausencia y los separa en su columna.
-- =============================================================

create type tipo_justificacion as enum (
  'enfermedad',
  'permiso',
  'institucional',
  'otro'
);

create table justificacion (
  id              uuid primary key default gen_random_uuid(),
  estudiante_id   uuid not null references estudiante(id) on delete cascade,
  desde           date not null,
  hasta           date not null,
  tipo            tipo_justificacion not null default 'otro',
  motivo          text not null,
  registrada_por  uuid references usuario(id),
  registrada_en   timestamptz not null default now(),
  anulada_en      timestamptz,
  anulada_por     uuid references usuario(id),
  check (hasta >= desde)
);

create index ix_justificacion_estudiante
  on justificacion (estudiante_id, desde, hasta)
  where anulada_en is null;

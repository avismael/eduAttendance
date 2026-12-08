-- =============================================================
--  Migración 0008 · constancia de horas de servicio social
--
--  Documento que el estudiante necesita para graduarse. Tiene un
--  código opaco para verificar en público, como el carnet.
-- =============================================================

create table constancia (
  id              uuid primary key default gen_random_uuid(),
  estudiante_id   uuid not null references estudiante(id) on delete cascade,
  codigo          text not null unique check (length(codigo) between 8 and 16),
  horas           numeric(7, 2) not null default 0,
  requeridas      numeric(7, 2),
  emitida_por     uuid references usuario(id),
  emitida_en      timestamptz not null default now(),
  anulada_en      timestamptz,
  anulada_por     uuid references usuario(id),
  motivo_anulacion text
);

create unique index ux_constancia_vigente
  on constancia (estudiante_id)
  where anulada_en is null;

-- =============================================================
--  Migración 0004 · nombre o especialidad de la sección
--
--  "1° A" no alcanza cuando el centro tiene especialidades.
--  El nombre es libre y opcional; si está vacío se muestra
--  grado y letra.
-- =============================================================

alter table seccion
  add column nombre text
  check (nombre is null or length(btrim(nombre)) between 1 and 60);

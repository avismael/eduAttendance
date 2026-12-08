-- =============================================================
--  Migración 0010 · adjunto en la justificación
--
--  La constancia médica o el permiso firmado, guardado como archivo.
--  Imagen o PDF; el nombre lo genera el sistema.
-- =============================================================

alter table justificacion
  add column adjunto text,
  add column adjunto_tipo text;

alter table justificacion
  add check (
    adjunto is null
    or adjunto ~ '^adjunto-[0-9a-f-]{36}\.(jpg|png|webp|pdf)$'
  );

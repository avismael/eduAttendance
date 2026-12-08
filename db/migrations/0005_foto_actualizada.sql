-- =============================================================
--  Migración 0005 · cuándo se actualizó la foto
--
--  La foto se guarda siempre como <uuid>.jpg y se sobrescribe:
--  nunca hay dos archivos por estudiante. Esta marca sirve para
--  pedir la imagen nueva sin que la caché muestre la anterior.
-- =============================================================

alter table estudiante add column foto_actualizada_en timestamptz;

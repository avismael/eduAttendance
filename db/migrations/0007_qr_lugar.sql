-- =============================================================
--  Migración 0007 · código rotativo del lugar
--
--  Cada lugar tiene un secreto con el que se firma el código que
--  se muestra en el QR. El código cambia cada 30 segundos y no se
--  guarda: se recalcula a partir del secreto y del período.
-- =============================================================

alter table lugar add column secreto_qr text;

update lugar set secreto_qr = encode(gen_random_bytes(32), 'hex');

alter table lugar alter column secreto_qr set not null;

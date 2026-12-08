-- Datos del responsable que firma el permiso impreso. El estudiante los escribe
-- al generar el PDF y quedan en el registro, así el QR del portón puede
-- mostrarlos para contrastar con lo escrito a mano.
alter table permiso_salida
  add column responsable_nombre text,
  add column responsable_dui text;

-- =============================================================
--  Migración 0006 · marcas por bloque
--
--  Con dos turnos, el día tiene cuatro marcas: entrada y salida
--  de la mañana, entrada y salida de la tarde. La fecha se guarda
--  explícita (calculada en la zona del centro) para poder indexar
--  y consultar por día sin conversiones.
-- =============================================================

alter table marca add column fecha date;

update marca
   set fecha = (ocurrida_en at time zone 'America/El_Salvador')::date
 where fecha is null;

alter table marca alter column fecha set not null;

alter table marca
  add column bloque smallint not null default 1 check (bloque between 1 and 2);

-- una sola marca vigente por estudiante, día, bloque y tipo
create unique index ux_marca_dia_bloque
  on marca (estudiante_id, fecha, bloque, tipo)
  where anulada_en is null;

create index ix_marca_fecha on marca (fecha) where anulada_en is null;

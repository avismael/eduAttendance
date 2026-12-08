-- =============================================================
--  Migración 0003 · una sección puede tener los dos turnos
--
--  Antes: una sección era "matutina" o "vespertina" y tenía un
--  solo bloque por día.
--  Ahora: la sección se identifica por grado y letra; su jornada
--  puede incluir mañana y tarde, y cada día admite un bloque de
--  cada turno.
-- =============================================================

alter type turno rename to jornada;
alter type jornada add value 'completa';

alter table seccion rename column turno to jornada;

-- la jornada es un atributo, no la identidad de la sección
alter table seccion drop constraint seccion_anio_escolar_grado_letra_turno_key;
alter table seccion
  add constraint seccion_anio_grado_letra_key unique (anio_escolar, grado, letra);

-- bloques por día: 1 = mañana, 2 = tarde
alter table horario_seccion drop constraint horario_seccion_seccion_id_dia_semana_key;
alter table horario_seccion
  add column bloque smallint not null default 1 check (bloque between 1 and 2);
alter table horario_seccion
  add constraint horario_seccion_seccion_dia_bloque_key unique (seccion_id, dia_semana, bloque);

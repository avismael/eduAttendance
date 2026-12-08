-- Cada sección tiene un docente orientador registrado, elegido al crearla (S1).
-- La clave foránea garantiza que el usuario exista; que sea docente lo valida
-- la acción de alta, porque una FK no puede mirar otra columna.
alter table seccion
  add column docente_id uuid references usuario(id);

create index ix_seccion_docente on seccion (docente_id);

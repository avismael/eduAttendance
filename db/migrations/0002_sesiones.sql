-- =============================================================
--  Migración 0002 · sesiones
--
--  El token viaja en una cookie httpOnly; en la base solo se
--  guarda su hash. Cada sesión pertenece a un usuario y tiene
--  fecha de expiración propia (30 días estudiantes, 8 horas
--  personal).
-- =============================================================

create table sesion (
  id           uuid primary key default gen_random_uuid(),
  usuario_id   uuid not null references usuario(id) on delete cascade,
  token_hash   text not null,
  creada_en    timestamptz not null default now(),
  expira_en    timestamptz not null,
  revocada_en  timestamptz,
  ip           inet,
  agente       text
);

create unique index ux_sesion_token on sesion (token_hash);
create index ix_sesion_usuario on sesion (usuario_id) where revocada_en is null;

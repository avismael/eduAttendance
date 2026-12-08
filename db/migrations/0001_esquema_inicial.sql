-- =============================================================
--  Asistencia · migración 0001
--  Esquema inicial: identidad, asistencia, servicio social,
--  carnets, auditoría y configuración.
--  PostgreSQL 15+ con PostGIS
--
--  Reglas que el esquema NO puede imponer y viven en la aplicación:
--   · Reglas R06–R16 y R31–R50 (ventanas, horarios, importación, correo, acceso, datos)
--   · R18–R22 (duración de sesiones y cierres)
--   · R27–R29 (validación de la plantilla del carnet)
--
--  Reglas que sí se imponen aquí: unicidad, integridad referencial
--  e invariantes de "uno solo activo".
-- =============================================================

create extension if not exists postgis;
create extension if not exists pgcrypto;

-- ---------- tipos ----------

create type rol as enum (
  'estudiante', 'docente', 'direccion', 'prefecto', 'coordinacion', 'encargado'
);

create type turno as enum ('matutino', 'vespertino');

create type estado_matricula as enum ('activa', 'cerrada', 'retirada');

create type tipo_lugar as enum ('campus', 'proyecto');

create type tipo_marca as enum ('entrada', 'salida');
create type metodo_marca as enum ('geo', 'qr', 'docente', 'prefecto');

create type estado_resumen as enum ('presente', 'tarde', 'ausente', 'sin_resolver');

create type estado_sesion as enum (
  'abierta', 'cerrada', 'auto_cerrada', 'confirmada', 'objetada', 'anulada', 'acreditada'
);
create type metodo_sesion as enum ('geo_qr', 'geo', 'manual');

create type estado_cierre as enum ('borrador', 'aprobado', 'rectificado');
create type tipo_ajuste as enum ('saldo_inicial', 'rectificacion', 'exoneracion');

create type estado_proyecto as enum ('activo', 'cerrado', 'cancelado');
create type estado_participacion as enum ('activa', 'completada', 'retirada');

create type estado_permiso as enum ('autorizado', 'validado', 'vencido', 'anulado');

create type estado_plantilla as enum ('borrador', 'en_revision', 'publicada', 'retirada');

create type tipo_credencial as enum ('pin', 'password');

-- ---------- identidad ----------

create table estudiante (
  id                uuid primary key default gen_random_uuid(),
  -- 8 dígitos en El Salvador; se deja holgado para no bloquear formatos históricos
  nie               text not null unique check (nie ~ '^[0-9]{6,12}$'),
  -- NIE@dominio, generado por el sistema (R36). No se captura a mano.
  email             text not null check (email = lower(email)),
  nombres           text not null,
  apellidos         text not null,
  fecha_nacimiento  date,
  foto_key          text,
  activo            boolean not null default true,
  creado_en         timestamptz not null default now()
);

create unique index ux_estudiante_email on estudiante (lower(email));

create table usuario (
  id             uuid primary key default gen_random_uuid(),
  rol            rol not null,
  estudiante_id  uuid unique references estudiante(id) on delete cascade,
  nombre         text not null,
  email          text,
  telefono       text,
  mfa_secreto    text,   -- semilla TOTP; obligatoria para dirección y coordinación
  activo         boolean not null default true,
  creado_en      timestamptz not null default now(),
  constraint usuario_estudiante check (
    (rol = 'estudiante' and estudiante_id is not null) or
    (rol <> 'estudiante' and estudiante_id is null)
  ),
  -- el correo identifica al personal; el estudiante entra con NIE y el encargado con teléfono
  constraint usuario_correo check (
    case
      when rol = 'estudiante' then email is null
      when rol = 'encargado' then true
      else email is not null
    end
  )
);

create unique index ux_usuario_email on usuario (lower(email)) where email is not null;
create unique index ux_usuario_telefono on usuario (telefono) where telefono is not null;

-- credenciales: PIN para estudiantes, contraseña para el personal (R39, R40)
create table credencial (
  id                uuid primary key default gen_random_uuid(),
  usuario_id        uuid not null references usuario(id) on delete cascade,
  tipo              tipo_credencial not null,
  hash              text not null,
  debe_cambiar      boolean not null default false,
  expira_en         timestamptz,   -- solo en credenciales provisionales (R47)
  intentos_fallidos smallint not null default 0 check (intentos_fallidos >= 0),
  bloqueado_hasta   timestamptz,
  actualizada_en    timestamptz not null default now(),
  unique (usuario_id, tipo)
);

-- código de activación de un solo uso que el profesor guía entrega (R41)
create table codigo_activacion (
  id          uuid primary key default gen_random_uuid(),
  usuario_id  uuid not null references usuario(id) on delete cascade,
  hash        text not null,
  expira_en   timestamptz not null,
  usado_en    timestamptz,
  creado_por  uuid references usuario(id),
  creado_en   timestamptz not null default now()
);

create unique index ux_activacion_vigente on codigo_activacion (usuario_id) where usado_en is null;

-- configuración global del centro (dominio de correo, ventanas de marcado)
create table configuracion (
  clave          text primary key check (length(clave) > 0),
  valor          jsonb not null,
  actualizado_por uuid references usuario(id),
  actualizado_en timestamptz not null default now()
);

-- Valores esperados (el escalar va entre comillas por ser jsonb):
--   institucion.nombre           '"C.E. República de Chile"'
--   institucion.nombre_corto     '"República de Chile"'
--   institucion.siglas           '"RC"'
--   institucion.logo_key         null o la clave del objeto en almacenamiento
--   correo.dominio              '"clases.edu.sv"'
--   horario.apertura_min         15
--   horario.cierre_min           30
--   servicio.horas_requeridas    100
--   datos.retencion              '"anio_escolar"'  o '"manual"'

create table seccion (
  id            uuid primary key default gen_random_uuid(),
  anio_escolar  smallint not null,
  grado         smallint not null check (grado between 1 and 12),
  letra         char(1) not null,
  turno         turno not null,
  activa        boolean not null default true,
  unique (anio_escolar, grado, letra, turno)
);

-- el horario de la sección manda sobre las ventanas de marca (R06, R31)
create table horario_seccion (
  id             uuid primary key default gen_random_uuid(),
  seccion_id     uuid not null references seccion(id) on delete cascade,
  dia_semana     smallint not null check (dia_semana between 1 and 7), -- ISO: 1 = lunes
  entrada        time not null,   -- inicio de clases; la marca abre apertura_min antes
  salida         time not null,
  tolerancia_min smallint not null default 10 check (tolerancia_min between 0 and 60),
  unique (seccion_id, dia_semana),
  check (salida > entrada)
);

create table matricula (
  id             uuid primary key default gen_random_uuid(),
  estudiante_id  uuid not null references estudiante(id) on delete cascade,
  seccion_id     uuid not null references seccion(id),
  desde          date not null default current_date,
  hasta          date,
  estado         estado_matricula not null default 'activa',
  check (hasta is null or hasta >= desde)
);

-- un estudiante solo puede estar en una sección a la vez
create unique index ux_matricula_activa on matricula (estudiante_id) where estado = 'activa';

create table dispositivo (
  id            uuid primary key default gen_random_uuid(),
  estudiante_id uuid not null references estudiante(id) on delete cascade,
  huella        text not null,
  vinculado_en  timestamptz not null default now(),
  revocado_en   timestamptz,
  revocado_por  uuid references usuario(id)
);

create unique index ux_dispositivo_activo on dispositivo (estudiante_id) where revocado_en is null;
create unique index ux_dispositivo_huella on dispositivo (huella) where revocado_en is null;

-- ---------- lugares y marcas ----------

create table lugar (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null,
  tipo       tipo_lugar not null,
  geometria  geometry(Geometry, 4326) not null,
  radio_m    integer,
  activo     boolean not null default true
);

create index ix_lugar_geo on lugar using gist (geometria);

create table marca (
  id                uuid primary key default gen_random_uuid(),
  estudiante_id     uuid not null references estudiante(id) on delete cascade,
  tipo              tipo_marca not null,
  ocurrida_en       timestamptz not null,
  recibida_en       timestamptz not null default now(),
  metodo            metodo_marca not null,
  lugar_id          uuid references lugar(id),
  punto             geometry(Point, 4326),
  precision_m       real check (precision_m is null or precision_m >= 0),
  dispositivo_id    uuid references dispositivo(id),
  registrado_por    uuid references usuario(id),
  sospechosa        boolean not null default false,
  anulada_en        timestamptz,
  anulada_por       uuid references usuario(id),
  motivo_anulacion  text,
  creada_en         timestamptz not null default now(),
  constraint marca_geo_con_punto check (metodo <> 'geo' or punto is not null),
  constraint marca_anulada_con_motivo check (
    anulada_en is null or (anulada_por is not null and motivo_anulacion is not null)
  )
);

create index ix_marca_estudiante on marca (estudiante_id, ocurrida_en desc);
create index ix_marca_dia on marca (ocurrida_en) where anulada_en is null;

create table resumen_diario (
  id            uuid primary key default gen_random_uuid(),
  estudiante_id uuid not null references estudiante(id) on delete cascade,
  fecha         date not null,
  seccion_id    uuid references seccion(id),
  estado        estado_resumen not null default 'sin_resolver',
  automatico    boolean not null default false,
  resuelto_por  uuid references usuario(id),
  resuelto_en   timestamptz,
  actualizado_en timestamptz not null default now(),
  unique (estudiante_id, fecha)
);

create table permiso_salida (
  id             uuid primary key default gen_random_uuid(),
  estudiante_id  uuid not null references estudiante(id) on delete cascade,
  fecha          date not null,
  hora_desde     time not null,
  hora_hasta     time,
  motivo         text not null,
  codigo         text not null unique,
  autorizado_por uuid not null references usuario(id),
  autorizado_en  timestamptz not null default now(),
  validado_por   uuid references usuario(id),
  validado_en    timestamptz,
  estado         estado_permiso not null default 'autorizado',
  check (hora_hasta is null or hora_hasta > hora_desde)
);

-- ---------- servicio social ----------

create table proyecto (
  id               uuid primary key default gen_random_uuid(),
  nombre           text not null,
  descripcion      text,
  encargado_id     uuid not null references usuario(id),
  lugar_id         uuid not null references lugar(id),
  cupo             smallint,
  horas_requeridas numeric(6,2),
  desde            date not null,
  hasta            date not null,
  estado           estado_proyecto not null default 'activo',
  check (hasta >= desde)
);

-- franjas en las que el proyecto admite servicio social (R34, R35)
create table horario_proyecto (
  id          uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyecto(id) on delete cascade,
  dia_semana  smallint not null check (dia_semana between 1 and 7),
  desde       time not null,
  hasta       time not null,
  unique (proyecto_id, dia_semana, desde),
  check (hasta > desde)
);

create table participacion (
  id               uuid primary key default gen_random_uuid(),
  proyecto_id      uuid not null references proyecto(id) on delete cascade,
  estudiante_id    uuid not null references estudiante(id) on delete cascade,
  desde            date not null default current_date,
  hasta            date,
  horas_requeridas numeric(6,2),
  estado           estado_participacion not null default 'activa',
  unique (proyecto_id, estudiante_id),
  check (hasta is null or hasta >= desde)
);

create table sesion_servicio (
  id              uuid primary key default gen_random_uuid(),
  participacion_id uuid not null references participacion(id) on delete cascade,
  inicio          timestamptz not null,
  fin             timestamptz,
  duracion_min    integer check (duracion_min is null or duracion_min between 0 and 360),
  metodo          metodo_sesion not null default 'geo_qr',
  punto           geometry(Point, 4326),
  precision_m     real,
  dispositivo_id  uuid references dispositivo(id),
  estado          estado_sesion not null default 'abierta',
  confirmado_por  uuid references usuario(id),
  confirmado_en   timestamptz,
  motivo_objecion text,
  creada_en       timestamptz not null default now(),
  check (fin is null or fin > inicio),
  check (estado <> 'objetada' or motivo_objecion is not null)
);

-- una sola sesión abierta por participación
create unique index ux_sesion_abierta on sesion_servicio (participacion_id) where estado = 'abierta';
create index ix_sesion_participacion on sesion_servicio (participacion_id, inicio desc);

create table cierre (
  id            uuid primary key default gen_random_uuid(),
  proyecto_id   uuid not null references proyecto(id),
  desde         date not null,
  hasta         date not null,
  horas         numeric(8,2) not null default 0,
  estado        estado_cierre not null default 'borrador',
  aprobado_por  uuid references usuario(id),
  aprobado_en   timestamptz,
  rectifica_a   uuid references cierre(id),
  check (hasta >= desde),
  check (estado <> 'aprobado' or (aprobado_por is not null and aprobado_en is not null))
);

create unique index ux_cierre_unico on cierre (proyecto_id, desde, hasta) where estado <> 'rectificado';

create table ajuste_horas (
  id              uuid primary key default gen_random_uuid(),
  participacion_id uuid not null references participacion(id) on delete cascade,
  tipo            tipo_ajuste not null,
  horas           numeric(7,2) not null check (horas <> 0),
  motivo          text not null,
  referencia      text,
  aprobado_por    uuid not null references usuario(id),
  aprobado_en     timestamptz not null default now()
);

-- ---------- carnets ----------

create table plantilla_carnet (
  id             uuid primary key default gen_random_uuid(),
  nombre         text not null default 'institucional',
  version        integer not null,
  estado         estado_plantilla not null default 'borrador',
  layout         jsonb not null,
  creada_por     uuid not null references usuario(id),
  publicada_por  uuid references usuario(id),
  publicada_en   timestamptz,
  creada_en      timestamptz not null default now(),
  unique (nombre, version),
  check (estado <> 'publicada' or (publicada_por is not null and publicada_en is not null))
);

-- una sola plantilla publicada a la vez
create unique index ux_plantilla_publicada on plantilla_carnet (nombre) where estado = 'publicada';

create table carnet (
  id                 uuid primary key default gen_random_uuid(),
  estudiante_id      uuid not null references estudiante(id) on delete cascade,
  codigo             text not null unique check (length(codigo) between 8 and 16),
  plantilla_id       uuid not null references plantilla_carnet(id),
  emitido_por        uuid references usuario(id),
  emitido_en         timestamptz not null default now(),
  revocado_en        timestamptz,
  revocado_por       uuid references usuario(id),
  motivo_revocacion  text
);

-- un solo carnet vigente por estudiante
create unique index ux_carnet_vigente on carnet (estudiante_id) where revocado_en is null;

-- ---------- auditoría ----------

create table auditoria (
  id          bigserial primary key,
  actor_id    uuid references usuario(id),
  accion      text not null,
  entidad     text not null,
  entidad_id  text,
  antes       jsonb,
  despues     jsonb,
  ip          inet,
  creada_en   timestamptz not null default now()
);

create index ix_auditoria_entidad on auditoria (entidad, entidad_id, creada_en desc);

-- ---------- acreditación de horas ----------

create view v_horas_acreditadas as
select
  pa.id                                  as participacion_id,
  pa.estudiante_id,
  pa.proyecto_id,
  coalesce(sum(s.duracion_min) filter (where s.estado = 'acreditada'), 0) / 60.0 as horas_sesiones,
  coalesce((
    select sum(a.horas) from ajuste_horas a where a.participacion_id = pa.id
  ), 0)                                  as horas_ajustes
from participacion pa
left join sesion_servicio s on s.participacion_id = pa.id
group by pa.id, pa.estudiante_id, pa.proyecto_id;

-- El total acreditado es horas_sesiones + horas_ajustes (los ajustes pueden ser negativos).

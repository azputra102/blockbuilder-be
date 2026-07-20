-- Roles for ~5 site logins (planner, superintendent, geo_editor, deputy, engineer)
alter table user_accounts
    add column if not exists role text not null default 'planner';

-- Seed demo roles by username when present
update user_accounts set role = 'planner' where username = 'lw_planner';
update user_accounts set role = 'superintendent' where username = 'lw_super';
update user_accounts set role = 'geo_editor' where username = 'lw_dev1';

-- ─── Geological MPa anomaly polygons (same chainage datum as sequence board) ─
create table if not exists geo_anomalies (
    id              uuid            not null primary key,
    block_id        uuid            not null references blocks(id) on delete cascade,
    mpa_value       double precision not null,
    severity_band   text            not null, -- low | mid | high
    -- Freeform polygon: JSON { "points": [ {"ch": metres, "lat": 0..1}, ... ] }
    geometry_json   jsonb           not null,
    chainage_min    double precision not null,
    chainage_max    double precision not null,
    label           text            not null default '',
    location_hint   text            not null default 'face', -- roof|floor|face|mg|tg|full
    source          text            not null default 'predicted', -- predicted|observed|revised
    confidence      text            not null default 'modelled',
    created_by      uuid            references user_accounts(id),
    updated_by      uuid            references user_accounts(id),
    created_at      timestamptz     not null,
    updated_at      timestamptz     not null
);

create index if not exists geo_anomalies_block_idx on geo_anomalies(block_id);
create index if not exists geo_anomalies_chainage_idx on geo_anomalies(block_id, chainage_min, chainage_max);

create table if not exists geo_anomaly_history (
    id              uuid            not null primary key,
    anomaly_id      uuid            not null references geo_anomalies(id) on delete cascade,
    block_id        uuid            not null references blocks(id) on delete cascade,
    actor_user_id   uuid,
    actor_name      text            not null default '',
    action          text            not null, -- created|updated|field_revise|deleted|seeded
    before_json     jsonb,
    after_json      jsonb,
    note            text,
    created_at      timestamptz     not null
);

create index if not exists geo_anomaly_history_anomaly_idx on geo_anomaly_history(anomaly_id);

-- ─── Weekly / shift planning (process-room wall; no external planner names) ──
create table if not exists block_plan_weeks (
    id              uuid            not null primary key,
    block_id        uuid            not null references blocks(id) on delete cascade,
    week_start      date            not null, -- Monday of week
    status          text            not null default 'draft', -- draft|locked|changed_after_lock
    locked_at       timestamptz,
    locked_by       uuid            references user_accounts(id),
    created_at      timestamptz     not null,
    updated_at      timestamptz     not null,
    unique (block_id, week_start)
);

create table if not exists block_plan_cells (
    id              uuid            not null primary key,
    week_id         uuid            not null references block_plan_weeks(id) on delete cascade,
    day_of_week     int             not null check (day_of_week between 0 and 6), -- 0=Mon
    shift           text            not null check (shift in ('DS', 'AS', 'NS')),
    target_metres   double precision,
    manning_note    text            not null default '',
    equipment_note  text            not null default '',
    high_risk       boolean         not null default false,
    unique (week_id, day_of_week, shift)
);

create table if not exists block_plan_tasks (
    id                  uuid            not null primary key,
    cell_id             uuid            not null references block_plan_cells(id) on delete cascade,
    sort_order          int             not null default 0,
    title               text            not null,
    sequence_task_id    uuid,
    chainage_from       double precision,
    chainage_to         double precision,
    notes               text            not null default ''
);

create index if not exists block_plan_tasks_cell_idx on block_plan_tasks(cell_id);

create table if not exists plan_audit_log (
    id              uuid            not null primary key,
    block_id        uuid            not null references blocks(id) on delete cascade,
    entity_type     text            not null, -- week|cell|task|lock
    entity_id       uuid,
    action          text            not null,
    actor_user_id   uuid,
    actor_name      text            not null default '',
    before_json     jsonb,
    after_json      jsonb,
    note            text,
    created_at      timestamptz     not null
);

create index if not exists plan_audit_log_block_idx on plan_audit_log(block_id, created_at desc);

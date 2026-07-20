-- OEM dimensional wear: as-new / scrap limits on each wear item,
-- plus time-series measurements taken during offline / OEM checks.

alter table wear_items
    add column if not exists measure_as_new double precision,
    add column if not exists measure_limit double precision,
    add column if not exists measure_unit text;

create table wear_measurements
(
    id                  uuid            not null,
        primary key (id),

    wear_item_id        uuid            not null
        references wear_items (id)
            on delete cascade,

    measured_at         timestamptz     not null,

    value               double precision not null,

    -- Context at sample time (face advance + tonnes model)
    metres_at_measure   double precision not null default 0,
    tonnes_at_measure   double precision not null default 0,

    note                text,

    created_at          timestamptz     not null
);

create index wear_measurements_item_idx
    on wear_measurements (wear_item_id, measured_at);

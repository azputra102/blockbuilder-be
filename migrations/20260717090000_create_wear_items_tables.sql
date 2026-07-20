-- Wear / maintenance tracking (longwall consumables).
-- Life is modelled in tonnes; metres × tonnes_per_metre drives used tonnes.
-- Sources for default catalogue labels/lives: OCN LW life-cycle strategies on
-- Samsung_T5 (MG/TG/BSL/Shearer) + BlockBuilder Scope Feb25 wear examples.

create table block_wear_settings
(
    block_id            uuid            not null
        references blocks (id)
            on delete cascade,
    primary key (block_id),

    tonnes_per_metre    double precision not null default 12.0,

    created_at          timestamptz     not null,

    updated_at          timestamptz     not null
);

create table wear_items
(
    id                  uuid            not null,
        primary key (id),

    block_id            uuid            not null
        references blocks (id)
            on delete cascade,

    name                text            not null,

    category            text            not null,

    tonnes_per_item     double precision not null,

    zero_offset_tonnes  double precision not null default 0,

    oem_ref             text,

    sort_order          int             not null default 0,

    created_at          timestamptz     not null,

    updated_at          timestamptz     not null,

    unique (block_id, name)
);

create index wear_items_block_id_idx on wear_items (block_id);

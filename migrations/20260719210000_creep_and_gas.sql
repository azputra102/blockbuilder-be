-- Face creep (lateral offset from design centreline) + live gas readouts (MG / TG).
-- Creep is recorded at each chainage advance in millimetres toward MG (−) or TG (+).
-- Gas is sourced via a provider abstraction: mock (demo) | pi | citect (tag config only until wired).

-- ─── Creep TARP settings per block ───────────────────────────────────────────
create table if not exists block_creep_settings (
    block_id uuid primary key references blocks(id) on delete cascade,
    -- |offset| ≤ green_mm  → green (normal)
    green_mm double precision not null default 100,
    -- green_mm < |offset| ≤ yellow_mm → yellow (manage)
    yellow_mm double precision not null default 250,
    -- |offset| > yellow_mm → red (TARP / intervene)
    -- Display scale: full panel lateral span maps to ±display_half_span_mm for plotting
    display_half_span_mm double precision not null default 500,
    notes text not null default '',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint creep_tarp_order check (green_mm > 0 and yellow_mm > green_mm),
    constraint creep_display_span check (display_half_span_mm > yellow_mm)
);

-- ─── Creep measurements (one per advance / survey point) ─────────────────────
create table if not exists creep_measurements (
    id uuid primary key,
    block_id uuid not null references blocks(id) on delete cascade,
    -- Face chainage mark at time of measurement (board scale, whole metres preferred)
    face_chainage_m double precision not null,
    -- Signed offset from design centreline (mm):
    --   negative = toward maingate (MG / top of board)
    --   positive = toward tailgate (TG / bottom of board)
    offset_mm double precision not null,
    crew_id uuid references crews(id) on delete set null,
    note text not null default '',
    created_by uuid references user_accounts(id) on delete set null,
    created_at timestamptz not null default now()
);

create index if not exists idx_creep_block_ch on creep_measurements (block_id, face_chainage_m);
create index if not exists idx_creep_block_time on creep_measurements (block_id, created_at desc);

-- ─── Gas tag / source config per block (MG + TG) ─────────────────────────────
-- Real plant: set source to 'pi' or 'citect' and fill tag paths.
-- Demo: source 'mock' synthesises live-ish CH4 / CO / O2 without plant links.
create table if not exists block_gas_settings (
    block_id uuid primary key references blocks(id) on delete cascade,
    -- mock | pi | citect
    source text not null default 'mock',
    -- Optional PI / Citect tag paths (JSON object)
    -- e.g. {"mg_ch4":"\\\\SERVER\\LW704.MG.CH4","tg_ch4":"...","mg_co":"...","tg_co":"...","mg_o2":"...","tg_o2":"..."}
    tag_map jsonb not null default '{}'::jsonb,
    -- Mock seed / amplitude for demo drift
    mock_seed integer not null default 1,
    updated_at timestamptz not null default now()
);

-- Latest snapshot cache (written by poller or mock tick; FE polls this)
create table if not exists gas_readings_latest (
    block_id uuid not null references blocks(id) on delete cascade,
    -- mg | tg
    location text not null,
    ch4_pct double precision,
    co_ppm double precision,
    o2_pct double precision,
    status text not null default 'ok', -- ok | stale | fault | mock
    source text not null default 'mock',
    quality text not null default 'good',
    observed_at timestamptz not null default now(),
    primary key (block_id, location),
    constraint gas_location_check check (location in ('mg', 'tg'))
);

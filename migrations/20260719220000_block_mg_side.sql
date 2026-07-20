-- Which vertical edge of the board is maingate (MG).
-- 'top'    = MG above the longwall panel (default, legacy layout)
-- 'bottom' = MG below the longwall panel (TG on top)
alter table blocks
    add column if not exists mg_side text not null default 'top';

alter table blocks
    drop constraint if exists blocks_mg_side_check;

alter table blocks
    add constraint blocks_mg_side_check check (mg_side in ('top', 'bottom'));

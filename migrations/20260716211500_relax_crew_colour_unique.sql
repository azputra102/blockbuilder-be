-- Crew colours need not be unique (palette reuse is expected on the kiosk UI).
-- Names remain unique so planners can tell crews apart.
alter table crews drop constraint if exists crews_colour_key;

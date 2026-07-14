-- Create Longwall Chainages Table
create table longwall_chainages
(
    id                  uuid            not null,
        primary key (id),

    block_id            uuid            not null 
        references blocks (id),

    crew_completed      uuid            not null 
        references crews (id),

    length_metres              int             not null,

    starting_position_metres   int             not null,

    created_at          timestamptz     not null,

    updated_at          timestamptz     not null 
);

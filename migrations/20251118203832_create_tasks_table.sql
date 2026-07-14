-- Create Tasks Table
create table tasks 
(
    id                  uuid            not null,
        primary key (id),

    block_id            uuid            not null 
        references blocks (id),

    crew_completed      uuid        
        references crews (id),

    name                text            not null,

    detail              text            not null,

    warning_distance_metres    int             not null,

    alarm_distance_metres      int             not null,

    is_complete         boolean         not null,

    position_x_metres       int             not null,

    position_y_metres          int             not null,

    created_at          timestamptz     not null,

    updated_at          timestamptz     not null
);
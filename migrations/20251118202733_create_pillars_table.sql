-- Create Pillars Table
create table pillars
(
    id                          uuid            not null,
        primary key (id),

    block_id                    uuid            not null 
        references blocks (id),
    
    gateroad                    text            not null,
    
    length_metres               int             not null,
    
    cut_through                 text            not null,

    inbye_angle_degrees         int             not null,

    outbye_angle_degrees        int             not null,

    created_at                  timestamptz     not null,

    updated_at                  timestamptz     not null   
);
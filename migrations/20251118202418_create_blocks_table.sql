-- Create Blocks Table
create table blocks
(
    id                  uuid            not null,
        primary key (id),
    
    title               text            not null    unique,
    
    status              text            not null,

    total_length_metres              int             not null,

    current_chainage_metres            int             not null,

    image_path               text,

    created_at          timestamptz     not null,

    updated_at          timestamptz     not null
);
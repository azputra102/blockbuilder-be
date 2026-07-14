-- Create Crews Table
create table crews
(
    id                  uuid            not null,
        primary key (id),
    
    name                text            not null    unique,
    
    colour              text            not null    unique,
    
    created_at          timestamptz     not null,
    
    updated_at          timestamptz     not null
);

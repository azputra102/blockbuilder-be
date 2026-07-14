-- Create Task Templates Table
create table task_templates
(
    id                  uuid        not null,
        primary key (id),
    
    name                text        not null    unique,
    
    detail              text        not null,
    
    warning_distance_metres    int         not null,
    
    alarm_distance_metres      int         not null,
    
    workgroup           text        not null,
    
    created_at          timestamptz not null,
    
    updated_at          timestamptz not null                               
);
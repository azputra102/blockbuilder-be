-- Create User Accounts Table
create table user_accounts
(
    id                  uuid            not null,
        primary key (id),

    username            text            not null    unique,
    
    email               text            not null    unique,
    
    password_hash       text            not null,
    
    created_at          timestamptz     not null,
    
    updated_at          timestamptz     not null
);
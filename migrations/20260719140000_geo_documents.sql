-- Flight plans / info PDFs for geo layer (crew view & print)
create table if not exists geo_documents (
    id              uuid            not null primary key,
    block_id        uuid            not null references blocks(id) on delete cascade,
    title           text            not null default '',
    original_name   text            not null,
    content_type    text            not null default 'application/pdf',
    -- Base64 payload for demo simplicity (no multipart dep)
    content_base64  text            not null,
    byte_size       int             not null default 0,
    uploaded_by     uuid            references user_accounts(id),
    created_at      timestamptz     not null
);

create index if not exists geo_documents_block_idx on geo_documents(block_id);

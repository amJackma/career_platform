create table reference_library (
    id uuid primary key default gen_random_uuid(),
    reference_type varchar(40) not null,
    input_type varchar(40) not null,
    title varchar(255) not null,
    description text,
    original_file_name varchar(500),
    stored_file_name varchar(500),
    storage_path varchar(1000),
    mime_type varchar(255),
    file_size bigint,
    content_text text,
    source_company varchar(255),
    source_role varchar(255),
    suggested_role varchar(255),
    notes text,
    status varchar(40) not null,
    processing_status varchar(40) not null,
    processed_at timestamptz,
    processing_error text,
    extracted_text text,
    created_at timestamptz not null,
    updated_at timestamptz not null
);

alter table profile_references drop constraint if exists profile_references_reference_id_fkey;
alter table profile_references add column if not exists created_at timestamptz not null default now();

insert into reference_library (
    id, reference_type, input_type, title, original_file_name, stored_file_name, storage_path,
    status, processing_status, created_at, updated_at
)
select id, reference_type, 'FILE', name, file_name, file_name, storage_path,
       'ACTIVE', 'NOT_PROCESSED', created_at, created_at
from reference_metadata;

alter table profile_references add constraint profile_references_reference_id_fkey
    foreign key (reference_id) references reference_library(id) on delete cascade;

create index idx_reference_library_type on reference_library(reference_type);
create index idx_reference_library_status on reference_library(status);
create index idx_profile_references_reference on profile_references(reference_id);

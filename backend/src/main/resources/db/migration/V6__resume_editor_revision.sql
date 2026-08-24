alter table resume_content add column if not exists revision integer not null default 1;
alter table resume_versions add column if not exists created_by_type varchar(40) not null default 'SYSTEM';

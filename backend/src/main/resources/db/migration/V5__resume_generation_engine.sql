alter table resumes add column if not exists generation_error text;

alter table ai_usage add column if not exists resume_id uuid references resumes(id) on delete set null;
alter table ai_usage add column if not exists candidate_id uuid references candidates(id) on delete set null;
alter table ai_usage add column if not exists target_job_id uuid references target_jobs(id) on delete set null;
alter table ai_usage add column if not exists cache_hit boolean;

create table resume_content (
    id uuid primary key default gen_random_uuid(),
    resume_id uuid not null references resumes(id) on delete cascade,
    content_json jsonb not null,
    generation_version varchar(80) not null,
    validation_json jsonb not null default '{}'::jsonb,
    created_at timestamptz not null,
    updated_at timestamptz not null,
    unique(resume_id)
);

create table resume_versions (
    id uuid primary key default gen_random_uuid(),
    resume_id uuid not null references resumes(id) on delete cascade,
    version_number integer not null,
    label varchar(255) not null,
    content_json jsonb not null,
    created_at timestamptz not null,
    unique(resume_id, version_number)
);

create table resume_generation_cache (
    id uuid primary key default gen_random_uuid(),
    operation varchar(120) not null,
    input_hash varchar(64) not null,
    prompt_version varchar(80) not null,
    model varchar(120) not null,
    output_json jsonb not null,
    created_at timestamptz not null,
    unique(operation, input_hash, prompt_version, model)
);

create index idx_resume_content_resume on resume_content(resume_id);
create index idx_resume_versions_resume on resume_versions(resume_id);
create index idx_resume_generation_cache_lookup on resume_generation_cache(operation, input_hash, prompt_version, model);
create index idx_ai_usage_resume on ai_usage(resume_id);

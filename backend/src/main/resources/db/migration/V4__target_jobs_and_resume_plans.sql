create table target_jobs (
    id uuid primary key default gen_random_uuid(),
    candidate_id uuid not null references candidates(id) on delete cascade,
    profile_id uuid not null references profiles(id) on delete cascade,
    company varchar(255),
    position varchar(255) not null,
    location varchar(255),
    job_url varchar(500),
    job_description text not null,
    content_hash varchar(64),
    analysis_status varchar(40) not null,
    created_at timestamptz not null,
    updated_at timestamptz not null
);

create table target_job_analyses (
    id uuid primary key default gen_random_uuid(),
    target_job_id uuid not null references target_jobs(id) on delete cascade,
    analysis_version varchar(80) not null,
    content_hash varchar(64) not null,
    analysis_json jsonb not null,
    model varchar(120),
    analyzed_at timestamptz not null,
    created_at timestamptz not null,
    updated_at timestamptz not null,
    unique(target_job_id, analysis_version, content_hash)
);

create table resumes (
    id uuid primary key default gen_random_uuid(),
    candidate_id uuid not null references candidates(id) on delete cascade,
    profile_id uuid not null references profiles(id) on delete cascade,
    target_job_id uuid references target_jobs(id) on delete set null,
    name varchar(255) not null,
    mode varchar(80) not null,
    template_id varchar(120),
    status varchar(80) not null,
    created_at timestamptz not null,
    updated_at timestamptz not null
);

create table resume_generation_plans (
    id uuid primary key default gen_random_uuid(),
    resume_id uuid not null references resumes(id) on delete cascade,
    candidate_id uuid not null references candidates(id) on delete cascade,
    profile_id uuid not null references profiles(id) on delete cascade,
    target_job_id uuid references target_jobs(id) on delete set null,
    mode varchar(80) not null,
    selected_experience_ids jsonb not null default '[]'::jsonb,
    selected_project_ids jsonb not null default '[]'::jsonb,
    selected_skill_ids jsonb not null default '[]'::jsonb,
    selected_sections jsonb not null default '[]'::jsonb,
    template_id varchar(120),
    template_settings jsonb not null default '{}'::jsonb,
    preferences jsonb not null default '{}'::jsonb,
    created_at timestamptz not null,
    updated_at timestamptz not null,
    unique(resume_id)
);

create index idx_target_jobs_candidate on target_jobs(candidate_id);
create index idx_target_jobs_profile on target_jobs(profile_id);
create index idx_target_job_analyses_job on target_job_analyses(target_job_id);
create index idx_resumes_candidate on resumes(candidate_id);
create index idx_resumes_profile on resumes(profile_id);
create index idx_resume_generation_plans_resume on resume_generation_plans(resume_id);

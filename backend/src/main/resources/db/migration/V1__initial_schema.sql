create extension if not exists pgcrypto;

create table candidates (
    id uuid primary key default gen_random_uuid(),
    first_name varchar(255) not null,
    last_name varchar(255) not null,
    email varchar(255) not null unique,
    phone varchar(255),
    location varchar(255),
    linkedin varchar(500),
    github varchar(500),
    portfolio varchar(500),
    created_at timestamptz not null,
    updated_at timestamptz not null
);

create table candidate_experiences (
    id uuid primary key default gen_random_uuid(),
    candidate_id uuid not null references candidates(id) on delete cascade,
    company varchar(255) not null,
    designation varchar(255) not null,
    location varchar(255),
    start_date date not null,
    end_date date,
    currently_working boolean not null default false,
    industry varchar(255),
    responsibilities text,
    technologies jsonb not null default '[]'::jsonb,
    projects text,
    achievements text,
    metrics text,
    business_impact text,
    additional_notes text,
    created_at timestamptz not null,
    updated_at timestamptz not null
);

create table candidate_education (
    id uuid primary key default gen_random_uuid(),
    candidate_id uuid not null references candidates(id) on delete cascade,
    institution varchar(255) not null,
    degree varchar(255) not null,
    field_of_study varchar(255),
    location varchar(255),
    start_date date,
    end_date date,
    description text,
    created_at timestamptz not null,
    updated_at timestamptz not null
);

create table candidate_skills (
    id uuid primary key default gen_random_uuid(),
    candidate_id uuid not null references candidates(id) on delete cascade,
    name varchar(255) not null,
    category varchar(255),
    status varchar(40) not null,
    created_at timestamptz not null,
    updated_at timestamptz not null
);

create table candidate_projects (
    id uuid primary key default gen_random_uuid(),
    candidate_id uuid not null references candidates(id) on delete cascade,
    project_name varchar(255) not null,
    description text,
    role varchar(255),
    start_date date,
    end_date date,
    technologies jsonb not null default '[]'::jsonb,
    project_url varchar(500),
    achievements text,
    metrics text,
    created_at timestamptz not null,
    updated_at timestamptz not null
);

create table profiles (
    id uuid primary key default gen_random_uuid(),
    candidate_id uuid not null references candidates(id) on delete cascade,
    designation varchar(255) not null,
    role_family varchar(255),
    description text,
    status varchar(40) not null,
    created_at timestamptz not null,
    updated_at timestamptz not null
);

create table profile_fields (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null references profiles(id) on delete cascade,
    field_key varchar(255) not null,
    label varchar(255) not null,
    field_type varchar(40) not null,
    required boolean not null default false,
    display_on_resume boolean not null default false,
    use_forai boolean not null default false,
    importance varchar(40) not null,
    options jsonb not null default '[]'::jsonb,
    sort_order integer not null default 0,
    field_group varchar(60) not null,
    created_at timestamptz not null,
    updated_at timestamptz not null
);

create table profile_skills (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null references profiles(id) on delete cascade,
    category varchar(255) not null,
    skill_name varchar(255) not null,
    importance varchar(40) not null,
    requirement_type varchar(40) not null,
    sort_order integer not null default 0
);

create table profile_experience_themes (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null references profiles(id) on delete cascade,
    name varchar(255) not null,
    description text,
    importance varchar(40) not null,
    sort_order integer not null default 0
);

create table profile_metrics (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null references profiles(id) on delete cascade,
    name varchar(255) not null,
    description text,
    importance varchar(40) not null,
    unit_type varchar(40) not null,
    sort_order integer not null default 0
);

create table profile_project_themes (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null references profiles(id) on delete cascade,
    name varchar(255) not null,
    description text,
    recommended_technologies jsonb not null default '[]'::jsonb,
    importance varchar(40) not null,
    sort_order integer not null default 0
);

create table reference_metadata (
    id uuid primary key default gen_random_uuid(),
    name varchar(255) not null,
    reference_type varchar(40) not null,
    file_name varchar(500),
    storage_path varchar(1000),
    created_at timestamptz not null
);

create table profile_references (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null references profiles(id) on delete cascade,
    reference_id uuid not null references reference_metadata(id) on delete cascade,
    unique(profile_id, reference_id)
);

create index idx_candidate_experiences_candidate on candidate_experiences(candidate_id);
create index idx_profiles_candidate on profiles(candidate_id);
create index idx_profile_fields_profile on profile_fields(profile_id);

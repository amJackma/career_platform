create table reference_analysis (
    id uuid primary key default gen_random_uuid(),
    reference_id uuid not null references reference_library(id) on delete cascade,
    analysis_version varchar(80) not null,
    content_hash varchar(64) not null,
    analysis_json jsonb not null,
    model varchar(120),
    processed_at timestamptz not null,
    created_at timestamptz not null,
    updated_at timestamptz not null,
    unique(reference_id, analysis_version, content_hash)
);

create table role_intelligence (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null references profiles(id) on delete cascade,
    version varchar(80) not null,
    status varchar(40) not null,
    intelligence_json jsonb not null,
    generated_at timestamptz not null,
    created_at timestamptz not null,
    updated_at timestamptz not null
);

create table role_intelligence_sources (
    role_intelligence_id uuid not null references role_intelligence(id) on delete cascade,
    reference_id uuid not null references reference_library(id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key(role_intelligence_id, reference_id)
);

create table ai_usage (
    id uuid primary key default gen_random_uuid(),
    operation varchar(120) not null,
    model varchar(120),
    input_tokens integer,
    output_tokens integer,
    reference_id uuid references reference_library(id) on delete set null,
    profile_id uuid references profiles(id) on delete set null,
    duration_ms bigint,
    created_at timestamptz not null
);

create index idx_reference_analysis_reference on reference_analysis(reference_id);
create index idx_role_intelligence_profile on role_intelligence(profile_id);
create index idx_role_intelligence_sources_reference on role_intelligence_sources(reference_id);

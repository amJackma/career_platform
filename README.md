# Career Platform

## Local Development

Phase 4 adds a Spring Boot backend and PostgreSQL persistence for Candidates and Profiles.
Phase 5 adds the Reference Library for optional reference resumes and reference job descriptions.
Phase 6 adds controlled reference processing and profile Role Intelligence.
Phase 7 adds Target Job capture, Target JD analysis/matching, Resume drafts, and Resume Generation Plans.
Phase 8 adds section-level AI Resume Generation, generated ResumeContent, section caching, and fact validation.
Phase 9 adds structured resume editing, live preview, autosave with revision checks, version history, and suggestion-only AI edits.

Start PostgreSQL:

```bash
docker compose up -d postgres
```

Backend defaults:

- `SERVER_PORT=8080`
- `DB_HOST=localhost`
- `DB_PORT=5432`
- `DB_NAME=career_platform`
- `DB_USERNAME=career_platform`
- `DB_PASSWORD=career_platform`
- `CORS_ALLOWED_ORIGINS=http://localhost:3000`
- `REFERENCE_STORAGE_PATH=../storage/references`
- `REFERENCE_MAX_FILE_SIZE=10MB`
- `REFERENCE_MAX_FILE_SIZE_BYTES=10485760`
- `AI_PROVIDER=none`
- `AI_API_KEY=`
- `AI_MODEL=gpt-4.1-mini`
- `AI_MODEL_REFERENCE_ANALYSIS=gpt-4.1-mini`
- `AI_MODEL_ROLE_INTELLIGENCE=gpt-4.1-mini`
- `AI_MODEL_RESUME_GENERATION=gpt-4.1-mini`
- `AI_CONNECT_TIMEOUT_MS=10000`
- `AI_REQUEST_TIMEOUT_MS=60000`

Reference storage:

- Reference files are stored by the backend under `storage/references/resumes/` and `storage/references/jds/`.
- The frontend never reads those filesystem paths directly; downloads go through `/api/references/{id}/download`.
- Supported uploaded reference file types are PDF, DOCX, and TXT.
- Reference resumes and reference JDs are optional guidance material only. They must not be treated as verified candidate facts.
- The database is the source of truth for references; manually placed files in `storage/references/` are not automatically imported.

Reference processing and Role Intelligence:

- Reference files are processed in two stages: deterministic text extraction first, then backend-only structured AI analysis.
- Supported extraction formats are PDF, DOCX, and TXT.
- Pasted reference JDs use stored text directly and skip file extraction.
- Each reference analysis is cached by `SHA-256(normalized content + analysis version)` using `ROLE_INTELLIGENCE_V1`.
- Profile Role Intelligence is built from stored reference analyses, not by repeatedly sending full reference documents.
- Reference Intelligence is recommendation data only. It is NOT Candidate Fact Data and must not automatically update candidate skills, experience, projects, or education.
- The app starts with no AI key when `AI_PROVIDER=none`; processing actions return a clear configuration message.
- Set `AI_PROVIDER=mock` for explicit deterministic local processing.
- Set `AI_PROVIDER=openai` and provide `AI_API_KEY` to use backend-only OpenAI JSON processing.

Resume generation:

- Resume generation consumes the approved `ResumeGenerationPlan`; it does not rediscover context from scratch.
- The backend builds compact verified context with `ResumeContextBuilder` and never sends raw reference resumes or raw reference JDs during normal generation.
- Summary, experience, and project content are generated section by section with prompt versions `RESUME_SUMMARY_V1`, `RESUME_EXPERIENCE_V1`, and `RESUME_PROJECT_V1`.
- Skills, education, contact information, template settings, and deterministic document assembly do not require AI calls.
- Generated `ResumeContent` is presentation content only. Editing it must not automatically mutate Candidate facts.
- Section-level generation cache keys include operation, prompt version, model, and relevant context hash.
- Fact validation rejects controlled unsupported skills/technologies and unsupported numeric claims before content is accepted.
- The app still starts with `AI_PROVIDER=none`; generation returns a clear configuration error instead of crashing.

Start backend from `backend/`:

```bash
mvn spring-boot:run
```

Start frontend from `frontend/`:

```bash
npm run dev
```

Frontend API URL:

```bash
NEXT_PUBLIC_API_URL=http://localhost:8080/api
```

## 1. Project Overview

Career Platform is an AI-assisted career application.

Version 1 focuses on building a flexible, ATS-friendly Resume Builder.

Version 2 will add Lead Generation capabilities.

The application must therefore remain simple and modular. Do not over-engineer the project, introduce unnecessary microservices, or create designation-specific code.

---

# 2. Current Development Scope

## Version 1 — Resume Builder

The current version must support:

- Candidate management
- Multiple profiles/designations per candidate
- Dynamic profile configuration
- Dynamic resume fields
- Dynamic information collection fields
- Skills management
- Employment history
- Education
- Projects
- Reference resumes
- Reference job descriptions
- Target job descriptions
- AI-assisted resume generation
- AI suggestions
- Resume editing
- Resume versioning
- ATS analysis
- Job-description matching
- Resume templates
- PDF download
- DOCX download
- TXT download

## Version 2 — Future Lead Generation

Lead Generation is NOT part of the current implementation.

However, the application architecture must allow us to later add:

- Leads
- Companies
- Recruiters
- Hiring managers
- Jobs
- Lead sources
- Lead status
- Lead activities
- Outreach
- Application tracking

Do not implement these features in Version 1.

Do not create unnecessary placeholder files for them.

The future frontend should be able to add:

src/app/leads/
src/components/leads/

The future backend should be able to add:

lead/

without restructuring existing Resume Builder functionality.

---

# 3. Core Architecture

Use a modular monolith.

DO NOT build microservices.

Overall architecture:

Frontend
    |
    | REST API
    |
Backend
    |
    +-- PostgreSQL
    |
    +-- AI Provider
    |
    +-- File Storage

Frontend:

Next.js
React
TypeScript
Tailwind CSS
shadcn/ui

Backend:

Java
Spring Boot
Spring Data JPA
Spring Security when authentication is implemented

Database:

PostgreSQL

AI:

AI provider integration must happen through the backend.

Never expose AI provider API keys or internal prompts in the frontend.

---

# 4. Core Business Model

The application has three important concepts:

## Candidate

A Candidate represents the real person.

Candidate-level information includes:

- Name
- Email
- Phone
- Location
- LinkedIn
- GitHub
- Portfolio
- Education
- Employment history
- Verified skills
- Verified projects
- Certifications
- Other factual information

Candidate information should be reusable across multiple profiles and resumes.

---

## Profile

A Profile represents how a candidate wants to position themselves professionally.

Examples:

Candidate
    |
    +-- AI Engineer Profile
    |
    +-- Data Engineer Profile
    |
    +-- ML Engineer Profile

One candidate may have multiple profiles.

Profiles MUST be dynamic.

Never hard-code supported job titles.

The application must be capable of supporting any designation without requiring frontend or backend code changes.

Examples:

AI Engineer
Data Engineer
Product Manager
Financial Analyst
Paid Social Specialist
Cybersecurity Analyst
Java Developer
QA Engineer
Business Analyst
Salesforce Developer

These are examples only.

Do NOT create designation-specific components.

BAD:

components/ai-engineer/
components/data-engineer/
components/product-manager/

GOOD:

components/profiles/
    ProfileWizard.tsx
    DynamicField.tsx
    DynamicFieldBuilder.tsx

---

## Resume

A Resume is a generated document associated with a Candidate and Profile.

Example:

Candidate
    |
    +-- AI Engineer Profile
            |
            +-- General AI Engineer Resume
            |
            +-- Company A Resume
            |
            +-- Company B Resume

A candidate may therefore have:

- multiple profiles
- multiple resumes per profile
- multiple versions of each resume

---

# 5. Critical Dynamic Profile Requirement

This is one of the most important requirements in the application.

When creating a new profile, NEVER assume which resume fields or sections are required.

The application must ask:

"What fields do you want on this resume?"

The user should be able to select fields such as:

- Name
- Designation
- Phone
- Email
- Location
- LinkedIn
- GitHub
- Portfolio
- Summary
- Skills
- Experience
- Education
- Projects
- Certifications
- Publications
- Research
- Achievements
- Awards
- Leadership
- Volunteer Experience

The user must also be able to:

- add a custom field
- add a custom section
- remove optional fields
- reorder sections

AI may recommend fields.

AI must NOT automatically make the final decision.

The user controls the final profile structure.

---

# 6. Resume Output Fields vs Information Collection Fields

These are different concepts and MUST remain separate.

## Resume Output Fields

These determine what appears in the final resume.

Examples:

Summary
Skills
Experience
Projects
Education
Certifications

## Information Collection Fields

These collect information that helps generate strong resume content.

Examples:

Technologies used
Monthly advertising spend
Project scale
Team size
Business impact
Revenue impact
Latency improvement
Campaign metrics
ROAS
CPA
CAC
Cloud platforms
LLMs used
Databases used

Information Collection Fields do NOT automatically appear on the resume.

They provide context for resume generation.

---

# 7. Dynamic Field System

Profile fields must be configuration-driven.

Supported field types should include:

text
textarea
number
percentage
currency
date
date_range
boolean
select
multi_select
tags
url

A profile field should support properties similar to:

{
  "id": "field-id",
  "fieldKey": "monthly_ad_spend",
  "label": "Monthly Ad Spend",
  "fieldType": "currency",
  "required": false,
  "displayOnResume": false,
  "useForAI": true,
  "importance": "high"
}

Possible importance levels:

low
medium
high
critical

The frontend must render these fields dynamically.

Do NOT create a separate React form for each designation.

---

# 8. Candidate Data Collection

Candidate creation should remain simple.

Initial candidate fields:

- First Name
- Last Name
- Email
- Phone
- Location
- LinkedIn
- GitHub
- Portfolio

Do not require users to complete the entire resume during candidate creation.

Use progressive data collection.

After creating the candidate, allow them to add:

- Experience
- Education
- Skills
- Projects
- Certifications
- Profiles

---

# 9. Employment History

Each employment record should support:

- Company
- Designation
- Location
- Start Date
- End Date
- Currently Working Here
- Industry
- Responsibilities
- Technologies
- Projects
- Achievements
- Metrics
- Business Impact
- Additional Notes

Company, designation, start date, and end date are factual candidate information.

AI must not modify these values unless explicitly requested by the user.

---

# 10. Fact Safety

AI-generated content must never silently become verified candidate information.

Use these states:

VERIFIED
SUGGESTED
NEEDS_CONFIRMATION

VERIFIED:

Information confirmed by the user or stored as candidate facts.

SUGGESTED:

AI recommendation that has not been confirmed.

NEEDS_CONFIRMATION:

Potential resume information requiring explicit confirmation.

Example:

Python
VERIFIED

Kubernetes
SUGGESTED

Reduced latency by 35%
NEEDS_CONFIRMATION

AI must never invent:

- companies
- job titles
- employment dates
- degrees
- certifications
- technologies
- projects
- metrics
- revenue numbers
- percentages
- team sizes

If information is unknown, request confirmation or generate language that does not fabricate a metric.

---

# 11. Reference Resumes

Reference resumes are OPTIONAL.

The application must NOT depend on an existing resume.

A candidate must be able to build a resume completely from scratch.

Reference resumes are used only for:

- structure patterns
- skill patterns
- writing patterns
- responsibility themes
- project patterns
- role intelligence

Reference resume information must NEVER automatically become candidate facts.

Reference resumes can be associated with profiles.

---

# 12. Reference Job Descriptions

Reference JDs are OPTIONAL.

They help build Role Intelligence.

Reference JDs may be used to identify:

- common skills
- common responsibilities
- technologies
- tools
- metrics
- role terminology
- seniority patterns
- project themes

Reference JDs should be processed into structured information.

Do not repeatedly send full reference JDs to the AI provider when structured intelligence already exists.

---

# 13. Target Job Description

A Target JD represents the actual job a candidate is applying for.

This is different from a Reference JD.

Target JD information may include:

- Company
- Position
- Job description
- Required skills
- Preferred skills
- Responsibilities
- Technologies
- Domain
- Keywords
- Seniority

The Target JD can be used for:

- resume targeting
- ATS matching
- skill recommendations
- keyword recommendations
- experience prioritization
- summary customization

Phase 7 stores Target Jobs separately from reusable Reference JDs. A Target Job is specific to one candidate/profile resume plan, while Reference JDs remain reusable role-learning material.

---

# 14. Role Intelligence

Role Intelligence is reusable structured information associated with a profile/designation.

Possible information:

- common skills
- skill categories
- responsibilities
- metrics
- technologies
- projects
- keywords
- seniority patterns
- reference resumes
- reference JDs

Example:

AI Engineer

Skills:
- Python
- Java
- LLMs
- RAG
- Agentic AI
- REST APIs
- SQL
- NoSQL
- Cloud
- Docker

Experience Themes:
- LLM application development
- RAG
- agent workflows
- backend APIs
- data integration
- model evaluation
- monitoring
- performance optimization

Role Intelligence must be reusable.

Do not repeatedly analyze the same reference material during normal resume generation.

---

# 15. Profile Creation Workflow

The Profile Wizard should follow this workflow:

Step 1
Designation

Step 2
Role Family

Step 3
Ask:
"What fields do you want on this resume?"

Step 4
Ask:
"What information should we collect for this profile?"

Step 5
Configure Skills

Step 6
Configure Experience

Step 7
Configure Metrics

Step 8
Configure Projects

Step 9
Attach optional Reference Resumes / Reference JDs

Step 10
Review and Save

AI may provide suggestions during these steps.

The user must approve suggestions before they become part of the profile configuration.

---

# 16. Resume Creation Modes

Support these resume creation modes:

## General Role Resume

Create a strong resume for the selected designation/profile.

## Target JD Resume

Create a resume customized for a specific job description.

## Reference-Inspired Resume

Use selected reference patterns while preserving candidate facts.

## Existing Resume Improvement

Allow an existing resume to be uploaded and improved.

Existing Resume Improvement is optional.

The application must never require an existing resume.

---

# 17. Resume Creation Workflow

Recommended flow:

Select Candidate
    |
Select Profile
    |
Choose Resume Mode
    |
Select/Confirm Resume Sections
    |
Show AI Recommendations
    |
Confirm Skills
    |
Confirm Experience Themes
    |
Confirm Projects
    |
Generate Resume
    |
Open Resume Editor

Do not generate expensive AI content before the user has confirmed important inputs.

---

# 18. Resume Editor

The Resume Editor is a primary application workspace.

Desktop layout:

-------------------------------------------------
| Resume Name          ATS Score      Download  |
-------------------------------------------------
|                       |                         |
| Editor                | Resume Preview          |
|                       |                         |
| Summary               | JOHN SMITH              |
| Skills                | AI ENGINEER             |
| Experience            |                         |
| Projects              | SUMMARY                 |
| Education             | ...                     |
|                       |                         |
| AI Suggestions        | EXPERIENCE              |
| ATS                   | ...                     |
| JD Match              |                         |
-------------------------------------------------

The user should be able to edit individual:

- sections
- experience entries
- bullets
- skills
- projects

AI actions should operate on the smallest reasonable content unit.

Possible actions:

- Improve
- Shorten
- Make More Technical
- Increase Business Impact
- Improve ATS Keywords
- Target JD
- Fix Grammar
- Suggest Metric
- Regenerate

Do not regenerate the entire resume when only one bullet changes.

---

# 19. Resume Versions

Support resume version history.

Example:

V1 General AI Engineer
V2 Company A
V3 Company B
V4 Updated

Users should be able to:

- duplicate
- rename
- compare
- restore
- delete
- download

---

# 20. ATS Analysis

ATS analysis should combine deterministic checks with semantic analysis.

Deterministic checks should handle:

- contact information
- section detection
- keyword occurrence
- word count
- bullet length
- repeated words
- date formatting
- missing sections
- exact skill matching

AI should only be used where semantic reasoning is valuable.

Possible scores:

Overall
Structure
Contact Information
Section Detection
Keyword Coverage
Skills Alignment
Experience Relevance
Readability

ATS recommendations must be actionable.

Example:

HIGH PRIORITY

Target JD emphasizes RAG.
Current resume mentions RAG only once.

[Improve]

---

# 21. Templates

Start with a small number of templates.

Recommended Version 1 templates:

- ATS Classic
- ATS Compact
- Technical
- Business

Support:

- 1 Page
- 2 Pages
- Auto

Support density:

- Comfortable
- Compact

Templates must remain ATS-friendly.

Do not rely on:

- complex tables
- text boxes
- graphics
- skill bars
- multi-column layouts that break parsing

Changing a template must NOT trigger an AI call.

---

# 22. Downloads

Support:

PDF
DOCX
TXT

PDF:
Application-ready resume.

DOCX:
Editable resume.

TXT:
Plain-text ATS inspection/export.

Document generation should happen on the backend.

---

# 23. AI Architecture

The frontend must NEVER call the AI provider directly.

Correct:

Frontend
    |
Spring Boot
    |
Context Builder
    |
AI Provider
    |
Structured Response
    |
Spring Boot
    |
Frontend

Incorrect:

Frontend
    |
AI Provider

AI API keys must remain server-side.

Internal prompts must remain server-side.

---

# 24. Token Optimization

Token efficiency is an important project requirement.

Do NOT use AI for:

- sorting
- date calculations
- formatting
- template changes
- keyword counting
- duplicate detection
- section ordering
- basic ATS checks
- exact skill matching

Use AI primarily for:

- summary generation
- experience bullet generation
- bullet improvement
- semantic JD matching
- skill recommendations
- project recommendations
- complex ATS recommendations

Prefer structured compact context.

Do not repeatedly send:

- complete reference resumes
- complete reference JDs
- complete candidate history

when structured relevant context already exists.

---

# 25. AI Caching

AI results should be reusable.

Conceptually:

Input
    |
Generate deterministic input hash
    |
Check cache
   / \
 YES  NO
 |     |
Return AI Call
Cache   |
        |
      Store

If relevant inputs have not changed, reuse existing results.

---

# 26. Frontend Technology Rules

Use:

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui

Recommended supporting libraries:

- React Hook Form
- Zod
- TanStack Query

Do NOT add Redux unless application complexity later proves it is required.

Do NOT introduce unnecessary frontend libraries.

Prefer framework/native capabilities when sufficient.

---

# 27. Frontend Folder Structure

Keep the frontend intentionally small.

frontend/src/

app/
components/
lib/
data/

Purpose:

app/
Routes and pages.

components/
Reusable and domain UI components.

lib/
API client, types, utilities, validation helpers.

data/
Temporary development/mock data.

Do not create unnecessary architecture folders.

Do not create a new folder unless multiple related files justify it.

---

# 28. Frontend Route Structure

Current Version 1 routes:

/
 /dashboard
 /candidates
 /candidates/[id]
 /profiles
 /profiles/[id]
 /resumes
 /resumes/[id]
 /references
 /templates
 /settings

Simple creation operations may use dialogs/drawers.

Complex workflows may use dedicated pages.

---

# 29. Frontend Component Organization

Recommended:

components/
    layout/
    candidates/
    profiles/
    resumes/
    references/
    ui/

Example:

components/layout/
    Sidebar.tsx
    Header.tsx
    AppShell.tsx

components/candidates/
    CandidateForm.tsx
    CandidateTable.tsx
    CandidateOverview.tsx

components/profiles/
    ProfileWizard.tsx
    ResumeFieldSelector.tsx
    DynamicFieldBuilder.tsx
    DynamicField.tsx

components/resumes/
    ResumeCreateWizard.tsx
    ResumeEditor.tsx
    ResumePreview.tsx
    AISuggestions.tsx
    ATSPanel.tsx
    JDMatchPanel.tsx
    VersionHistory.tsx
    DownloadMenu.tsx

Do not create every possible component before it is required.

---

# 30. Frontend Data Flow

Use this pattern:

Page
    |
Component
    |
API Client
    |
Spring Boot REST API

Example:

app/candidates/[id]/page.tsx
    |
CandidateOverview.tsx
    |
lib/api.ts
    |
GET /api/candidates/{id}

Do not scatter fetch calls throughout UI components.

---

# 31. Frontend API Rules

Use one centralized API client.

Environment variable:

NEXT_PUBLIC_API_URL

Example development value:

http://localhost:8080/api

Do not hard-code backend URLs inside React components.

API errors must be handled gracefully.

Every API-driven screen should support:

- loading state
- error state
- empty state
- success state

---

# 32. TypeScript Rules

Use TypeScript strictly.

Avoid `any`.

Create reusable domain types.

Examples:

Candidate
CandidateExperience
CandidateEducation
CandidateSkill
Profile
ProfileField
Resume
ResumeSection
ResumeVersion
ReferenceResume
ReferenceJD
TargetJob

Keep types centralized initially.

They may be separated later if the file becomes too large.

---

# 33. UI Design System

Build a professional modern SaaS interface.

Design goals:

- clean
- professional
- calm
- information-dense without clutter
- strong readability
- consistent spacing
- subtle borders
- restrained shadows
- clear hierarchy

Avoid excessive:

- gradients
- glass effects
- animation
- oversized cards
- decorative UI

The product is a professional productivity tool.

---

# 34. Application Shell

Desktop:

- persistent left sidebar
- top header
- main workspace

Sidebar navigation:

Dashboard
Candidates
Profiles
Resumes
References
Templates
Settings

Future Version 2:

Dashboard
Candidates
Profiles
Resumes
Leads
References
Templates
Settings

Mobile:

- sidebar becomes drawer
- forms stack vertically
- resume editor switches between Edit and Preview

---

# 35. Accessibility

Use accessible UI patterns.

Requirements:

- proper labels
- keyboard navigation
- visible focus states
- accessible dialogs
- appropriate ARIA attributes where required
- sufficient contrast
- semantic HTML

Prefer accessible shadcn/ui primitives.

---

# 36. Responsive Design

Desktop-first but fully usable on smaller screens.

Important breakpoints:

Desktop
>= 1280px

Laptop/Tablet
768px–1279px

Mobile
< 768px

The Resume Editor should use:

Desktop:
split screen

Mobile:
Edit / Preview toggle

---

# 37. Autosave

Resume editing should support autosave.

Recommended behavior:

User edits
    |
Debounce approximately 800 ms
    |
Detect changes
    |
PATCH changed data
    |
Show "Saving..."
    |
Show "Saved"

Do not send a network request on every keystroke.

---

# 38. Mock Data

During frontend-first development, use realistic mock data.

Keep it under:

src/data/mockData.ts

Do not spread mock data across components.

When backend APIs are ready, replace mock data through the centralized API layer.

Components should require minimal changes during this transition.

---

# 39. Backend Structure

Use Spring Boot as a modular monolith.

Recommended logical packages:

candidate/
profile/
resume/
reference/
ai/
common/
config/

Do not create microservices.

Do not create unnecessary package nesting.

Example candidate package:

candidate/
    Candidate.java
    CandidateDTO.java
    CandidateRepository.java
    CandidateService.java
    CandidateController.java

---

# 40. Database

Use PostgreSQL.

Core future entities include:

Candidate
CandidateExperience
CandidateEducation
CandidateSkill
CandidateProject

Profile
ProfileField
CandidateProfile
CandidateProfileValue

ReferenceResume
ReferenceJobDescription

TargetJob

Resume
ResumeVersion
ResumeSection

Template

AI generation/cache records

Dynamic values may use PostgreSQL JSONB where appropriate.

Do not create one database column for every possible profession-specific field.

---

# 41. API Design

Use REST.

Suggested base path:

/api

Examples:

GET    /api/candidates
POST   /api/candidates
GET    /api/candidates/{id}
PATCH  /api/candidates/{id}

GET    /api/profiles
POST   /api/profiles
GET    /api/profiles/{id}
PATCH  /api/profiles/{id}

GET    /api/resumes
POST   /api/resumes
GET    /api/resumes/{id}
PATCH  /api/resumes/{id}

GET    /api/references
POST   /api/references

AI endpoints should be task-focused.

Example:

POST /api/ai/resume/summary
POST /api/ai/resume/experience
POST /api/ai/resume/bullet/improve
POST /api/ai/profile/suggest-fields
POST /api/ai/profile/suggest-skills
POST /api/ai/jd/analyze

Final API contracts may evolve during backend implementation.

---

# 42. Error Handling

Frontend errors should be user-friendly.

Do not expose:

- Java stack traces
- database errors
- AI provider errors
- internal prompt details

Backend should return standardized API errors.

Example:

{
  "code": "CANDIDATE_NOT_FOUND",
  "message": "Candidate could not be found."
}

---

# 43. Security

Never commit:

- API keys
- database passwords
- access tokens
- secrets

Use environment variables.

Provide `.env.example`.

Never put real secrets inside `.env.example`.

AI provider keys must exist only in backend configuration.

---

# 44. Coding Standards

## Frontend

Use:

- functional React components
- TypeScript
- clear interfaces/types
- small reusable components
- descriptive variable names
- async/await
- consistent error handling

Avoid:

- `any`
- huge page components
- duplicate UI components
- business logic directly inside JSX
- hard-coded job titles
- direct AI calls
- hard-coded backend URLs

## Backend

Use:

Controller
    |
Service
    |
Repository

Controllers should remain thin.

Business logic belongs in services.

Database access belongs in repositories.

---

# 45. Codex Development Rules

Codex must follow these rules for every implementation task.

1. Read this README before making architectural decisions.

2. Do not redesign the project unless explicitly requested.

3. Do not create unnecessary folders.

4. Do not introduce microservices.

5. Do not hard-code professional designations.

6. Do not fabricate candidate data.

7. Do not make direct AI calls from the frontend.

8. Keep pages thin.

9. Reuse components.

10. Keep API access centralized.

11. Use TypeScript.

12. Avoid `any`.

13. Add loading, empty and error states where appropriate.

14. Preserve responsive behavior.

15. Preserve accessibility.

16. Do not implement future Lead Generation functionality yet.

17. Do not generate empty placeholder files for future features.

18. Before adding a dependency, determine whether the existing stack can solve the requirement.

19. Before creating a new component, check whether an existing component can be reused.

20. Before changing an existing shared component, consider all screens using it.

---

# 46. Codex Task Behavior

For each task, Codex should:

1. Inspect the existing project.

2. Read this README.

3. Identify existing reusable components.

4. Identify the minimum files that need modification.

5. Implement only the requested feature.

6. Keep existing functionality working.

7. Run lint/type checks when available.

8. Fix errors caused by the implementation.

9. Report which files were created or changed.

10. Briefly explain important architectural decisions.

Do not modify unrelated files.

---

# 47. Initial Development Sequence

Build Version 1 in this order.

## Phase 1 — Frontend Foundation

- Create Next.js application
- Configure TypeScript
- Configure Tailwind
- Configure shadcn/ui
- Create application shell
- Create sidebar
- Create header
- Create base UI system
- Create Dashboard

## Phase 2 — Candidates

- Candidate list
- Search/filter
- Add Candidate
- Candidate Details
- Experience
- Education
- Skills
- Projects

## Phase 3 — Profiles

- Profile list
- Add Profile
- Profile Wizard
- Resume Field Selector
- Information Collection Field Builder
- Dynamic Field Renderer
- Skills configuration
- Experience configuration
- Metrics configuration
- Projects configuration

## Phase 4 — Backend Foundation

- Spring Boot
- PostgreSQL
- Candidate APIs
- Profile APIs
- Dynamic field persistence
- Connect frontend to backend

## Phase 5 — References

- Reference Resume upload
- Reference JD entry/upload
- Profile assignment
- Reference processing

## Phase 6 — Resume Generation

- Resume creation wizard
- General resume
- Target JD resume
- AI suggestions
- Structured resume generation

## Phase 7 — Resume Editor

- Live preview
- Section editing
- Bullet editing
- Autosave
- AI actions
- Version history

## Phase 8 — ATS

- ATS checks
- JD matching
- Missing keyword analysis
- Actionable recommendations

## Phase 9 — Templates and Downloads

- ATS Classic
- ATS Compact
- Technical
- Business
- PDF
- DOCX
- TXT

## Phase 10 — Production Readiness

- Authentication
- Error handling
- Responsive QA
- Accessibility QA
- Testing
- Security review
- Performance optimization
- Deployment configuration

---

# 48. Current Development Milestone

We are currently working on:

PHASE 9 - ADVANCED RESUME EDITOR

Build on the completed Phase 8 resume generation engine.

Do NOT refactor or rebuild generation unless a Phase 9 integration requirement requires a minimal change.

Do NOT expose AI provider calls or prompts in the frontend.

Do NOT implement Lead Generation.

This milestone should produce:

- /resumes/{id}/edit advanced editor route
- structured resume content editing
- live resume preview
- desktop split editor/preview layout
- mobile edit/preview toggle
- debounced autosave with revision checks
- unsaved navigation warning
- section hide/show and reorder controls
- bullet add/delete/duplicate/reorder controls
- template and density switching without AI calls
- bounded local undo/redo
- version history preview and restore
- manual version creation
- suggestion-only AI edit endpoint
- fact and number validation for AI suggestions

ATS scoring, exports, authentication, and Lead Generation belong to later phases.

---

# 49. Definition of Done for Frontend Foundation

The first milestone is complete when:

- application starts without errors
- TypeScript compiles
- lint passes
- sidebar navigation works
- Dashboard renders
- Candidates page renders
- Profiles page renders
- layout is responsive
- components are reusable
- mock data is centralized
- no backend is required
- no AI API is required
- no secrets are required
- no unnecessary dependencies were added

---

# 50. Final Architecture Principle

Keep the application simple.

Build only what is currently needed.

Design reusable business concepts rather than designation-specific implementations.

The architecture should support:

Candidate
    |
    +-- Profiles
    |      |
    |      +-- Resumes
    |
    +-- Target Jobs

Version 2 can later extend this to:

Candidate
    |
    +-- Profiles
    |
    +-- Resumes
    |
    +-- Target Jobs
            |
            +-- Leads
            +-- Recruiters
            +-- Companies
            +-- Outreach

Version 1 must not become more complicated simply because Version 2 is planned.

Build Resume Builder well first.

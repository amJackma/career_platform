import type { Candidate, CandidateEducation, CandidateExperience, CandidateProject, CandidateSkill, FieldImportance, IntelligenceItem, JDMatchResult, MatchStatus, ProcessingStatus, Profile, ProfileField, ProfileFieldType, ProfileReferenceType, ReferenceAnalysis, ReferenceInputType, ReferenceRecord, ReferenceStatus, ReferenceType, RelevanceLevel, Resume, ResumeAIEditSuggestion, ResumeBulletContent, ResumeContent, ResumeDocumentData, ResumeExperienceContent, ResumeGenerationPlan, ResumeGenerationResult, ResumeMode, ResumeProjectContent, ResumeStatus, ResumeVersion, RoleIntelligence, Status, TargetJob, TargetJobAnalysis, TargetJobAnalysisStatus } from "@/lib/types";

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function stringValue(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function booleanValue(value: unknown) {
  return typeof value === "boolean" ? value : false;
}

function numberValue(value: unknown) {
  return typeof value === "number" ? value : 0;
}

function stringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function lower<T extends string>(value: unknown, fallback: T): T {
  return (typeof value === "string" ? value.toLowerCase() : fallback) as T;
}

export function toBackendDate(value?: string) {
  if (!value) {
    return undefined;
  }
  return value.length === 7 ? `${value}-01` : value;
}

export function mapCandidate(value: unknown): Candidate {
  const item = asRecord(value);
  const experiences = (Array.isArray(item.experiences) ? item.experiences : []).map(mapExperience);
  const education = (Array.isArray(item.education) ? item.education : []).map(mapEducation);
  const skills = (Array.isArray(item.skills) ? item.skills : []).map(mapSkill);
  const projects = (Array.isArray(item.projects) ? item.projects : []).map(mapProject);
  return {
    id: stringValue(item.id),
    firstName: stringValue(item.firstName),
    lastName: stringValue(item.lastName),
    email: stringValue(item.email),
    phone: stringValue(item.phone),
    location: stringValue(item.location),
    linkedIn: stringValue(item.linkedin) || undefined,
    gitHub: stringValue(item.github) || undefined,
    portfolio: stringValue(item.portfolio) || undefined,
    profileCount: numberValue(item.profileCount),
    resumeCount: numberValue(item.resumeCount),
    updatedAt: stringValue(item.updatedAt).slice(0, 10),
    status: lower<Status>(item.status, "active"),
    experiences,
    education,
    skills,
    projects,
    profileSummaries: [],
    existingResumes: [],
  };
}

function mapExperience(value: unknown): CandidateExperience {
  const item = asRecord(value);
  return {
    id: stringValue(item.id),
    company: stringValue(item.company),
    designation: stringValue(item.designation),
    location: stringValue(item.location),
    startDate: stringValue(item.startDate).slice(0, 7),
    endDate: stringValue(item.endDate).slice(0, 7),
    currentlyWorkingHere: booleanValue(item.currentlyWorking),
    industry: stringValue(item.industry),
    responsibilities: stringValue(item.responsibilities),
    technologies: stringArray(item.technologies),
    projects: stringValue(item.projects),
    achievements: stringValue(item.achievements),
    metrics: stringValue(item.metrics),
    businessImpact: stringValue(item.businessImpact),
    additionalNotes: stringValue(item.additionalNotes),
    factStatus: "VERIFIED",
  };
}

function mapEducation(value: unknown): CandidateEducation {
  const item = asRecord(value);
  return {
    id: stringValue(item.id),
    institution: stringValue(item.institution),
    degree: stringValue(item.degree),
    fieldOfStudy: stringValue(item.fieldOfStudy),
    location: stringValue(item.location),
    startDate: stringValue(item.startDate).slice(0, 7),
    endDate: stringValue(item.endDate).slice(0, 7),
    description: stringValue(item.description),
    factStatus: "VERIFIED",
  };
}

function mapSkill(value: unknown): CandidateSkill {
  const item = asRecord(value);
  return {
    id: stringValue(item.id),
    name: stringValue(item.name),
    category: stringValue(item.category),
    factStatus: "VERIFIED",
  };
}

function mapProject(value: unknown): CandidateProject {
  const item = asRecord(value);
  return {
    id: stringValue(item.id),
    name: stringValue(item.projectName),
    description: stringValue(item.description),
    role: stringValue(item.role),
    startDate: stringValue(item.startDate).slice(0, 7),
    endDate: stringValue(item.endDate).slice(0, 7),
    technologies: stringArray(item.technologies),
    projectUrl: stringValue(item.projectUrl),
    achievements: stringValue(item.achievements),
    metrics: stringValue(item.metrics),
    factStatus: "VERIFIED",
  };
}

export function mapProfile(value: unknown): Profile {
  const item = asRecord(value);
  const fields = (Array.isArray(item.fields) ? item.fields : []).map(mapField);
  const resumeFields = fields.filter((field) => field.displayOnResume);
  const collectionFields = fields.filter((field) => !field.displayOnResume);
  return {
    id: stringValue(item.id),
    candidateId: stringValue(item.candidateId),
    designation: stringValue(item.designation),
    roleFamily: stringValue(item.roleFamily),
    description: stringValue(item.description),
    configuredFieldCount: resumeFields.length,
    collectionFieldCount: collectionFields.length,
    referenceCount: Array.isArray(item.references) ? item.references.length : 0,
    updatedAt: stringValue(item.updatedAt).slice(0, 10),
    status: lower<Status>(item.status, "draft"),
    fields: resumeFields,
    collectionFields,
    skillCategories: [],
    experienceThemes: [],
    metricConfigurations: [],
    projectThemes: [],
    references: (Array.isArray(item.references) ? item.references : []).map((reference) => {
      const record = asRecord(reference);
      return {
        id: stringValue(record.id),
        title: stringValue(record.title) || stringValue(record.name),
        type: lower<ProfileReferenceType>(record.referenceType, "resume"),
        source: stringValue(record.originalFileName) || "Reference Library",
        updatedAt: stringValue(record.createdAt).slice(0, 10),
      };
    }),
    completeness: numberValue(item.completeness),
  };
}

export function mapReference(value: unknown): ReferenceRecord {
  const item = asRecord(value);
  return {
    id: stringValue(item.id),
    referenceType: (stringValue(item.referenceType, "RESUME") as ReferenceType),
    inputType: (stringValue(item.inputType, "FILE") as ReferenceInputType),
    title: stringValue(item.title),
    description: stringValue(item.description) || undefined,
    originalFileName: stringValue(item.originalFileName) || undefined,
    mimeType: stringValue(item.mimeType) || undefined,
    fileSize: numberValue(item.fileSize),
    contentText: stringValue(item.contentText) || undefined,
    company: stringValue(item.company) || undefined,
    role: stringValue(item.role) || undefined,
    suggestedRole: stringValue(item.suggestedRole) || undefined,
    notes: stringValue(item.notes) || undefined,
    status: (stringValue(item.status, "ACTIVE") as ReferenceStatus),
    processingStatus: (stringValue(item.processingStatus, "NOT_PROCESSED") as ProcessingStatus),
    processedAt: stringValue(item.processedAt).slice(0, 10) || undefined,
    processingError: stringValue(item.processingError) || undefined,
    createdAt: stringValue(item.createdAt).slice(0, 10),
    updatedAt: stringValue(item.updatedAt).slice(0, 10),
    profiles: (Array.isArray(item.profiles) ? item.profiles : []).map((profile) => {
      const record = asRecord(profile);
      return {
        id: stringValue(record.id),
        designation: stringValue(record.designation),
        roleFamily: stringValue(record.roleFamily),
        status: lower<Status>(record.status, "draft"),
      };
    }),
  };
}

export function mapReferenceAnalysis(value: unknown): ReferenceAnalysis {
  const item = asRecord(value);
  return {
    id: stringValue(item.id) || undefined,
    referenceId: stringValue(item.referenceId),
    analysisVersion: stringValue(item.analysisVersion),
    contentHash: stringValue(item.contentHash),
    analysis: asAnalysisRecord(item.analysis),
    model: stringValue(item.model) || undefined,
    processedAt: stringValue(item.processedAt).slice(0, 10) || undefined,
  };
}

export function mapRoleIntelligence(value: unknown): RoleIntelligence {
  const item = asRecord(value);
  return {
    id: stringValue(item.id) || undefined,
    profileId: stringValue(item.profileId),
    version: stringValue(item.version),
    status: stringValue(item.status, "ACTIVE") as "ACTIVE" | "STALE",
    generatedAt: stringValue(item.generatedAt).slice(0, 10) || undefined,
    intelligence: asAnalysisRecord(item.intelligence),
    sourceReferenceIds: stringArray(item.sourceReferenceIds),
  };
}

export function mapTargetJob(value: unknown): TargetJob {
  const item = asRecord(value);
  return {
    id: stringValue(item.id),
    candidateId: stringValue(item.candidateId),
    profileId: stringValue(item.profileId),
    company: stringValue(item.company) || undefined,
    position: stringValue(item.position),
    location: stringValue(item.location) || undefined,
    jobUrl: stringValue(item.jobUrl) || undefined,
    jobDescription: stringValue(item.jobDescription),
    contentHash: stringValue(item.contentHash) || undefined,
    analysisStatus: stringValue(item.analysisStatus, "NOT_ANALYZED") as TargetJobAnalysisStatus,
    createdAt: stringValue(item.createdAt).slice(0, 10),
    updatedAt: stringValue(item.updatedAt).slice(0, 10),
  };
}

export function mapTargetJobAnalysis(value: unknown): TargetJobAnalysis {
  const item = asRecord(value);
  return {
    id: stringValue(item.id) || undefined,
    targetJobId: stringValue(item.targetJobId),
    analysisVersion: stringValue(item.analysisVersion),
    contentHash: stringValue(item.contentHash),
    analysis: asTargetAnalysisRecord(item.analysis),
    model: stringValue(item.model) || undefined,
    analyzedAt: stringValue(item.analyzedAt).slice(0, 10) || undefined,
  };
}

export function mapJDMatchResult(value: unknown): JDMatchResult {
  const item = asRecord(value);
  return {
    targetJobId: stringValue(item.targetJobId),
    candidateId: stringValue(item.candidateId),
    profileId: stringValue(item.profileId),
    matchScore: numberValue(item.matchScore),
    strongMatchCount: numberValue(item.strongMatchCount),
    possibleMatchCount: numberValue(item.possibleMatchCount),
    notFoundCount: numberValue(item.notFoundCount),
    requirements: (Array.isArray(item.requirements) ? item.requirements : []).map((value) => {
      const record = asRecord(value);
      return {
        requirement: stringValue(record.requirement),
        status: stringValue(record.status, "NOT_FOUND") as MatchStatus,
        category: stringValue(record.category),
        evidence: stringArray(record.evidence),
        explanation: stringValue(record.explanation),
      };
    }),
    experienceRelevance: mapRelevanceList(item.experienceRelevance),
    projectRelevance: mapRelevanceList(item.projectRelevance),
    warnings: stringArray(item.warnings),
  };
}

export function mapResume(value: unknown): Resume {
  const item = asRecord(value);
  return {
    id: stringValue(item.id),
    candidateId: stringValue(item.candidateId),
    profileId: stringValue(item.profileId),
    targetJobId: stringValue(item.targetJobId) || undefined,
    name: stringValue(item.name),
    mode: stringValue(item.mode, "GENERAL_ROLE") as ResumeMode,
    templateId: stringValue(item.templateId) || undefined,
    updatedAt: stringValue(item.updatedAt).slice(0, 10),
    status: stringValue(item.status, "DRAFT") as ResumeStatus,
    generationError: stringValue(item.generationError) || undefined,
  };
}

export function mapGenerationPlan(value: unknown): ResumeGenerationPlan {
  const item = asRecord(value);
  return {
    id: stringValue(item.id) || undefined,
    resumeId: stringValue(item.resumeId) || undefined,
    candidateId: stringValue(item.candidateId),
    profileId: stringValue(item.profileId),
    targetJobId: stringValue(item.targetJobId) || undefined,
    mode: stringValue(item.mode, "GENERAL_ROLE") as ResumeMode,
    selectedExperienceIds: stringArray(item.selectedExperienceIds),
    selectedProjectIds: stringArray(item.selectedProjectIds),
    selectedSkillIds: stringArray(item.selectedSkillIds),
    selectedSections: stringArray(item.selectedSections),
    templateId: stringValue(item.templateId),
    templateSettings: asPrimitiveRecord(item.templateSettings),
    preferences: asPrimitiveRecord(item.preferences),
    createdAt: stringValue(item.createdAt).slice(0, 10) || undefined,
    updatedAt: stringValue(item.updatedAt).slice(0, 10) || undefined,
  };
}

export function mapResumeContent(value: unknown): ResumeContent {
  const item = asRecord(value);
  return {
    id: stringValue(item.id) || undefined,
    resumeId: stringValue(item.resumeId),
    document: mapResumeDocument(item.document),
    generationVersion: stringValue(item.generationVersion),
    revision: numberValue(item.revision),
    validation: asRecord(item.validation),
    createdAt: stringValue(item.createdAt).slice(0, 10) || undefined,
    updatedAt: stringValue(item.updatedAt).slice(0, 10) || undefined,
  };
}

export function mapResumeGenerationResult(value: unknown): ResumeGenerationResult {
  const item = asRecord(value);
  return {
    resumeId: stringValue(item.resumeId),
    status: stringValue(item.status, "DRAFT") as ResumeStatus,
    content: item.content ? mapResumeContent(item.content) : undefined,
    completedSections: stringArray(item.completedSections),
    errors: (Array.isArray(item.errors) ? item.errors : []).map((error) => {
      const record = asRecord(error);
      return {
        section: stringValue(record.section),
        sourceId: stringValue(record.sourceId) || undefined,
        message: stringValue(record.message),
      };
    }),
    cacheUsed: booleanValue(item.cacheUsed),
  };
}

export function mapResumeVersion(value: unknown): ResumeVersion {
  const item = asRecord(value);
  return {
    id: stringValue(item.id),
    resumeId: stringValue(item.resumeId),
    versionNumber: numberValue(item.versionNumber),
    label: stringValue(item.label),
    createdByType: stringValue(item.createdByType),
    document: mapResumeDocument(item.document),
    createdAt: stringValue(item.createdAt).slice(0, 10) || undefined,
  };
}

export function mapResumeAIEditSuggestion(value: unknown): ResumeAIEditSuggestion {
  const item = asRecord(value);
  return {
    suggestionId: stringValue(item.suggestionId),
    operation: stringValue(item.operation),
    originalText: stringValue(item.originalText),
    suggestedText: stringValue(item.suggestedText),
    sourceFactIds: stringArray(item.sourceFactIds),
    keywordsUsed: stringArray(item.keywordsUsed),
    validationStatus: stringValue(item.validationStatus, "INVALID") as "VALID" | "INVALID",
    validationIssues: stringArray(item.validationIssues),
  };
}

function asAnalysisRecord(value: unknown): Record<string, IntelligenceItem[] | string[] | unknown> {
  return value && typeof value === "object" ? (value as Record<string, IntelligenceItem[] | string[] | unknown>) : {};
}

function asTargetAnalysisRecord(value: unknown): Record<string, string[] | string | unknown> {
  return value && typeof value === "object" ? (value as Record<string, string[] | string | unknown>) : {};
}

function asPrimitiveRecord(value: unknown): Record<string, string | boolean | number> {
  const record = asRecord(value);
  return Object.fromEntries(
    Object.entries(record).filter((entry): entry is [string, string | boolean | number] =>
      ["string", "boolean", "number"].includes(typeof entry[1]),
    ),
  );
}

function mapResumeDocument(value: unknown): ResumeDocumentData {
  const item = asRecord(value);
  return {
    contact: Object.fromEntries(Object.entries(asRecord(item.contact)).map(([key, value]) => [key, stringValue(value)])),
    designation: stringValue(item.designation),
    summary: stringValue(item.summary),
    skills: (Array.isArray(item.skills) ? item.skills : []).map((skill) => {
      const record = asRecord(skill);
      return { name: stringValue(record.name), category: stringValue(record.category) || undefined };
    }),
    experience: (Array.isArray(item.experience) ? item.experience : []).map(mapResumeExperience),
    projects: (Array.isArray(item.projects) ? item.projects : []).map(mapResumeProject),
    education: (Array.isArray(item.education) ? item.education : []).map((entry) =>
      Object.fromEntries(Object.entries(asRecord(entry)).map(([key, value]) => [key, stringValue(value)])),
    ),
    certifications: stringArray(item.certifications),
    customSections: (Array.isArray(item.customSections) ? item.customSections : []).map((entry) => asRecord(entry) as Record<string, string | string[]>),
    template: asRecord(item.template),
    generationVersion: stringValue(item.generationVersion) || undefined,
    sectionOrder: stringArray(item.sectionOrder),
    sectionVisibility: Object.fromEntries(
      Object.entries(asRecord(item.sectionVisibility)).filter((entry): entry is [string, boolean] => typeof entry[1] === "boolean"),
    ),
  };
}

function mapResumeExperience(value: unknown): ResumeExperienceContent {
  const item = asRecord(value);
  return {
    id: stringValue(item.id),
    company: stringValue(item.company),
    designation: stringValue(item.designation),
    location: stringValue(item.location) || undefined,
    startDate: stringValue(item.startDate) || undefined,
    endDate: stringValue(item.endDate) || undefined,
    currentlyWorking: booleanValue(item.currentlyWorking),
    bullets: mapBullets(item.bullets),
  };
}

function mapResumeProject(value: unknown): ResumeProjectContent {
  const item = asRecord(value);
  return {
    id: stringValue(item.id),
    name: stringValue(item.name),
    description: stringValue(item.description) || undefined,
    technologies: stringArray(item.technologies),
    bullets: mapBullets(item.bullets),
  };
}

function mapBullets(value: unknown): ResumeBulletContent[] {
  return (Array.isArray(value) ? value : []).map((bullet) => {
    const item = asRecord(bullet);
    return {
      text: stringValue(item.text),
      sourceFactIds: stringArray(item.sourceFactIds),
      keywordsUsed: stringArray(item.keywordsUsed),
    };
  });
}

function mapRelevanceList(value: unknown) {
  return (Array.isArray(value) ? value : []).map((item) => {
    const record = asRecord(item);
    return {
      id: stringValue(record.id),
      title: stringValue(record.title),
      relevance: stringValue(record.relevance, "LOW") as RelevanceLevel,
      matches: stringArray(record.matches),
    };
  });
}

function mapField(value: unknown): ProfileField {
  const item = asRecord(value);
  const fieldGroup = stringValue(item.fieldGroup);
  return {
    id: stringValue(item.id),
    fieldKey: stringValue(item.fieldKey),
    label: stringValue(item.label),
    fieldType: lower<ProfileFieldType>(item.fieldType, "text"),
    required: booleanValue(item.required),
    displayOnResume: fieldGroup === "RESUME_OUTPUT" || booleanValue(item.displayOnResume),
    useForAI: booleanValue(item.useForAI),
    importance: lower<FieldImportance>(item.importance, "medium"),
    options: stringArray(item.options),
    order: numberValue(item.sortOrder),
    section: fieldGroup === "INFORMATION_COLLECTION" ? "collection" : "content",
  };
}

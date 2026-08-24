export type Status = "active" | "draft" | "review" | "archived";
export type FactStatus = "VERIFIED" | "SUGGESTED" | "NEEDS_CONFIRMATION";
export type ReferenceType = "RESUME" | "JOB_DESCRIPTION";
export type ReferenceInputType = "FILE" | "PASTED";
export type ReferenceStatus = "ACTIVE" | "ARCHIVED";
export type ProcessingStatus = "NOT_PROCESSED" | "PROCESSING" | "PROCESSED" | "FAILED";
export type ResumeMode = "GENERAL_ROLE" | "TARGET_JD" | "REFERENCE_INSPIRED" | "EXISTING_RESUME_IMPROVEMENT";
export type ResumeStatus = "DRAFT" | "READY_TO_GENERATE" | "GENERATING" | "GENERATION_FAILED" | "GENERATED" | "EDITING" | "FINAL";
export type TargetJobAnalysisStatus = "NOT_ANALYZED" | "ANALYZING" | "ANALYZED" | "FAILED";
export type MatchStatus = "VERIFIED_MATCH" | "POSSIBLE_MATCH" | "NOT_FOUND";
export type RelevanceLevel = "HIGH" | "MEDIUM" | "LOW";

export interface CandidateExperience {
  id: string;
  company: string;
  designation: string;
  location?: string;
  startDate: string;
  endDate?: string;
  currentlyWorkingHere: boolean;
  industry?: string;
  responsibilities?: string;
  technologies: string[];
  projects?: string;
  achievements?: string;
  metrics?: string;
  businessImpact?: string;
  additionalNotes?: string;
  factStatus: FactStatus;
}

export interface CandidateEducation {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  factStatus: FactStatus;
}

export interface CandidateSkill {
  id: string;
  name: string;
  category?: string;
  factStatus: FactStatus;
}

export interface CandidateProject {
  id: string;
  name: string;
  description?: string;
  role?: string;
  startDate?: string;
  endDate?: string;
  technologies: string[];
  projectUrl?: string;
  achievements?: string;
  metrics?: string;
  factStatus: FactStatus;
}

export interface CandidateProfileSummary {
  id: string;
  designation: string;
  resumeCount: number;
  status: Status;
}

export interface ExistingResume {
  id: string;
  fileName: string;
  fileType: "PDF" | "DOCX";
  uploadedAt: string;
}

export interface Candidate {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  location: string;
  linkedIn?: string;
  gitHub?: string;
  portfolio?: string;
  profileCount: number;
  resumeCount: number;
  updatedAt: string;
  status: Status;
  experiences: CandidateExperience[];
  education: CandidateEducation[];
  skills: CandidateSkill[];
  projects: CandidateProject[];
  profileSummaries: CandidateProfileSummary[];
  existingResumes: ExistingResume[];
}

export type ProfileFieldType =
  | "text"
  | "textarea"
  | "number"
  | "percentage"
  | "currency"
  | "date"
  | "date_range"
  | "boolean"
  | "select"
  | "multi_select"
  | "tags"
  | "url";

export type FieldImportance = "low" | "medium" | "high" | "critical";

export interface ProfileField {
  id: string;
  fieldKey: string;
  label: string;
  fieldType: ProfileFieldType;
  required: boolean;
  displayOnResume: boolean;
  useForAI: boolean;
  importance: FieldImportance;
  options?: string[];
  order: number;
  section?: "contact" | "content" | "custom" | "collection";
}

export interface ProfileSkill {
  id: string;
  name: string;
  importance: FieldImportance;
  priority: "required" | "preferred";
}

export interface ProfileSkillCategory {
  id: string;
  name: string;
  skills: ProfileSkill[];
}

export interface ExperienceTheme {
  id: string;
  name: string;
  description?: string;
  importance: FieldImportance;
}

export type MetricUnitType = "number" | "percentage" | "currency" | "duration" | "ratio" | "text";

export interface MetricConfiguration {
  id: string;
  name: string;
  description?: string;
  importance: FieldImportance;
  unitType: MetricUnitType;
}

export interface ProjectTheme {
  id: string;
  name: string;
  description?: string;
  recommendedTechnologies: string[];
  importance: FieldImportance;
}

export type ProfileReferenceType = "resume" | "job_description";

export interface ProfileReference {
  id: string;
  title: string;
  type: ProfileReferenceType;
  source: string;
  updatedAt: string;
}

export interface ReferenceProfileSummary {
  id: string;
  designation: string;
  roleFamily?: string;
  status: Status;
}

export interface ReferenceRecord {
  id: string;
  referenceType: ReferenceType;
  inputType: ReferenceInputType;
  title: string;
  description?: string;
  originalFileName?: string;
  mimeType?: string;
  fileSize?: number;
  contentText?: string;
  company?: string;
  role?: string;
  suggestedRole?: string;
  notes?: string;
  status: ReferenceStatus;
  processingStatus: ProcessingStatus;
  processedAt?: string;
  processingError?: string;
  createdAt: string;
  updatedAt: string;
  profiles: ReferenceProfileSummary[];
}

export interface IntelligenceItem {
  name: string;
  category?: string;
  frequency?: number;
  sourceCount?: number;
  importance?: string;
  sourceReferenceIds?: string[];
}

export interface ReferenceAnalysis {
  id?: string;
  referenceId: string;
  analysisVersion: string;
  contentHash: string;
  analysis: Record<string, IntelligenceItem[] | string[] | unknown>;
  model?: string;
  processedAt?: string;
}

export interface RoleIntelligence {
  id?: string;
  profileId: string;
  version: string;
  status: "ACTIVE" | "STALE";
  generatedAt?: string;
  intelligence: Record<string, IntelligenceItem[] | string[] | unknown>;
  sourceReferenceIds: string[];
}

export interface TargetJob {
  id: string;
  candidateId: string;
  profileId: string;
  company?: string;
  position: string;
  location?: string;
  jobUrl?: string;
  jobDescription: string;
  contentHash?: string;
  analysisStatus: TargetJobAnalysisStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TargetJobAnalysis {
  id?: string;
  targetJobId: string;
  analysisVersion: string;
  contentHash: string;
  analysis: Record<string, string[] | string | unknown>;
  model?: string;
  analyzedAt?: string;
}

export interface RequirementMatch {
  requirement: string;
  status: MatchStatus;
  category: string;
  evidence: string[];
  explanation: string;
}

export interface RelevanceItem {
  id: string;
  title: string;
  relevance: RelevanceLevel;
  matches: string[];
}

export interface JDMatchResult {
  targetJobId: string;
  candidateId: string;
  profileId: string;
  matchScore: number;
  strongMatchCount: number;
  possibleMatchCount: number;
  notFoundCount: number;
  requirements: RequirementMatch[];
  experienceRelevance: RelevanceItem[];
  projectRelevance: RelevanceItem[];
  warnings: string[];
}

export interface Profile {
  id: string;
  candidateId: string;
  designation: string;
  roleFamily: string;
  description?: string;
  configuredFieldCount: number;
  collectionFieldCount: number;
  referenceCount: number;
  updatedAt: string;
  status: Status;
  fields: ProfileField[];
  collectionFields: ProfileField[];
  skillCategories: ProfileSkillCategory[];
  experienceThemes: ExperienceTheme[];
  metricConfigurations: MetricConfiguration[];
  projectThemes: ProjectTheme[];
  references: ProfileReference[];
  completeness: number;
}

export interface Resume {
  id: string;
  candidateId: string;
  profileId: string;
  targetJobId?: string;
  name: string;
  mode: ResumeMode;
  templateId?: string;
  targetCompany?: string;
  updatedAt: string;
  status: ResumeStatus;
  generationError?: string;
}

export interface ResumeBulletContent {
  text: string;
  sourceFactIds: string[];
  keywordsUsed: string[];
}

export interface ResumeExperienceContent {
  id: string;
  company: string;
  designation: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  currentlyWorking?: boolean;
  bullets: ResumeBulletContent[];
}

export interface ResumeProjectContent {
  id: string;
  name: string;
  description?: string;
  technologies: string[];
  bullets: ResumeBulletContent[];
}

export interface ResumeDocumentData {
  contact: Record<string, string>;
  designation: string;
  summary: string;
  skills: Array<{ name: string; category?: string }>;
  experience: ResumeExperienceContent[];
  projects: ResumeProjectContent[];
  education: Array<Record<string, string>>;
  certifications: string[];
  customSections: Array<Record<string, string | string[]>>;
  template?: Record<string, unknown>;
  generationVersion?: string;
  sectionOrder?: string[];
  sectionVisibility?: Record<string, boolean>;
}

export interface ResumeContent {
  id?: string;
  resumeId: string;
  document: ResumeDocumentData;
  generationVersion: string;
  revision: number;
  validation: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
}

export interface ResumeGenerationSectionError {
  section: string;
  sourceId?: string;
  message: string;
}

export interface ResumeGenerationResult {
  resumeId: string;
  status: ResumeStatus;
  content?: ResumeContent;
  completedSections: string[];
  errors: ResumeGenerationSectionError[];
  cacheUsed: boolean;
}

export interface ResumeVersion {
  id: string;
  resumeId: string;
  versionNumber: number;
  label: string;
  createdByType: string;
  document: ResumeDocumentData;
  createdAt?: string;
}

export interface ResumeAIEditSuggestion {
  suggestionId: string;
  operation: string;
  originalText: string;
  suggestedText: string;
  sourceFactIds: string[];
  keywordsUsed: string[];
  validationStatus: "VALID" | "INVALID";
  validationIssues: string[];
}

export interface ResumeGenerationPlan {
  id?: string;
  resumeId?: string;
  candidateId: string;
  profileId: string;
  targetJobId?: string;
  mode: ResumeMode;
  selectedExperienceIds: string[];
  selectedProjectIds: string[];
  selectedSkillIds: string[];
  selectedSections: string[];
  templateId: string;
  templateSettings: Record<string, string | boolean | number>;
  preferences: Record<string, string | boolean | number>;
  createdAt?: string;
  updatedAt?: string;
}

export interface DashboardMetric {
  label: string;
  value: string;
  helper: string;
}

export interface NavigationItem {
  label: string;
  href: string;
}

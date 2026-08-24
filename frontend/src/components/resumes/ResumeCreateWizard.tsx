"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ClipboardCheck, Save, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { candidates, mockJDMatch, mockTargetJobAnalysis, profiles } from "@/data/mockData";
import { resumeApi, targetJobApi } from "@/lib/api";
import { mapJDMatchResult, mapResume, mapTargetJob, mapTargetJobAnalysis } from "@/lib/api-mappers";
import { cn } from "@/lib/utils";
import type { Candidate, JDMatchResult, Profile, ResumeGenerationPlan, ResumeMode, TargetJob, TargetJobAnalysis } from "@/lib/types";

const templates = [
  { id: "ats-classic", name: "ATS Classic", helper: "Balanced single-column resume for most roles." },
  { id: "ats-compact", name: "ATS Compact", helper: "Dense layout for experienced candidates." },
  { id: "technical", name: "Technical", helper: "Recommended for engineering and systems-focused profiles." },
  { id: "business", name: "Business", helper: "Clear layout for finance, operations, product, and marketing." },
];

const modeCards: Array<{ mode: ResumeMode; title: string; description: string; enabled: boolean }> = [
  { mode: "GENERAL_ROLE", title: "General Role", description: "Create a strong resume for this professional profile.", enabled: true },
  { mode: "TARGET_JD", title: "Target Job", description: "Tailor the resume to a specific job description.", enabled: true },
  { mode: "REFERENCE_INSPIRED", title: "Reference Inspired", description: "Use selected references for additional guidance.", enabled: false },
  { mode: "EXISTING_RESUME_IMPROVEMENT", title: "Existing Resume Improvement", description: "Improve an existing candidate resume.", enabled: false },
];

type StepKey = "candidate" | "profile" | "mode" | "target" | "analysis" | "match" | "content" | "template" | "review";

interface TargetJobForm {
  company: string;
  position: string;
  location: string;
  jobUrl: string;
  jobDescription: string;
}

const emptyTargetJob: TargetJobForm = { company: "", position: "", location: "", jobUrl: "", jobDescription: "" };

export function ResumeCreateWizard() {
  const [stepIndex, setStepIndex] = useState(0);
  const [query, setQuery] = useState("");
  const [selectedCandidateId, setSelectedCandidateId] = useState(candidates[0]?.id ?? "");
  const [selectedProfileId, setSelectedProfileId] = useState("");
  const [mode, setMode] = useState<ResumeMode>("GENERAL_ROLE");
  const [targetJobForm, setTargetJobForm] = useState<TargetJobForm>(emptyTargetJob);
  const [targetJob, setTargetJob] = useState<TargetJob | undefined>();
  const [analysis, setAnalysis] = useState<TargetJobAnalysis | undefined>();
  const [matchResult, setMatchResult] = useState<JDMatchResult | undefined>();
  const [selectedTemplateId, setSelectedTemplateId] = useState("ats-classic");
  const [selectedExperienceIds, setSelectedExperienceIds] = useState<string[]>([]);
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);
  const [selectedSections, setSelectedSections] = useState<string[]>([]);
  const [resumeName, setResumeName] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  const selectedCandidate = candidates.find((candidate) => candidate.id === selectedCandidateId);
  const candidateProfiles = profiles.filter((profile) => profile.candidateId === selectedCandidateId);
  const selectedProfile = candidateProfiles.find((profile) => profile.id === selectedProfileId) ?? candidateProfiles[0];
  const activeSteps = useMemo<StepKey[]>(() => {
    const base: StepKey[] = ["candidate", "profile", "mode"];
    if (mode === "TARGET_JD") {
      base.push("target", "analysis", "match");
    }
    base.push("content", "template", "review");
    return base;
  }, [mode]);
  const currentStep = activeSteps[Math.min(stepIndex, activeSteps.length - 1)];

  const visibleCandidates = candidates.filter((candidate) =>
    `${candidate.firstName} ${candidate.lastName} ${candidate.location}`.toLowerCase().includes(query.toLowerCase()),
  );

  function selectCandidate(candidate: Candidate) {
    if (candidate.id !== selectedCandidateId && (selectedProfileId || selectedExperienceIds.length || selectedSkillIds.length)) {
      setNotice("Candidate changed. Profile and resume-specific selections were reset so IDs cannot cross candidates.");
    }
    setSelectedCandidateId(candidate.id);
    const nextProfile = profiles.find((profile) => profile.candidateId === candidate.id);
    setSelectedProfileId(nextProfile?.id ?? "");
    setSelectedExperienceIds(candidate.experiences.map((experience) => experience.id));
    setSelectedProjectIds(candidate.projects.map((project) => project.id));
    setSelectedSkillIds(candidate.skills.filter((skill) => skill.factStatus === "VERIFIED").map((skill) => skill.id));
  }

  function selectProfile(profile: Profile) {
    if (profile.id !== selectedProfileId) {
      setNotice("Profile changed. Profile fields and role guidance were reloaded for this resume plan.");
    }
    setSelectedProfileId(profile.id);
    setSelectedSections(profile.fields.filter((field) => field.displayOnResume).map((field) => field.label));
  }

  async function analyzeTargetJob() {
    if (!selectedCandidate || !selectedProfile || !targetJobForm.position || !targetJobForm.jobDescription) {
      setNotice("Position and job description are required before analysis.");
      return;
    }
    setNotice("Analyzing target JD...");
    try {
      const created = mapTargetJob(
        await targetJobApi.create({
          candidateId: selectedCandidate.id,
          profileId: selectedProfile.id,
          ...targetJobForm,
        }),
      );
      const analyzed = mapTargetJobAnalysis(await targetJobApi.analyze(created.id));
      const matched = mapJDMatchResult(await targetJobApi.match(created.id, { candidateId: selectedCandidate.id, profileId: selectedProfile.id }));
      setTargetJob(created);
      setAnalysis(analyzed);
      setMatchResult(matched);
      setNotice("Target JD analyzed and matched against verified candidate facts.");
    } catch {
      setTargetJob({
        id: "target-job-local",
        candidateId: selectedCandidate.id,
        profileId: selectedProfile.id,
        ...targetJobForm,
        analysisStatus: "ANALYZED",
        createdAt: new Date().toISOString().slice(0, 10),
        updatedAt: new Date().toISOString().slice(0, 10),
      });
      setAnalysis(mockTargetJobAnalysis);
      setMatchResult(mockJDMatch);
      setNotice("Backend unavailable. Showing deterministic mock JD analysis from centralized data.");
    }
  }

  async function saveDraft() {
    if (!selectedCandidate || !selectedProfile) {
      setNotice("Select a candidate and profile before saving.");
      return;
    }
    setSaving(true);
    const name = resumeName || suggestedName(selectedCandidate, selectedProfile, mode, targetJobForm);
    const plan: ResumeGenerationPlan = {
      candidateId: selectedCandidate.id,
      profileId: selectedProfile.id,
      targetJobId: targetJob?.id,
      mode,
      selectedExperienceIds,
      selectedProjectIds,
      selectedSkillIds,
      selectedSections,
      templateId: selectedTemplateId,
      templateSettings: { pageLength: "Auto", density: "Comfortable", font: "Inter", fontSize: 10, sectionSpacing: "Standard" },
      preferences: { emphasizeTechnicalDepth: true, emphasizeBusinessImpact: true },
    };
    try {
      const resume = mapResume(
        await resumeApi.create({
          candidateId: plan.candidateId,
          profileId: plan.profileId,
          targetJobId: mode === "TARGET_JD" ? plan.targetJobId : undefined,
          name,
          mode,
          templateId: selectedTemplateId,
          status: "DRAFT",
        }),
      );
      await resumeApi.saveGenerationPlan(resume.id, plan);
      setNotice("Resume draft and generation plan saved. It is ready for the next generation phase.");
    } catch {
      setNotice("Backend unavailable. Draft context is prepared locally for review, but was not persisted.");
    } finally {
      setSaving(false);
    }
  }

  function next() {
    if (currentStep === "profile" && selectedProfile) {
      selectProfile(selectedProfile);
    }
    setStepIndex((value) => Math.min(value + 1, activeSteps.length - 1));
  }

  function back() {
    setStepIndex((value) => Math.max(value - 1, 0));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link href="/resumes" className="mb-2 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-950">
            <ArrowLeft className="h-4 w-4" />
            Resumes
          </Link>
          <h1 className="text-2xl font-semibold tracking-normal text-slate-950">Create Resume</h1>
          <p className="mt-1 text-sm text-slate-500">Build the approved context for a future resume generation.</p>
        </div>
        <Button onClick={saveDraft} disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Draft"}
        </Button>
      </div>

      {notice ? <div className="rounded-md border bg-white px-3 py-2 text-sm text-slate-700 shadow-sm">{notice}</div> : null}

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="rounded-lg border bg-white p-3 shadow-sm">
          <div className="space-y-1">
            {activeSteps.map((step, index) => (
              <button
                key={step}
                type="button"
                onClick={() => setStepIndex(index)}
                className={cn(
                  "flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  index === stepIndex ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100",
                )}
              >
                <span>{stepLabel(step)}</span>
                {index < stepIndex ? <Check className="h-4 w-4" /> : <span className="text-xs">{index + 1}</span>}
              </button>
            ))}
          </div>
        </aside>

        <main className="space-y-4">
          {currentStep === "candidate" ? (
            <Card>
              <CardHeader>
                <CardTitle>Who is this resume for?</CardTitle>
                <CardDescription>Select an existing candidate. Candidate creation stays in the Candidates workspace.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input className="pl-9" placeholder="Search candidates" value={query} onChange={(event) => setQuery(event.target.value)} />
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {visibleCandidates.map((candidate) => (
                    <SelectionCard key={candidate.id} selected={candidate.id === selectedCandidateId} onClick={() => selectCandidate(candidate)}>
                      <div className="font-medium text-slate-950">{candidate.firstName} {candidate.lastName}</div>
                      <div className="text-sm text-slate-500">{candidate.location}</div>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
                        <Badge variant="muted">{candidate.profileCount} profiles</Badge>
                        <Badge variant="muted">{candidate.experiences.length} experiences</Badge>
                        <Badge variant="muted">{candidate.skills.length} skills</Badge>
                      </div>
                    </SelectionCard>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}

          {currentStep === "profile" ? (
            <Card>
              <CardHeader>
                <CardTitle>What role are you targeting?</CardTitle>
                <CardDescription>Only profiles belonging to the selected candidate are shown.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2">
                {candidateProfiles.map((profile) => (
                  <SelectionCard key={profile.id} selected={profile.id === selectedProfile?.id} onClick={() => selectProfile(profile)}>
                    <div className="font-medium text-slate-950">{profile.designation}</div>
                    <div className="text-sm text-slate-500">{profile.roleFamily}</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge variant="muted">{profile.completeness}% complete</Badge>
                      <Badge variant={profile.referenceCount > 0 ? "success" : "warning"}>
                        {profile.referenceCount > 0 ? "Role Intelligence Ready" : "Role Intelligence Optional"}
                      </Badge>
                    </div>
                  </SelectionCard>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {currentStep === "mode" ? (
            <Card>
              <CardHeader>
                <CardTitle>Choose resume mode</CardTitle>
                <CardDescription>General Role and Target Job are fully configurable in this phase.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2">
                {modeCards.map((card) => (
                  <SelectionCard key={card.mode} selected={mode === card.mode} disabled={!card.enabled} onClick={() => card.enabled && setMode(card.mode)}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium text-slate-950">{card.title}</div>
                        <p className="mt-1 text-sm text-slate-500">{card.description}</p>
                      </div>
                      {!card.enabled ? <Badge variant="muted">Later step</Badge> : null}
                    </div>
                  </SelectionCard>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {currentStep === "target" ? (
            <Card>
              <CardHeader>
                <CardTitle>Target Job</CardTitle>
                <CardDescription>Paste the specific job description. This is separate from reusable reference JDs.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <Field label="Company" value={targetJobForm.company} onChange={(value) => setTargetJobForm({ ...targetJobForm, company: value })} />
                <Field label="Position" required value={targetJobForm.position} onChange={(value) => setTargetJobForm({ ...targetJobForm, position: value })} />
                <Field label="Location" value={targetJobForm.location} onChange={(value) => setTargetJobForm({ ...targetJobForm, location: value })} />
                <Field label="Job URL" value={targetJobForm.jobUrl} onChange={(value) => setTargetJobForm({ ...targetJobForm, jobUrl: value })} />
                <label className="space-y-1 md:col-span-2">
                  <span className="text-sm font-medium text-slate-700">Job Description *</span>
                  <Textarea rows={10} value={targetJobForm.jobDescription} onChange={(event) => setTargetJobForm({ ...targetJobForm, jobDescription: event.target.value })} />
                </label>
              </CardContent>
            </Card>
          ) : null}

          {currentStep === "analysis" ? (
            <AnalysisStep analysis={analysis} targetJobForm={targetJobForm} onAnalyze={analyzeTargetJob} />
          ) : null}

          {currentStep === "match" ? (
            <MatchStep matchResult={matchResult} />
          ) : null}

          {currentStep === "content" && selectedCandidate && selectedProfile ? (
            <ContentStep
              candidate={selectedCandidate}
              profile={selectedProfile}
              selectedExperienceIds={selectedExperienceIds}
              selectedProjectIds={selectedProjectIds}
              selectedSkillIds={selectedSkillIds}
              selectedSections={selectedSections}
              setSelectedExperienceIds={setSelectedExperienceIds}
              setSelectedProjectIds={setSelectedProjectIds}
              setSelectedSkillIds={setSelectedSkillIds}
              setSelectedSections={setSelectedSections}
              matchResult={matchResult}
            />
          ) : null}

          {currentStep === "template" ? (
            <Card>
              <CardHeader>
                <CardTitle>Select template</CardTitle>
                <CardDescription>Template changes do not trigger AI calls.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2">
                {templates.map((template) => (
                  <SelectionCard key={template.id} selected={selectedTemplateId === template.id} onClick={() => setSelectedTemplateId(template.id)}>
                    <div className="font-medium text-slate-950">{template.name}</div>
                    <div className="mt-1 text-sm text-slate-500">{template.helper}</div>
                    {template.id === "technical" && selectedProfile?.roleFamily?.toLowerCase().includes("engineering") ? (
                      <Badge className="mt-3" variant="success">Recommended</Badge>
                    ) : null}
                  </SelectionCard>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {currentStep === "review" && selectedCandidate && selectedProfile ? (
            <ReviewStep
              candidate={selectedCandidate}
              profile={selectedProfile}
              mode={mode}
              targetJobForm={targetJobForm}
              matchResult={matchResult}
              selectedExperienceIds={selectedExperienceIds}
              selectedProjectIds={selectedProjectIds}
              selectedSkillIds={selectedSkillIds}
              selectedSections={selectedSections}
              selectedTemplateId={selectedTemplateId}
              resumeName={resumeName || suggestedName(selectedCandidate, selectedProfile, mode, targetJobForm)}
              setResumeName={setResumeName}
            />
          ) : null}

          <div className="flex justify-between">
            <Button variant="outline" onClick={back} disabled={stepIndex === 0}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <Button onClick={next} disabled={stepIndex >= activeSteps.length - 1}>
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </main>
      </div>
    </div>
  );
}

function SelectionCard({ children, selected, disabled, onClick }: { children: ReactNode; selected?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "rounded-lg border bg-white p-4 text-left shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
        selected ? "border-slate-950 ring-1 ring-slate-950" : "border-slate-200 hover:border-slate-300",
      )}
    >
      {children}
    </button>
  );
}

function Field({ label, value, required, onChange }: { label: string; value: string; required?: boolean; onChange: (value: string) => void }) {
  return (
    <label className="space-y-1">
      <span className="text-sm font-medium text-slate-700">{label}{required ? " *" : ""}</span>
      <Input value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function AnalysisStep({ analysis, targetJobForm, onAnalyze }: { analysis?: TargetJobAnalysis; targetJobForm: TargetJobForm; onAnalyze: () => void }) {
  const data = analysis?.analysis;
  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle>JD Analysis</CardTitle>
          <CardDescription>Structured target job requirements. Raw JSON stays hidden.</CardDescription>
        </div>
        <Button onClick={onAnalyze}>
          <ClipboardCheck className="h-4 w-4" />
          Analyze Target JD
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-md border bg-slate-50 p-3">
          <div className="font-medium text-slate-950">{targetJobForm.position || stringValue(data?.jobTitle) || "Target Job"}</div>
          <div className="text-sm text-slate-500">{targetJobForm.company || "Company not provided"}</div>
        </div>
        {data ? (
          <div className="grid gap-3 md:grid-cols-2">
            <PillGroup title="Required Skills" values={arrayValue(data.requiredSkills)} />
            <PillGroup title="Preferred Skills" values={arrayValue(data.preferredSkills)} />
            <PillGroup title="Technologies" values={arrayValue(data.technologies)} />
            <PillGroup title="Core Responsibilities" values={arrayValue(data.responsibilities)} />
            <PillGroup title="Experience Themes" values={arrayValue(data.experienceThemes)} />
            <PillGroup title="Keywords" values={arrayValue(data.keywords)} />
            <PillGroup title="Education / Certifications" values={[...arrayValue(data.educationRequirements), ...arrayValue(data.certificationRequirements)]} />
            <PillGroup title="Seniority" values={[stringValue(data.seniority)].filter(Boolean)} />
          </div>
        ) : (
          <div className="rounded-md border border-dashed p-8 text-center text-sm text-slate-500">Run analysis after entering a target JD.</div>
        )}
      </CardContent>
    </Card>
  );
}

function MatchStep({ matchResult }: { matchResult?: JDMatchResult }) {
  if (!matchResult) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Candidate Match</CardTitle>
          <CardDescription>Analyze the target JD first to compare requirements against verified candidate facts.</CardDescription>
        </CardHeader>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Candidate Match</CardTitle>
        <CardDescription>JD Match is not an ATS score. Missing skills are not added automatically.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-4">
          <Metric label="Job Match" value={`${matchResult.matchScore}%`} />
          <Metric label="Strong Matches" value={String(matchResult.strongMatchCount)} />
          <Metric label="Possible Matches" value={String(matchResult.possibleMatchCount)} />
          <Metric label="Not Found" value={String(matchResult.notFoundCount)} />
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {(["VERIFIED_MATCH", "POSSIBLE_MATCH", "NOT_FOUND"] as const).map((status) => (
            <div key={status} className="rounded-md border p-3">
              <div className="mb-2 text-sm font-medium text-slate-950">{statusLabel(status)}</div>
              <div className="space-y-2">
                {matchResult.requirements.filter((item) => item.status === status).map((item) => (
                  <div key={`${status}-${item.requirement}`} className="rounded-md bg-slate-50 p-2 text-sm">
                    <div className="font-medium text-slate-800">{item.requirement}</div>
                    <div className="text-xs text-slate-500">{item.explanation}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        {matchResult.warnings.map((warning) => (
          <div key={warning} className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{warning}</div>
        ))}
      </CardContent>
    </Card>
  );
}

function ContentStep(props: {
  candidate: Candidate;
  profile: Profile;
  selectedExperienceIds: string[];
  selectedProjectIds: string[];
  selectedSkillIds: string[];
  selectedSections: string[];
  setSelectedExperienceIds: (ids: string[]) => void;
  setSelectedProjectIds: (ids: string[]) => void;
  setSelectedSkillIds: (ids: string[]) => void;
  setSelectedSections: (ids: string[]) => void;
  matchResult?: JDMatchResult;
}) {
  const notVerified = props.matchResult?.requirements.filter((item) => item.status === "NOT_FOUND").map((item) => item.requirement) ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Content Selection</CardTitle>
        <CardDescription>Selections affect this resume only. Candidate facts and profile defaults are not modified.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 lg:grid-cols-2">
        <Checklist title="Experiences to include" items={props.candidate.experiences.map((item) => ({ id: item.id, label: `${item.company} - ${item.designation}` }))} selected={props.selectedExperienceIds} onChange={props.setSelectedExperienceIds} />
        <Checklist title="Projects to include" items={props.candidate.projects.map((item) => ({ id: item.id, label: item.name }))} selected={props.selectedProjectIds} onChange={props.setSelectedProjectIds} />
        <Checklist title="Verified skills to emphasize" items={props.candidate.skills.filter((skill) => skill.factStatus === "VERIFIED").map((item) => ({ id: item.id, label: item.name }))} selected={props.selectedSkillIds} onChange={props.setSelectedSkillIds} />
        <Checklist title="Resume sections" items={props.profile.fields.map((field) => ({ id: field.label, label: field.label }))} selected={props.selectedSections} onChange={props.setSelectedSections} />
        {notVerified.length ? (
          <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 lg:col-span-2">
            Not verified: {notVerified.join(", ")}. These are not selectable as resume skills unless confirmed as candidate facts in a later flow.
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function ReviewStep(props: {
  candidate: Candidate;
  profile: Profile;
  mode: ResumeMode;
  targetJobForm: TargetJobForm;
  matchResult?: JDMatchResult;
  selectedExperienceIds: string[];
  selectedProjectIds: string[];
  selectedSkillIds: string[];
  selectedSections: string[];
  selectedTemplateId: string;
  resumeName: string;
  setResumeName: (value: string) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Review Generation Context</CardTitle>
        <CardDescription>This saves a generation plan. It does not generate final resume content.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Field label="Resume Name" value={props.resumeName} onChange={props.setResumeName} />
        <div className="grid gap-3 md:grid-cols-2">
          <Summary label="Candidate" value={`${props.candidate.firstName} ${props.candidate.lastName}`} />
          <Summary label="Profile" value={props.profile.designation} />
          <Summary label="Mode" value={props.mode.replaceAll("_", " ")} />
          <Summary label="Target Job" value={props.mode === "TARGET_JD" ? `${props.targetJobForm.company || "Company"} - ${props.targetJobForm.position}` : "Not required"} />
          <Summary label="Match Summary" value={props.matchResult ? `${props.matchResult.matchScore}% JD Match, ${props.matchResult.notFoundCount} not verified` : "Not analyzed"} />
          <Summary label="Template" value={props.selectedTemplateId} />
          <Summary label="Selected Experience" value={`${props.selectedExperienceIds.length} entries`} />
          <Summary label="Selected Projects" value={`${props.selectedProjectIds.length} projects`} />
          <Summary label="Selected Skills" value={`${props.selectedSkillIds.length} verified skills`} />
          <Summary label="Sections" value={props.selectedSections.join(", ") || "No sections selected"} />
          <Summary label="Role Intelligence" value={props.profile.referenceCount > 0 ? "Ready" : "Optional / not blocking"} />
        </div>
      </CardContent>
    </Card>
  );
}

function Checklist({ title, items, selected, onChange }: { title: string; items: Array<{ id: string; label: string }>; selected: string[]; onChange: (ids: string[]) => void }) {
  return (
    <div className="rounded-md border p-3">
      <div className="mb-2 text-sm font-medium text-slate-950">{title}</div>
      <div className="space-y-2">
        {items.length ? items.map((item) => (
          <label key={item.id} className="flex items-center gap-2 rounded-md px-2 py-1 text-sm text-slate-700 hover:bg-slate-50">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300"
              checked={selected.includes(item.id)}
              onChange={(event) => onChange(event.target.checked ? [...selected, item.id] : selected.filter((id) => id !== item.id))}
            />
            {item.label}
          </label>
        )) : <div className="text-sm text-slate-500">No items available.</div>}
      </div>
    </div>
  );
}

function PillGroup({ title, values }: { title: string; values: string[] }) {
  return (
    <div className="rounded-md border p-3">
      <div className="mb-2 text-sm font-medium text-slate-950">{title}</div>
      <div className="flex flex-wrap gap-2">
        {values.length ? values.map((value) => <Badge key={value} variant="muted">{value}</Badge>) : <span className="text-sm text-slate-500">None stated</span>}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border bg-white p-3">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-1 text-xl font-semibold text-slate-950">{value}</div>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border bg-slate-50 p-3">
      <div className="text-xs font-medium uppercase text-slate-500">{label}</div>
      <div className="mt-1 text-sm text-slate-950">{value}</div>
    </div>
  );
}

function stepLabel(step: StepKey) {
  return {
    candidate: "Candidate",
    profile: "Profile",
    mode: "Resume Mode",
    target: "Target Job",
    analysis: "JD Analysis",
    match: "Candidate Match",
    content: "Content Selection",
    template: "Template",
    review: "Review",
  }[step];
}

function suggestedName(candidate: Candidate, profile: Profile, mode: ResumeMode, target: TargetJobForm) {
  const name = `${candidate.firstName} ${candidate.lastName}`;
  if (mode === "TARGET_JD" && target.position) {
    return [name, target.company, target.position].filter(Boolean).join(" - ");
  }
  return `${name} - ${profile.designation}`;
}

function arrayValue(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function stringValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

function statusLabel(status: "VERIFIED_MATCH" | "POSSIBLE_MATCH" | "NOT_FOUND") {
  return {
    VERIFIED_MATCH: "Strong Matches",
    POSSIBLE_MATCH: "Possible Matches",
    NOT_FOUND: "Not Found",
  }[status];
}

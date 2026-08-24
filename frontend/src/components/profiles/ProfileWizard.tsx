"use client";

import Link from "next/link";
import { Check, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { DynamicFieldBuilder } from "@/components/profiles/DynamicFieldBuilder";
import { ResumeFieldSelector } from "@/components/profiles/ResumeFieldSelector";
import { SkillConfigurator } from "@/components/profiles/SkillConfigurator";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { profileApi } from "@/lib/api";
import type {
  Candidate,
  ExperienceTheme,
  FieldImportance,
  MetricConfiguration,
  MetricUnitType,
  Profile,
  ProfileField,
  ProfileReference,
  ProjectTheme,
} from "@/lib/types";

const steps = ["Basics", "Resume Fields", "Information Collection", "Skills", "Experience", "Metrics", "Projects", "References", "Review"];
const importanceOptions: FieldImportance[] = ["low", "medium", "high", "critical"];
const metricUnitTypes: MetricUnitType[] = ["number", "percentage", "currency", "duration", "ratio", "text"];

interface ProfileWizardProps {
  candidates: Candidate[];
  references: ProfileReference[];
  initialProfile?: Profile;
  mode?: "create" | "edit";
}

export function ProfileWizard({ candidates, references, initialProfile, mode = "create" }: ProfileWizardProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [savedStatus, setSavedStatus] = useState<"draft" | "active" | null>(null);
  const [profile, setProfile] = useState<Profile>(
    initialProfile ?? {
      id: `profile-${Date.now()}`,
      candidateId: candidates[0]?.id ?? "",
      designation: "",
      roleFamily: "",
      description: "",
      configuredFieldCount: 0,
      collectionFieldCount: 0,
      referenceCount: 0,
      updatedAt: new Date().toISOString().slice(0, 10),
      status: "draft",
      fields: [],
      collectionFields: [],
      skillCategories: [],
      experienceThemes: [],
      metricConfigurations: [],
      projectThemes: [],
      references: [],
      completeness: 0,
    },
  );

  const completeness = useMemo(() => calculateCompleteness(profile), [profile]);
  const selectedCandidate = candidates.find((candidate) => candidate.id === profile.candidateId);
  const canComplete = Boolean(profile.candidateId && profile.designation.trim() && profile.fields.length > 0 && selectFieldsValid(profile.fields));

  function updateProfile(updates: Partial<Profile>) {
    setProfile((current) => ({ ...current, ...updates, updatedAt: new Date().toISOString().slice(0, 10) }));
  }

  async function save(status: "draft" | "active") {
    updateProfile({
      status,
      completeness,
      configuredFieldCount: profile.fields.length,
      collectionFieldCount: profile.collectionFields.length,
      referenceCount: profile.references.length,
    });
    try {
      const payload = toProfilePayload({ ...profile, status, completeness });
      if (mode === "edit" && initialProfile) {
        await profileApi.update(initialProfile.id, payload);
      } else {
        await profileApi.create(payload);
      }
      setSavedStatus(status);
    } catch {
      setSavedStatus(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal text-slate-950">{mode === "edit" ? "Edit Profile" : "Add Profile"}</h1>
          <p className="mt-1 text-sm text-slate-500">Build a reusable, configuration-driven profile for any designation.</p>
        </div>
        <div className="min-w-48 rounded-lg border bg-white p-3">
          <p className="text-xs font-medium uppercase text-slate-500">Profile Completeness</p>
          <div className="mt-2 h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-slate-900" style={{ width: `${completeness}%` }} />
          </div>
          <p className="mt-2 text-sm font-semibold text-slate-950">{completeness}%</p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[240px_1fr]">
        <nav className="rounded-lg border bg-white p-3" aria-label="Profile wizard steps">
          <ol className="space-y-1">
            {steps.map((step, index) => (
              <li key={step}>
                <button
                  className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    stepIndex === index ? "bg-slate-100 font-medium text-slate-950" : "text-slate-600 hover:bg-slate-50"
                  }`}
                  onClick={() => setStepIndex(index)}
                  aria-current={stepIndex === index ? "step" : undefined}
                >
                  {index < stepIndex ? <Check className="h-4 w-4 text-emerald-600" /> : <span className="h-4 w-4 rounded-full border" />}
                  {step}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <Card>
          <CardHeader>
            <CardTitle>{steps[stepIndex]}</CardTitle>
            <CardDescription>{stepIndex + 1} of {steps.length}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {stepIndex === 0 ? <BasicsStep profile={profile} candidates={candidates} updateProfile={updateProfile} /> : null}
            {stepIndex === 1 ? <ResumeFieldSelector fields={profile.fields} onChange={(fields) => updateProfile({ fields })} /> : null}
            {stepIndex === 2 ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-950">What information should we collect for this profile?</h2>
                  <p className="text-sm text-slate-500">These fields help create stronger resume content but do not necessarily appear directly on the resume.</p>
                </div>
                <DynamicFieldBuilder fields={profile.collectionFields} onChange={(collectionFields) => updateProfile({ collectionFields })} title="Information Collection Fields" />
              </div>
            ) : null}
            {stepIndex === 3 ? <SkillConfigurator categories={profile.skillCategories} onChange={(skillCategories) => updateProfile({ skillCategories })} /> : null}
            {stepIndex === 4 ? (
              <ThemeList
                title="Experience Themes"
                description="These are profile priorities, not fabricated candidate experience."
                items={profile.experienceThemes}
                onChange={(experienceThemes) => updateProfile({ experienceThemes })}
              />
            ) : null}
            {stepIndex === 5 ? (
              <MetricsStep metrics={profile.metricConfigurations} onChange={(metricConfigurations) => updateProfile({ metricConfigurations })} />
            ) : null}
            {stepIndex === 6 ? <ProjectThemesStep themes={profile.projectThemes} onChange={(projectThemes) => updateProfile({ projectThemes })} /> : null}
            {stepIndex === 7 ? <ReferencesStep references={references} selected={profile.references} onChange={(nextReferences) => updateProfile({ references: nextReferences })} /> : null}
            {stepIndex === 8 ? <ReviewStep profile={{ ...profile, completeness }} candidateName={selectedCandidate ? `${selectedCandidate.firstName} ${selectedCandidate.lastName}` : "Unassigned"} setStepIndex={setStepIndex} /> : null}

            {savedStatus ? (
              <div className="rounded-lg border bg-emerald-50 p-3 text-sm text-emerald-800">
                Profile saved locally as {savedStatus === "active" ? "active" : "draft"}. Changes reset after refresh until the backend phase.
              </div>
            ) : null}

            <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-between">
              <Button asChild variant="outline">
                <Link href="/profiles">Cancel</Link>
              </Button>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => void save("draft")}>Save Draft</Button>
                <Button variant="outline" disabled={stepIndex === 0} onClick={() => setStepIndex((current) => Math.max(0, current - 1))}>Back</Button>
                {stepIndex < steps.length - 1 ? (
                  <Button onClick={() => setStepIndex((current) => Math.min(steps.length - 1, current + 1))}>Continue</Button>
                ) : (
                  <Button disabled={!canComplete} onClick={() => void save("active")}>Save Profile</Button>
                )}
              </div>
            </div>
            {!canComplete && stepIndex === steps.length - 1 ? (
              <p className="text-sm text-red-600">Candidate, designation, at least one resume field, and valid select options are required to save an active profile.</p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function BasicsStep({
  profile,
  candidates,
  updateProfile,
}: {
  profile: Profile;
  candidates: Candidate[];
  updateProfile: (updates: Partial<Profile>) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700" htmlFor="profileCandidate">Candidate</label>
        <select id="profileCandidate" className="h-9 rounded-md border bg-white px-3 text-sm" value={profile.candidateId} onChange={(event) => updateProfile({ candidateId: event.target.value })}>
          {candidates.map((candidate) => (
            <option key={candidate.id} value={candidate.id}>{candidate.firstName} {candidate.lastName}</option>
          ))}
        </select>
      </div>
      <Field label="Designation" id="profileDesignation" value={profile.designation} required onChange={(value) => updateProfile({ designation: value })} placeholder="Any target designation" />
      <Field label="Role Family" id="profileRoleFamily" value={profile.roleFamily} onChange={(value) => updateProfile({ roleFamily: value })} placeholder="Engineering, Finance, Marketing" />
      <div className="space-y-2 sm:col-span-2">
        <label className="text-sm font-medium text-slate-700" htmlFor="profileDescription">Profile Description</label>
        <Textarea id="profileDescription" value={profile.description ?? ""} onChange={(event) => updateProfile({ description: event.target.value })} />
      </div>
    </div>
  );
}

function ThemeList({
  title,
  description,
  items,
  onChange,
}: {
  title: string;
  description: string;
  items: ExperienceTheme[];
  onChange: (items: ExperienceTheme[]) => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
        <p className="text-sm text-slate-500">{description}</p>
      </div>
      <Button variant="outline" onClick={() => onChange([...items, { id: `theme-${Date.now()}`, name: "New Theme", description: "", importance: "medium" }])}>
        <Plus className="h-4 w-4" /> Add Experience Theme
      </Button>
      {items.map((item) => (
        <div key={item.id} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_140px_auto]">
          <Input value={item.name} onChange={(event) => onChange(items.map((entry) => entry.id === item.id ? { ...entry, name: event.target.value } : entry))} aria-label="Theme name" />
          <Input value={item.description ?? ""} onChange={(event) => onChange(items.map((entry) => entry.id === item.id ? { ...entry, description: event.target.value } : entry))} aria-label="Theme description" />
          <ImportanceSelect value={item.importance} onChange={(importance) => onChange(items.map((entry) => entry.id === item.id ? { ...entry, importance } : entry))} />
          <RemoveButton label={item.name} onClick={() => onChange(items.filter((entry) => entry.id !== item.id))} />
        </div>
      ))}
    </div>
  );
}

function MetricsStep({ metrics, onChange }: { metrics: MetricConfiguration[]; onChange: (metrics: MetricConfiguration[]) => void }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Metrics configured here are desired evidence types, not candidate facts.</p>
      <Button variant="outline" onClick={() => onChange([...metrics, { id: `metric-${Date.now()}`, name: "New Metric", description: "", importance: "medium", unitType: "number" }])}>
        <Plus className="h-4 w-4" /> Add Metric
      </Button>
      {metrics.map((metric) => (
        <div key={metric.id} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_130px_130px_auto]">
          <Input value={metric.name} onChange={(event) => onChange(metrics.map((entry) => entry.id === metric.id ? { ...entry, name: event.target.value } : entry))} aria-label="Metric name" />
          <Input value={metric.description ?? ""} onChange={(event) => onChange(metrics.map((entry) => entry.id === metric.id ? { ...entry, description: event.target.value } : entry))} aria-label="Metric description" />
          <ImportanceSelect value={metric.importance} onChange={(importance) => onChange(metrics.map((entry) => entry.id === metric.id ? { ...entry, importance } : entry))} />
          <select className="h-9 rounded-md border bg-white px-2 text-sm" value={metric.unitType} onChange={(event) => onChange(metrics.map((entry) => entry.id === metric.id ? { ...entry, unitType: event.target.value as MetricUnitType } : entry))} aria-label="Metric unit type">
            {metricUnitTypes.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
          </select>
          <RemoveButton label={metric.name} onClick={() => onChange(metrics.filter((entry) => entry.id !== metric.id))} />
        </div>
      ))}
    </div>
  );
}

function ProjectThemesStep({ themes, onChange }: { themes: ProjectTheme[]; onChange: (themes: ProjectTheme[]) => void }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Project themes are recommendations only. They do not create candidate projects.</p>
      <Button variant="outline" onClick={() => onChange([...themes, { id: `project-theme-${Date.now()}`, name: "New Project Theme", description: "", recommendedTechnologies: [], importance: "medium" }])}>
        <Plus className="h-4 w-4" /> Add Project Theme
      </Button>
      {themes.map((theme) => (
        <div key={theme.id} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_1fr_130px_auto]">
          <Input value={theme.name} onChange={(event) => onChange(themes.map((entry) => entry.id === theme.id ? { ...entry, name: event.target.value } : entry))} aria-label="Project theme name" />
          <Input value={theme.description ?? ""} onChange={(event) => onChange(themes.map((entry) => entry.id === theme.id ? { ...entry, description: event.target.value } : entry))} aria-label="Project theme description" />
          <Input value={theme.recommendedTechnologies.join(", ")} onChange={(event) => onChange(themes.map((entry) => entry.id === theme.id ? { ...entry, recommendedTechnologies: split(event.target.value) } : entry))} aria-label="Recommended technologies" />
          <ImportanceSelect value={theme.importance} onChange={(importance) => onChange(themes.map((entry) => entry.id === theme.id ? { ...entry, importance } : entry))} />
          <RemoveButton label={theme.name} onClick={() => onChange(themes.filter((entry) => entry.id !== theme.id))} />
        </div>
      ))}
    </div>
  );
}

function ReferencesStep({ references, selected, onChange }: { references: ProfileReference[]; selected: ProfileReference[]; onChange: (references: ProfileReference[]) => void }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">References are optional and can be associated with multiple profiles.</p>
      <div className="grid gap-3 md:grid-cols-2">
        {references.map((reference) => {
          const isSelected = selected.some((item) => item.id === reference.id);
          return (
            <label key={reference.id} className="rounded-lg border bg-white p-4 text-sm">
              <input
                className="mr-2"
                type="checkbox"
                checked={isSelected}
                onChange={(event) => onChange(event.target.checked ? [...selected, reference] : selected.filter((item) => item.id !== reference.id))}
              />
              <span className="font-medium text-slate-950">{reference.title}</span>
              <span className="block text-slate-500">{reference.type === "resume" ? "Reference Resume" : "Reference JD"} - {reference.source}</span>
            </label>
          );
        })}
      </div>
      <Button variant="outline" disabled title="Coming later">Upload Reference Resume</Button>
      <Button variant="outline" disabled title="Coming later" className="ml-2">Add Reference JD</Button>
    </div>
  );
}

function ReviewStep({ profile, candidateName, setStepIndex }: { profile: Profile; candidateName: string; setStepIndex: (index: number) => void }) {
  const rows = [
    ["Candidate", candidateName, 0],
    ["Designation", profile.designation || "Missing", 0],
    ["Role Family", profile.roleFamily || "Not set", 0],
    ["Resume Fields", `${profile.fields.length} selected`, 1],
    ["Collection Fields", `${profile.collectionFields.length} configured`, 2],
    ["Skill Categories", `${profile.skillCategories.length} categories`, 3],
    ["Experience Themes", `${profile.experienceThemes.length} themes`, 4],
    ["Metrics", `${profile.metricConfigurations.length} metrics`, 5],
    ["Project Themes", `${profile.projectThemes.length} themes`, 6],
    ["References", `${profile.references.length} selected`, 7],
  ] as const;

  return (
    <div className="space-y-3">
      {rows.map(([label, value, targetStep]) => (
        <div key={label} className="flex items-center justify-between rounded-lg border p-3">
          <div>
            <p className="text-xs font-medium uppercase text-slate-500">{label}</p>
            <p className="text-sm font-semibold text-slate-950">{value}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setStepIndex(targetStep)}>Edit</Button>
        </div>
      ))}
    </div>
  );
}

function Field({ label, id, value, onChange, required, placeholder }: { label: string; id: string; value?: string; onChange: (value: string) => void; required?: boolean; placeholder?: string }) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-slate-700" htmlFor={id}>{label}{required ? <span className="text-red-600"> *</span> : null}</label>
      <Input id={id} value={value ?? ""} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </div>
  );
}

function ImportanceSelect({ value, onChange }: { value: FieldImportance; onChange: (value: FieldImportance) => void }) {
  return (
    <select className="h-9 rounded-md border bg-white px-2 text-sm" value={value} onChange={(event) => onChange(event.target.value as FieldImportance)} aria-label="Importance">
      {importanceOptions.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button variant="ghost" size="icon" aria-label={`Remove ${label}`} onClick={onClick}>
      <Trash2 className="h-4 w-4 text-red-600" />
    </Button>
  );
}

function calculateCompleteness(profile: Profile) {
  const checks = [
    Boolean(profile.candidateId && profile.designation.trim()),
    profile.fields.length > 0,
    profile.collectionFields.length > 0,
    profile.skillCategories.some((category) => category.skills.length > 0),
    profile.experienceThemes.length > 0,
    profile.metricConfigurations.length > 0,
    profile.projectThemes.length > 0,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

function selectFieldsValid(fields: ProfileField[]) {
  return fields.every((field) => {
    if (field.fieldType !== "select" && field.fieldType !== "multi_select") {
      return true;
    }
    return Boolean(field.options?.length);
  });
}

function split(value: string) {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

function toProfilePayload(profile: Profile) {
  return {
    candidateId: profile.candidateId,
    designation: profile.designation,
    roleFamily: profile.roleFamily,
    description: profile.description,
    status: profile.status === "active" ? "ACTIVE" : "DRAFT",
    fields: [...profile.fields.map((field) => toFieldPayload(field, "RESUME_OUTPUT")), ...profile.collectionFields.map((field) => toFieldPayload(field, "INFORMATION_COLLECTION"))],
    skills: profile.skillCategories.flatMap((category) =>
      category.skills.map((skill, index) => ({
        category: category.name,
        skillName: skill.name,
        importance: skill.importance.toUpperCase(),
        requirementType: skill.priority.toUpperCase(),
        sortOrder: index + 1,
      })),
    ),
    experienceThemes: profile.experienceThemes.map((theme, index) => ({
      name: theme.name,
      description: theme.description,
      importance: theme.importance.toUpperCase(),
      sortOrder: index + 1,
    })),
    metrics: profile.metricConfigurations.map((metric, index) => ({
      name: metric.name,
      description: metric.description,
      importance: metric.importance.toUpperCase(),
      unitType: metric.unitType.toUpperCase(),
      sortOrder: index + 1,
    })),
    projectThemes: profile.projectThemes.map((theme, index) => ({
      name: theme.name,
      description: theme.description,
      recommendedTechnologies: theme.recommendedTechnologies,
      importance: theme.importance.toUpperCase(),
      sortOrder: index + 1,
    })),
    referenceIds: profile.references.map((reference) => reference.id).filter((id) => /^[0-9a-f-]{36}$/i.test(id)),
  };
}

function toFieldPayload(field: ProfileField, fieldGroup: "RESUME_OUTPUT" | "INFORMATION_COLLECTION") {
  return {
    fieldKey: field.fieldKey,
    label: field.label,
    fieldType: field.fieldType.toUpperCase(),
    required: field.required,
    displayOnResume: fieldGroup === "RESUME_OUTPUT",
    useForAI: field.useForAI,
    importance: field.importance.toUpperCase(),
    options: field.options ?? [],
    sortOrder: field.order,
    fieldGroup,
  };
}

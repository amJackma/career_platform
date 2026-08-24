"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Edit, Plus, Trash2, Upload } from "lucide-react";
import { useState } from "react";

import { CandidateForm, type CandidateFormValues } from "@/components/candidates/CandidateForm";
import { EducationForm, type EducationFormValues } from "@/components/candidates/EducationForm";
import { ExperienceForm, type ExperienceFormValues } from "@/components/candidates/ExperienceForm";
import { ProjectForm, type ProjectFormValues } from "@/components/candidates/ProjectForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FactStatusBadge } from "@/components/ui/fact-status-badge";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { candidateApi } from "@/lib/api";
import { toBackendDate } from "@/lib/api-mappers";
import type {
  Candidate,
  CandidateEducation,
  CandidateExperience,
  CandidateProject,
  CandidateSkill,
  ExistingResume,
} from "@/lib/types";

type EditDialog = "candidate" | "experience" | "education" | "project" | null;
type DeleteTarget =
  | { type: "experience"; id: string }
  | { type: "education"; id: string }
  | { type: "project"; id: string }
  | null;

export function CandidateOverview({ candidate: initialCandidate }: { candidate: Candidate }) {
  const [candidate, setCandidate] = useState(initialCandidate);
  const [editDialog, setEditDialog] = useState<EditDialog>(null);
  const [editingExperience, setEditingExperience] = useState<CandidateExperience | undefined>();
  const [editingEducation, setEditingEducation] = useState<CandidateEducation | undefined>();
  const [editingProject, setEditingProject] = useState<CandidateProject | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [skillName, setSkillName] = useState("");
  const [skillCategory, setSkillCategory] = useState("");
  const [apiError, setApiError] = useState<string | null>(null);

  function updateCandidate(values: CandidateFormValues) {
    setCandidate((current) => ({
      ...current,
      ...values,
      linkedIn: values.linkedIn || undefined,
      gitHub: values.gitHub || undefined,
      portfolio: values.portfolio || undefined,
      updatedAt: new Date().toISOString().slice(0, 10),
    }));
    candidateApi.update(candidate.id, toCandidatePayload(values)).catch(() => setApiError("Candidate changes could not be saved to the backend."));
    setEditDialog(null);
  }

  function saveExperience(values: ExperienceFormValues) {
    setCandidate((current) => ({
      ...current,
      experiences: editingExperience
        ? current.experiences.map((experience) => (experience.id === editingExperience.id ? { ...experience, ...values } : experience))
        : [{ id: `exp-${Date.now()}`, ...values, factStatus: "VERIFIED" }, ...current.experiences],
    }));
    setEditingExperience(undefined);
    setEditDialog(null);
    const request = editingExperience
      ? candidateApi.updateExperience(candidate.id, editingExperience.id, toExperiencePayload(values))
      : candidateApi.addExperience(candidate.id, toExperiencePayload(values));
    request.catch(() => setApiError("Experience changes could not be saved to the backend."));
  }

  function saveEducation(values: EducationFormValues) {
    setCandidate((current) => ({
      ...current,
      education: editingEducation
        ? current.education.map((education) => (education.id === editingEducation.id ? { ...education, ...values } : education))
        : [{ id: `edu-${Date.now()}`, ...values, factStatus: "VERIFIED" }, ...current.education],
    }));
    setEditingEducation(undefined);
    setEditDialog(null);
    const request = editingEducation
      ? candidateApi.updateEducation(candidate.id, editingEducation.id, toEducationPayload(values))
      : candidateApi.addEducation(candidate.id, toEducationPayload(values));
    request.catch(() => setApiError("Education changes could not be saved to the backend."));
  }

  function saveProject(values: ProjectFormValues) {
    setCandidate((current) => ({
      ...current,
      projects: editingProject
        ? current.projects.map((project) => (project.id === editingProject.id ? { ...project, ...values } : project))
        : [{ id: `project-${Date.now()}`, ...values, factStatus: "VERIFIED" }, ...current.projects],
    }));
    setEditingProject(undefined);
    setEditDialog(null);
    const request = editingProject
      ? candidateApi.updateProject(candidate.id, editingProject.id, toProjectPayload(values))
      : candidateApi.addProject(candidate.id, toProjectPayload(values));
    request.catch(() => setApiError("Project changes could not be saved to the backend."));
  }

  function addSkill() {
    if (!skillName.trim()) {
      return;
    }

    const skill: CandidateSkill = {
      id: `skill-${Date.now()}`,
      name: skillName.trim(),
      category: skillCategory.trim() || undefined,
      factStatus: "VERIFIED",
    };
    setCandidate((current) => ({ ...current, skills: [...current.skills, skill] }));
    setSkillName("");
    setSkillCategory("");
    candidateApi.addSkill(candidate.id, { name: skill.name, category: skill.category }).catch(() => setApiError("Skill could not be saved to the backend."));
  }

  function uploadResume(file: File | undefined) {
    if (!file) {
      return;
    }

    const extension = file.name.split(".").pop()?.toUpperCase();
    if (extension !== "PDF" && extension !== "DOCX") {
      return;
    }

    const resume: ExistingResume = {
      id: `existing-resume-${Date.now()}`,
      fileName: file.name,
      fileType: extension,
      uploadedAt: new Date().toISOString().slice(0, 10),
    };
    setCandidate((current) => ({ ...current, existingResumes: [resume, ...current.existingResumes] }));
  }

  function confirmDelete() {
    if (!deleteTarget) {
      return;
    }

    setCandidate((current) => {
      if (deleteTarget.type === "experience") {
        return { ...current, experiences: current.experiences.filter((experience) => experience.id !== deleteTarget.id) };
      }

      if (deleteTarget.type === "education") {
        return { ...current, education: current.education.filter((education) => education.id !== deleteTarget.id) };
      }

      return { ...current, projects: current.projects.filter((project) => project.id !== deleteTarget.id) };
    });
    if (deleteTarget.type === "experience") {
      candidateApi.deleteExperience(candidate.id, deleteTarget.id).catch(() => setApiError("Experience was removed locally, but backend deletion failed."));
    } else if (deleteTarget.type === "education") {
      candidateApi.deleteEducation(candidate.id, deleteTarget.id).catch(() => setApiError("Education was removed locally, but backend deletion failed."));
    } else {
      candidateApi.deleteProject(candidate.id, deleteTarget.id).catch(() => setApiError("Project was removed locally, but backend deletion failed."));
    }
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal text-slate-950">
            {candidate.firstName} {candidate.lastName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{[candidate.location, candidate.email].filter(Boolean).join(" - ")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setEditDialog("candidate")}>
            <Edit className="h-4 w-4" />
            Edit Candidate
          </Button>
          <Button asChild>
            <Link href="/profiles">
              <Plus className="h-4 w-4" />
              Create Profile
            </Link>
          </Button>
        </div>
      </div>
      {apiError ? <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{apiError}</div> : null}

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <OverviewCard candidate={candidate} onEdit={() => setEditDialog("candidate")} />
          <ExperienceSection
            experiences={candidate.experiences}
            onAdd={() => {
              setEditingExperience(undefined);
              setEditDialog("experience");
            }}
            onEdit={(experience) => {
              setEditingExperience(experience);
              setEditDialog("experience");
            }}
            onDelete={(id) => setDeleteTarget({ type: "experience", id })}
          />
          <EducationSection
            education={candidate.education}
            onAdd={() => {
              setEditingEducation(undefined);
              setEditDialog("education");
            }}
            onEdit={(education) => {
              setEditingEducation(education);
              setEditDialog("education");
            }}
            onDelete={(id) => setDeleteTarget({ type: "education", id })}
          />
          <SkillsSection
            skills={candidate.skills}
            skillName={skillName}
            skillCategory={skillCategory}
            onSkillNameChange={setSkillName}
            onSkillCategoryChange={setSkillCategory}
            onAdd={addSkill}
            onRemove={(id) => {
              setCandidate((current) => ({ ...current, skills: current.skills.filter((skill) => skill.id !== id) }));
              candidateApi.deleteSkill(candidate.id, id).catch(() => setApiError("Skill was removed locally, but backend deletion failed."));
            }}
          />
          <ProjectsSection
            projects={candidate.projects}
            onAdd={() => {
              setEditingProject(undefined);
              setEditDialog("project");
            }}
            onEdit={(project) => {
              setEditingProject(project);
              setEditDialog("project");
            }}
            onDelete={(id) => setDeleteTarget({ type: "project", id })}
          />
        </div>

        <aside className="space-y-6">
          <ProfilesCard candidate={candidate} />
          <ExistingResumeCard resumes={candidate.existingResumes} onUpload={uploadResume} />
        </aside>
      </div>

      <Dialog open={editDialog === "candidate"} onOpenChange={(open) => !open && setEditDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Candidate</DialogTitle>
            <DialogDescription>Candidate information entered here is treated as verified factual information.</DialogDescription>
          </DialogHeader>
          <CandidateForm candidate={candidate} onCancel={() => setEditDialog(null)} onSubmit={updateCandidate} />
        </DialogContent>
      </Dialog>

      <Dialog open={editDialog === "experience"} onOpenChange={(open) => !open && setEditDialog(null)}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingExperience ? "Edit Experience" : "Add Experience"}</DialogTitle>
            <DialogDescription>Start with factual employment details, then add richer context only when useful.</DialogDescription>
          </DialogHeader>
          <ExperienceForm experience={editingExperience} onCancel={() => setEditDialog(null)} onSubmit={saveExperience} />
        </DialogContent>
      </Dialog>

      <Dialog open={editDialog === "education"} onOpenChange={(open) => !open && setEditDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingEducation ? "Edit Education" : "Add Education"}</DialogTitle>
            <DialogDescription>Education records are verified candidate facts.</DialogDescription>
          </DialogHeader>
          <EducationForm education={editingEducation} onCancel={() => setEditDialog(null)} onSubmit={saveEducation} />
        </DialogContent>
      </Dialog>

      <Dialog open={editDialog === "project"} onOpenChange={(open) => !open && setEditDialog(null)}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingProject ? "Edit Project" : "Add Project"}</DialogTitle>
            <DialogDescription>Projects added here are candidate facts and are not AI generated.</DialogDescription>
          </DialogHeader>
          <ProjectForm project={editingProject} onCancel={() => setEditDialog(null)} onSubmit={saveProject} />
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Item?</DialogTitle>
            <DialogDescription>This will remove the item from the current candidate workspace.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button className="bg-red-600 text-white hover:bg-red-700" onClick={confirmDelete}>
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OverviewCard({ candidate, onEdit }: { candidate: Candidate; onEdit: () => void }) {
  const details = [
    ["Full Name", `${candidate.firstName} ${candidate.lastName}`],
    ["Email", candidate.email],
    ["Phone", candidate.phone],
    ["Location", candidate.location],
    ["LinkedIn", candidate.linkedIn],
    ["GitHub", candidate.gitHub],
    ["Portfolio", candidate.portfolio],
    ["Profiles", String(candidate.profileSummaries.length)],
    ["Resumes", String(candidate.resumeCount)],
    ["Last Updated", candidate.updatedAt],
  ];

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>Overview</CardTitle>
          <CardDescription>Verified candidate contact and workspace information.</CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={onEdit}>
          Edit
        </Button>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-medium uppercase text-slate-500">{label}</dt>
              <dd className="mt-1 break-words text-sm font-medium text-slate-950">{value || "Not set"}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

function ExperienceSection({
  experiences,
  onAdd,
  onEdit,
  onDelete,
}: {
  experiences: CandidateExperience[];
  onAdd: () => void;
  onEdit: (experience: CandidateExperience) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <SectionCard title="Experience" description="Employment history that can later support resume generation." actionLabel="Add Experience" onAction={onAdd}>
      {experiences.length === 0 ? (
        <EmptyState title="No Experience Added" description="Add employment history to improve future resume generation." />
      ) : (
        <div className="space-y-4">
          {experiences.map((experience) => (
            <article key={experience.id} className="rounded-lg border p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="font-semibold text-slate-950">{experience.designation}</h3>
                  <p className="text-sm text-slate-600">{experience.company}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {formatDate(experience.startDate)} - {experience.currentlyWorkingHere ? "Present" : formatDate(experience.endDate)}
                    {experience.location ? ` - ${experience.location}` : ""}
                  </p>
                </div>
                <FactStatusBadge status={experience.factStatus} />
              </div>
              <DetailBlock label="Technologies" value={experience.technologies.join(", ")} />
              <DetailBlock label="Responsibilities" value={experience.responsibilities} />
              <DetailBlock label="Achievements" value={experience.achievements} />
              <DetailBlock label="Metrics" value={experience.metrics} />
              <DetailBlock label="Business Impact" value={experience.businessImpact} />
              <div className="mt-4 flex gap-2">
                <Button variant="outline" size="sm" onClick={() => onEdit(experience)}>
                  Edit
                </Button>
                <Button variant="outline" size="sm" onClick={() => onDelete(experience.id)}>
                  Delete
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function EducationSection({
  education,
  onAdd,
  onEdit,
  onDelete,
}: {
  education: CandidateEducation[];
  onAdd: () => void;
  onEdit: (education: CandidateEducation) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <SectionCard title="Education" description="Verified academic history." actionLabel="Add Education" onAction={onAdd}>
      {education.length === 0 ? (
        <EmptyState title="No Education Added" description="Add education details when they should be available for resumes." />
      ) : (
        <div className="space-y-3">
          {education.map((item) => (
            <article key={item.id} className="rounded-lg border p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="font-semibold text-slate-950">{item.institution}</h3>
                  <p className="text-sm text-slate-600">{[item.degree, item.fieldOfStudy].filter(Boolean).join(", ")}</p>
                  <p className="mt-1 text-sm text-slate-500">{[item.location, item.endDate].filter(Boolean).join(" - ")}</p>
                </div>
                <FactStatusBadge status={item.factStatus} />
              </div>
              <DetailBlock label="Description" value={item.description} />
              <div className="mt-4 flex gap-2">
                <Button variant="outline" size="sm" onClick={() => onEdit(item)}>
                  Edit
                </Button>
                <Button variant="outline" size="sm" onClick={() => onDelete(item.id)}>
                  Delete
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function SkillsSection({
  skills,
  skillName,
  skillCategory,
  onSkillNameChange,
  onSkillCategoryChange,
  onAdd,
  onRemove,
}: {
  skills: CandidateSkill[];
  skillName: string;
  skillCategory: string;
  onSkillNameChange: (value: string) => void;
  onSkillCategoryChange: (value: string) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
}) {
  return (
    <SectionCard title="Skills" description="Manually added skills are treated as verified candidate information.">
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="skillName">
            Skill
          </label>
          <Input id="skillName" value={skillName} onChange={(event) => onSkillNameChange(event.target.value)} placeholder="SQL" />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="skillCategory">
            Category
          </label>
          <Input id="skillCategory" value={skillCategory} onChange={(event) => onSkillCategoryChange(event.target.value)} placeholder="Any category" />
        </div>
        <Button className="self-end" onClick={onAdd} disabled={!skillName.trim()}>
          Add Skill
        </Button>
      </div>
      {skills.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="No Skills Added" description="Add verified skills the candidate actually has." />
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {skills.map((skill) => (
            <span key={skill.id} className="inline-flex items-center gap-2 rounded-md border bg-white px-3 py-1.5 text-sm">
              <span className="font-medium text-slate-950">{skill.name}</span>
              {skill.category ? <span className="text-slate-500">{skill.category}</span> : null}
              <FactStatusBadge status={skill.factStatus} />
              <button
                className="rounded-sm text-slate-500 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => onRemove(skill.id)}
                aria-label={`Remove ${skill.name}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function ProjectsSection({
  projects,
  onAdd,
  onEdit,
  onDelete,
}: {
  projects: CandidateProject[];
  onAdd: () => void;
  onEdit: (project: CandidateProject) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <SectionCard title="Projects" description="Verified projects that can later be selected for resumes." actionLabel="Add Project" onAction={onAdd}>
      {projects.length === 0 ? (
        <EmptyState title="No Projects Added" description="Add verified projects that can later be selected for resumes." />
      ) : (
        <div className="space-y-3">
          {projects.map((project) => (
            <article key={project.id} className="rounded-lg border p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="font-semibold text-slate-950">{project.name}</h3>
                  <p className="text-sm text-slate-600">{project.role}</p>
                </div>
                <FactStatusBadge status={project.factStatus} />
              </div>
              <DetailBlock label="Description" value={project.description} />
              <DetailBlock label="Technologies" value={project.technologies.join(", ")} />
              <DetailBlock label="Achievements" value={project.achievements} />
              <DetailBlock label="Metrics" value={project.metrics} />
              <div className="mt-4 flex gap-2">
                <Button variant="outline" size="sm" onClick={() => onEdit(project)}>
                  Edit
                </Button>
                <Button variant="outline" size="sm" onClick={() => onDelete(project.id)}>
                  Delete
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function ProfilesCard({ candidate }: { candidate: Candidate }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Profiles</CardTitle>
        <CardDescription>Reusable resume profiles for this candidate.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {candidate.profileSummaries.map((profile) => (
          <div key={profile.id} className="rounded-lg border p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium text-slate-950">{profile.designation}</p>
                <p className="text-sm text-slate-500">{profile.resumeCount} Resumes</p>
              </div>
              <StatusBadge status={profile.status} />
            </div>
          </div>
        ))}
        <Button asChild variant="outline" className="w-full">
          <Link href="/profiles">
            <Plus className="h-4 w-4" />
            Create Profile
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function ExistingResumeCard({ resumes, onUpload }: { resumes: ExistingResume[]; onUpload: (file: File | undefined) => void }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Existing Resume</CardTitle>
        <CardDescription>Optional - use an existing resume to help pre-fill or improve candidate information later.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-slate-600">PDF and DOCX are supported. Uploaded content is not treated as verified candidate information.</p>
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed bg-white px-3 py-6 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-within:ring-2 focus-within:ring-ring">
          <Upload className="h-4 w-4" />
          Upload Existing Resume
          <input className="sr-only" type="file" accept=".pdf,.docx" onChange={(event) => onUpload(event.target.files?.[0])} />
        </label>
        {resumes.length > 0 ? (
          <div className="space-y-2">
            {resumes.map((resume) => (
              <div key={resume.id} className="rounded-md border p-3 text-sm">
                <p className="font-medium text-slate-950">{resume.fileName}</p>
                <p className="text-slate-500">
                  {resume.fileType} - {resume.uploadedAt}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function SectionCard({
  title,
  description,
  actionLabel,
  onAction,
  children,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {actionLabel && onAction ? (
          <Button variant="outline" size="sm" onClick={onAction}>
            <Plus className="h-4 w-4" />
            {actionLabel}
          </Button>
        ) : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function DetailBlock({ label, value }: { label: string; value?: string }) {
  if (!value) {
    return null;
  }

  return (
    <div className="mt-3 text-sm">
      <p className="font-medium text-slate-700">{label}:</p>
      <p className="mt-1 text-slate-600">{value}</p>
    </div>
  );
}

function formatDate(value?: string) {
  if (!value) {
    return "";
  }

  const [year, month] = value.split("-");
  if (!month) {
    return year;
  }

  const date = new Date(Number(year), Number(month) - 1);
  return new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }).format(date);
}

function toCandidatePayload(values: CandidateFormValues) {
  return {
    firstName: values.firstName,
    lastName: values.lastName,
    email: values.email,
    phone: values.phone,
    location: values.location,
    linkedin: values.linkedIn || undefined,
    github: values.gitHub || undefined,
    portfolio: values.portfolio || undefined,
  };
}

function toExperiencePayload(values: ExperienceFormValues) {
  return {
    company: values.company,
    designation: values.designation,
    location: values.location,
    startDate: toBackendDate(values.startDate),
    endDate: values.currentlyWorkingHere ? undefined : toBackendDate(values.endDate),
    currentlyWorking: values.currentlyWorkingHere,
    industry: values.industry,
    responsibilities: values.responsibilities,
    technologies: values.technologies,
    projects: values.projects,
    achievements: values.achievements,
    metrics: values.metrics,
    businessImpact: values.businessImpact,
    additionalNotes: values.additionalNotes,
  };
}

function toEducationPayload(values: EducationFormValues) {
  return {
    institution: values.institution,
    degree: values.degree,
    fieldOfStudy: values.fieldOfStudy,
    location: values.location,
    startDate: toBackendDate(values.startDate),
    endDate: toBackendDate(values.endDate),
    description: values.description,
  };
}

function toProjectPayload(values: ProjectFormValues) {
  return {
    projectName: values.name,
    description: values.description,
    role: values.role,
    startDate: toBackendDate(values.startDate),
    endDate: toBackendDate(values.endDate),
    technologies: values.technologies,
    projectUrl: values.projectUrl,
    achievements: values.achievements,
    metrics: values.metrics,
  };
}

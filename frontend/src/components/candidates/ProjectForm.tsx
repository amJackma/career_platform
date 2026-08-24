"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CandidateProject } from "@/lib/types";

export type ProjectFormValues = Omit<CandidateProject, "id" | "factStatus">;

function splitTags(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function ProjectForm({
  project,
  onCancel,
  onSubmit,
}: {
  project?: CandidateProject;
  onCancel: () => void;
  onSubmit: (values: ProjectFormValues) => void;
}) {
  const [values, setValues] = useState<ProjectFormValues>({
    name: project?.name ?? "",
    description: project?.description ?? "",
    role: project?.role ?? "",
    startDate: project?.startDate ?? "",
    endDate: project?.endDate ?? "",
    technologies: project?.technologies ?? [],
    projectUrl: project?.projectUrl ?? "",
    achievements: project?.achievements ?? "",
    metrics: project?.metrics ?? "",
  });

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(values);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Project Name" id="projectName" required value={values.name} onChange={(value) => setValues({ ...values, name: value })} />
        <Field label="Role" id="projectRole" value={values.role ?? ""} onChange={(value) => setValues({ ...values, role: value })} />
        <Field label="Start Date" id="projectStart" type="month" value={values.startDate ?? ""} onChange={(value) => setValues({ ...values, startDate: value })} />
        <Field label="End Date" id="projectEnd" type="month" value={values.endDate ?? ""} onChange={(value) => setValues({ ...values, endDate: value })} />
        <Field
          label="Technologies"
          id="projectTechnologies"
          value={values.technologies.join(", ")}
          onChange={(value) => setValues({ ...values, technologies: splitTags(value) })}
          placeholder="React, SQL, Excel"
        />
        <Field label="Project URL" id="projectUrl" type="url" value={values.projectUrl ?? ""} onChange={(value) => setValues({ ...values, projectUrl: value })} />
      </div>
      <TextField label="Description" id="projectDescription" value={values.description ?? ""} onChange={(value) => setValues({ ...values, description: value })} />
      <TextField label="Achievements" id="projectAchievements" value={values.achievements ?? ""} onChange={(value) => setValues({ ...values, achievements: value })} />
      <TextField label="Metrics" id="projectMetrics" value={values.metrics ?? ""} onChange={(value) => setValues({ ...values, metrics: value })} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={!values.name}>
          Save Project
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  id,
  value,
  onChange,
  type = "text",
  required,
  placeholder,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-slate-700" htmlFor={id}>
        {label}
        {required ? <span className="text-red-600"> *</span> : null}
      </label>
      <Input id={id} required={required} type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function TextField({
  label,
  id,
  value,
  onChange,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-slate-700" htmlFor={id}>
        {label}
      </label>
      <Textarea id={id} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CandidateExperience } from "@/lib/types";

export type ExperienceFormValues = Omit<CandidateExperience, "id" | "factStatus">;

const emptyValues: ExperienceFormValues = {
  company: "",
  designation: "",
  location: "",
  startDate: "",
  endDate: "",
  currentlyWorkingHere: false,
  industry: "",
  responsibilities: "",
  technologies: [],
  projects: "",
  achievements: "",
  metrics: "",
  businessImpact: "",
  additionalNotes: "",
};

function splitTags(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function ExperienceForm({
  experience,
  onCancel,
  onSubmit,
}: {
  experience?: CandidateExperience;
  onCancel: () => void;
  onSubmit: (values: ExperienceFormValues) => void;
}) {
  const [values, setValues] = useState<ExperienceFormValues>(
    experience
      ? { ...experience, technologies: experience.technologies }
      : emptyValues,
  );
  const [showMore, setShowMore] = useState(Boolean(experience?.industry || experience?.responsibilities || experience?.achievements));
  const [submitting, setSubmitting] = useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitting(true);
        onSubmit({ ...values, endDate: values.currentlyWorkingHere ? "" : values.endDate });
        setSubmitting(false);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Company" id="company" required value={values.company} onChange={(value) => setValues({ ...values, company: value })} />
        <Field
          label="Designation"
          id="designation"
          required
          value={values.designation}
          onChange={(value) => setValues({ ...values, designation: value })}
        />
        <Field label="Location" id="location" value={values.location ?? ""} onChange={(value) => setValues({ ...values, location: value })} />
        <Field
          label="Start Date"
          id="startDate"
          required
          type="month"
          value={values.startDate}
          onChange={(value) => setValues({ ...values, startDate: value })}
        />
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="currentlyWorkingHere">
            Currently Working Here
          </label>
          <label className="flex h-9 items-center gap-2 rounded-md border bg-white px-3 text-sm">
            <input
              id="currentlyWorkingHere"
              type="checkbox"
              checked={values.currentlyWorkingHere}
              onChange={(event) => setValues({ ...values, currentlyWorkingHere: event.target.checked })}
            />
            Current role
          </label>
        </div>
        {!values.currentlyWorkingHere ? (
          <Field label="End Date" id="endDate" type="month" value={values.endDate ?? ""} onChange={(value) => setValues({ ...values, endDate: value })} />
        ) : null}
      </div>

      <Button type="button" variant="outline" onClick={() => setShowMore((current) => !current)}>
        {showMore ? "Hide More Details" : "Add More Details"}
      </Button>

      {showMore ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Industry" id="industry" value={values.industry ?? ""} onChange={(value) => setValues({ ...values, industry: value })} />
          <Field
            label="Technologies"
            id="technologies"
            value={values.technologies.join(", ")}
            onChange={(value) => setValues({ ...values, technologies: splitTags(value) })}
            placeholder="Python, SQL, Tableau"
          />
          <TextField
            label="Responsibilities"
            id="responsibilities"
            value={values.responsibilities ?? ""}
            onChange={(value) => setValues({ ...values, responsibilities: value })}
          />
          <TextField label="Projects" id="projects" value={values.projects ?? ""} onChange={(value) => setValues({ ...values, projects: value })} />
          <TextField
            label="Achievements"
            id="achievements"
            value={values.achievements ?? ""}
            onChange={(value) => setValues({ ...values, achievements: value })}
          />
          <TextField label="Metrics" id="metrics" value={values.metrics ?? ""} onChange={(value) => setValues({ ...values, metrics: value })} />
          <TextField
            label="Business Impact"
            id="businessImpact"
            value={values.businessImpact ?? ""}
            onChange={(value) => setValues({ ...values, businessImpact: value })}
          />
          <TextField
            label="Additional Notes"
            id="additionalNotes"
            value={values.additionalNotes ?? ""}
            onChange={(value) => setValues({ ...values, additionalNotes: value })}
          />
        </div>
      ) : null}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting || !values.company || !values.designation || !values.startDate}>
          {submitting ? "Saving..." : "Save Experience"}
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
    <div className="space-y-2 sm:col-span-2">
      <label className="text-sm font-medium text-slate-700" htmlFor={id}>
        {label}
      </label>
      <Textarea id={id} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

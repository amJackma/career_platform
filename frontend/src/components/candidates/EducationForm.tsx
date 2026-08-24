"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CandidateEducation } from "@/lib/types";

export type EducationFormValues = Omit<CandidateEducation, "id" | "factStatus">;

export function EducationForm({
  education,
  onCancel,
  onSubmit,
}: {
  education?: CandidateEducation;
  onCancel: () => void;
  onSubmit: (values: EducationFormValues) => void;
}) {
  const [values, setValues] = useState<EducationFormValues>({
    institution: education?.institution ?? "",
    degree: education?.degree ?? "",
    fieldOfStudy: education?.fieldOfStudy ?? "",
    location: education?.location ?? "",
    startDate: education?.startDate ?? "",
    endDate: education?.endDate ?? "",
    description: education?.description ?? "",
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
        <Field label="Institution" id="institution" required value={values.institution} onChange={(value) => setValues({ ...values, institution: value })} />
        <Field label="Degree" id="degree" required value={values.degree} onChange={(value) => setValues({ ...values, degree: value })} />
        <Field
          label="Field of Study"
          id="fieldOfStudy"
          value={values.fieldOfStudy ?? ""}
          onChange={(value) => setValues({ ...values, fieldOfStudy: value })}
        />
        <Field label="Location" id="eduLocation" value={values.location ?? ""} onChange={(value) => setValues({ ...values, location: value })} />
        <Field label="Start Date" id="eduStartDate" type="month" value={values.startDate ?? ""} onChange={(value) => setValues({ ...values, startDate: value })} />
        <Field label="End Date" id="eduEndDate" type="month" value={values.endDate ?? ""} onChange={(value) => setValues({ ...values, endDate: value })} />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700" htmlFor="educationDescription">
          Description
        </label>
        <Textarea id="educationDescription" value={values.description ?? ""} onChange={(event) => setValues({ ...values, description: event.target.value })} />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={!values.institution || !values.degree}>
          Save Education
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
}: {
  label: string;
  id: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-slate-700" htmlFor={id}>
        {label}
        {required ? <span className="text-red-600"> *</span> : null}
      </label>
      <Input id={id} required={required} type={type} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

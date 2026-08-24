"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Candidate } from "@/lib/types";

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .or(z.literal(""))
  .refine((value) => !value || z.string().url().safeParse(value).success, "Enter a valid URL");

export const candidateFormSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email"),
  phone: z.string().trim().optional(),
  location: z.string().trim().optional(),
  linkedIn: optionalUrl,
  gitHub: optionalUrl,
  portfolio: optionalUrl,
});

export type CandidateFormValues = z.infer<typeof candidateFormSchema>;

interface CandidateFormProps {
  candidate?: Candidate;
  onCancel: () => void;
  onSubmit: (values: CandidateFormValues) => void;
}

const fields: Array<{ id: keyof CandidateFormValues; label: string; type: string; required?: boolean }> = [
  { id: "firstName", label: "First Name", type: "text", required: true },
  { id: "lastName", label: "Last Name", type: "text", required: true },
  { id: "email", label: "Email", type: "email", required: true },
  { id: "phone", label: "Phone", type: "tel" },
  { id: "location", label: "Location", type: "text" },
  { id: "linkedIn", label: "LinkedIn", type: "url" },
  { id: "gitHub", label: "GitHub", type: "url" },
  { id: "portfolio", label: "Portfolio", type: "url" },
];

export function CandidateForm({ candidate, onCancel, onSubmit }: CandidateFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CandidateFormValues>({
    resolver: zodResolver(candidateFormSchema),
    defaultValues: {
      firstName: candidate?.firstName ?? "",
      lastName: candidate?.lastName ?? "",
      email: candidate?.email ?? "",
      phone: candidate?.phone ?? "",
      location: candidate?.location ?? "",
      linkedIn: candidate?.linkedIn ?? "",
      gitHub: candidate?.gitHub ?? "",
      portfolio: candidate?.portfolio ?? "",
    },
  });

  return (
    <form
      className="space-y-4"
      onSubmit={handleSubmit((values) => {
        setSubmitting(true);
        onSubmit(values);
        setSubmitting(false);
      })}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.id} className="space-y-2">
            <label className="text-sm font-medium text-slate-700" htmlFor={field.id}>
              {field.label}
              {field.required ? <span className="text-red-600"> *</span> : null}
            </label>
            <Input id={field.id} type={field.type} aria-invalid={Boolean(errors[field.id])} {...register(field.id)} />
            {errors[field.id]?.message ? (
              <p className="text-xs text-red-600" role="alert">
                {errors[field.id]?.message}
              </p>
            ) : null}
          </div>
        ))}
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving..." : "Save Candidate"}
        </Button>
      </div>
    </form>
  );
}

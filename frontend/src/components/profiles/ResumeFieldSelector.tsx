"use client";

import { Plus } from "lucide-react";

import { DynamicFieldBuilder } from "@/components/profiles/DynamicFieldBuilder";
import { Button } from "@/components/ui/button";
import type { ProfileField } from "@/lib/types";

const suggestions = {
  CONTACT: ["Name", "Designation", "Email", "Phone", "Location", "LinkedIn", "GitHub", "Portfolio"],
  CONTENT: [
    "Summary",
    "Skills",
    "Experience",
    "Projects",
    "Education",
    "Certifications",
    "Achievements",
    "Awards",
    "Publications",
    "Research",
    "Leadership",
    "Volunteer Experience",
  ],
};

export function ResumeFieldSelector({ fields, onChange }: { fields: ProfileField[]; onChange: (fields: ProfileField[]) => void }) {
  function toggleField(label: string) {
    const existing = fields.find((field) => field.label === label);
    if (existing) {
      onChange(fields.filter((field) => field.id !== existing.id));
      return;
    }

    onChange([
      ...fields,
      {
        id: `resume-field-${Date.now()}-${label}`,
        fieldKey: label.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
        label,
        fieldType: "text",
        required: ["Name", "Email", "Experience"].includes(label),
        displayOnResume: true,
        useForAI: false,
        importance: "medium",
        order: fields.length + 1,
        section: suggestions.CONTACT.includes(label) ? "contact" : "content",
      },
    ]);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-950">What fields do you want on this resume?</h2>
        <p className="mt-1 text-sm text-slate-500">Select fields, add custom sections, and control order explicitly.</p>
      </div>
      {Object.entries(suggestions).map(([group, labels]) => (
        <div key={group} className="space-y-3">
          <h3 className="text-xs font-semibold uppercase text-slate-500">{group}</h3>
          <div className="flex flex-wrap gap-2">
            {labels.map((label) => {
              const selected = fields.some((field) => field.label === label);
              return (
                <Button key={label} variant={selected ? "default" : "outline"} size="sm" onClick={() => toggleField(label)}>
                  {selected ? "Selected" : <Plus className="h-3.5 w-3.5" />}
                  {label}
                </Button>
              );
            })}
          </div>
        </div>
      ))}
      <DynamicFieldBuilder fields={fields} onChange={onChange} title="Selected Resume Fields" />
    </div>
  );
}

"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ProfileField } from "@/lib/types";

export function DynamicField({ field }: { field: ProfileField }) {
  const commonProps = {
    id: field.id,
    name: field.fieldKey,
    required: field.required,
    "aria-label": field.label,
  };

  if (field.fieldType === "textarea") {
    return <Textarea {...commonProps} placeholder={field.label} />;
  }

  if (field.fieldType === "boolean") {
    return (
      <label className="flex h-9 items-center gap-2 rounded-md border bg-white px-3 text-sm">
        <input id={field.id} name={field.fieldKey} type="checkbox" />
        {field.label}
      </label>
    );
  }

  if (field.fieldType === "select" || field.fieldType === "multi_select") {
    return (
      <select
        {...commonProps}
        multiple={field.fieldType === "multi_select"}
        className="min-h-9 w-full rounded-md border border-input bg-white px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value="">Select an option</option>
        {(field.options ?? []).map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    );
  }

  const typeMap: Record<ProfileField["fieldType"], string> = {
    text: "text",
    textarea: "text",
    number: "number",
    percentage: "number",
    currency: "number",
    date: "date",
    date_range: "text",
    boolean: "checkbox",
    select: "text",
    multi_select: "text",
    tags: "text",
    url: "url",
  };

  return <Input {...commonProps} type={typeMap[field.fieldType]} placeholder={field.fieldType === "date_range" ? "Start - End" : field.label} />;
}

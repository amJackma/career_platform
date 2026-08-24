"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { FieldImportance, ProfileField, ProfileFieldType } from "@/lib/types";

const fieldTypes: ProfileFieldType[] = [
  "text",
  "textarea",
  "number",
  "percentage",
  "currency",
  "date",
  "date_range",
  "boolean",
  "select",
  "multi_select",
  "tags",
  "url",
];

const importanceOptions: FieldImportance[] = ["low", "medium", "high", "critical"];

export function DynamicFieldBuilder({
  fields,
  onChange,
  title = "Fields",
}: {
  fields: ProfileField[];
  onChange: (fields: ProfileField[]) => void;
  title?: string;
}) {
  const [label, setLabel] = useState("");
  const [fieldType, setFieldType] = useState<ProfileFieldType>("text");
  const [required, setRequired] = useState(false);
  const [displayOnResume, setDisplayOnResume] = useState(false);
  const [useForAI, setUseForAI] = useState(true);
  const [importance, setImportance] = useState<FieldImportance>("medium");
  const [options, setOptions] = useState("");

  function addField() {
    if (!label.trim()) {
      return;
    }

    const nextField: ProfileField = {
      id: `field-${Date.now()}`,
      fieldKey: label.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_"),
      label: label.trim(),
      fieldType,
      required,
      displayOnResume,
      useForAI,
      importance,
      options: options
        .split(",")
        .map((option) => option.trim())
        .filter(Boolean),
      order: fields.length + 1,
      section: displayOnResume ? "custom" : "collection",
    };

    onChange([...fields, nextField]);
    setLabel("");
    setOptions("");
    setRequired(false);
  }

  function updateField(id: string, updates: Partial<ProfileField>) {
    onChange(fields.map((field) => (field.id === id ? { ...field, ...updates } : field)));
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-slate-950">{title}</h3>
        <p className="text-sm text-slate-500">Add configurable fields without tying the profile to a designation.</p>
      </div>
      <div className="grid gap-3 rounded-lg border bg-slate-50 p-4 lg:grid-cols-[1fr_170px_120px_120px_auto]">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="customFieldLabel">
            Field Label
          </label>
          <Input id="customFieldLabel" value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Security Clearance" />
        </div>
        <LabeledSelect label="Field Type" value={fieldType} onChange={(value) => setFieldType(value as ProfileFieldType)} options={fieldTypes} />
        <label className="flex items-end gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={required} onChange={(event) => setRequired(event.target.checked)} />
          Required
        </label>
        <label className="flex items-end gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={displayOnResume} onChange={(event) => setDisplayOnResume(event.target.checked)} />
          Display
        </label>
        <Button className="self-end" onClick={addField} disabled={!label.trim()}>
          <Plus className="h-4 w-4" />
          Add
        </Button>
        {(fieldType === "select" || fieldType === "multi_select") ? (
          <div className="space-y-2 lg:col-span-5">
            <label className="text-sm font-medium text-slate-700" htmlFor="fieldOptions">
              Options
            </label>
            <Input id="fieldOptions" value={options} onChange={(event) => setOptions(event.target.value)} placeholder="AWS, Azure, GCP" />
          </div>
        ) : null}
      </div>
      <div className="space-y-2">
        {fields.map((field, index) => (
          <div key={field.id} className="grid gap-3 rounded-lg border bg-white p-3 lg:grid-cols-[1fr_150px_140px_120px_auto]">
            <Input value={field.label} onChange={(event) => updateField(field.id, { label: event.target.value })} aria-label={`${field.label} label`} />
            <LabeledSelect value={field.fieldType} onChange={(value) => updateField(field.id, { fieldType: value as ProfileFieldType })} options={fieldTypes} compact />
            <LabeledSelect value={field.importance} onChange={(value) => updateField(field.id, { importance: value as FieldImportance })} options={importanceOptions} compact />
            <div className="flex items-center gap-3 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={field.required} onChange={(event) => updateField(field.id, { required: event.target.checked })} />
                Required
              </label>
            </div>
            <div className="flex justify-end gap-1">
              <Button variant="ghost" size="sm" disabled={index === 0} onClick={() => onChange(move(fields, index, index - 1))}>
                Up
              </Button>
              <Button variant="ghost" size="sm" disabled={index === fields.length - 1} onClick={() => onChange(move(fields, index, index + 1))}>
                Down
              </Button>
              <Button variant="ghost" size="icon" aria-label={`Remove ${field.label}`} onClick={() => onChange(fields.filter((item) => item.id !== field.id))}>
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
            </div>
          </div>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-600">
        <input type="checkbox" checked={useForAI} onChange={(event) => setUseForAI(event.target.checked)} />
        New fields can be used as future AI context
      </label>
      <label className="flex items-center gap-2 text-sm text-slate-600">
        <span>Default importance</span>
        <select
          className="h-8 rounded-md border bg-white px-2"
          value={importance}
          onChange={(event) => setImportance(event.target.value as FieldImportance)}
        >
          {importanceOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function LabeledSelect({
  label,
  value,
  onChange,
  options,
  compact,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  compact?: boolean;
}) {
  const select = (
    <select
      className="h-9 rounded-md border border-input bg-white px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={label ?? "Select option"}
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );

  if (compact || !label) {
    return select;
  }

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      {select}
    </div>
  );
}

function move<T extends { order: number }>(items: T[], from: number, to: number) {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next.map((value, index) => ({ ...value, order: index + 1 }));
}

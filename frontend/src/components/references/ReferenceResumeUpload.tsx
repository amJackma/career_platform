"use client";

import { Upload, X } from "lucide-react";
import type React from "react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { referenceApi } from "@/lib/api";
import { mapReference } from "@/lib/api-mappers";
import type { ReferenceRecord } from "@/lib/types";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export function ReferenceResumeUpload({ onCreated }: { onCreated: (reference: ReferenceRecord) => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [suggestedRole, setSuggestedRole] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function submit() {
    if (!title.trim() || !file) {
      setError("Title and file are required.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("Reference files must be 10 MB or smaller.");
      return;
    }
    setSubmitting(true);
    setError(null);
    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("suggestedRole", suggestedRole);
    formData.append("file", file);
    try {
      const created = await referenceApi.uploadResume(formData);
      onCreated(mapReference(created));
    } catch {
      onCreated({
        id: `ref-resume-${Date.now()}`,
        referenceType: "RESUME",
        inputType: "FILE",
        title,
        description,
        suggestedRole,
        originalFileName: file.name,
        mimeType: file.type,
        fileSize: file.size,
        status: "ACTIVE",
        processingStatus: "NOT_PROCESSED",
        createdAt: new Date().toISOString().slice(0, 10),
        updatedAt: new Date().toISOString().slice(0, 10),
        profiles: [],
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <Field label="Title"><Input value={title} onChange={(event) => setTitle(event.target.value)} /></Field>
      <Field label="Description"><Textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} /></Field>
      <Field label="Suggested Role"><Input value={suggestedRole} onChange={(event) => setSuggestedRole(event.target.value)} placeholder="Metadata only, not a required designation" /></Field>
      <div>
        <label className="text-sm font-medium text-slate-700">File</label>
        <div
          className="mt-2 rounded-lg border border-dashed bg-slate-50 p-6 text-center focus-within:ring-2 focus-within:ring-slate-900"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            setFile(event.dataTransfer.files[0] ?? null);
          }}
        >
          <Upload className="mx-auto h-6 w-6 text-slate-500" />
          <p className="mt-2 text-sm text-slate-600">Drag and drop a PDF, DOCX, or TXT file.</p>
          <Button className="mt-3" variant="outline" type="button" onClick={() => inputRef.current?.click()}>Browse files</Button>
          <input ref={inputRef} className="sr-only" aria-label="Reference resume file" type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
        </div>
        {file ? (
          <div className="mt-2 flex items-center justify-between rounded-md border bg-white px-3 py-2 text-sm">
            <span className="truncate">{file.name} - {file.type || "unknown"} - {Math.round(file.size / 1024)} KB</span>
            <Button size="icon" variant="ghost" type="button" aria-label="Remove selected file" onClick={() => setFile(null)}><X className="h-4 w-4" /></Button>
          </div>
        ) : null}
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <Button disabled={submitting} onClick={submit}>{submitting ? "Uploading..." : "Upload Reference Resume"}</Button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block space-y-1.5 text-sm font-medium text-slate-700"><span>{label}</span>{children}</label>;
}

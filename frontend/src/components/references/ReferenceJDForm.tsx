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

type Method = "paste" | "file";

export function ReferenceJDForm({ onCreated }: { onCreated: (reference: ReferenceRecord) => void }) {
  const [method, setMethod] = useState<Method>("paste");
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [jdText, setJdText] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function submit() {
    if (!title.trim() || (method === "paste" && !jdText.trim()) || (method === "file" && !file)) {
      setError(method === "paste" ? "Title and JD text are required." : "Title and file are required.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const created = method === "paste" ? await referenceApi.createJobDescription({ title, company, role, jdText, notes }) : await uploadFile();
      onCreated(mapReference(created));
    } catch {
      onCreated({
        id: `ref-jd-${Date.now()}`,
        referenceType: "JOB_DESCRIPTION",
        inputType: method === "paste" ? "PASTED" : "FILE",
        title,
        company,
        role,
        contentText: method === "paste" ? jdText : undefined,
        notes,
        originalFileName: file?.name,
        mimeType: file?.type,
        fileSize: file?.size,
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

  function uploadFile() {
    const formData = new FormData();
    formData.append("title", title);
    formData.append("company", company);
    formData.append("role", role);
    formData.append("notes", notes);
    if (file) formData.append("file", file);
    return referenceApi.uploadJobDescription(formData);
  }

  return (
    <div className="space-y-4">
      <div className="flex rounded-md border bg-white p-1">
        <button className={methodButton(method === "paste")} onClick={() => setMethod("paste")} type="button">Paste JD</button>
        <button className={methodButton(method === "file")} onClick={() => setMethod("file")} type="button">Upload File</button>
      </div>
      <Field label="Title"><Input value={title} onChange={(event) => setTitle(event.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Company"><Input value={company} onChange={(event) => setCompany(event.target.value)} /></Field>
        <Field label="Role / Position"><Input value={role} onChange={(event) => setRole(event.target.value)} /></Field>
      </div>
      {method === "paste" ? (
        <Field label="JD Text"><Textarea value={jdText} onChange={(event) => setJdText(event.target.value)} rows={8} /></Field>
      ) : (
        <div>
          <label className="text-sm font-medium text-slate-700">JD File</label>
          <div className="mt-2 rounded-lg border border-dashed bg-slate-50 p-6 text-center">
            <Upload className="mx-auto h-6 w-6 text-slate-500" />
            <p className="mt-2 text-sm text-slate-600">Upload a PDF, DOCX, or TXT job description.</p>
            <Button className="mt-3" variant="outline" type="button" onClick={() => fileInput.current?.click()}>Browse files</Button>
            <input ref={fileInput} className="sr-only" aria-label="Reference job description file" type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          </div>
          {file ? <div className="mt-2 flex items-center justify-between rounded-md border bg-white px-3 py-2 text-sm"><span className="truncate">{file.name} - {Math.round(file.size / 1024)} KB</span><Button size="icon" variant="ghost" aria-label="Remove selected file" onClick={() => setFile(null)}><X className="h-4 w-4" /></Button></div> : null}
        </div>
      )}
      <Field label="Notes"><Textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} /></Field>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="flex justify-end">
        <Button disabled={submitting} onClick={submit}>{submitting ? "Saving..." : "Add Reference JD"}</Button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block space-y-1.5 text-sm font-medium text-slate-700"><span>{label}</span>{children}</label>;
}

function methodButton(active: boolean) {
  return `flex-1 rounded px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-slate-900 ${active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`;
}

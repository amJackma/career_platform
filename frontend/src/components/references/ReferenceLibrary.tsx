"use client";

import { Archive, Brain, Download, Eye, Link2, Pencil, Plus, RotateCcw, Search, Trash2, Upload } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { ReferenceJDForm } from "@/components/references/ReferenceJDForm";
import { ReferenceJDList } from "@/components/references/ReferenceJDList";
import { ReferenceResumeList } from "@/components/references/ReferenceResumeList";
import { ReferenceResumeUpload } from "@/components/references/ReferenceResumeUpload";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { referenceApi } from "@/lib/api";
import { mapReference, mapReferenceAnalysis } from "@/lib/api-mappers";
import type { IntelligenceItem, Profile, ReferenceAnalysis, ReferenceRecord, ReferenceStatus } from "@/lib/types";
import { profiles as mockProfiles, references as mockReferences } from "@/data/mockData";

type Tab = "RESUME" | "JOB_DESCRIPTION";

export function ReferenceLibrary() {
  const [references, setReferences] = useState<ReferenceRecord[]>(mockReferences);
  const [profiles] = useState<Profile[]>(mockProfiles);
  const [tab, setTab] = useState<Tab>("RESUME");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<ReferenceStatus | "ALL">("ACTIVE");
  const [dialog, setDialog] = useState<"resume" | "jd" | null>(null);
  const [selected, setSelected] = useState<ReferenceRecord | null>(null);
  const [assigning, setAssigning] = useState<ReferenceRecord | null>(null);
  const [deleting, setDeleting] = useState<ReferenceRecord | null>(null);
  const [apiMessage, setApiMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    referenceApi
      .list()
      .then((records) => {
        if (active) {
          setReferences(records.map(mapReference));
          setApiMessage(null);
        }
      })
      .catch(() => {
        if (active) {
          setApiMessage("Backend is not reachable. Showing development mock references.");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return references.filter((reference) => {
      const matchesType = reference.referenceType === tab;
      const matchesStatus = status === "ALL" || reference.status === status;
      const searchable = [reference.title, reference.role, reference.company, reference.suggestedRole, reference.originalFileName].filter(Boolean).join(" ").toLowerCase();
      return matchesType && matchesStatus && (!normalized || searchable.includes(normalized));
    });
  }, [query, references, status, tab]);

  function upsertReference(reference: ReferenceRecord) {
    setReferences((current) => [reference, ...current.filter((item) => item.id !== reference.id)]);
  }

  function updateReference(reference: ReferenceRecord, patch: Partial<ReferenceRecord>) {
    const next = { ...reference, ...patch, updatedAt: new Date().toISOString().slice(0, 10) };
    setReferences((current) => current.map((item) => (item.id === reference.id ? next : item)));
    referenceApi
      .update(reference.id, {
        title: next.title,
        description: next.description,
        company: next.company,
        role: next.role,
        suggestedRole: next.suggestedRole,
        notes: next.notes,
        contentText: next.contentText,
        status: next.status,
      })
      .catch(() => setApiMessage("Reference updated locally, but backend update failed."));
  }

  function deleteReference(reference: ReferenceRecord) {
    setReferences((current) => current.filter((item) => item.id !== reference.id));
    setDeleting(null);
    referenceApi.delete(reference.id).catch(() => setApiMessage("Reference deleted locally, but backend deletion failed."));
  }

  function processReference(reference: ReferenceRecord, force = false) {
    setReferences((current) => current.map((item) => item.id === reference.id ? { ...item, processingStatus: "PROCESSING", processingError: undefined } : item));
    const action = force ? referenceApi.reprocess(reference.id) : referenceApi.process(reference.id);
    action
      .then(() => referenceApi.get(reference.id))
      .then((record) => {
        const next = mapReference(record);
        setReferences((current) => current.map((item) => item.id === next.id ? next : item));
        setApiMessage(null);
      })
      .catch((error) => {
        const message = error instanceof Error ? error.message : "Reference analysis failed. You can retry.";
        setReferences((current) => current.map((item) => item.id === reference.id ? { ...item, processingStatus: "FAILED", processingError: message } : item));
        setApiMessage(message);
      });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal text-slate-950">References</h1>
          <p className="mt-1 text-sm text-slate-500">Manage reusable resumes and job descriptions for profile and resume guidance.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setDialog("resume")}>
            <Upload className="h-4 w-4" />
            Add Reference Resume
          </Button>
          <Button variant="outline" onClick={() => setDialog("jd")}>
            <Plus className="h-4 w-4" />
            Add Reference JD
          </Button>
        </div>
      </div>

      {apiMessage ? <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{apiMessage}</div> : null}

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex rounded-md border bg-white p-1">
              <button className={tabButton(tab === "RESUME")} onClick={() => setTab("RESUME")}>Reference Resumes</button>
              <button className={tabButton(tab === "JOB_DESCRIPTION")} onClick={() => setTab("JOB_DESCRIPTION")}>Reference Job Descriptions</button>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative block">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <span className="sr-only">Search references</span>
                <Input className="pl-9 sm:w-72" placeholder="Search title, role, company, file" value={query} onChange={(event) => setQuery(event.target.value)} />
              </label>
              <select className="h-9 rounded-md border bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900" value={status} onChange={(event) => setStatus(event.target.value as ReferenceStatus | "ALL")}>
                <option value="ACTIVE">Active</option>
                <option value="ARCHIVED">Archived</option>
                <option value="ALL">All</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            tab === "RESUME" ? (
              <EmptyState title="No reference resumes yet." description="Reference resumes are optional and can help guide resume structure and content patterns." action={<Button onClick={() => setDialog("resume")}>Add Reference Resume</Button>} />
            ) : (
              <EmptyState title="No reference job descriptions yet." description="Add reusable job descriptions to help build role intelligence later." action={<Button onClick={() => setDialog("jd")}>Add Reference JD</Button>} />
            )
          ) : tab === "RESUME" ? (
            <ReferenceResumeList references={filtered} onView={setSelected} onAssign={setAssigning} onDelete={setDeleting} onUpdate={updateReference} onProcess={processReference} />
          ) : (
            <ReferenceJDList references={filtered} onView={setSelected} onAssign={setAssigning} onDelete={setDeleting} onUpdate={updateReference} onProcess={processReference} />
          )}
        </CardContent>
      </Card>

      <Dialog open={dialog === "resume"} onOpenChange={(open) => setDialog(open ? "resume" : null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Reference Resume</DialogTitle>
            <DialogDescription>Upload a PDF, DOCX, or TXT resume for optional writing and structure guidance later.</DialogDescription>
          </DialogHeader>
          <ReferenceResumeUpload onCreated={(reference) => { upsertReference(reference); setDialog(null); }} />
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "jd"} onOpenChange={(open) => setDialog(open ? "jd" : null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Reference JD</DialogTitle>
            <DialogDescription>Paste a job description or upload a PDF, DOCX, or TXT file.</DialogDescription>
          </DialogHeader>
          <ReferenceJDForm onCreated={(reference) => { upsertReference(reference); setDialog(null); }} />
        </DialogContent>
      </Dialog>

      {selected ? <ReferenceDetails reference={selected} onOpenChange={() => setSelected(null)} /> : null}
      {assigning ? <AssignDialog reference={assigning} profiles={profiles} onClose={() => setAssigning(null)} onSaved={(nextProfiles) => {
        const next = { ...assigning, profiles: nextProfiles };
        setReferences((current) => current.map((item) => (item.id === assigning.id ? next : item)));
        setAssigning(null);
      }} /> : null}
      {deleting ? <DeleteDialog reference={deleting} onClose={() => setDeleting(null)} onDelete={deleteReference} /> : null}
    </div>
  );
}

export function referenceActions(reference: ReferenceRecord, handlers: { onView: (reference: ReferenceRecord) => void; onAssign: (reference: ReferenceRecord) => void; onDelete: (reference: ReferenceRecord) => void; onUpdate: (reference: ReferenceRecord, patch: Partial<ReferenceRecord>) => void; onProcess: (reference: ReferenceRecord, force?: boolean) => void }) {
  const archived = reference.status === "ARCHIVED";
  const processing = reference.processingStatus === "PROCESSING";
  const processed = reference.processingStatus === "PROCESSED";
  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button variant="ghost" size="sm" onClick={() => handlers.onView(reference)}><Eye className="h-4 w-4" />View</Button>
      <Button variant="ghost" size="sm" disabled={processing} onClick={() => handlers.onProcess(reference, processed)}><Brain className="h-4 w-4" />{processing ? "Processing..." : processed ? "Reprocess" : reference.processingStatus === "FAILED" ? "Retry" : "Process"}</Button>
      {reference.inputType === "FILE" ? <Button asChild variant="ghost" size="sm"><a href={referenceApi.downloadUrl(reference.id)}><Download className="h-4 w-4" />Download</a></Button> : null}
      <Button variant="ghost" size="sm" onClick={() => handlers.onView(reference)}><Pencil className="h-4 w-4" />Edit</Button>
      <Button variant="ghost" size="sm" onClick={() => handlers.onAssign(reference)}><Link2 className="h-4 w-4" />Assign</Button>
      <Button variant="ghost" size="sm" onClick={() => handlers.onUpdate(reference, { status: archived ? "ACTIVE" : "ARCHIVED" })}>{archived ? <RotateCcw className="h-4 w-4" /> : <Archive className="h-4 w-4" />}{archived ? "Restore" : "Archive"}</Button>
      <Button variant="ghost" size="sm" onClick={() => handlers.onDelete(reference)}><Trash2 className="h-4 w-4 text-red-600" />Delete</Button>
    </div>
  );
}

export function formatFileSize(bytes?: number) {
  if (!bytes) return "Text";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function ReferenceDetails({ reference, onOpenChange }: { reference: ReferenceRecord; onOpenChange: () => void }) {
  const [analysis, setAnalysis] = useState<ReferenceAnalysis | null>(null);
  const [analysisMessage, setAnalysisMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (reference.processingStatus !== "PROCESSED") {
      setAnalysis(null);
      return () => {
        active = false;
      };
    }
    referenceApi.analysis(reference.id)
      .then((record) => {
        if (active) {
          setAnalysis(mapReferenceAnalysis(record));
          setAnalysisMessage(null);
        }
      })
      .catch(() => {
        if (active) {
          setAnalysisMessage("Reference analysis is not available yet.");
        }
      });
    return () => {
      active = false;
    };
  }, [reference.id, reference.processingStatus]);

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{reference.title}</DialogTitle>
          <DialogDescription>{reference.referenceType === "RESUME" ? "Reference Resume" : "Reference Job Description"}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 text-sm text-slate-700 sm:grid-cols-2">
          <Detail label="Status" value={reference.status} />
          <Detail label="Input Type" value={reference.inputType} />
          <Detail label="Company" value={reference.company || "Not set"} />
          <Detail label="Role" value={reference.role || reference.suggestedRole || "Not set"} />
          <Detail label="File" value={reference.originalFileName || "Pasted text"} />
          <Detail label="Size" value={formatFileSize(reference.fileSize)} />
          <Detail label="Created" value={reference.createdAt || "Not available"} />
          <Detail label="Updated" value={reference.updatedAt || "Not available"} />
        </div>
        {reference.description || reference.notes ? <p className="rounded-md border bg-slate-50 p-3 text-sm text-slate-700">{reference.description || reference.notes}</p> : null}
        {reference.contentText ? <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-md border bg-white p-3 text-sm text-slate-700">{reference.contentText}</pre> : null}
        <div>
          <h3 className="text-sm font-medium text-slate-950">Profiles Using</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {reference.profiles.length === 0 ? <span className="text-sm text-slate-500">No profiles attached.</span> : reference.profiles.map((profile) => <span key={profile.id} className="rounded-full border px-2.5 py-1 text-xs text-slate-700">{profile.designation}</span>)}
          </div>
        </div>
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-slate-950">Extracted Intelligence</h3>
          {reference.processingStatus === "FAILED" ? <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{reference.processingError || "Reference analysis failed. You can retry."}</p> : null}
          {analysisMessage ? <p className="text-sm text-slate-500">{analysisMessage}</p> : null}
          {analysis ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <AnalysisGroup title="Skills" items={items(analysis.analysis.skills)} />
              <AnalysisGroup title="Technologies" items={items(analysis.analysis.technologies)} />
              <AnalysisGroup title="Experience Themes" items={items(analysis.analysis.experienceThemes)} />
              <AnalysisGroup title="Project Themes" items={items(analysis.analysis.projectThemes)} />
              <AnalysisGroup title="Metrics" items={items(analysis.analysis.metrics)} />
              <AnalysisGroup title="Keywords" items={items(analysis.analysis.keywords)} />
              <AnalysisGroup title="Style" items={items(analysis.analysis.writingStyleCharacteristics)} />
              <AnalysisGroup title="Domain Terms" items={items(analysis.analysis.domainTerms)} />
            </div>
          ) : reference.processingStatus === "NOT_PROCESSED" ? <p className="text-sm text-slate-500">This reference has not been processed yet.</p> : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AnalysisGroup({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-md border bg-white p-3">
      <h4 className="text-xs font-semibold uppercase text-slate-500">{title}</h4>
      {items.length === 0 ? <p className="mt-2 text-sm text-slate-400">No signals found.</p> : <div className="mt-2 flex flex-wrap gap-1.5">{items.slice(0, 8).map((item) => <span key={item} className="rounded-full border px-2 py-0.5 text-xs text-slate-700">{item}</span>)}</div>}
    </div>
  );
}

function items(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map((item) => {
    if (typeof item === "string") return item;
    const record = item as Partial<IntelligenceItem>;
    return typeof record.name === "string" ? record.name : "";
  }).filter(Boolean);
}

function AssignDialog({ reference, profiles, onClose, onSaved }: { reference: ReferenceRecord; profiles: Profile[]; onClose: () => void; onSaved: (profiles: ReferenceRecord["profiles"]) => void }) {
  const [selectedIds, setSelectedIds] = useState(reference.profiles.map((profile) => profile.id));
  const selectedProfiles = profiles.filter((profile) => selectedIds.includes(profile.id)).map((profile) => ({ id: profile.id, designation: profile.designation, roleFamily: profile.roleFamily, status: profile.status }));
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Assign Reference</DialogTitle>
          <DialogDescription>Select one or more existing profiles. Reference content remains separate from candidate facts.</DialogDescription>
        </DialogHeader>
        <div className="max-h-80 space-y-2 overflow-y-auto">
          {profiles.map((profile) => (
            <label key={profile.id} className="flex items-center gap-3 rounded-md border bg-white px-3 py-2 text-sm">
              <input type="checkbox" checked={selectedIds.includes(profile.id)} onChange={(event) => setSelectedIds((current) => event.target.checked ? [...current, profile.id] : current.filter((id) => id !== profile.id))} />
              <span><span className="font-medium text-slate-950">{profile.designation}</span><span className="block text-xs text-slate-500">{profile.roleFamily || "No role family"}</span></span>
            </label>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => {
            onSaved(selectedProfiles);
            referenceApi.assignProfiles(reference.id, selectedIds).catch(() => undefined);
          }}>Save</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({ reference, onClose, onDelete }: { reference: ReferenceRecord; onClose: () => void; onDelete: (reference: ReferenceRecord) => void }) {
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Delete Reference?</DialogTitle>
          <DialogDescription>This reference is currently used by {reference.profiles.length} profiles. Deleting it removes those associations, but candidate information and profiles will not be deleted.</DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="bg-red-600 text-white hover:bg-red-700" onClick={() => onDelete(reference)}>Delete</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="rounded-md border bg-white p-3"><span className="block text-xs text-slate-500">{label}</span><span className="mt-1 block font-medium text-slate-950">{value}</span></div>;
}

function tabButton(active: boolean) {
  return `rounded px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-slate-900 ${active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`;
}

"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  History,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Undo2,
} from "lucide-react";

import { ResumePreview } from "@/components/resumes/ResumePreview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { mockResumeContent, resumes as mockResumes } from "@/data/mockData";
import { resumeApi } from "@/lib/api";
import { mapResume, mapResumeAIEditSuggestion, mapResumeContent, mapResumeVersion } from "@/lib/api-mappers";
import { cn } from "@/lib/utils";
import type {
  Resume,
  ResumeAIEditSuggestion,
  ResumeBulletContent,
  ResumeDocumentData,
  ResumeExperienceContent,
  ResumeProjectContent,
  ResumeVersion,
} from "@/lib/types";

type SaveStatus = "saved" | "saving" | "dirty" | "failed";
type ViewMode = "edit" | "preview";

interface EditorState {
  document: ResumeDocumentData;
  revision: number;
  past: ResumeDocumentData[];
  future: ResumeDocumentData[];
  dirty: boolean;
}

type EditorAction =
  | { type: "load"; document: ResumeDocumentData; revision: number }
  | { type: "update"; document: ResumeDocumentData }
  | { type: "markSaved"; revision: number }
  | { type: "undo" }
  | { type: "redo" };

const boundedHistory = 50;
const templates = ["ats-classic", "ats-compact", "technical", "business"];
const sectionLabels: Record<string, string> = {
  summary: "Summary",
  skills: "Skills",
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  certifications: "Certifications",
  customSections: "Custom Sections",
};
const defaultOrder = ["summary", "skills", "experience", "projects", "education", "certifications", "customSections"];

function reducer(state: EditorState, action: EditorAction): EditorState {
  if (action.type === "load") {
    return { document: normalizeDocument(action.document), revision: action.revision, past: [], future: [], dirty: false };
  }
  if (action.type === "update") {
    return {
      ...state,
      document: normalizeDocument(action.document),
      past: [...state.past.slice(-boundedHistory + 1), cloneDocument(state.document)],
      future: [],
      dirty: true,
    };
  }
  if (action.type === "markSaved") {
    return { ...state, revision: action.revision, dirty: false };
  }
  if (action.type === "undo" && state.past.length) {
    const previous = state.past[state.past.length - 1];
    return {
      ...state,
      document: previous,
      past: state.past.slice(0, -1),
      future: [cloneDocument(state.document), ...state.future].slice(0, boundedHistory),
      dirty: true,
    };
  }
  if (action.type === "redo" && state.future.length) {
    const next = state.future[0];
    return {
      ...state,
      document: next,
      past: [...state.past, cloneDocument(state.document)].slice(-boundedHistory),
      future: state.future.slice(1),
      dirty: true,
    };
  }
  return state;
}

export function AdvancedResumeEditor({ resumeId }: { resumeId: string }) {
  const [resume, setResume] = useState<Resume | undefined>(mockResumes.find((item) => item.id === resumeId) ?? mockResumes[0]);
  const [state, dispatch] = useReducer(reducer, {
    document: normalizeDocument(mockResumeContent.document),
    revision: mockResumeContent.revision,
    past: [],
    future: [],
    dirty: false,
  });
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>("edit");
  const [zoom, setZoom] = useState(0.9);
  const [versions, setVersions] = useState<ResumeVersion[]>([]);
  const [versionOpen, setVersionOpen] = useState(false);
  const [previewVersion, setPreviewVersion] = useState<ResumeVersion | undefined>();
  const [versionLabel, setVersionLabel] = useState("Manual Snapshot");
  const [suggestion, setSuggestion] = useState<ResumeAIEditSuggestion | undefined>();
  const [suggestionTarget, setSuggestionTarget] = useState<{ section: string; experienceId?: string; projectId?: string; bulletIndex?: number }>();
  const [aiBusyKey, setAiBusyKey] = useState("");
  const saveSequence = useRef(0);

  useEffect(() => {
    let active = true;
    Promise.allSettled([resumeApi.get(resumeId), resumeApi.content(resumeId), resumeApi.versions(resumeId)])
      .then(([resumeResult, contentResult, versionResult]) => {
        if (!active) {
          return;
        }
        if (resumeResult.status === "fulfilled") {
          setResume(mapResume(resumeResult.value));
        }
        if (contentResult.status === "fulfilled") {
          const mapped = mapResumeContent(contentResult.value);
          dispatch({ type: "load", document: mapped.document, revision: mapped.revision });
        } else if (resumeId === mockResumeContent.resumeId) {
          dispatch({ type: "load", document: mockResumeContent.document, revision: mockResumeContent.revision });
          setNotice("Backend content API unavailable. Editing local mock content for review.");
        }
        if (versionResult.status === "fulfilled") {
          setVersions(versionResult.value.map(mapResumeVersion));
        }
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [resumeId]);

  const saveNow = useCallback(async () => {
    const sequence = ++saveSequence.current;
    setSaveStatus("saving");
    try {
      const response = mapResumeContent(await resumeApi.saveContent(resumeId, {
        document: state.document,
        expectedRevision: state.revision,
        validation: { valid: true, issues: unsupportedWarnings(state.document) },
      }));
      if (sequence === saveSequence.current) {
        dispatch({ type: "markSaved", revision: response.revision });
        setSaveStatus("saved");
      }
    } catch {
      if (resumeId === mockResumeContent.resumeId) {
        if (sequence === saveSequence.current) {
          dispatch({ type: "markSaved", revision: state.revision + 1 });
          setSaveStatus("saved");
        }
        return;
      }
      if (sequence === saveSequence.current) {
        setSaveStatus("failed");
      }
    }
  }, [resumeId, state.document, state.revision]);

  useEffect(() => {
    if (!state.dirty) {
      return;
    }
    setSaveStatus("dirty");
    const timer = window.setTimeout(() => {
      void saveNow();
    }, 900);
    return () => window.clearTimeout(timer);
  }, [saveNow, state.document, state.dirty]);

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (state.dirty || saveStatus === "saving") {
        event.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [state.dirty, saveStatus]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const isMod = event.ctrlKey || event.metaKey;
      if (isMod && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void saveNow();
      }
      if (isMod && event.key.toLowerCase() === "z" && !event.shiftKey) {
        event.preventDefault();
        dispatch({ type: "undo" });
      }
      if (isMod && event.shiftKey && event.key.toLowerCase() === "z") {
        event.preventDefault();
        dispatch({ type: "redo" });
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [saveNow]);

  function updateDocument(updater: (document: ResumeDocumentData) => ResumeDocumentData) {
    dispatch({ type: "update", document: updater(cloneDocument(state.document)) });
  }

  async function createVersion() {
    try {
      const version = mapResumeVersion(await resumeApi.createVersion(resumeId, { label: versionLabel }));
      setVersions((current) => [version, ...current]);
      setNotice("Manual version created.");
    } catch {
      const version: ResumeVersion = {
        id: `local-version-${Date.now()}`,
        resumeId,
        versionNumber: versions.length + 1,
        label: versionLabel || "Manual Snapshot",
        createdByType: "USER",
        document: cloneDocument(state.document),
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setVersions((current) => [version, ...current]);
      setNotice("Backend unavailable. Version snapshot is local only.");
    }
  }

  async function restoreVersion(version: ResumeVersion) {
    try {
      const restored = mapResumeContent(await resumeApi.restoreVersion(resumeId, version.id));
      dispatch({ type: "load", document: restored.document, revision: restored.revision });
      setNotice("Version restored. Current content was preserved as a snapshot first.");
    } catch {
      setVersions((current) => [{
        id: `local-before-restore-${Date.now()}`,
        resumeId,
        versionNumber: current.length + 1,
        label: "Snapshot Before Restore",
        createdByType: "SYSTEM",
        document: cloneDocument(state.document),
        createdAt: new Date().toISOString().slice(0, 10),
      }, ...current]);
      dispatch({ type: "load", document: version.document, revision: state.revision + 1 });
      setNotice("Backend unavailable. Restored local preview and preserved a local snapshot.");
    }
  }

  async function requestSuggestion(operation: string, target: { section: string; experienceId?: string; projectId?: string; bulletIndex?: number }) {
    const busyKey = `${operation}-${target.experienceId ?? target.projectId ?? target.section}-${target.bulletIndex ?? "summary"}`;
    setAiBusyKey(busyKey);
    setSuggestion(undefined);
    setSuggestionTarget(target);
    try {
      const response = mapResumeAIEditSuggestion(await resumeApi.aiEdit(resumeId, {
        operation,
        sectionType: target.section,
        experienceId: target.experienceId,
        projectId: target.projectId,
        bulletId: target.bulletIndex == null ? undefined : String(target.bulletIndex),
      }));
      setSuggestion(response);
    } catch {
      setSuggestion(localSuggestion(operation, target, state.document));
    } finally {
      setAiBusyKey("");
    }
  }

  function acceptSuggestion() {
    if (!suggestion || !suggestionTarget || suggestion.validationStatus !== "VALID") {
      return;
    }
    if (suggestionTarget.section === "SUMMARY") {
      updateDocument((document) => ({ ...document, summary: suggestion.suggestedText }));
    } else if (suggestionTarget.experienceId != null && suggestionTarget.bulletIndex != null) {
      updateBullet(suggestionTarget.experienceId, suggestionTarget.bulletIndex, (bullet) => ({ ...bullet, text: suggestion.suggestedText, sourceFactIds: suggestion.sourceFactIds, keywordsUsed: suggestion.keywordsUsed }));
    } else if (suggestionTarget.projectId != null && suggestionTarget.bulletIndex != null) {
      updateProjectBullet(suggestionTarget.projectId, suggestionTarget.bulletIndex, (bullet) => ({ ...bullet, text: suggestion.suggestedText, sourceFactIds: suggestion.sourceFactIds, keywordsUsed: suggestion.keywordsUsed }));
    }
    setSuggestion(undefined);
  }

  function updateBullet(experienceId: string, bulletIndex: number, updater: (bullet: ResumeBulletContent) => ResumeBulletContent) {
    updateDocument((document) => ({
      ...document,
      experience: document.experience.map((experience) =>
        experience.id === experienceId
          ? { ...experience, bullets: experience.bullets.map((bullet, index) => index === bulletIndex ? updater(bullet) : bullet) }
          : experience,
      ),
    }));
  }

  function updateProjectBullet(projectId: string, bulletIndex: number, updater: (bullet: ResumeBulletContent) => ResumeBulletContent) {
    updateDocument((document) => ({
      ...document,
      projects: document.projects.map((project) =>
        project.id === projectId
          ? { ...project, bullets: project.bullets.map((bullet, index) => index === bulletIndex ? updater(bullet) : bullet) }
          : project,
      ),
    }));
  }

  const activePreview = previewVersion?.document ?? state.document;
  const warnings = unsupportedWarnings(state.document);

  return (
    <div className="space-y-4">
      <EditorToolbar
        resume={resume}
        status={saveStatus}
        canUndo={state.past.length > 0}
        canRedo={state.future.length > 0}
        document={state.document}
        onSave={saveNow}
        onUndo={() => dispatch({ type: "undo" })}
        onRedo={() => dispatch({ type: "redo" })}
        onVersion={() => setVersionOpen(true)}
        onTemplate={(templateId) => updateDocument((document) => ({ ...document, template: { ...document.template, id: templateId } }))}
        onSetting={(key, value) => updateDocument((document) => ({ ...document, template: { ...document.template, settings: { ...settings(document), [key]: value } } }))}
      />

      {notice ? <div className="rounded-md border bg-white px-3 py-2 text-sm text-slate-700 shadow-sm">{notice}</div> : null}
      {warnings.length ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {warnings.length} resume-only/unverified item(s) detected: {warnings.join(", ")}
        </div>
      ) : null}

      <div className="flex gap-2 xl:hidden">
        <Button variant={viewMode === "edit" ? "default" : "outline"} onClick={() => setViewMode("edit")}>Edit</Button>
        <Button variant={viewMode === "preview" ? "default" : "outline"} onClick={() => setViewMode("preview")}>Preview</Button>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(420px,48%)_1fr]">
        <section className={cn("space-y-4", viewMode === "preview" && "hidden xl:block")}>
          {loading ? (
            <div className="rounded-md border border-dashed bg-white p-8 text-center text-sm text-slate-500">Loading editor...</div>
          ) : (
            <StructuredEditors
              document={state.document}
              aiBusyKey={aiBusyKey}
              onChange={updateDocument}
              onSummaryAI={(operation) => requestSuggestion(operation, { section: "SUMMARY" })}
              onBulletAI={(operation, experienceId, bulletIndex) => requestSuggestion(operation, { section: "EXPERIENCE", experienceId, bulletIndex })}
              onProjectAI={(operation, projectId, bulletIndex) => requestSuggestion(operation, { section: "PROJECT", projectId, bulletIndex })}
            />
          )}
        </section>

        <section className={cn("min-h-[720px] overflow-auto rounded-lg border bg-slate-100 p-4", viewMode === "edit" && "hidden xl:block")}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="text-sm font-medium text-slate-700">{previewVersion ? `Previewing ${previewVersion.label}` : "Live Preview"}</div>
            <div className="flex gap-1">
              {[0.75, 0.9, 1].map((value) => (
                <Button key={value} size="sm" variant={zoom === value ? "default" : "outline"} onClick={() => setZoom(value)}>{Math.round(value * 100)}%</Button>
              ))}
              {previewVersion ? <Button size="sm" variant="outline" onClick={() => setPreviewVersion(undefined)}>Current</Button> : null}
            </div>
          </div>
          <ResumePreview document={activePreview} zoom={zoom} />
        </section>
      </div>

      <SuggestionDialog
        suggestion={suggestion}
        open={Boolean(suggestion)}
        onOpenChange={(open) => !open && setSuggestion(undefined)}
        onAccept={acceptSuggestion}
        onTryAgain={() => suggestionTarget && requestSuggestion(suggestion?.operation ?? "BULLET_IMPROVE", suggestionTarget)}
      />

      <VersionDialog
        open={versionOpen}
        onOpenChange={setVersionOpen}
        versions={versions}
        label={versionLabel}
        onLabel={setVersionLabel}
        onCreate={createVersion}
        onPreview={setPreviewVersion}
        onRestore={restoreVersion}
      />
    </div>
  );
}

function EditorToolbar(props: {
  resume?: Resume;
  status: SaveStatus;
  canUndo: boolean;
  canRedo: boolean;
  document: ResumeDocumentData;
  onSave: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onVersion: () => void;
  onTemplate: (templateId: string) => void;
  onSetting: (key: string, value: string | number) => void;
}) {
  return (
    <div className="sticky top-0 z-20 rounded-lg border bg-white p-3 shadow-sm">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <Link href={`/resumes/${props.resume?.id ?? ""}`} className="mb-1 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-950">
            <ArrowLeft className="h-4 w-4" />
            Resume Preview
          </Link>
          <h1 className="text-lg font-semibold text-slate-950">{props.resume?.name ?? "Resume Editor"}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={props.status === "saved" ? "success" : props.status === "failed" ? "warning" : "default"}>{saveLabel(props.status)}</Badge>
          <Button variant="outline" size="sm" onClick={props.onSave}><Save className="h-4 w-4" />Save now</Button>
          <Button variant="outline" size="icon" onClick={props.onUndo} disabled={!props.canUndo} aria-label="Undo"><Undo2 className="h-4 w-4" /></Button>
          <Button variant="outline" size="icon" onClick={props.onRedo} disabled={!props.canRedo} aria-label="Redo"><Redo2 className="h-4 w-4" /></Button>
          <Button variant="outline" size="sm" onClick={props.onVersion}><History className="h-4 w-4" />Versions</Button>
          <label className="text-sm">
            <span className="sr-only">Template</span>
            <select className="h-9 rounded-md border bg-white px-2" value={String(props.document.template?.id ?? "ats-classic")} onChange={(event) => props.onTemplate(event.target.value)}>
              {templates.map((template) => <option key={template} value={template}>{template}</option>)}
            </select>
          </label>
          <label className="text-sm">
            <span className="sr-only">Density</span>
            <select className="h-9 rounded-md border bg-white px-2" value={String(settings(props.document).density ?? "Comfortable")} onChange={(event) => props.onSetting("density", event.target.value)}>
              <option>Comfortable</option>
              <option>Compact</option>
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}

function StructuredEditors(props: {
  document: ResumeDocumentData;
  aiBusyKey: string;
  onChange: (updater: (document: ResumeDocumentData) => ResumeDocumentData) => void;
  onSummaryAI: (operation: string) => void;
  onBulletAI: (operation: string, experienceId: string, bulletIndex: number) => void;
  onProjectAI: (operation: string, projectId: string, bulletIndex: number) => void;
}) {
  const order = props.document.sectionOrder ?? defaultOrder;
  return (
    <>
      <SectionManager document={props.document} onChange={props.onChange} />
      {order.map((section) => {
        if (props.document.sectionVisibility?.[section] === false) {
          return null;
        }
        if (section === "summary") {
          return <SummaryEditor key={section} document={props.document} onChange={props.onChange} onAI={props.onSummaryAI} busy={props.aiBusyKey === "SUMMARY_IMPROVE-summary-summary"} />;
        }
        if (section === "skills") {
          return <SkillsEditor key={section} document={props.document} onChange={props.onChange} />;
        }
        if (section === "experience") {
          return <ExperienceEditor key={section} document={props.document} onChange={props.onChange} onAI={props.onBulletAI} aiBusyKey={props.aiBusyKey} />;
        }
        if (section === "projects") {
          return <ProjectEditor key={section} document={props.document} onChange={props.onChange} onAI={props.onProjectAI} aiBusyKey={props.aiBusyKey} />;
        }
        if (section === "education") {
          return <EducationEditor key={section} document={props.document} onChange={props.onChange} />;
        }
        return null;
      })}
    </>
  );
}

function SectionManager({ document, onChange }: { document: ResumeDocumentData; onChange: (updater: (document: ResumeDocumentData) => ResumeDocumentData) => void }) {
  const order = document.sectionOrder ?? defaultOrder;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sections</CardTitle>
        <CardDescription>Move or hide sections without deleting resume content.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {order.map((section, index) => (
          <div key={section} className="flex items-center justify-between rounded-md border bg-slate-50 px-3 py-2">
            <span className="text-sm font-medium text-slate-700">{sectionLabels[section] ?? section}</span>
            <div className="flex gap-1">
              <Button size="icon" variant="ghost" aria-label={`Move ${section} up`} disabled={index === 0} onClick={() => onChange((doc) => ({ ...doc, sectionOrder: move(order, index, index - 1) }))}><ArrowUp className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" aria-label={`Move ${section} down`} disabled={index === order.length - 1} onClick={() => onChange((doc) => ({ ...doc, sectionOrder: move(order, index, index + 1) }))}><ArrowDown className="h-4 w-4" /></Button>
              <Button size="sm" variant="outline" onClick={() => onChange((doc) => ({ ...doc, sectionVisibility: { ...doc.sectionVisibility, [section]: doc.sectionVisibility?.[section] === false } }))}>
                {document.sectionVisibility?.[section] === false ? "Show" : "Hide"}
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function SummaryEditor({ document, onChange, onAI, busy }: { document: ResumeDocumentData; onChange: (updater: (document: ResumeDocumentData) => ResumeDocumentData) => void; onAI: (operation: string) => void; busy: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Professional Summary</CardTitle>
        <CardDescription>{document.summary.length} characters. AI suggestions preview before replacing text.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Textarea rows={5} value={document.summary} onChange={(event) => onChange((doc) => ({ ...doc, summary: event.target.value }))} aria-label="Professional summary" />
        <div className="flex flex-wrap gap-2">
          {["SUMMARY_IMPROVE", "BULLET_SHORTEN", "BULLET_TECHNICAL", "BULLET_IMPACT", "BULLET_TARGET_ALIGN"].map((operation) => (
            <Button key={operation} size="sm" variant="outline" disabled={busy} onClick={() => onAI(operation)}>
              <Sparkles className="h-4 w-4" />{operationLabel(operation)}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function SkillsEditor({ document, onChange }: { document: ResumeDocumentData; onChange: (updater: (document: ResumeDocumentData) => ResumeDocumentData) => void }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Skills</CardTitle>
        <CardDescription>Only selected verified skills are present by default.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {document.skills.map((skill, index) => (
          <div key={`${skill.name}-${index}`} className="grid gap-2 sm:grid-cols-[1fr_160px_auto]">
            <Input value={skill.name} aria-label="Skill presentation label" onChange={(event) => onChange((doc) => ({ ...doc, skills: doc.skills.map((item, i) => i === index ? { ...item, name: event.target.value } : item) }))} />
            <Input value={skill.category ?? ""} aria-label="Skill category" onChange={(event) => onChange((doc) => ({ ...doc, skills: doc.skills.map((item, i) => i === index ? { ...item, category: event.target.value } : item) }))} />
            <Button size="icon" variant="ghost" aria-label="Remove skill" onClick={() => onChange((doc) => ({ ...doc, skills: doc.skills.filter((_, i) => i !== index) }))}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function ExperienceEditor(props: { document: ResumeDocumentData; onChange: (updater: (document: ResumeDocumentData) => ResumeDocumentData) => void; onAI: (operation: string, experienceId: string, bulletIndex: number) => void; aiBusyKey: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Experience</CardTitle>
        <CardDescription>Factual fields are resume-level presentation overrides here, not Candidate updates.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {props.document.experience.map((experience) => (
          <div key={experience.id} className="rounded-md border p-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <Input value={experience.company} aria-label="Company override" onChange={(event) => updateExperience(props.onChange, experience.id, { company: event.target.value })} />
              <Input value={experience.designation} aria-label="Title override" onChange={(event) => updateExperience(props.onChange, experience.id, { designation: event.target.value })} />
            </div>
            <div className="mt-3 space-y-2">
              {experience.bullets.map((bullet, index) => (
                <BulletEditor
                  key={`${experience.id}-${index}`}
                  bullet={bullet}
                  warning={bulletWarning(bullet.text, props.document)}
                  onText={(text) => updateExperienceBullet(props.onChange, experience.id, index, { ...bullet, text })}
                  onDelete={() => updateExperienceBullets(props.onChange, experience.id, (bullets) => bullets.filter((_, i) => i !== index))}
                  onDuplicate={() => updateExperienceBullets(props.onChange, experience.id, (bullets) => insertAt(bullets, index + 1, { ...bullet, text: `${bullet.text}` }))}
                  onMoveUp={() => updateExperienceBullets(props.onChange, experience.id, (bullets) => move(bullets, index, index - 1))}
                  onMoveDown={() => updateExperienceBullets(props.onChange, experience.id, (bullets) => move(bullets, index, index + 1))}
                  canMoveUp={index > 0}
                  canMoveDown={index < experience.bullets.length - 1}
                  onAI={(operation) => props.onAI(operation, experience.id, index)}
                  busy={props.aiBusyKey.includes(`${experience.id}-${index}`)}
                />
              ))}
              <Button size="sm" variant="outline" onClick={() => updateExperienceBullets(props.onChange, experience.id, (bullets) => [...bullets, emptyBullet()])}><Plus className="h-4 w-4" />Add Bullet</Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function ProjectEditor(props: { document: ResumeDocumentData; onChange: (updater: (document: ResumeDocumentData) => ResumeDocumentData) => void; onAI: (operation: string, projectId: string, bulletIndex: number) => void; aiBusyKey: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Projects</CardTitle>
        <CardDescription>Deleting here removes content from this resume only.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {props.document.projects.map((project) => (
          <div key={project.id} className="rounded-md border p-3">
            <Input value={project.name} aria-label="Project presentation name" onChange={(event) => updateProject(props.onChange, project.id, { name: event.target.value })} />
            <Textarea className="mt-2" rows={3} value={project.description ?? ""} aria-label="Project description" onChange={(event) => updateProject(props.onChange, project.id, { description: event.target.value })} />
            <div className="mt-3 space-y-2">
              {project.bullets.map((bullet, index) => (
                <BulletEditor
                  key={`${project.id}-${index}`}
                  bullet={bullet}
                  warning={bulletWarning(bullet.text, props.document)}
                  onText={(text) => updateProjectBulletState(props.onChange, project.id, index, { ...bullet, text })}
                  onDelete={() => updateProjectBullets(props.onChange, project.id, (bullets) => bullets.filter((_, i) => i !== index))}
                  onDuplicate={() => updateProjectBullets(props.onChange, project.id, (bullets) => insertAt(bullets, index + 1, { ...bullet }))}
                  onMoveUp={() => updateProjectBullets(props.onChange, project.id, (bullets) => move(bullets, index, index - 1))}
                  onMoveDown={() => updateProjectBullets(props.onChange, project.id, (bullets) => move(bullets, index, index + 1))}
                  canMoveUp={index > 0}
                  canMoveDown={index < project.bullets.length - 1}
                  onAI={(operation) => props.onAI(operation, project.id, index)}
                  busy={props.aiBusyKey.includes(`${project.id}-${index}`)}
                />
              ))}
              <Button size="sm" variant="outline" onClick={() => updateProjectBullets(props.onChange, project.id, (bullets) => [...bullets, emptyBullet()])}><Plus className="h-4 w-4" />Add Bullet</Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function BulletEditor(props: {
  bullet: ResumeBulletContent;
  warning?: string;
  onText: (text: string) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onAI: (operation: string) => void;
  busy: boolean;
}) {
  return (
    <div className="rounded-md bg-slate-50 p-2">
      <Textarea rows={2} value={props.bullet.text} onChange={(event) => props.onText(event.target.value)} aria-label="Resume bullet" />
      {props.warning ? <div className="mt-1 text-xs text-amber-700">{props.warning}</div> : null}
      <details className="mt-1 text-xs text-slate-500">
        <summary className="cursor-pointer">View Sources</summary>
        <div className="mt-1">Source facts: {props.bullet.sourceFactIds.length ? props.bullet.sourceFactIds.join(", ") : "Manual resume-only content"}</div>
      </details>
      <div className="mt-2 flex flex-wrap gap-1">
        <Button size="icon" variant="ghost" aria-label="Move bullet up" disabled={!props.canMoveUp} onClick={props.onMoveUp}><ArrowUp className="h-4 w-4" /></Button>
        <Button size="icon" variant="ghost" aria-label="Move bullet down" disabled={!props.canMoveDown} onClick={props.onMoveDown}><ArrowDown className="h-4 w-4" /></Button>
        <Button size="sm" variant="outline" onClick={props.onDuplicate}>Duplicate</Button>
        <Button size="sm" variant="outline" onClick={props.onDelete}><Trash2 className="h-4 w-4" />Delete</Button>
        {["BULLET_IMPROVE", "BULLET_SHORTEN", "BULLET_TECHNICAL", "BULLET_IMPACT", "BULLET_TARGET_ALIGN"].map((operation) => (
          <Button key={operation} size="sm" variant="outline" disabled={props.busy} onClick={() => props.onAI(operation)}>
            <Sparkles className="h-4 w-4" />{operationLabel(operation)}
          </Button>
        ))}
      </div>
    </div>
  );
}

function EducationEditor({ document, onChange }: { document: ResumeDocumentData; onChange: (updater: (document: ResumeDocumentData) => ResumeDocumentData) => void }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Education</CardTitle>
        <CardDescription>Presentation edits only. No AI is used for education formatting.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {document.education.map((education, index) => (
          <div key={education.id ?? index} className="grid gap-2 sm:grid-cols-2">
            {["degree", "fieldOfStudy", "institution", "endDate"].map((field) => (
              <Input key={field} value={education[field] ?? ""} aria-label={field} onChange={(event) => onChange((doc) => ({ ...doc, education: doc.education.map((item, i) => i === index ? { ...item, [field]: event.target.value } : item) }))} />
            ))}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function SuggestionDialog(props: { suggestion?: ResumeAIEditSuggestion; open: boolean; onOpenChange: (open: boolean) => void; onAccept: () => void; onTryAgain: () => void }) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>AI Suggestion</DialogTitle>
          <DialogDescription>Review before accepting. Invalid suggestions are blocked by fact validation.</DialogDescription>
        </DialogHeader>
        {props.suggestion ? (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-md border bg-slate-50 p-3 text-sm"><div className="font-medium">Current</div><p className="mt-2">{props.suggestion.originalText}</p></div>
              <div className="rounded-md border bg-slate-50 p-3 text-sm"><div className="font-medium">Suggested</div><p className="mt-2">{props.suggestion.suggestedText}</p></div>
            </div>
            {props.suggestion.validationStatus === "INVALID" ? (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{props.suggestion.validationIssues.join(", ")}</div>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => props.onOpenChange(false)}>Cancel</Button>
              <Button variant="outline" onClick={props.onTryAgain}><RotateCcw className="h-4 w-4" />Try Again</Button>
              <Button onClick={props.onAccept} disabled={props.suggestion.validationStatus !== "VALID"}><Check className="h-4 w-4" />Accept</Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function VersionDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  versions: ResumeVersion[];
  label: string;
  onLabel: (value: string) => void;
  onCreate: () => void;
  onPreview: (version: ResumeVersion) => void;
  onRestore: (version: ResumeVersion) => void;
}) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Version History</DialogTitle>
          <DialogDescription>Previewing does not mutate current content. Restore snapshots current content first.</DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Input value={props.label} onChange={(event) => props.onLabel(event.target.value)} aria-label="Version label" />
          <Button onClick={props.onCreate}>Create Version</Button>
        </div>
        <div className="max-h-[420px] space-y-2 overflow-auto">
          {props.versions.map((version) => (
            <div key={version.id} className="flex items-center justify-between rounded-md border p-3">
              <div>
                <div className="font-medium text-slate-950">{version.label}</div>
                <div className="text-sm text-slate-500">Version {version.versionNumber} · {version.createdAt ?? "Unknown date"} · {version.createdByType}</div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => props.onPreview(version)}><Eye className="h-4 w-4" />Preview</Button>
                <Button size="sm" onClick={() => props.onRestore(version)}>Restore</Button>
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function updateExperience(onChange: (updater: (document: ResumeDocumentData) => ResumeDocumentData) => void, id: string, patch: Partial<ResumeExperienceContent>) {
  onChange((doc) => ({ ...doc, experience: doc.experience.map((item) => item.id === id ? { ...item, ...patch } : item) }));
}

function updateExperienceBullets(onChange: (updater: (document: ResumeDocumentData) => ResumeDocumentData) => void, id: string, updater: (bullets: ResumeBulletContent[]) => ResumeBulletContent[]) {
  onChange((doc) => ({ ...doc, experience: doc.experience.map((item) => item.id === id ? { ...item, bullets: updater(item.bullets) } : item) }));
}

function updateExperienceBullet(onChange: (updater: (document: ResumeDocumentData) => ResumeDocumentData) => void, id: string, index: number, bullet: ResumeBulletContent) {
  updateExperienceBullets(onChange, id, (bullets) => bullets.map((item, i) => i === index ? bullet : item));
}

function updateProject(onChange: (updater: (document: ResumeDocumentData) => ResumeDocumentData) => void, id: string, patch: Partial<ResumeProjectContent>) {
  onChange((doc) => ({ ...doc, projects: doc.projects.map((item) => item.id === id ? { ...item, ...patch } : item) }));
}

function updateProjectBullets(onChange: (updater: (document: ResumeDocumentData) => ResumeDocumentData) => void, id: string, updater: (bullets: ResumeBulletContent[]) => ResumeBulletContent[]) {
  onChange((doc) => ({ ...doc, projects: doc.projects.map((item) => item.id === id ? { ...item, bullets: updater(item.bullets) } : item) }));
}

function updateProjectBulletState(onChange: (updater: (document: ResumeDocumentData) => ResumeDocumentData) => void, id: string, index: number, bullet: ResumeBulletContent) {
  updateProjectBullets(onChange, id, (bullets) => bullets.map((item, i) => i === index ? bullet : item));
}

function normalizeDocument(document: ResumeDocumentData): ResumeDocumentData {
  const order = document.sectionOrder?.length ? document.sectionOrder : defaultOrder;
  return {
    ...document,
    sectionOrder: order,
    sectionVisibility: { summary: true, skills: true, experience: true, projects: true, education: true, certifications: true, customSections: true, ...document.sectionVisibility },
  };
}

function cloneDocument(document: ResumeDocumentData): ResumeDocumentData {
  return JSON.parse(JSON.stringify(document)) as ResumeDocumentData;
}

function move<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) {
    return items;
  }
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function insertAt<T>(items: T[], index: number, item: T): T[] {
  const next = [...items];
  next.splice(index, 0, item);
  return next;
}

function emptyBullet(): ResumeBulletContent {
  return { text: "", sourceFactIds: [], keywordsUsed: [] };
}

function settings(document: ResumeDocumentData): Record<string, string | number> {
  const template = document.template ?? {};
  const raw = template.settings;
  return raw && typeof raw === "object" ? raw as Record<string, string | number> : {};
}

function unsupportedWarnings(document: ResumeDocumentData): string[] {
  const verified = new Set(document.skills.map((skill) => skill.name.toLowerCase()));
  const terms = ["kubernetes", "terraform"];
  const content = JSON.stringify(document).toLowerCase();
  return terms.filter((term) => content.includes(term) && !verified.has(term));
}

function bulletWarning(text: string, document: ResumeDocumentData) {
  const warnings = unsupportedWarnings({ ...document, summary: text, experience: [], projects: [] });
  return warnings.length ? `${warnings.join(", ")} not found in verified candidate skills. Keep as resume-only user content or confirm the fact later.` : undefined;
}

function localSuggestion(operation: string, target: { section: string; experienceId?: string; projectId?: string; bulletIndex?: number }, document: ResumeDocumentData): ResumeAIEditSuggestion {
  const originalText = target.section === "SUMMARY"
    ? document.summary
    : target.experienceId
      ? document.experience.find((item) => item.id === target.experienceId)?.bullets[target.bulletIndex ?? 0]?.text ?? ""
      : document.projects.find((item) => item.id === target.projectId)?.bullets[target.bulletIndex ?? 0]?.text ?? "";
  const suggestedText = operation.includes("SHORTEN") && originalText.length > 100 ? `${originalText.slice(0, 100).replace(/\s+\S*$/, "")}.` : originalText;
  return {
    suggestionId: `local-${Date.now()}`,
    operation,
    originalText,
    suggestedText,
    sourceFactIds: [],
    keywordsUsed: [],
    validationStatus: unsupportedWarnings({ ...document, summary: suggestedText, experience: [], projects: [] }).length ? "INVALID" : "VALID",
    validationIssues: unsupportedWarnings({ ...document, summary: suggestedText, experience: [], projects: [] }),
  };
}

function saveLabel(status: SaveStatus) {
  return { saved: "Saved", saving: "Saving...", dirty: "Unsaved changes", failed: "Save failed" }[status];
}

function operationLabel(operation: string) {
  return operation.replace(/^BULLET_|^SUMMARY_/, "").replaceAll("_", " ").toLowerCase();
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Edit3, FileText, RefreshCcw, Wand2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { mockResumeContent, resumes as mockResumes } from "@/data/mockData";
import { resumeApi } from "@/lib/api";
import { mapResume, mapResumeContent, mapResumeGenerationResult, mapResumeVersion } from "@/lib/api-mappers";
import type { Resume, ResumeContent, ResumeGenerationSectionError, ResumeVersion } from "@/lib/types";
import { ResumePreview } from "@/components/resumes/ResumePreview";

const stages = [
  "Preparing verified candidate context",
  "Generating professional summary",
  "Optimizing experience",
  "Preparing projects",
  "Assembling resume",
  "Validating factual consistency",
];

export function ResumeEditor({ resumeId }: { resumeId: string }) {
  const [resume, setResume] = useState<Resume | undefined>(mockResumes.find((item) => item.id === resumeId) ?? mockResumes[0]);
  const [content, setContent] = useState<ResumeContent | undefined>();
  const [versions, setVersions] = useState<ResumeVersion[]>([]);
  const [errors, setErrors] = useState<ResumeGenerationSectionError[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState("");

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
          setContent(mapResumeContent(contentResult.value));
        }
        if (versionResult.status === "fulfilled") {
          setVersions(versionResult.value.map(mapResumeVersion));
        }
      })
      .catch(() => setNotice("Backend unavailable. Showing local generated resume preview."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [resumeId]);

  const activeContent = content ?? (resumeId === mockResumeContent.resumeId ? mockResumeContent : undefined);

  async function generate() {
    setGenerating(true);
    setErrors([]);
    setNotice("");
    try {
      const result = mapResumeGenerationResult(await resumeApi.generate(resumeId));
      if (result.content) {
        setContent(result.content);
      }
      setErrors(result.errors);
      setNotice(result.errors.length ? "Generation completed with section issues. Retry failed sections individually." : "Resume generated and saved as Version 1.");
      const refreshed = mapResume(await resumeApi.get(resumeId));
      setResume(refreshed);
    } catch {
      setNotice("AI resume generation is not configured or the backend is unavailable.");
    } finally {
      setGenerating(false);
    }
  }

  async function regenerateSummary() {
    try {
      setContent(mapResumeContent(await resumeApi.regenerateSummary(resumeId)));
      setNotice("Summary regenerated. Other sections were left unchanged.");
    } catch {
      setNotice("Summary regeneration is unavailable.");
    }
  }

  const status = resume?.status ?? "DRAFT";
  const canGenerate = useMemo(() => status === "READY_TO_GENERATE" || status === "GENERATION_FAILED" || status === "DRAFT", [status]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link href="/resumes" className="mb-2 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-950">
            <ArrowLeft className="h-4 w-4" />
            Resumes
          </Link>
          <h1 className="text-2xl font-semibold tracking-normal text-slate-950">{resume?.name ?? "Resume"}</h1>
          <p className="mt-1 text-sm text-slate-500">Generated resume content stays separate from candidate facts.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {activeContent ? (
            <Button asChild variant="outline">
              <Link href={`/resumes/${resumeId}/edit`}>
                <Edit3 className="h-4 w-4" />
                Edit Resume
              </Link>
            </Button>
          ) : null}
          <Button onClick={generate} disabled={generating || !canGenerate}>
            <Wand2 className="h-4 w-4" />
            {generating ? "Generating..." : activeContent ? "Regenerate Resume" : "Generate Resume"}
          </Button>
          <Button variant="outline" disabled>
            <FileText className="h-4 w-4" />
            Download later
          </Button>
        </div>
      </div>

      {notice ? <div className="rounded-md border bg-white px-3 py-2 text-sm text-slate-700 shadow-sm">{notice}</div> : null}

      <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Generation Status</CardTitle>
              <CardDescription>Stages reflect backend generation steps.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Badge variant={status === "GENERATED" ? "success" : status === "GENERATION_FAILED" ? "warning" : "default"}>{status.replaceAll("_", " ")}</Badge>
              <div className="space-y-2">
                {stages.map((stage) => (
                  <div key={stage} className="rounded-md border bg-slate-50 px-3 py-2 text-sm text-slate-700">{stage}</div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Section Actions</CardTitle>
              <CardDescription>Regenerate one section without touching unrelated content.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start" onClick={regenerateSummary} disabled={!activeContent}>
                <RefreshCcw className="h-4 w-4" />
                Regenerate Summary
              </Button>
              {activeContent?.document.experience.map((experience) => (
                <Button key={experience.id} variant="outline" className="w-full justify-start" onClick={async () => {
                  try {
                    setContent(mapResumeContent(await resumeApi.regenerateExperience(resumeId, experience.id)));
                    setNotice(`${experience.company} regenerated. Other experiences were left unchanged.`);
                  } catch {
                    setNotice(`Could not regenerate ${experience.company}.`);
                  }
                }}>
                  <RefreshCcw className="h-4 w-4" />
                  {experience.company}
                </Button>
              ))}
            </CardContent>
          </Card>

          {errors.length ? (
            <Card>
              <CardHeader>
                <CardTitle>Section Issues</CardTitle>
                <CardDescription>Successful sections are preserved.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {errors.map((error) => (
                  <div key={`${error.section}-${error.sourceId}`} className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                    <div className="font-medium">{error.section}</div>
                    <div>{error.message}</div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Versions</CardTitle>
              <CardDescription>Initial generation creates V1.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-slate-600">
              {versions.length ? versions.map((version) => <div key={version.id}>{version.label}</div>) : <div>No saved versions yet.</div>}
            </CardContent>
          </Card>
        </aside>

        <section>
          {loading ? (
            <div className="rounded-md border border-dashed p-8 text-center text-sm text-slate-500">Loading resume content...</div>
          ) : activeContent ? (
            <ResumePreview document={activeContent.document} />
          ) : (
            <div className="rounded-md border border-dashed bg-white p-8 text-center">
              <p className="text-sm font-medium text-slate-950">No generated content yet</p>
              <p className="mt-1 text-sm text-slate-500">Generate the approved plan to create the first resume version.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

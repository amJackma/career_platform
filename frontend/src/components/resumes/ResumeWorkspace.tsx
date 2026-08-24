"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Copy, Eye, FilePlus2, MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { candidates, profiles, resumes as mockResumes } from "@/data/mockData";
import { resumeApi } from "@/lib/api";
import { mapResume } from "@/lib/api-mappers";
import type { Resume, ResumeMode, ResumeStatus } from "@/lib/types";

const modeLabels: Record<ResumeMode, string> = {
  GENERAL_ROLE: "General Role",
  TARGET_JD: "Target JD",
  REFERENCE_INSPIRED: "Reference Inspired",
  EXISTING_RESUME_IMPROVEMENT: "Existing Resume Improvement",
};

const statusVariant: Record<ResumeStatus, "default" | "success" | "warning" | "muted"> = {
  DRAFT: "warning",
  READY_TO_GENERATE: "success",
  GENERATING: "default",
  GENERATION_FAILED: "warning",
  GENERATED: "success",
  EDITING: "default",
  FINAL: "muted",
};

export function ResumeWorkspace() {
  const [resumes, setResumes] = useState<Resume[]>(mockResumes);
  const [state, setState] = useState<"loading" | "ready" | "fallback">("loading");

  useEffect(() => {
    let active = true;
    resumeApi
      .list()
      .then((items) => {
        if (active) {
          const mapped = items.map(mapResume);
          setResumes(mapped.length ? mapped : mockResumes);
          setState("ready");
        }
      })
      .catch(() => {
        if (active) {
          setResumes(mockResumes);
          setState("fallback");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const rows = useMemo(
    () =>
      resumes.map((resume) => {
        const candidate = candidates.find((item) => item.id === resume.candidateId);
        const profile = profiles.find((item) => item.id === resume.profileId);
        return {
          ...resume,
          candidateName: candidate ? `${candidate.firstName} ${candidate.lastName}` : "Unknown candidate",
          profileName: profile?.designation ?? "Unassigned profile",
        };
      }),
    [resumes],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal text-slate-950">Resumes</h1>
          <p className="mt-1 text-sm text-slate-500">Create, customize, and manage ATS-ready resumes.</p>
        </div>
        <Button asChild>
          <Link href="/resumes/new">
            <FilePlus2 className="h-4 w-4" />
            Create Resume
          </Link>
        </Button>
      </div>

      {state === "fallback" ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Backend resumes API is unavailable, so this workspace is showing centralized development data.
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Resume Drafts and Generation Plans</CardTitle>
          <CardDescription>Drafts here are approved context plans. Final resume generation starts in the next phase.</CardDescription>
        </CardHeader>
        <CardContent>
          {state === "loading" ? (
            <div className="rounded-md border border-dashed p-8 text-center text-sm text-slate-500">Loading resume drafts...</div>
          ) : rows.length === 0 ? (
            <div className="rounded-md border border-dashed p-8 text-center">
              <p className="text-sm font-medium text-slate-950">No resume drafts yet</p>
              <p className="mt-1 text-sm text-slate-500">Create a resume plan to prepare generation context.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Resume Name</TableHead>
                  <TableHead>Candidate</TableHead>
                  <TableHead>Profile</TableHead>
                  <TableHead>Target Company</TableHead>
                  <TableHead>Template</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((resume) => (
                  <TableRow key={resume.id}>
                    <TableCell className="font-medium text-slate-950">{resume.name}</TableCell>
                    <TableCell>{resume.candidateName}</TableCell>
                    <TableCell>{resume.profileName}</TableCell>
                    <TableCell>{resume.targetCompany ?? "Not targeted"}</TableCell>
                    <TableCell>{resume.templateId ?? "Not selected"}</TableCell>
                    <TableCell>{modeLabels[resume.mode]}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[resume.status]}>{resume.status.replaceAll("_", " ")}</Badge>
                    </TableCell>
                    <TableCell>{resume.updatedAt}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" aria-label="Continue draft" asChild>
                          <Link href={`/resumes/${resume.id}`}>
                            <Pencil className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button variant="ghost" size="icon" aria-label="View draft" asChild>
                          <Link href={`/resumes/${resume.id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button variant="ghost" size="icon" aria-label="Duplicate draft">
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" aria-label="Delete draft">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" aria-label="More actions">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

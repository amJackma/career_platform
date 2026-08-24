"use client";

import Link from "next/link";
import { Brain, Copy, Edit, FileText, Link2, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { profileApi, roleIntelligenceApi } from "@/lib/api";
import { mapProfile, mapReference, mapRoleIntelligence } from "@/lib/api-mappers";
import { referenceApi } from "@/lib/api";
import type { Candidate, IntelligenceItem, Profile, ReferenceRecord, RoleIntelligence } from "@/lib/types";
import { references as mockReferences } from "@/data/mockData";

export function ProfileDetails({ profile: initialProfile, candidate }: { profile: Profile; candidate: Candidate }) {
  const [profile, setProfile] = useState(initialProfile);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [attachOpen, setAttachOpen] = useState(false);
  const [library, setLibrary] = useState<ReferenceRecord[]>(mockReferences);
  const [roleIntelligence, setRoleIntelligence] = useState<RoleIntelligence | null>(null);
  const [buildingIntelligence, setBuildingIntelligence] = useState(false);

  useEffect(() => {
    let active = true;
    profileApi
      .get(initialProfile.id)
      .then((record) => {
        if (active) {
          setProfile((current) => ({ ...current, ...mapProfile(record) }));
          setApiError(null);
        }
      })
      .catch(() => {
        if (active) {
          setApiError("Backend is not reachable. Showing development mock profile.");
        }
      });
    return () => {
      active = false;
    };
  }, [initialProfile.id]);

  useEffect(() => {
    let active = true;
    referenceApi
      .list()
      .then((records) => {
        if (active) {
          setLibrary(records.map(mapReference).filter((reference) => reference.status === "ACTIVE"));
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    roleIntelligenceApi
      .get(initialProfile.id)
      .then((record) => {
        if (active) {
          setRoleIntelligence(mapRoleIntelligence(record));
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [initialProfile.id]);

  if (deleted) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Profile Deleted</CardTitle>
          <CardDescription>The profile was removed from this local workspace.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/profiles">Back to Profiles</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal text-slate-950">{profile.designation}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {candidate.firstName} {candidate.lastName} - {profile.roleFamily || "No role family"}
          </p>
          <div className="mt-3">
            <StatusBadge status={profile.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href={`/profiles/${profile.id}/edit`}>
              <Edit className="h-4 w-4" />
              Edit
            </Link>
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setProfile({
                ...profile,
                id: `profile-copy-${Date.now()}`,
                designation: `${profile.designation} Copy`,
                status: "draft",
              });
              profileApi.duplicate(profile.id).catch(() => setApiError("Profile was duplicated locally, but backend duplication failed."));
            }}
          >
            <Copy className="h-4 w-4" />
            Duplicate
          </Button>
          <Button variant="outline" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4 text-red-600" />
            Delete
          </Button>
          <Button disabled title="Coming in Resume Generation phase">
            <FileText className="h-4 w-4" />
            Create Resume
          </Button>
        </div>
      </div>
      {apiError ? <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{apiError}</div> : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Completeness" value={`${profile.completeness}%`} />
        <Metric label="Resume Fields" value={String(profile.fields.length)} />
        <Metric label="Collection Fields" value={String(profile.collectionFields.length)} />
        <Metric label="References" value={String(profile.references.length)} />
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <ListCard title="Resume Fields" description="Fields selected for resume output." items={profile.fields.map((field) => `${field.order}. ${field.label} (${field.fieldType})`)} />
        <ListCard title="Collection Fields" description="Context fields for future resume generation." items={profile.collectionFields.map((field) => `${field.order}. ${field.label} (${field.importance})`)} />
        <ListCard title="Skills" description="Profile recommendations, not candidate facts." items={profile.skillCategories.flatMap((category) => category.skills.map((skill) => `${category.name}: ${skill.name} - ${skill.importance} ${skill.priority}`))} />
        <ListCard title="Experience Themes" description="Verified candidate experience to prioritize." items={profile.experienceThemes.map((theme) => `${theme.name} - ${theme.importance}`)} />
        <ListCard title="Metrics" description="Desired evidence types, not fabricated values." items={profile.metricConfigurations.map((metric) => `${metric.name} - ${metric.unitType}`)} />
        <ListCard title="Projects" description="Recommended project themes only." items={profile.projectThemes.map((theme) => `${theme.name} - ${theme.recommendedTechnologies.join(", ")}`)} />
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle>References</CardTitle>
                <CardDescription>Optional reusable reference material. These are not candidate facts.</CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setAttachOpen(true)}><Link2 className="h-4 w-4" />Attach Existing</Button>
                <Button size="sm" variant="outline" asChild><Link href="/references"><Plus className="h-4 w-4" />Add New</Link></Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {profile.references.length === 0 ? (
              <p className="text-sm text-slate-500">No references attached.</p>
            ) : (
              <ul className="space-y-2 text-sm text-slate-700">
                {profile.references.map((reference) => (
                  <li key={reference.id} className="flex items-center justify-between gap-3 rounded-md border bg-white px-3 py-2">
                    <span>{reference.title} - {reference.type}</span>
                    <Button size="icon" variant="ghost" aria-label={`Remove ${reference.title}`} onClick={() => {
                      const next = profile.references.filter((item) => item.id !== reference.id);
                      setProfile({ ...profile, references: next, referenceCount: next.length });
                      const ids = next.map((item) => item.id);
                      profileApi.update(profile.id, buildProfilePayload({ ...profile, references: next })).catch(() => setApiError("Reference was detached locally, but backend update failed."));
                      void ids;
                    }}><X className="h-4 w-4" /></Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <RoleIntelligenceCard
          intelligence={roleIntelligence}
          building={buildingIntelligence}
          onBuild={() => {
            setBuildingIntelligence(true);
            roleIntelligenceApi
              .build(profile.id)
              .then((record) => {
                setRoleIntelligence(mapRoleIntelligence(record));
                setApiError(null);
              })
              .catch(() => setApiError("Role Intelligence could not be generated. Process attached references first, then retry."))
              .finally(() => setBuildingIntelligence(false));
          }}
        />
      </div>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Profile?</DialogTitle>
            <DialogDescription>This removes the profile from the current workspace. Candidate information will not be deleted.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button
              className="bg-red-600 text-white hover:bg-red-700"
              onClick={() => {
                setDeleted(true);
                profileApi.delete(profile.id).catch(() => setApiError("Profile was removed locally, but backend deletion failed."));
              }}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={attachOpen} onOpenChange={setAttachOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Attach Existing Reference</DialogTitle>
            <DialogDescription>Select active references from the library. Reference content stays separate from candidate facts.</DialogDescription>
          </DialogHeader>
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {library.filter((reference) => !profile.references.some((item) => item.id === reference.id)).map((reference) => (
              <button key={reference.id} className="block w-full rounded-md border bg-white px-3 py-2 text-left text-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-900" onClick={() => {
                const nextReference = { id: reference.id, title: reference.title, type: reference.referenceType === "RESUME" ? "resume" as const : "job_description" as const, source: reference.originalFileName || reference.company || "Reference Library", updatedAt: reference.updatedAt };
                const next = [...profile.references, nextReference];
                setProfile({ ...profile, references: next, referenceCount: next.length });
                setAttachOpen(false);
                profileApi.update(profile.id, buildProfilePayload({ ...profile, references: next })).catch(() => setApiError("Reference was attached locally, but backend update failed."));
              }}>
                <span className="font-medium text-slate-950">{reference.title}</span>
                <span className="block text-xs text-slate-500">{reference.referenceType === "RESUME" ? "Reference Resume" : "Reference JD"} - {reference.role || reference.suggestedRole || "No role"}</span>
              </button>
            ))}
            {library.filter((reference) => !profile.references.some((item) => item.id === reference.id)).length === 0 ? <p className="text-sm text-slate-500">No active unattached references available.</p> : null}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RoleIntelligenceCard({ intelligence, building, onBuild }: { intelligence: RoleIntelligence | null; building: boolean; onBuild: () => void }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>Role Intelligence</CardTitle>
            <CardDescription>Reference-derived recommendations only. These are not candidate facts.</CardDescription>
          </div>
          <Button size="sm" onClick={onBuild} disabled={building}>
            <Brain className="h-4 w-4" />
            {building ? "Building..." : intelligence ? "Rebuild" : "Build"}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {!intelligence ? (
          <p className="text-sm text-slate-500">Build intelligence after attaching and processing references.</p>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full border px-2.5 py-1 text-slate-700">{intelligence.status}</span>
              <span className="rounded-full border px-2.5 py-1 text-slate-700">{intelligence.sourceReferenceIds.length} sources</span>
              <span className="rounded-full border px-2.5 py-1 text-slate-700">{intelligence.version}</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <IntelligenceGroup title="Top Skills" items={items(intelligence.intelligence.skills)} />
              <IntelligenceGroup title="Technologies" items={items(intelligence.intelligence.technologies)} />
              <IntelligenceGroup title="Experience Themes" items={items(intelligence.intelligence.experienceThemes)} />
              <IntelligenceGroup title="Metrics" items={items(intelligence.intelligence.metrics)} />
              <IntelligenceGroup title="Project Themes" items={items(intelligence.intelligence.projectThemes)} />
              <IntelligenceGroup title="Keywords" items={items(intelligence.intelligence.keywords)} />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function IntelligenceGroup({ title, items }: { title: string; items: IntelligenceItem[] }) {
  return (
    <div className="rounded-md border bg-white p-3">
      <h4 className="text-xs font-semibold uppercase text-slate-500">{title}</h4>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-slate-400">No signals yet.</p>
      ) : (
        <div className="mt-2 space-y-1.5">
          {items.slice(0, 6).map((item) => (
            <div key={item.name} className="flex items-center justify-between gap-2 text-sm">
              <span className="font-medium text-slate-800">{item.name}</span>
              <span className="text-xs text-slate-500">{item.importance || "MEDIUM"}{item.sourceCount ? ` - ${item.sourceCount} sources` : ""}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function items(value: unknown): IntelligenceItem[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map((item) => {
    if (typeof item === "string") {
      return { name: item };
    }
    const record = item as Partial<IntelligenceItem>;
    return { name: record.name || "", importance: record.importance, sourceCount: record.sourceCount };
  }).filter((item) => item.name);
}

function buildProfilePayload(profile: Profile) {
  return {
    candidateId: profile.candidateId,
    designation: profile.designation,
    roleFamily: profile.roleFamily,
    description: profile.description,
    status: profile.status === "active" ? "ACTIVE" : "DRAFT",
    fields: [...profile.fields, ...profile.collectionFields].map((field) => ({
      fieldKey: field.fieldKey,
      label: field.label,
      fieldType: field.fieldType.toUpperCase(),
      required: field.required,
      displayOnResume: field.displayOnResume,
      useForAI: field.useForAI,
      importance: field.importance.toUpperCase(),
      options: field.options ?? [],
      sortOrder: field.order,
      fieldGroup: field.displayOnResume ? "RESUME_OUTPUT" : "INFORMATION_COLLECTION",
    })),
    skills: profile.skillCategories.flatMap((category) => category.skills.map((skill, index) => ({
      category: category.name,
      skillName: skill.name,
      importance: skill.importance.toUpperCase(),
      requirementType: skill.priority.toUpperCase(),
      sortOrder: index,
    }))),
    experienceThemes: profile.experienceThemes.map((theme, index) => ({ name: theme.name, description: theme.description, importance: theme.importance.toUpperCase(), sortOrder: index })),
    metrics: profile.metricConfigurations.map((metric, index) => ({ name: metric.name, description: metric.description, importance: metric.importance.toUpperCase(), unitType: metric.unitType.toUpperCase(), sortOrder: index })),
    projectThemes: profile.projectThemes.map((theme, index) => ({ name: theme.name, description: theme.description, recommendedTechnologies: theme.recommendedTechnologies, importance: theme.importance.toUpperCase(), sortOrder: index })),
    referenceIds: profile.references.map((reference) => reference.id),
  };
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>{label}</CardDescription>
        <CardTitle>{value}</CardTitle>
      </CardHeader>
    </Card>
  );
}

function ListCard({ title, description, items }: { title: string; description: string; items: string[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-slate-500">Nothing configured yet.</p>
        ) : (
          <ul className="space-y-2 text-sm text-slate-700">
            {items.map((item) => (
              <li key={item} className="rounded-md border bg-white px-3 py-2">{item}</li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

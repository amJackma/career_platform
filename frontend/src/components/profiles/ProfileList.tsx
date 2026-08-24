"use client";

import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { ProfileCard } from "@/components/profiles/ProfileCard";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { profileApi } from "@/lib/api";
import { mapProfile } from "@/lib/api-mappers";
import type { Candidate, Profile, Status } from "@/lib/types";

const statusOptions: Array<Status | "all"> = ["all", "active", "review", "draft", "archived"];

export function ProfileList({ profiles: initialProfiles, candidates }: { profiles: Profile[]; candidates: Candidate[] }) {
  const [profiles, setProfiles] = useState(initialProfiles);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<Status | "all">("all");
  const [deletingProfile, setDeletingProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    profileApi
      .list()
      .then((records) => {
        if (active) {
          setProfiles(records.map(mapProfile));
          setError(null);
        }
      })
      .catch(() => {
        if (active) {
          setError("Backend is not reachable. Showing development mock profiles.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredProfiles = useMemo(() => {
    const normalizedQuery = query.toLowerCase().trim();
    return profiles.filter((profile) => {
      const candidate = candidates.find((item) => item.id === profile.candidateId);
      const candidateName = candidate ? `${candidate.firstName} ${candidate.lastName}` : "";
      const searchable = `${profile.designation} ${profile.roleFamily} ${candidateName}`.toLowerCase();
      return (!normalizedQuery || searchable.includes(normalizedQuery)) && (statusFilter === "all" || profile.status === statusFilter);
    });
  }, [candidates, profiles, query, statusFilter]);

  function candidateName(candidateId: string) {
    const candidate = candidates.find((item) => item.id === candidateId);
    return candidate ? `${candidate.firstName} ${candidate.lastName}` : "Unassigned candidate";
  }

  function duplicateProfile(profile: Profile) {
    const optimistic = {
      ...profile,
      id: `profile-copy-${Date.now()}`,
      designation: `${profile.designation} Copy`,
      status: "draft" as const,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setProfiles((current) => [optimistic, ...current]);
    profileApi
      .duplicate(profile.id)
      .then((record) => setProfiles((current) => current.map((item) => (item.id === optimistic.id ? mapProfile(record) : item))))
      .catch(() => setError("Profile was duplicated locally, but backend duplication failed."));
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
          <Input
            aria-label="Search profiles"
            className="pl-9"
            placeholder="Search profiles"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <select className="h-9 rounded-md border bg-white px-3 text-sm" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as Status | "all")} aria-label="Filter profiles by status">
            {statusOptions.map((status) => (
              <option key={status} value={status}>{status === "all" ? "All statuses" : status}</option>
            ))}
          </select>
          <Button asChild>
            <Link href="/profiles/new">
              <Plus className="h-4 w-4" />
              Add Profile
            </Link>
          </Button>
        </div>
      </div>

      {filteredProfiles.length === 0 ? (
        <EmptyState title={loading ? "Loading profiles" : "No profiles found"} description={loading ? "Fetching persisted profile records." : "Adjust your search or create a reusable profile."} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filteredProfiles.map((profile) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              candidateName={candidateName(profile.candidateId)}
              onDuplicate={() => duplicateProfile(profile)}
              onDelete={() => setDeletingProfile(profile)}
            />
          ))}
        </div>
      )}
      {error ? <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{error}</div> : null}

      <Dialog open={Boolean(deletingProfile)} onOpenChange={(open) => !open && setDeletingProfile(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Profile?</DialogTitle>
            <DialogDescription>This removes the profile from the current workspace. Candidate information will not be deleted.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeletingProfile(null)}>Cancel</Button>
            <Button
              className="bg-red-600 text-white hover:bg-red-700"
              onClick={() => {
                if (deletingProfile) {
                  const profileId = deletingProfile.id;
                  setProfiles((current) => current.filter((profile) => profile.id !== deletingProfile.id));
                  profileApi.delete(profileId).catch(() => setError("Profile was removed locally, but backend deletion failed."));
                  setDeletingProfile(null);
                }
              }}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

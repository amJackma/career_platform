"use client";

import Link from "next/link";
import { Edit, Eye, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { CandidateForm, type CandidateFormValues } from "@/components/candidates/CandidateForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { candidateApi } from "@/lib/api";
import { mapCandidate } from "@/lib/api-mappers";
import type { Candidate, Status } from "@/lib/types";

const statusOptions: Array<Status | "all"> = ["all", "active", "review", "draft", "archived"];
type SortOption = "updated-desc" | "name-asc" | "name-desc";

function createCandidate(values: CandidateFormValues): Candidate {
  return {
    id: `cand-${Date.now()}`,
    firstName: values.firstName,
    lastName: values.lastName,
    email: values.email,
    phone: values.phone ?? "",
    location: values.location ?? "",
    linkedIn: values.linkedIn || undefined,
    gitHub: values.gitHub || undefined,
    portfolio: values.portfolio || undefined,
    profileCount: 0,
    resumeCount: 0,
    updatedAt: new Date().toISOString().slice(0, 10),
    status: "active",
    experiences: [],
    education: [],
    skills: [],
    projects: [],
    profileSummaries: [],
    existingResumes: [],
  };
}

export function CandidateTable({ candidates: initialCandidates }: { candidates: Candidate[] }) {
  const [candidates, setCandidates] = useState(initialCandidates);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<Status | "all">("all");
  const [sortBy, setSortBy] = useState<SortOption>("updated-desc");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<Candidate | null>(null);
  const [deletingCandidate, setDeletingCandidate] = useState<Candidate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    candidateApi
      .list()
      .then((records) => {
        if (active) {
          setCandidates(records.map(mapCandidate));
          setError(null);
        }
      })
      .catch(() => {
        if (active) {
          setError("Backend is not reachable. Showing development mock data.");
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

  const filteredCandidates = useMemo(() => {
    const normalizedQuery = query.toLowerCase().trim();
    const matches = candidates.filter((candidate) => {
      const haystack = `${candidate.firstName} ${candidate.lastName} ${candidate.email} ${candidate.location}`.toLowerCase();
      return (!normalizedQuery || haystack.includes(normalizedQuery)) && (statusFilter === "all" || candidate.status === statusFilter);
    });

    return [...matches].sort((first, second) => {
      if (sortBy === "name-asc") {
        return `${first.firstName} ${first.lastName}`.localeCompare(`${second.firstName} ${second.lastName}`);
      }

      if (sortBy === "name-desc") {
        return `${second.firstName} ${second.lastName}`.localeCompare(`${first.firstName} ${first.lastName}`);
      }

      return second.updatedAt.localeCompare(first.updatedAt);
    });
  }, [candidates, query, sortBy, statusFilter]);

  async function handleAddCandidate(values: CandidateFormValues) {
    const optimistic = createCandidate(values);
    setCandidates((current) => [optimistic, ...current]);
    try {
      const saved = mapCandidate(await candidateApi.create(toCandidatePayload(values)));
      setCandidates((current) => current.map((candidate) => (candidate.id === optimistic.id ? saved : candidate)));
      setAddDialogOpen(false);
      setError(null);
    } catch {
      setError("Candidate could not be saved to the backend.");
    }
  }

  async function handleEditCandidate(values: CandidateFormValues) {
    if (!editingCandidate) {
      return;
    }

    const previous = candidates;
    setCandidates((current) =>
      current.map((candidate) =>
        candidate.id === editingCandidate.id
          ? {
              ...candidate,
              firstName: values.firstName,
              lastName: values.lastName,
              email: values.email,
              phone: values.phone ?? "",
              location: values.location ?? "",
              linkedIn: values.linkedIn || undefined,
              gitHub: values.gitHub || undefined,
              portfolio: values.portfolio || undefined,
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : candidate,
      ),
    );
    try {
      const saved = mapCandidate(await candidateApi.update(editingCandidate.id, toCandidatePayload(values)));
      setCandidates((current) => current.map((candidate) => (candidate.id === saved.id ? { ...candidate, ...saved } : candidate)));
      setEditingCandidate(null);
      setError(null);
    } catch {
      setCandidates(previous);
      setError("Candidate changes could not be saved to the backend.");
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
          <Input
            aria-label="Search candidates"
            className="pl-9"
            placeholder="Search candidates"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="sr-only" htmlFor="candidate-status-filter">
            Filter by status
          </label>
          <select
            id="candidate-status-filter"
            className="h-9 rounded-md border border-input bg-white px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as Status | "all")}
          >
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status === "all" ? "All statuses" : status}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="candidate-sort">
            Sort candidates
          </label>
          <select
            id="candidate-sort"
            className="h-9 rounded-md border border-input bg-white px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as SortOption)}
          >
            <option value="updated-desc">Recently updated</option>
            <option value="name-asc">Name A-Z</option>
            <option value="name-desc">Name Z-A</option>
          </select>
          <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4" />
                Add Candidate
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Candidate</DialogTitle>
                <DialogDescription>Collect the essentials now. Experience, education, skills, and projects come later.</DialogDescription>
              </DialogHeader>
              <CandidateForm onCancel={() => setAddDialogOpen(false)} onSubmit={handleAddCandidate} />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {filteredCandidates.length === 0 ? (
        <EmptyState title={loading ? "Loading candidates" : "No candidates found"} description={loading ? "Fetching persisted candidate records." : "Adjust your search or add a candidate to begin."} />
      ) : (
        <>
        <div className="hidden rounded-lg border bg-white shadow-sm md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Candidate</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Profiles</TableHead>
                <TableHead>Resumes</TableHead>
                <TableHead>Last updated</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCandidates.map((candidate) => (
                <TableRow key={candidate.id}>
                  <TableCell>
                    <div className="font-medium text-slate-950">
                      {candidate.firstName} {candidate.lastName}
                    </div>
                    <div className="text-sm text-slate-500">{candidate.email}</div>
                  </TableCell>
                  <TableCell>{candidate.location}</TableCell>
                  <TableCell>{candidate.profileCount}</TableCell>
                  <TableCell>{candidate.resumeCount}</TableCell>
                  <TableCell>{candidate.updatedAt}</TableCell>
                  <TableCell>
                    <StatusBadge status={candidate.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild variant="ghost" size="icon" aria-label={`View ${candidate.firstName} ${candidate.lastName}`}>
                      <Link href={`/candidates/${candidate.id}`}>
                      <Eye className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button variant="ghost" size="icon" aria-label={`Edit ${candidate.firstName} ${candidate.lastName}`} onClick={() => setEditingCandidate(candidate)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${candidate.firstName} ${candidate.lastName}`}
                      onClick={() => setDeletingCandidate(candidate)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="grid gap-3 md:hidden">
          {filteredCandidates.map((candidate) => (
            <article key={candidate.id} className="rounded-lg border bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-medium text-slate-950">
                    {candidate.firstName} {candidate.lastName}
                  </h2>
                  <p className="text-sm text-slate-500">{candidate.email}</p>
                </div>
                <StatusBadge status={candidate.status} />
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-slate-500">Location</dt>
                  <dd className="font-medium text-slate-950">{candidate.location || "Not set"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Updated</dt>
                  <dd className="font-medium text-slate-950">{candidate.updatedAt}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Profiles</dt>
                  <dd className="font-medium text-slate-950">{candidate.profileCount}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Resumes</dt>
                  <dd className="font-medium text-slate-950">{candidate.resumeCount}</dd>
                </div>
              </dl>
              <div className="mt-4 flex gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/candidates/${candidate.id}`}>View</Link>
                </Button>
                <Button variant="outline" size="sm" onClick={() => setEditingCandidate(candidate)}>
                  Edit
                </Button>
                <Button variant="outline" size="sm" onClick={() => setDeletingCandidate(candidate)}>
                  Delete
                </Button>
              </div>
            </article>
          ))}
        </div>
        </>
      )}
      {error ? <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{error}</div> : null}

      <Dialog open={Boolean(editingCandidate)} onOpenChange={(open) => !open && setEditingCandidate(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Candidate</DialogTitle>
            <DialogDescription>Update verified candidate contact information.</DialogDescription>
          </DialogHeader>
          {editingCandidate ? (
            <CandidateForm candidate={editingCandidate} onCancel={() => setEditingCandidate(null)} onSubmit={handleEditCandidate} />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deletingCandidate)} onOpenChange={(open) => !open && setDeletingCandidate(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Candidate?</DialogTitle>
            <DialogDescription>This will remove the candidate from the current workspace.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeletingCandidate(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (deletingCandidate) {
                  const candidateId = deletingCandidate.id;
                  setCandidates((current) => current.filter((candidate) => candidate.id !== candidateId));
                  candidateApi.delete(candidateId).catch(() => setError("Candidate was removed locally, but backend deletion failed."));
                  setDeletingCandidate(null);
                }
              }}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function toCandidatePayload(values: CandidateFormValues) {
  return {
    firstName: values.firstName,
    lastName: values.lastName,
    email: values.email,
    phone: values.phone,
    location: values.location,
    linkedin: values.linkedIn || undefined,
    github: values.gitHub || undefined,
    portfolio: values.portfolio || undefined,
  };
}

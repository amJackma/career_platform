"use client";

import { useEffect, useState } from "react";

import { CandidateOverview } from "@/components/candidates/CandidateOverview";
import { EmptyState } from "@/components/ui/empty-state";
import { candidateApi } from "@/lib/api";
import { mapCandidate } from "@/lib/api-mappers";
import type { Candidate } from "@/lib/types";

export function CandidateDetailsLoader({ candidateId, fallbackCandidate }: { candidateId: string; fallbackCandidate?: Candidate }) {
  const [candidate, setCandidate] = useState<Candidate | undefined>(fallbackCandidate);
  const [loading, setLoading] = useState(!fallbackCandidate);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    candidateApi
      .get(candidateId)
      .then((record) => {
        if (active) {
          setCandidate(mapCandidate(record));
          setError(null);
        }
      })
      .catch(() => {
        if (active && !fallbackCandidate) {
          setError("Candidate could not be loaded from the backend.");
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
  }, [candidateId, fallbackCandidate]);

  if (loading) {
    return <EmptyState title="Loading candidate" description="Fetching persisted candidate details." />;
  }

  if (!candidate) {
    return <EmptyState title="Candidate not found" description={error ?? "The candidate could not be found."} />;
  }

  return (
    <div className="space-y-4">
      {error ? <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{error}</div> : null}
      <CandidateOverview candidate={candidate} />
    </div>
  );
}

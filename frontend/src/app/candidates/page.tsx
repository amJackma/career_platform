import { CandidateTable } from "@/components/candidates/CandidateTable";
import { candidates } from "@/data/mockData";

export default function CandidatesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal text-slate-950">Candidates</h1>
        <p className="mt-1 text-sm text-slate-500">Manage candidate information and career profiles</p>
      </div>
      <CandidateTable candidates={candidates} />
    </div>
  );
}

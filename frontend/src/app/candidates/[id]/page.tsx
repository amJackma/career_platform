import { CandidateDetailsLoader } from "@/components/candidates/CandidateDetailsLoader";
import { candidates } from "@/data/mockData";

export default async function CandidateDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const fallbackCandidate = candidates.find((item) => item.id === id);
  return <CandidateDetailsLoader candidateId={id} fallbackCandidate={fallbackCandidate} />;
}

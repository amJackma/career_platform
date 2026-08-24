import { notFound } from "next/navigation";

import { ProfileDetails } from "@/components/profiles/ProfileDetails";
import { candidates, profiles } from "@/data/mockData";

export default async function ProfileDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = profiles.find((item) => item.id === id);

  if (!profile) {
    notFound();
  }

  const candidate = candidates.find((item) => item.id === profile.candidateId);

  if (!candidate) {
    notFound();
  }

  return <ProfileDetails profile={profile} candidate={candidate} />;
}

import { notFound } from "next/navigation";

import { ProfileWizard } from "@/components/profiles/ProfileWizard";
import { candidates, profiles, referenceMetadata } from "@/data/mockData";

export default async function EditProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = profiles.find((item) => item.id === id);

  if (!profile) {
    notFound();
  }

  return <ProfileWizard mode="edit" candidates={candidates} references={referenceMetadata} initialProfile={profile} />;
}

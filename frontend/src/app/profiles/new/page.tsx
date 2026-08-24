import { ProfileWizard } from "@/components/profiles/ProfileWizard";
import { candidates, referenceMetadata } from "@/data/mockData";

export default function NewProfilePage() {
  return <ProfileWizard candidates={candidates} references={referenceMetadata} />;
}

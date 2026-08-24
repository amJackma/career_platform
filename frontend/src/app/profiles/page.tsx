import { ProfileList } from "@/components/profiles/ProfileList";
import { candidates, profiles } from "@/data/mockData";

export default function ProfilesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal text-slate-950">Profiles</h1>
        <p className="mt-1 text-sm text-slate-500">Configure reusable resume profiles for any designation</p>
      </div>
      <ProfileList profiles={profiles} candidates={candidates} />
    </div>
  );
}

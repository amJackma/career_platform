import Link from "next/link";
import { Copy, Edit, Eye, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import type { Profile } from "@/lib/types";

export function ProfileCard({
  profile,
  candidateName,
  onDuplicate,
  onDelete,
}: {
  profile: Profile;
  candidateName: string;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>{profile.designation}</CardTitle>
            <p className="mt-1 text-sm text-slate-500">{profile.roleFamily}</p>
            <p className="mt-1 text-xs text-slate-500">{candidateName}</p>
          </div>
          <StatusBadge status={profile.status} />
        </div>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-slate-500">Resume fields</dt>
            <dd className="font-medium text-slate-950">{profile.configuredFieldCount}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Collection fields</dt>
            <dd className="font-medium text-slate-950">{profile.collectionFieldCount}</dd>
          </div>
          <div>
            <dt className="text-slate-500">References</dt>
            <dd className="font-medium text-slate-950">{profile.referenceCount}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Updated</dt>
            <dd className="font-medium text-slate-950">{profile.updatedAt}</dd>
          </div>
        </dl>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`/profiles/${profile.id}`}>
              <Eye className="h-4 w-4" />
              View
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={`/profiles/${profile.id}/edit`}>
                <Edit className="h-4 w-4" />
                Edit
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={onDuplicate}>
              <Copy className="h-4 w-4" />
              Duplicate
            </Button>
            <Button variant="outline" size="sm" onClick={onDelete}>
              <Trash2 className="h-4 w-4 text-red-600" />
              Delete
            </Button>
        </div>
      </CardContent>
    </Card>
  );
}

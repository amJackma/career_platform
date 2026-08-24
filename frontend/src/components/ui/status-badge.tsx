import type { Status } from "@/lib/types";

import { Badge } from "@/components/ui/badge";

const statusLabel: Record<Status, string> = {
  active: "Active",
  draft: "Draft",
  review: "In review",
  archived: "Archived",
};

const statusVariant: Record<Status, "success" | "warning" | "muted"> = {
  active: "success",
  draft: "muted",
  review: "warning",
  archived: "muted",
};

export function StatusBadge({ status }: { status: Status }) {
  return <Badge variant={statusVariant[status]}>{statusLabel[status]}</Badge>;
}

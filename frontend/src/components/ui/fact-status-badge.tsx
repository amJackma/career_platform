import type { FactStatus } from "@/lib/types";

import { Badge } from "@/components/ui/badge";

const labels: Record<FactStatus, string> = {
  VERIFIED: "Verified",
  SUGGESTED: "Suggested",
  NEEDS_CONFIRMATION: "Needs confirmation",
};

export function FactStatusBadge({ status }: { status: FactStatus }) {
  return <Badge variant={status === "VERIFIED" ? "success" : "warning"}>{labels[status]}</Badge>;
}

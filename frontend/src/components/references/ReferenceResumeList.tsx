import { FileText } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatFileSize, referenceActions } from "@/components/references/ReferenceLibrary";
import type { ReferenceRecord } from "@/lib/types";

interface ReferenceResumeListProps {
  references: ReferenceRecord[];
  onView: (reference: ReferenceRecord) => void;
  onAssign: (reference: ReferenceRecord) => void;
  onDelete: (reference: ReferenceRecord) => void;
  onUpdate: (reference: ReferenceRecord, patch: Partial<ReferenceRecord>) => void;
  onProcess: (reference: ReferenceRecord, force?: boolean) => void;
}

export function ReferenceResumeList({ references, onView, onAssign, onDelete, onUpdate, onProcess }: ReferenceResumeListProps) {
  return (
    <div className="space-y-3">
      <div className="hidden overflow-hidden rounded-md border md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Suggested Role</TableHead>
              <TableHead>File Type</TableHead>
              <TableHead>Profiles Using</TableHead>
              <TableHead>Uploaded</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Processing</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {references.map((reference) => (
              <TableRow key={reference.id}>
                <TableCell className="font-medium">{reference.title}</TableCell>
                <TableCell>{reference.suggestedRole || "Not set"}</TableCell>
                <TableCell>{reference.originalFileName?.split(".").pop()?.toUpperCase() || "FILE"}</TableCell>
                <TableCell>{reference.profiles.length}</TableCell>
                <TableCell>{reference.createdAt}</TableCell>
                <TableCell><Badge variant={reference.status === "ACTIVE" ? "default" : "muted"}>{reference.status}</Badge></TableCell>
                <TableCell><Badge variant={reference.processingStatus === "PROCESSED" ? "success" : reference.processingStatus === "FAILED" ? "warning" : "muted"}>{reference.processingStatus}</Badge></TableCell>
                <TableCell>{referenceActions(reference, { onView, onAssign, onDelete, onUpdate, onProcess })}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="grid gap-3 md:hidden">
        {references.map((reference) => (
          <article key={reference.id} className="rounded-lg border bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <FileText className="mt-1 h-5 w-5 text-slate-500" />
              <div className="min-w-0 flex-1">
                <h3 className="font-medium text-slate-950">{reference.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{reference.suggestedRole || "No suggested role"} - {formatFileSize(reference.fileSize)}</p>
              </div>
              <Badge variant={reference.status === "ACTIVE" ? "default" : "muted"}>{reference.status}</Badge>
            </div>
            <p className="mt-2 text-xs text-slate-500">Processing: {reference.processingStatus}</p>
            <div className="mt-3">{referenceActions(reference, { onView, onAssign, onDelete, onUpdate, onProcess })}</div>
          </article>
        ))}
      </div>
    </div>
  );
}

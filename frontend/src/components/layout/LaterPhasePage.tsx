import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function LaterPhasePage({ title }: { title: string }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal text-slate-950">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">Coming in a later V1 phase</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>This workspace route is reserved for the incremental Resume Builder roadmap.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-600">
            The navigation is available now so the application shell remains stable while this feature is built later.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { candidates, dashboardMetrics, profiles, resumes } from "@/data/mockData";

const quickActions = ["Add Candidate", "Create Profile", "Create Resume"];

export default function DashboardPage() {
  const recentResumes = resumes.map((resume) => {
    const candidate = candidates.find((item) => item.id === resume.candidateId);
    const profile = profiles.find((item) => item.id === resume.profileId);

    return {
      ...resume,
      candidateName: candidate ? `${candidate.firstName} ${candidate.lastName}` : "Unknown candidate",
      profileName: profile?.designation ?? "Unassigned profile",
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal text-slate-950">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Overview of your resume workspace</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Workspace metrics">
        {dashboardMetrics.map((metric) => (
          <Card key={metric.label}>
            <CardHeader className="pb-2">
              <CardDescription>{metric.label}</CardDescription>
              <CardTitle className="text-2xl">{metric.value}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-500">{metric.helper}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Start common resume workspace tasks.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            {quickActions.map((action) => (
              <Button key={action} variant="outline" className="justify-start">
                <Plus className="h-4 w-4" />
                {action}
              </Button>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Resumes</CardTitle>
            <CardDescription>Recently updated resume versions and ATS readiness.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Candidate</TableHead>
                  <TableHead>Profile</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead>Readiness</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentResumes.map((resume) => (
                  <TableRow key={resume.id}>
                    <TableCell className="font-medium text-slate-950">{resume.candidateName}</TableCell>
                    <TableCell>{resume.profileName}</TableCell>
                    <TableCell>{resume.updatedAt}</TableCell>
                    <TableCell>{resume.status === "READY_TO_GENERATE" ? "Plan ready" : "Draft context"}</TableCell>
                    <TableCell>
                      <Badge variant={resume.status === "READY_TO_GENERATE" ? "success" : "warning"}>{resume.status.replaceAll("_", " ")}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

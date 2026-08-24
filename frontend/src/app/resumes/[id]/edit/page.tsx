import { AdvancedResumeEditor } from "@/components/resumes/AdvancedResumeEditor";

export default async function ResumeEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdvancedResumeEditor resumeId={id} />;
}

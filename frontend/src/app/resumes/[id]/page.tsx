import { ResumeEditor } from "@/components/resumes/ResumeEditor";

export default async function ResumeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ResumeEditor resumeId={id} />;
}

"use client";

import { cn } from "@/lib/utils";
import type { ResumeDocumentData } from "@/lib/types";

const defaultOrder = ["summary", "skills", "experience", "projects", "education", "certifications", "customSections"];

export function ResumePreview({ document, zoom = 1 }: { document: ResumeDocumentData; zoom?: number }) {
  const order = document.sectionOrder?.length ? document.sectionOrder : defaultOrder;
  const visible = (section: string) => document.sectionVisibility?.[section] !== false;

  return (
    <article
      className={cn("mx-auto min-h-[900px] w-[816px] max-w-full origin-top rounded-lg border bg-white p-8 text-slate-950 shadow-sm")}
      style={{ transform: `scale(${zoom})`, transformOrigin: "top center" }}
    >
      <header className="border-b pb-4">
        <h1 className="text-2xl font-semibold tracking-normal">{document.contact.name}</h1>
        <p className="mt-1 text-sm font-medium text-slate-700">{document.designation}</p>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
          {["location", "email", "phone", "linkedIn", "gitHub", "portfolio"].map((key) =>
            document.contact[key] ? <span key={key}>{document.contact[key]}</span> : null,
          )}
        </div>
      </header>

      {order.map((section) => {
        if (!visible(section)) {
          return null;
        }
        if (section === "summary" && document.summary) {
          return <SummarySection key={section} summary={document.summary} />;
        }
        if (section === "skills" && document.skills.length) {
          return <SkillsSection key={section} skills={document.skills} />;
        }
        if (section === "experience" && document.experience.length) {
          return <ExperienceSection key={section} document={document} />;
        }
        if (section === "projects" && document.projects.length) {
          return <ProjectsSection key={section} document={document} />;
        }
        if (section === "education" && document.education.length) {
          return <EducationSection key={section} document={document} />;
        }
        return null;
      })}
    </article>
  );
}

function SummarySection({ summary }: { summary: string }) {
  return (
        <section className="mt-5">
          <h2 className="text-sm font-semibold uppercase tracking-normal text-slate-800">Summary</h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">{summary}</p>
        </section>
  );
}

function SkillsSection({ skills }: { skills: ResumeDocumentData["skills"] }) {
  return (
        <section className="mt-5">
          <h2 className="text-sm font-semibold uppercase tracking-normal text-slate-800">Skills</h2>
          <div className="mt-2 flex flex-wrap gap-2 text-sm text-slate-700">
            {skills.map((skill) => (
              <span key={`${skill.category}-${skill.name}`}>{skill.name}</span>
            ))}
          </div>
        </section>
  );
}

function ExperienceSection({ document }: { document: ResumeDocumentData }) {
  return (
        <section className="mt-5">
          <h2 className="text-sm font-semibold uppercase tracking-normal text-slate-800">Experience</h2>
          <div className="mt-3 space-y-4">
            {document.experience.map((experience) => (
              <div key={experience.id}>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                  <div>
                    <h3 className="text-sm font-semibold">{experience.company}</h3>
                    <p className="text-sm text-slate-700">{experience.designation}</p>
                  </div>
                  <p className="text-xs text-slate-500">{experience.startDate} - {experience.currentlyWorking ? "Present" : experience.endDate}</p>
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
                  {experience.bullets.map((bullet) => <li key={bullet.text}>{bullet.text}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </section>
  );
}

function ProjectsSection({ document }: { document: ResumeDocumentData }) {
  return (
        <section className="mt-5">
          <h2 className="text-sm font-semibold uppercase tracking-normal text-slate-800">Projects</h2>
          <div className="mt-3 space-y-3">
            {document.projects.map((project) => (
              <div key={project.id}>
                <h3 className="text-sm font-semibold">{project.name}</h3>
                {project.description ? <p className="mt-1 text-sm text-slate-700">{project.description}</p> : null}
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
                  {project.bullets.map((bullet) => <li key={bullet.text}>{bullet.text}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </section>
  );
}

function EducationSection({ document }: { document: ResumeDocumentData }) {
  return (
        <section className="mt-5">
          <h2 className="text-sm font-semibold uppercase tracking-normal text-slate-800">Education</h2>
          <div className="mt-2 space-y-1 text-sm text-slate-700">
            {document.education.map((education) => (
              <p key={education.id}>{education.degree} {education.fieldOfStudy ? `in ${education.fieldOfStudy}` : ""}, {education.institution} {education.endDate ? `| ${education.endDate}` : ""}</p>
            ))}
          </div>
        </section>
  );
}

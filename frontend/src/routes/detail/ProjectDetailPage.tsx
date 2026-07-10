import { useParams } from "react-router-dom";
import { AppShell } from "../../components/layout/AppShell";
import {
  ProjectNotFoundError,
  useProject,
  type ProjectDetail,
} from "../../api/hooks/useProject";
import { BackToProjectsLink, DetailTopBarActions } from "./DetailTopBar";
import { RecordHeader } from "./RecordHeader";
import { EnrichmentNotice } from "./EnrichmentNotice";
import { KeyFacts } from "./KeyFacts";
import { ConfidencePanel } from "./ConfidencePanel";
import { SourcesPanel } from "./SourcesPanel";
import { ProjectNotFound } from "./ProjectNotFound";

/**
 * The Project Detail screen: one record with summary, key facts, a confidence
 * panel and its sources. Owns only the fetch + the loading / not-found / loaded
 * branch; the record's presentation lives in the colocated section components.
 */
export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = Number(id);
  const { data: project, error, isLoading } = useProject(projectId);

  const notFound = error instanceof ProjectNotFoundError;

  return (
    <AppShell topBarLeading={<BackToProjectsLink />} topBarActions={<DetailTopBarActions />}>
      {notFound ? (
        <ProjectNotFound projectId={projectId} />
      ) : isLoading ? (
        <div className="px-[26px] py-[64px] text-center text-[13px] text-text-label">
          Loading record…
        </div>
      ) : error || !project ? (
        <div className="px-[26px] py-[64px] text-center text-[13px] text-negative-fail">
          Couldn't load this record. Try again shortly.
        </div>
      ) : (
        <RecordBody project={project} />
      )}
    </AppShell>
  );
}

function RecordBody({ project }: { project: ProjectDetail }) {
  return (
    <div className="mx-auto max-w-[1160px] px-[26px] pb-[72px] pt-[30px]">
      <RecordHeader project={project} />

      {project.needsEnrichment && <EnrichmentNotice />}

      <div
        className="mt-[30px] grid items-start gap-10"
        style={{ gridTemplateColumns: "minmax(0,1.65fr) 360px" }}
      >
        <div>
          <Summary summary={project.summary} />
          <KeyFacts project={project} />
        </div>

        <div className="flex flex-col gap-[18px]">
          <ConfidencePanel confidence={project.confidence} sources={project.sources} />
          <SourcesPanel sources={project.sources} />
        </div>
      </div>
    </div>
  );
}

/**
 * The summary prose. The backend stores the summary as a single string; we split
 * it into paragraphs on blank lines so multi-paragraph summaries read correctly
 * while a plain one-liner stays a single paragraph.
 */
function Summary({ summary }: { summary: string }) {
  const paragraphs = summary.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <section className="mb-[38px]">
      <div className="mb-[14px] text-[10px] font-medium uppercase tracking-[.11em] text-text-label">
        SUMMARY
      </div>
      <div className="max-w-[660px] text-[15px] leading-[1.72] text-[#34322C]">
        {paragraphs.map((paragraph, index) => (
          <p key={index} className="m-0 mb-[15px]" style={{ textWrap: "pretty" }}>
            {paragraph}
          </p>
        ))}
      </div>
    </section>
  );
}

import { Route, Routes } from "react-router-dom";
import { AgencyBadge } from "./components/ui/AgencyBadge";
import { StatusChip } from "./components/ui/StatusChip";
import { ConfidenceMeter } from "./components/ui/ConfidenceMeter";
import { useAgencyResolver } from "./lib/AgencyContext";
import { ExplorerPage } from "./routes/explorer/ExplorerPage";
import { ProjectDetailPage } from "./routes/detail/ProjectDetailPage";
import { ScanMonitorPage } from "./routes/scan/ScanMonitorPage";
import { ScanBlockedPage } from "./routes/scan/ScanBlockedPage";

export function App() {
  return (
    <Routes>
      <Route path="/" element={<ExplorerPage />} />
      <Route path="/projects/:id" element={<ProjectDetailPage />} />
      <Route path="/scans/:id" element={<ScanMonitorPage />} />
      {/* The two outcomes of a refused start (POST /scans → 409). */}
      <Route path="/scan/blocked/:reason" element={<ScanBlockedPage />} />
      <Route path="/_ui" element={<PrimitivesGallery />} />
    </Routes>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 font-plex-sans text-[10px] font-medium uppercase tracking-[.11em] text-text-label">
        {label}
      </h2>
      <div className="flex flex-wrap items-center gap-4">{children}</div>
    </section>
  );
}

/**
 * A minimal gallery rendering each primitive across its variants — the
 * DESIGN.md validation artifact. Eyeball this against
 * design_handoff_ahsp/UI Kit.dc.html before building screens on top.
 */
function PrimitivesGallery() {
  const { codeForAgency } = useAgencyResolver();
  const agencies = ["GovTech", "IMDA", "MOH", "MAS", "SNDGO", "Unknown Agency"];
  const confidences = [0.95, 0.72, 0.58, 0.41, 0.2];

  return (
    <div className="min-h-full bg-surface-app p-8">
      <h1 className="mb-6 font-plex-sans text-[23px] font-bold tracking-[-.015em] text-text-heading">
        UI primitives
      </h1>

      <Section label="AgencyBadge">
        {agencies.map((agency) => (
          <div key={agency} className="flex items-center gap-2">
            <AgencyBadge code={codeForAgency(agency)} />
            <span className="font-plex-mono text-[11.5px] text-text-secondary">{agency}</span>
          </div>
        ))}
      </Section>

      <Section label="StatusChip">
        <StatusChip status="announced" />
        <StatusChip status="planned" />
        <StatusChip status="speculative" />
      </Section>

      <Section label="ConfidenceMeter (bar + number)">
        {confidences.map((value) => (
          <ConfidenceMeter key={value} value={value} />
        ))}
      </Section>

      <Section label="ConfidenceMeter (number only)">
        {confidences.map((value) => (
          <ConfidenceMeter key={value} value={value} showBar={false} />
        ))}
      </Section>
    </div>
  );
}

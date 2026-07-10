import { Route, Routes } from "react-router-dom";
import { AgencyBadge } from "./components/ui/AgencyBadge";
import { StatusChip } from "./components/ui/StatusChip";
import { ConfidenceMeter } from "./components/ui/ConfidenceMeter";
import { codeForAgency } from "./lib/agencies";

// Screens land in later slices; these placeholders keep the router honest and
// give the primitives gallery (/_ui) a home for design validation.
function Placeholder({ label }: { label: string }) {
  return (
    <div className="p-6 font-plex-sans text-text-secondary">
      {label} — coming in a later slice.
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Placeholder label="Project Explorer" />} />
      <Route path="/projects/:id" element={<Placeholder label="Project Detail" />} />
      <Route path="/scans/:id" element={<Placeholder label="Scan Monitor" />} />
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

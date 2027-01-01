import { useState } from "react";
import { BookOpen, Check, Copy } from "lucide-react";
import { useSettings } from "../../context/SettingsContext";
import type { ProvenanceSource } from "../../types/domain";
import { StatusBadge, type BadgeVariant } from "../ui/StatusBadge";
import { Button } from "../ui/Button";

function verificationBadgeVariant(
  state: ProvenanceSource["verification"],
): BadgeVariant {
  switch (state) {
    case "verified":
      return "success";
    case "pending-review":
      return "warning";
    case "illustrative":
      return "illustrative";
    default:
      return "neutral";
  }
}

export function SourceCitationChip({ source }: { source: ProvenanceSource }) {
  return (
    <span className="citation-chip" title={source.title}>
      <BookOpen size={12} aria-hidden="true" />
      <span className="mono">{source.code}</span>
      <span>({source.year})</span>
    </span>
  );
}

export function SourceCitationCard({
  source,
  onInspect,
}: {
  source: ProvenanceSource;
  onInspect?: (source: ProvenanceSource) => void;
}) {
  const { t } = useSettings();
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const text = `${source.code} — ${source.title} (${source.authors}, ${source.year}). ${source.venue}${source.doi ? ` DOI: ${source.doi}` : ""}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked in restricted context
    }
  }

  return (
    <article className="citation-card">
      <div className="citation-top">
        <span className="citation-code">{source.code}</span>
        <StatusBadge variant={verificationBadgeVariant(source.verification)}>
          {source.verification}
        </StatusBadge>
      </div>
      <h4 className="citation-title">{source.title}</h4>
      <div className="citation-meta">
        {source.authors} · {source.year} · {source.venue}
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginTop: 2,
        }}
      >
        <span className="mono" style={{ fontSize: 10.5, color: "var(--text-muted)" }}>
          {source.doi ? `DOI: ${source.doi}` : "Internal record (no DOI)"}
        </span>
        <div style={{ display: "flex", gap: 6 }}>
          <Button variant="ghost" size="sm" onClick={handleCopy}>
            {copied ? <Check size={13} /> : <Copy size={13} />}
            {copied ? t.common.copied : t.common.copyCite}
          </Button>
          {onInspect && (
            <Button variant="secondary" size="sm" onClick={() => onInspect(source)}>
              {t.common.inspect}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

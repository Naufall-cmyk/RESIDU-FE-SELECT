import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { NAV_ITEMS } from "../../config/navigation";
import { ILLUSTRATIVE_MATERIALS, ILLUSTRATIVE_SOURCES } from "../../data/illustrative";
import type { PageId } from "../../types/domain";
import { Modal } from "../ui/Modal";
import { StatusBadge } from "../ui/StatusBadge";

interface QuickSearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (page: PageId) => void;
}

interface SearchHit {
  id: string;
  label: string;
  subtitle: string;
  group: "Pages" | "Material Slots (Illustrative)" | "Citations (Illustrative)";
  targetPage: PageId;
}

export function QuickSearchModal({
  open,
  onClose,
  onNavigate,
}: QuickSearchModalProps) {
  const [query, setQuery] = useState("");

  const allHits = useMemo<SearchHit[]>(() => {
    const pages: SearchHit[] = NAV_ITEMS.map((item) => ({
      id: `page-${item.id}`,
      label: item.label,
      subtitle: item.description,
      group: "Pages",
      targetPage: item.id,
    }));
    const mats: SearchHit[] = ILLUSTRATIVE_MATERIALS.map((m) => ({
      id: m.id,
      label: `${m.code} — ${m.name}`,
      subtitle: `${m.feedType} · ${m.originSite}`,
      group: "Material Slots (Illustrative)",
      targetPage: "materials",
    }));
    const srcs: SearchHit[] = ILLUSTRATIVE_SOURCES.map((s) => ({
      id: s.id,
      label: `${s.code} — ${s.title}`,
      subtitle: `${s.category} · ${s.year}`,
      group: "Citations (Illustrative)",
      targetPage: "literature",
    }));
    return [...pages, ...mats, ...srcs];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allHits.slice(0, 10);
    return allHits.filter(
      (h) =>
        h.label.toLowerCase().includes(q) ||
        h.subtitle.toLowerCase().includes(q),
    );
  }, [allHits, query]);

  return (
    <Modal
      open={open}
      onClose={() => {
        setQuery("");
        onClose();
      }}
      title="Quick Workspace Jump"
      subtitle="Navigate pages, illustrative material slots, and citation entries."
    >
      <div className="table-search" style={{ maxWidth: "100%" }}>
        <Search size={14} className="table-search-icon" aria-hidden="true" />
        <input
          type="search"
          className="input"
          autoFocus
          placeholder="Search pages, material codes, citations…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 6,
          maxHeight: 310,
          overflowY: "auto",
        }}
      >
        {filtered.length === 0 ? (
          <p style={{ margin: "12px 0", color: "var(--text-muted)", fontSize: 12 }}>
            No matching workspace entries.
          </p>
        ) : (
          filtered.map((hit) => (
            <button
              key={hit.id}
              type="button"
              className="card card-interactive"
              style={{
                padding: "10px 12px",
                textAlign: "left",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
              onClick={() => {
                onNavigate(hit.targetPage);
                setQuery("");
                onClose();
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: "var(--text-primary)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {hit.label}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: "var(--text-secondary)",
                    marginTop: 2,
                  }}
                >
                  {hit.subtitle}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                <StatusBadge
                  variant={hit.group === "Pages" ? "neutral" : "illustrative"}
                >
                  {hit.group === "Pages" ? "Page" : "illustrative"}
                </StatusBadge>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
            </button>
          ))
        )}
      </div>
    </Modal>
  );
}

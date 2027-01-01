import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { useSettings } from "../../context/SettingsContext";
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
  const { t } = useSettings();
  const [query, setQuery] = useState("");

  const allHits = useMemo<SearchHit[]>(() => {
    const pages: SearchHit[] = NAV_ITEMS.map((item) => ({
      id: `page-${item.id}`,
      label: t.nav[item.id],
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
  }, [t.nav]);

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
      title={t.searchModal.title}
      subtitle={t.searchModal.subtitle}
    >
      <div className="table-search" style={{ maxWidth: "100%" }}>
        <Search size={14} className="table-search-icon" aria-hidden="true" />
        <input
          type="search"
          className="input"
          autoFocus
          placeholder={t.searchModal.placeholder}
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
            {t.searchModal.empty}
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
                  {hit.group === "Pages" ? t.searchModal.pageBadge : t.common.illustrative}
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

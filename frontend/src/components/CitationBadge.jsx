import { FileText, BookOpen } from "lucide-react";

export default function CitationBadge({ sources, onSelect }) {
  if (!sources?.length) return null;

  return (
    <div className="citations">
      {sources.map((src, i) => (
        <button
          key={i}
          className="citation-badge"
          onClick={() => onSelect?.(src)}
          title={`${src.filename}${src.page_number ? ` — sayfa ${src.page_number}` : ""}`}
        >
          <FileText size={11} />
          [{i + 1}] {src.filename}
          {src.page_number && <span style={{ opacity: 0.7 }}>:{src.page_number}</span>}
        </button>
      ))}
    </div>
  );
}

export default function CitationBadge({ sources, onSelect }) {
  if (!sources?.length) return null;

  return (
    <div className="flex flex-wrap gap-1.5 mt-1">
      {sources.map((src, i) => (
        <button
          key={i}
          onClick={() => onSelect?.(src)}
          title={`${src.filename}${src.page_number ? ` — Sayfa ${src.page_number}` : ""}`}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-secondary-container/40 hover:bg-secondary-container text-on-secondary-container text-[11px] font-medium transition-colors border border-outline-variant/30 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[13px]">
            menu_book
          </span>
          <span>[{i + 1}] {src.filename}</span>
          {src.page_number && <span className="opacity-70">Sayfa {src.page_number}</span>}
        </button>
      ))}
    </div>
  );
}

import CitationBadge from "./CitationBadge";

export default function MessageBubble({ message, onCitationSelect }) {
  const isUser = message.role === "user";

  let sources = [];
  if (message.sources_json) {
    try {
      sources =
        typeof message.sources_json === "string"
          ? JSON.parse(message.sources_json)
          : message.sources_json;
    } catch {
      sources = [];
    }
  }
  if (message.sources) sources = message.sources;

  return (
    <div className={`flex gap-3 max-w-3xl ${isUser ? "ml-auto flex-row-reverse" : ""}`}>
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-sm ${
          isUser
            ? "bg-primary text-on-primary"
            : "bg-surface-container-high text-primary border border-outline-variant/30"
        }`}
      >
        <span className="material-symbols-outlined text-[18px]">
          {isUser ? "person" : "smart_toy"}
        </span>
      </div>

      <div className={`flex flex-col gap-1.5 ${isUser ? "items-end" : "items-start"}`}>
        <div
          className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
            isUser
              ? "bg-primary text-on-primary rounded-tr-xs"
              : "bg-surface-container-lowest text-on-surface border border-outline-variant/40 rounded-tl-xs shadow-xs"
          }`}
        >
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>

        {!isUser && sources.length > 0 && (
          <CitationBadge sources={sources} onSelect={onCitationSelect} />
        )}
      </div>
    </div>
  );
}

export function ThinkingBubble() {
  return (
    <div className="flex gap-3 max-w-3xl">
      <div className="w-8 h-8 rounded-full bg-surface-container-high text-primary border border-outline-variant/30 flex items-center justify-center shrink-0">
        <span className="material-symbols-outlined text-[18px] animate-spin">
          sync
        </span>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/40 px-4 py-3 rounded-2xl rounded-tl-xs text-xs font-medium text-on-surface-variant flex items-center gap-2 shadow-xs">
        <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
        Dokümanlar analiz ediliyor & yanıt hazırlanıyor...
      </div>
    </div>
  );
}

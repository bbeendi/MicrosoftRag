import CitationBadge from "./CitationBadge";
import { Bot, User } from "lucide-react";

export default function MessageBubble({ message, onCitationSelect }) {
  const isUser = message.role === "user";

  // Parse sources if stored as JSON string
  let sources = [];
  if (message.sources_json) {
    try {
      sources = typeof message.sources_json === "string"
        ? JSON.parse(message.sources_json)
        : message.sources_json;
    } catch {
      sources = [];
    }
  }
  if (message.sources) sources = message.sources;

  return (
    <div className={`message-row ${isUser ? "user" : ""}`}>
      <div className={`message-avatar ${isUser ? "avatar-user" : "avatar-assistant"}`}>
        {isUser ? <User size={14} /> : <Bot size={14} />}
      </div>
      <div>
        <div className={`message-bubble ${isUser ? "bubble-user" : "bubble-assistant"}`}>
          <span style={{ whiteSpace: "pre-wrap" }}>{message.content}</span>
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
    <div className="message-row">
      <div className="message-avatar avatar-assistant">
        <Bot size={14} />
      </div>
      <div className="message-bubble bubble-assistant bubble-thinking">
        <div className="thinking-dot" />
        <div className="thinking-dot" />
        <div className="thinking-dot" />
      </div>
    </div>
  );
}

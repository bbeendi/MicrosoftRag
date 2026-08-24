import { useState, useEffect, useRef, useCallback } from "react";
import { Send, MessageSquare, Trash2 } from "lucide-react";
import MessageBubble, { ThinkingBubble } from "./MessageBubble";
import { chatApi } from "../api/client";

export default function ChatWindow({ notebookId }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const bottomRef = useRef(null);

  // Load history
  useEffect(() => {
    if (!notebookId) return;
    chatApi.history(notebookId).then((history) => {
      setMessages(history.map((m) => ({ ...m, sources: tryParseSources(m.sources_json) })));
    }).catch(() => {});
  }, [notebookId]);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, thinking]);

  const tryParseSources = (json) => {
    if (!json) return [];
    try { return JSON.parse(json); } catch { return []; }
  };

  const handleSend = useCallback(async () => {
    const q = input.trim();
    if (!q || thinking) return;

    const userMsg = { id: Date.now(), role: "user", content: q, sources: [] };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setThinking(true);

    try {
      const res = await chatApi.ask(notebookId, q);
      const assistantMsg = {
        id: Date.now() + 1,
        role: "assistant",
        content: res.answer,
        sources: res.sources,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errMsg = {
        id: Date.now() + 1,
        role: "assistant",
        content: "⚠️ Bir hata oluştu: " + (err.response?.data?.detail || err.message),
        sources: [],
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setThinking(false);
    }
  }, [input, notebookId, thinking]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const clearHistory = async () => {
    if (!confirm("Sohbet geçmişini temizlemek istiyor musun?")) return;
    await chatApi.clearHistory(notebookId);
    setMessages([]);
  };

  return (
    <div className="chat-panel">
      {/* Messages */}
      <div className="chat-messages">
        {messages.length === 0 && !thinking ? (
          <div className="chat-empty fade-in">
            <div className="chat-empty-icon">
              <MessageSquare size={28} />
            </div>
            <h3>Soru Sor</h3>
            <p>Yüklediğin kaynaklarla ilgili herhangi bir şey sorabilirsin.</p>
          </div>
        ) : (
          <>
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
            {thinking && <ThinkingBubble />}
          </>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="chat-input-area">
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "8px" }}>
          {messages.length > 0 && (
            <button
              className="btn btn-ghost"
              style={{ padding: "4px 10px", fontSize: "0.75rem", gap: "4px" }}
              onClick={clearHistory}
            >
              <Trash2 size={12} /> Geçmişi Temizle
            </button>
          )}
        </div>
        <div className="chat-input-form">
          <textarea
            className="chat-textarea"
            placeholder="Yüklediğin kaynaklarla ilgili soru sor… (Enter ile gönder)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={thinking}
          />
          <button
            className="chat-send-btn"
            onClick={handleSend}
            disabled={!input.trim() || thinking}
            title="Gönder"
          >
            {thinking ? <div className="spinner" style={{ width: 18, height: 18 }} /> : <Send size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
}

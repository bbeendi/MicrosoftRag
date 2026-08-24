import { useState, useEffect, useRef, useCallback } from "react";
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
    chatApi
      .history(notebookId)
      .then((history) => {
        setMessages(
          history.map((m) => ({ ...m, sources: tryParseSources(m.sources_json) }))
        );
      })
      .catch(() => {});
  }, [notebookId]);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, thinking]);

  const tryParseSources = (json) => {
    if (!json) return [];
    try {
      return JSON.parse(json);
    } catch {
      return [];
    }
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
        content:
          "⚠️ Bir hata oluştu: " + (err.response?.data?.detail || err.message),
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
    if (!confirm("Sohbet geçmişini temizlemek istiyor musunuz?")) return;
    await chatApi.clearHistory(notebookId);
    setMessages([]);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-surface">
      {/* Header / Actions */}
      <div className="px-6 py-3 border-b border-outline-variant/40 flex justify-between items-center bg-surface-container-lowest">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[20px]">
            chat
          </span>
          <span className="font-semibold text-sm text-on-surface">Sohbet Asistanı</span>
        </div>
        {messages.length > 0 && (
          <button
            onClick={clearHistory}
            className="text-xs text-on-surface-variant hover:text-error flex items-center gap-1.5 px-2.5 py-1 rounded hover:bg-error-container/20 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[14px]">delete</span>
            Geçmişi Temizle
          </button>
        )}
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
        {messages.length === 0 && !thinking ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 text-on-surface-variant max-w-md mx-auto">
            <div className="w-16 h-16 rounded-full bg-surface-container-high flex items-center justify-center text-primary mb-4">
              <span className="material-symbols-outlined text-3xl">forum</span>
            </div>
            <h3 className="font-bold text-base text-on-surface mb-1">
              Ders Notlarınız Hakkında Soru Sorun
            </h3>
            <p className="text-xs leading-relaxed text-outline mb-6">
              Yüklediğiniz PDF ve dokümanların içeriğine göre anında yanıt alın. Sayfa ve kaynak referansları otomatik eklenir.
            </p>
            <div className="grid grid-cols-1 gap-2 w-full text-left">
              {[
                "Bu notlardaki ana konular nelerdir?",
                "Sınavda çıkabilecek önemli kavramları özetle.",
                "Son bölümdeki formül ve tanımları açıkla.",
              ].map((suggestion, idx) => (
                <button
                  key={idx}
                  onClick={() => setInput(suggestion)}
                  className="p-3 text-xs bg-surface-container-lowest hover:bg-surface-container-low border border-outline-variant/40 rounded-xl text-on-surface hover:text-primary transition-colors cursor-pointer text-left flex items-center justify-between"
                >
                  <span>"{suggestion}"</span>
                  <span className="material-symbols-outlined text-[14px] text-outline">
                    arrow_forward
                  </span>
                </button>
              ))}
            </div>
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

      {/* Input Form */}
      <div className="p-4 bg-surface-container-lowest border-t border-outline-variant/40">
        <div className="max-w-4xl mx-auto relative flex items-center bg-surface-container-low border border-outline-variant/60 rounded-xl focus-within:ring-2 focus-within:ring-primary focus-within:border-transparent transition-all">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ders notlarınızla ilgili bir soru yazın... (Enter ile gönder)"
            rows={1}
            disabled={thinking}
            className="w-full pl-4 pr-12 py-3 bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none resize-none max-h-32 min-h-[44px]"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || thinking}
            className="absolute right-2 p-2 bg-primary text-on-primary rounded-lg hover:bg-primary-container disabled:opacity-40 transition-colors cursor-pointer flex items-center justify-center shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">send</span>
          </button>
        </div>
      </div>
    </div>
  );
}

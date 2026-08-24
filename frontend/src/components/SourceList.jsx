import { documentsApi } from "../api/client";

export default function SourceList({ documents, onDeleted }) {
  const handleDelete = async (e, docId) => {
    e.stopPropagation();
    if (!confirm("Bu kaynağı silmek istediğinize emin misiniz?")) return;
    await documentsApi.delete(docId);
    onDeleted?.();
  };

  if (!documents?.length) {
    return (
      <div className="p-8 text-center text-on-surface-variant flex flex-col items-center gap-2">
        <span className="material-symbols-outlined text-4xl text-outline-variant">
          folder_open
        </span>
        <p className="text-xs font-medium">Henüz doküman eklenmedi.</p>
        <p className="text-[11px] text-outline">Yukarıdaki alandan PDF veya TXT dosyası sürükleyip bırakabilirsiniz.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 p-4 custom-scrollbar overflow-y-auto">
      {documents.map((doc) => {
        const isReady = doc.status === "ready";
        const isProcessing = doc.status === "processing";

        return (
          <div
            key={doc.id}
            className="group flex items-center justify-between p-3 rounded-lg bg-surface-container-low hover:bg-surface-container-high border border-outline-variant/40 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0 pr-2">
              <div className="w-8 h-8 rounded bg-surface-container-highest flex items-center justify-center text-primary shrink-0">
                <span className="material-symbols-outlined text-[18px]">
                  description
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-on-surface truncate" title={doc.filename}>
                  {doc.filename}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isReady
                        ? "bg-emerald-500"
                        : isProcessing
                        ? "bg-amber-500 animate-pulse"
                        : "bg-rose-500"
                    }`}
                  />
                  <span className="text-[11px] text-on-surface-variant font-medium">
                    {isReady ? "Hazır" : isProcessing ? "İşleniyor..." : "Hata"}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={(e) => handleDelete(e, doc.id)}
              title="Sil"
              className="opacity-0 group-hover:opacity-100 p-1.5 text-on-surface-variant hover:text-error hover:bg-error-container/30 rounded transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">
                delete
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
}

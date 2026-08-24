import { FileText, Trash2, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { documentsApi } from "../api/client";

const STATUS_MAP = {
  processing: { label: "İşleniyor", icon: <Clock size={11} />, cls: "status-processing" },
  ready: { label: "Hazır", icon: <CheckCircle2 size={11} />, cls: "status-ready" },
  error: { label: "Hata", icon: <AlertCircle size={11} />, cls: "status-error" },
};

export default function SourceList({ documents, onDeleted }) {
  const handleDelete = async (e, docId) => {
    e.stopPropagation();
    if (!confirm("Bu kaynağı silmek istiyor musun?")) return;
    await documentsApi.delete(docId);
    onDeleted?.();
  };

  if (!documents?.length) {
    return (
      <div style={{ padding: "20px", textAlign: "center", color: "var(--text-muted)", fontSize: "0.82rem" }}>
        Henüz kaynak eklenmedi.
      </div>
    );
  }

  return (
    <div className="source-list">
      {documents.map((doc) => {
        const st = STATUS_MAP[doc.status] || STATUS_MAP.processing;
        return (
          <div key={doc.id} className="source-item">
            <div className="source-item-icon">
              <FileText size={16} />
            </div>
            <div className="source-item-info">
              <div className="source-item-name" title={doc.filename}>
                {doc.filename}
              </div>
              <span className={`status-badge ${st.cls}`}>
                {st.icon} {st.label}
              </span>
            </div>
            <button
              className="source-item-delete"
              onClick={(e) => handleDelete(e, doc.id)}
              title="Sil"
            >
              <Trash2 size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

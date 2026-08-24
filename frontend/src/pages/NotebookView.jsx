import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, BookOpen, Plus } from "lucide-react";
import SourceList from "../components/SourceList";
import FileUploader from "../components/FileUploader";
import ChatWindow from "../components/ChatWindow";
import { notebooksApi, documentsApi } from "../api/client";
import "../styles/NotebookView.css";

export default function NotebookView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notebookId = parseInt(id, 10);

  const [notebook, setNotebook] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [pollTimer, setPollTimer] = useState(null);

  const loadDocs = useCallback(() => {
    documentsApi.list(notebookId).then(setDocuments).catch(() => {});
  }, [notebookId]);

  useEffect(() => {
    notebooksApi.get(notebookId).then(setNotebook).catch(() => navigate("/"));
    loadDocs();
  }, [notebookId, loadDocs, navigate]);

  // Poll every 3s while any document is "processing"
  useEffect(() => {
    const hasProcessing = documents.some((d) => d.status === "processing");
    if (hasProcessing) {
      const t = setTimeout(loadDocs, 3000);
      setPollTimer(t);
    }
    return () => clearTimeout(pollTimer);
  }, [documents, loadDocs]);

  return (
    <div className="notebook-view">
      {/* Top bar */}
      <div className="notebook-view-topbar">
        <button className="topbar-back" onClick={() => navigate("/")}>
          <ArrowLeft size={15} /> Geri
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <BookOpen size={16} color="var(--accent)" />
          <span className="topbar-title">{notebook?.name || "…"}</span>
        </div>
      </div>

      {/* Body */}
      <div className="notebook-view-body">
        {/* Left — Sources */}
        <aside className="source-panel">
          <div className="source-panel-header">
            <h3>Kaynaklar</h3>
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
              {documents.length}
            </span>
          </div>
          <FileUploader notebookId={notebookId} onUploaded={loadDocs} />
          <SourceList documents={documents} onDeleted={loadDocs} />
        </aside>

        {/* Center — Chat */}
        <ChatWindow notebookId={notebookId} />
      </div>
    </div>
  );
}

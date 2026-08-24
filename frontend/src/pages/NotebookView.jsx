import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import SourceList from "../components/SourceList";
import FileUploader from "../components/FileUploader";
import ChatWindow from "../components/ChatWindow";
import { notebooksApi, documentsApi } from "../api/client";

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
    <div className="h-screen w-screen bg-background text-on-background flex flex-col font-inter overflow-hidden">
      {/* TopAppBar */}
      <header className="bg-surface docked full-width top-0 border-b border-outline-variant shadow-sm flex justify-between items-center px-margin-page h-16 w-full z-10 shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/")}
            className="p-2 text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-full transition-colors cursor-pointer"
            title="Not Defterlerine Dön"
          >
            <span className="material-symbols-outlined text-[20px]">
              arrow_back
            </span>
          </button>
          <div className="flex items-center gap-3">
            <h1
              className="font-bold text-xl text-primary cursor-pointer"
              onClick={() => navigate("/")}
            >
              LocalNotebook
            </h1>
            <span className="text-outline-variant">/</span>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[18px]">
                book
              </span>
              <span className="font-semibold text-sm text-on-surface">
                {notebook?.name || "Yükleniyor..."}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-xs text-on-surface-variant bg-surface-container-low px-3 py-1.5 rounded-md border border-outline-variant/40 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>{documents.length} Kaynak Yüklendi</span>
          </div>
        </div>
      </header>

      {/* Main Container: 2-Panel Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Side Panel — Sources (Sidebar) */}
        <aside className="w-80 md:w-96 bg-surface border-r border-outline-variant flex flex-col shrink-0 h-full">
          <div className="p-4 border-b border-outline-variant flex justify-between items-center bg-surface-container-lowest">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[18px]">
                folder
              </span>
              <h2 className="font-semibold text-sm text-on-surface">
                Kaynak Dokümanlar
              </h2>
            </div>
            <span className="text-xs font-bold px-2 py-0.5 bg-surface-container-high rounded text-on-surface-variant">
              {documents.length}
            </span>
          </div>

          {/* File Uploader Component */}
          <FileUploader notebookId={notebookId} onUploaded={loadDocs} />

          {/* Source Documents List */}
          <div className="flex-1 overflow-hidden flex flex-col">
            <SourceList documents={documents} onDeleted={loadDocs} />
          </div>
        </aside>

        {/* Right Main Panel — Chat */}
        <main className="flex-1 flex flex-col h-full overflow-hidden bg-surface">
          <ChatWindow notebookId={notebookId} />
        </main>
      </div>
    </div>
  );
}

import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { notebooksApi, healthApi } from "../api/client";

export default function NotebookList() {
  const navigate = useNavigate();
  const [notebooks, setNotebooks] = useState([]);
  const [health, setHealth] = useState("loading"); // loading | ready | error
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(() => {
    notebooksApi.list().then(setNotebooks).catch(() => {});
  }, []);

  useEffect(() => {
    load();
    healthApi
      .check()
      .then((d) => setHealth(d.models_ready ? "ready" : "loading"))
      .catch(() => setHealth("error"));
  }, [load]);

  const createNotebook = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const nb = await notebooksApi.create(newName.trim());
      setNotebooks((prev) => [nb, ...prev]);
      setShowModal(false);
      setNewName("");
      navigate(`/notebooks/${nb.id}`);
    } finally {
      setCreating(false);
    }
  };

  const deleteNotebook = async (e, id) => {
    e.stopPropagation();
    if (!confirm("Bu not defterini silmek istiyor musunuz?")) return;
    await notebooksApi.delete(id);
    setNotebooks((prev) => prev.filter((n) => n.id !== id));
  };

  const formatDate = (ts) =>
    new Date(ts).toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col font-inter selection:bg-primary-container selection:text-on-primary-container">
      {/* TopAppBar */}
      <header className="bg-surface docked full-width top-0 border-b border-outline-variant shadow-sm flex justify-between items-center px-margin-page h-16 w-full z-10 sticky">
        <div className="flex items-center gap-6">
          <h1 className="font-bold text-2xl tracking-tight text-primary cursor-pointer" onClick={() => navigate('/')}>
            LocalNotebook
          </h1>
          <nav className="hidden md:flex gap-6 h-full items-center">
            <span className="text-primary font-semibold border-b-2 border-primary py-4 text-sm cursor-pointer">
              Not Defterlerim
            </span>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container-low border border-outline-variant/40 text-xs text-on-surface-variant">
            <span
              className={`w-2 h-2 rounded-full ${
                health === "ready"
                  ? "bg-emerald-500 animate-pulse"
                  : health === "loading"
                  ? "bg-amber-500 animate-ping"
                  : "bg-rose-500"
              }`}
            />
            <span className="font-medium">
              {health === "ready"
                ? "Foundry AI Hazır"
                : health === "loading"
                ? "Model Yükleniyor..."
                : "Bağlantı Yok"}
            </span>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="bg-primary text-on-primary font-medium text-sm px-4 py-2 rounded-lg hover:bg-primary-container transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Yeni Not Defteri
          </button>
        </div>
      </header>

      {/* Content Area */}
      <div className="flex-1 flex overflow-hidden max-w-7xl w-full mx-auto p-6 md:p-8 flex-col gap-6">
        <div className="flex justify-between items-end border-b border-outline-variant/40 pb-4">
          <div>
            <h2 className="text-xl font-bold text-on-surface">Not Defterlerim</h2>
            <p className="text-sm text-on-surface-variant mt-1">
              Ders notlarınızı ve dokümanlarınızı yerel AI ile analiz edin.
            </p>
          </div>
        </div>

        {/* Notebooks Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {/* New Notebook Card */}
          <button
            onClick={() => setShowModal(true)}
            className="group border-2 border-dashed border-outline-variant/60 hover:border-primary bg-surface-container-lowest hover:bg-surface-container-low rounded-xl p-6 flex flex-col items-center justify-center gap-3 transition-all cursor-pointer min-h-[160px] text-center"
          >
            <div className="w-12 h-12 rounded-full bg-surface-container-high group-hover:bg-primary group-hover:text-on-primary flex items-center justify-center transition-colors text-on-surface-variant">
              <span className="material-symbols-outlined text-2xl">add</span>
            </div>
            <div>
              <div className="font-semibold text-sm text-on-surface group-hover:text-primary transition-colors">
                Yeni Not Defteri
              </div>
              <div className="text-xs text-on-surface-variant mt-0.5">
                PDF veya TXT yükleyin
              </div>
            </div>
          </button>

          {/* Notebook Items */}
          {notebooks.map((nb) => (
            <div
              key={nb.id}
              onClick={() => navigate(`/notebooks/${nb.id}`)}
              className="group bg-surface-container-lowest hover:bg-surface-container-low border border-outline-variant/40 hover:border-primary/40 rounded-xl p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition-all cursor-pointer relative"
            >
              <div>
                <div className="flex justify-between items-start mb-3">
                  <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors">
                    <span className="material-symbols-outlined text-xl">
                      description
                    </span>
                  </div>
                  <button
                    onClick={(e) => deleteNotebook(e, nb.id)}
                    title="Not Defterini Sil"
                    className="opacity-0 group-hover:opacity-100 p-1.5 text-on-surface-variant hover:text-error hover:bg-error-container/30 rounded-lg transition-all cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      delete
                    </span>
                  </button>
                </div>
                <h3 className="font-semibold text-base text-on-surface group-hover:text-primary transition-colors line-clamp-2">
                  {nb.name}
                </h3>
              </div>

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-outline-variant/30 text-xs text-on-surface-variant">
                <span>{formatDate(nb.created_at)}</span>
                <span className="flex items-center gap-1 text-primary group-hover:translate-x-0.5 transition-transform font-medium">
                  Aç
                  <span className="material-symbols-outlined text-[14px]">
                    arrow_forward
                  </span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div
          className="fixed inset-0 bg-on-surface/40 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-6 shadow-2xl border border-outline-variant/30 animate-in fade-in zoom-in duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-5">
              <h3 className="font-bold text-lg text-on-surface">Yeni Not Defteri</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-full hover:bg-surface-container transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-2">
                  Not Defteri Adı
                </label>
                <input
                  type="text"
                  placeholder="Örn: Biyoloji 101, Vize Notları..."
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && createNotebook()}
                  autoFocus
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-4 py-2.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-medium text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                >
                  İptal
                </button>
                <button
                  onClick={createNotebook}
                  disabled={!newName.trim() || creating}
                  className="px-5 py-2 rounded-lg bg-primary text-on-primary text-sm font-medium hover:bg-primary-container disabled:opacity-50 transition-colors flex items-center gap-2 cursor-pointer"
                >
                  {creating && (
                    <span className="w-4 h-4 border-2 border-on-primary border-t-transparent rounded-full animate-spin" />
                  )}
                  Oluştur
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

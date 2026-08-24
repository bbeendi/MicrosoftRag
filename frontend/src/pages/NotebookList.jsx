import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Plus, Trash2, Cpu, X } from "lucide-react";
import { notebooksApi, healthApi } from "../api/client";
import "../styles/NotebookList.css";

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
    // Health check
    healthApi.check()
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
    if (!confirm("Bu not defterini ve içindeki tüm verileri silmek istiyor musun?")) return;
    await notebooksApi.delete(id);
    setNotebooks((prev) => prev.filter((n) => n.id !== id));
  };

  const formatDate = (ts) =>
    new Date(ts).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="notebook-list-page">
      <header className="notebook-list-header">
        <div className="brand">
          <div className="brand-icon"><BookOpen size={20} color="#fff" /></div>
          <h1>LocalNotebook</h1>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Cpu size={14} color="var(--text-muted)" />
          <div
            className={`health-dot ${health}`}
            title={health === "ready" ? "Modeller hazır" : health === "loading" ? "Modeller yükleniyor…" : "Bağlantı hatası"}
          />
        </div>
      </header>

      <main className="notebook-list-content">
        <p className="section-title">Not Defterlerim</p>
        <div className="notebook-grid">
          {/* New notebook card */}
          <div
            className="notebook-card notebook-card-new fade-in"
            onClick={() => setShowModal(true)}
          >
            <Plus size={28} />
            <span style={{ fontSize: "0.85rem" }}>Yeni Not Defteri</span>
          </div>

          {notebooks.map((nb) => (
            <div
              key={nb.id}
              className="notebook-card fade-in"
              onClick={() => navigate(`/notebooks/${nb.id}`)}
            >
              <div className="notebook-card-icon">
                <BookOpen size={20} />
              </div>
              <div className="notebook-card-name">{nb.name}</div>
              <div className="notebook-card-date">{formatDate(nb.created_at)}</div>
              <button
                className="notebook-card-delete"
                onClick={(e) => deleteNotebook(e, nb.id)}
                title="Sil"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </main>

      {/* Create modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h2>Yeni Not Defteri</h2>
              <button
                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}
                onClick={() => setShowModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <input
              className="input"
              placeholder="Not defteri adı…"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createNotebook()}
              autoFocus
            />
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>İptal</button>
              <button
                className="btn btn-primary"
                onClick={createNotebook}
                disabled={!newName.trim() || creating}
              >
                {creating ? <div className="spinner" /> : <Plus size={16} />}
                Oluştur
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

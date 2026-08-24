import { useState, useCallback } from "react";
import { Upload, FileText, Loader2 } from "lucide-react";
import { documentsApi } from "../api/client";

const ACCEPTED = ".pdf,.docx,.txt,.md";

export default function FileUploader({ notebookId, onUploaded }) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFile = useCallback(
    async (file) => {
      if (!file) return;
      setUploading(true);
      setProgress(0);
      try {
        await documentsApi.upload(notebookId, file, (e) => {
          setProgress(Math.round((e.loaded / e.total) * 100));
        });
        onUploaded?.();
      } catch (err) {
        alert("Yükleme hatası: " + (err.response?.data?.detail || err.message));
      } finally {
        setUploading(false);
        setProgress(0);
      }
    },
    [notebookId, onUploaded]
  );

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  const onInputChange = (e) => handleFile(e.target.files[0]);

  return (
    <div className="file-uploader">
      <label
        className={`drop-zone ${dragging ? "dragging" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input
          type="file"
          accept={ACCEPTED}
          style={{ display: "none" }}
          onChange={onInputChange}
          disabled={uploading}
        />
        {uploading ? (
          <Loader2 size={24} className="drop-zone-icon" style={{ animation: "spin 1s linear infinite" }} />
        ) : (
          <Upload size={24} className="drop-zone-icon" />
        )}
        <p>
          {uploading
            ? `Yükleniyor… ${progress}%`
            : "Kaynak ekle\n.pdf .docx .txt .md"}
        </p>
      </label>
      {uploading && (
        <div className="upload-progress">
          <div className="upload-progress-bar" style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  );
}

import { useState, useCallback } from "react";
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
          if (e.total) {
            setProgress(Math.round((e.loaded / e.total) * 100));
          }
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
    <div className="p-4 border-b border-outline-variant/40">
      <label
        className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all ${
          dragging
            ? "border-primary bg-primary-container/10"
            : "border-outline-variant/60 hover:border-primary/60 bg-surface-container-lowest"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input
          type="file"
          accept={ACCEPTED}
          className="hidden"
          onChange={onInputChange}
          disabled={uploading}
        />

        <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center text-primary">
          <span className="material-symbols-outlined text-xl">
            {uploading ? "sync" : "cloud_upload"}
          </span>
        </div>

        <div className="text-center">
          <p className="text-xs font-semibold text-on-surface">
            {uploading ? `Yükleniyor %${progress}` : "Dosya Yükleyin veya Sürükleyin"}
          </p>
          <p className="text-[11px] text-on-surface-variant mt-0.5">
            PDF, DOCX, TXT veya MD desteklenir
          </p>
        </div>
      </label>

      {uploading && (
        <div className="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden mt-3">
          <div
            className="bg-primary h-full transition-all duration-200 rounded-full"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
}

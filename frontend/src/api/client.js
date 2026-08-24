/**
 * Backend API istemcisi — tüm fetch çağrıları buradan yapılır.
 */
import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
});

// ── Notebooks ────────────────────────────────────────────────────
export const notebooksApi = {
  list: () => api.get("/notebooks").then((r) => r.data),
  create: (name) => api.post("/notebooks", { name }).then((r) => r.data),
  get: (id) => api.get(`/notebooks/${id}`).then((r) => r.data),
  delete: (id) => api.delete(`/notebooks/${id}`),
};

// ── Documents ────────────────────────────────────────────────────
export const documentsApi = {
  list: (notebookId) =>
    api.get(`/notebooks/${notebookId}/documents`).then((r) => r.data),

  upload: (notebookId, file, onProgress) => {
    const form = new FormData();
    form.append("file", file);
    return axios.post(`${BASE_URL}/notebooks/${notebookId}/documents`, form, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: onProgress,
    }).then((r) => r.data);
  },

  delete: (docId) => api.delete(`/documents/${docId}`),
};

// ── Chat ─────────────────────────────────────────────────────────
export const chatApi = {
  ask: (notebookId, question) =>
    api.post(`/notebooks/${notebookId}/chat`, { question }).then((r) => r.data),

  history: (notebookId) =>
    api.get(`/notebooks/${notebookId}/chat/history`).then((r) => r.data),

  clearHistory: (notebookId) =>
    api.delete(`/notebooks/${notebookId}/chat/history`),
};

// ── Health ────────────────────────────────────────────────────────
export const healthApi = {
  check: () => api.get("/health").then((r) => r.data),
};

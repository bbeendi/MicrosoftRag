# LocalNotebook 📚

> **Microsoft Foundry Local** ile çevrimdışı çalışan, NotebookLM benzeri ders notu RAG asistanı.

---

## Özellikler

- ✅ %100 offline — hiçbir veri internete çıkmaz
- 📄 PDF, DOCX, TXT, MD dosyası desteği
- 🔍 Yerel embedding + cosine similarity ile anlam tabanlı arama
- 🤖 Phi-4-mini-instruct (Foundry Local) ile Türkçe cevap üretimi
- 📌 Kaynak gösterimleri (citation badges)
- 💬 Sohbet geçmişi

---

## Gereksinimler

- Python 3.11+
- Node.js 18+
- [Microsoft Foundry Local](https://learn.microsoft.com/en-us/azure/foundry-local/what-is-foundry-local) kurulu ve çalışıyor

---

## Kurulum

### 1. Foundry Local SDK

```bash
pip install foundry-local-sdk
```

### 2. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Backend `http://localhost:8000` adresinde çalışır.  
Swagger UI: `http://localhost:8000/docs`

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Uygulama `http://localhost:5173` adresinde açılır.

---

## Kullanım

1. **Yeni Not Defteri Oluştur** — Ana sayfada "Yeni Not Defteri" kartına tıkla.
2. **Kaynak Ekle** — Sol panelde dosya sürükle-bırak veya tıkla yükle.
3. **Soru Sor** — Sağ panelde sohbet kutusuna soru yaz, Enter ile gönder.
4. **Kaynak İncele** — Cevap altındaki citation badge'lere tıklayarak ilgili chunk'ı gör.

---

## Mimari

```
backend/    ← Python FastAPI (RAG pipeline: ingestion, retrieval, generation)
frontend/   ← React 18 + Vite (UI: NotebookList, NotebookView, ChatWindow)
```

Detaylı mimari: [PROJE_PLANI-2.md](./PROJE_PLANI-2.md)

---

## Testler

```bash
cd backend
pytest tests/ -v
```

---

## Teknoloji Yığını

| Katman | Teknoloji |
|--------|-----------|
| Frontend | React 18, Vite, React Router |
| Backend | FastAPI, Uvicorn |
| Yerel LLM | Microsoft Foundry Local (`Phi-4-mini-instruct`) |
| Embedding | `qwen3-embedding-0.6b` |
| Veritabanı | SQLite |
| Dosya parse | pypdf, python-docx |

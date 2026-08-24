# 📚 LocalNotebook — Foundry Local ile Çevrimdışı Ders Notu Q&A Asistanı

> **Referans doküman:** Summer_School_Foundry_Local_Plan.docx
> **Orijinal ilham:** [Building Your First Local RAG Application with Foundry Local](https://techcommunity.microsoft.com/blog/azuredevcommunityblog/building-your-first-local-rag-application-with-foundry-local/4501968) (Microsoft Tech Community)
> **Konsept:** NotebookLM benzeri — kullanıcı ders notlarını/dokümanlarını yükler, sistem bunları parçalayıp vektörleştirir, kullanıcı soru sorar, yerel LLM (Microsoft Foundry Local) sadece yüklenen kaynaklara dayanarak cevap üretir. **%100 offline, internet bağımlılığı yok.**

---

## 0. Bu Doküman Nasıl Kullanılır?

Bu dosya iki katmanı birleştirir:

1. **Ürün/Teknik Spesifikasyon** — gerçekten çalışan bir web uygulaması inşa etmek için mimari, veri modeli, API tasarımı ve klasör yapısı.
2. **Öğretim Planı** — orijinal dokümandaki 4-6 haftalık yaz okulu müfredatına sadık kalarak, her haftanın kazanımının hangi kod/özellik olarak somutlaşacağını gösteren bir uygulama takvimi.

Yani bu doküman hem "ne inşa ediyoruz" hem de "hangi sırayla, neyi öğrenerek inşa ediyoruz" sorularını cevaplıyor. Kod yazmaya başlamadan önce **Bölüm 3 (Mimari)** ve **Bölüm 6 (Klasör Yapısı)**'nı okuman yeterli; geri kalanı referans olarak kullanılır.

---

## 1. Ürün Vizyonu

**Adı (öneri):** LocalNotebook *(değiştirilebilir — "OfflineNotes", "YerelNot", "FoundryNotes" gibi alternatifler de düşünülebilir)*

**Elevator pitch:** Öğrencinin ders notlarını, PDF'lerini veya metin dosyalarını sürükle-bırak ile yüklediği; sistemin bu belgeleri otomatik olarak parçalara ayırıp (chunking) yerel bir embedding modeliyle vektörleştirdiği; kullanıcının doğal dilde soru sorduğunda en alakalı parçaları bulup yerel bir LLM'e (Foundry Local üzerinden) bağlam olarak verdiği ve **kaynak göstererek** cevap ürettiği bir masaüstü-web hibrit uygulaması.

**Neden NotebookLM'den farklı / değerli?**
- Tamamen yerelde çalışır → öğrenci verisi (ders notları, ödevler) hiçbir zaman internete çıkmaz.
- İnternet olmadan da çalışır (uçakta, kütüphanede, internetin olmadığı bir yerde ders çalışma senaryosu).
- Eğitim amaçlı: RAG, embedding, vektör arama gibi kavramları "kara kutu" olarak değil, öğrencinin kendi yazdığı kodla anlamasını sağlar.

**Kapsam dışı (v1 için):** Çoklu kullanıcı hesap sistemi, bulut senkronizasyonu, ses/video transkripsiyonu (stretch goal olarak notta var), gerçek zamanlı işbirliği.

---

## 2. Kullanıcı Akışı (User Flow)

1. Kullanıcı web arayüzünü açar (React uygulaması, `localhost:5173`).
2. **"Yeni Not Defteri" (Notebook)** oluşturur — her notebook kendi doküman koleksiyonuna ve sohbet geçmişine sahiptir (NotebookLM'deki "notebook" kavramıyla birebir aynı).
3. Notebook içine dosya yükler: `.pdf`, `.docx`, `.txt`, `.md`.
4. Backend dosyayı işler: metni çıkarır → paragraf/başlık bazlı **chunk**'lara böler → Foundry Local embedding modeliyle her chunk'ı vektörleştirir → SQLite'a yazar.
5. Yükleme bitince kullanıcı sol panelde kaynak listesini, sağ panelde sohbet kutusunu görür.
6. Soru yazar → backend soruyu embed eder → SQLite'daki vektörlerle **kosinüs benzerliği** hesaplayarak en alakalı top-K chunk'ı bulur → bu chunk'ları + soruyu Foundry Local'deki chat modeline (ör. Phi-3.5-mini) gönderir → cevap + **kaynak referansları** (hangi dokümanın hangi bölümü) kullanıcıya döner.
7. Kullanıcı cevaptaki kaynak linkine tıklayınca ilgili doküman/chunk vurgulanarak gösterilir (NotebookLM'in "citation" özelliği).
8. Sistem context'te cevap yoksa **"Bu bilgi yüklediğin kaynaklarda yok"** der, uydurma (hallucination) yapmaz.

---

## 3. Sistem Mimarisi

```
┌─────────────────────────────────────────────────────────────────┐
│                        TARAYICI (React SPA)                     │
│  - Notebook listesi          - Dosya yükleme (drag&drop)        │
│  - Sohbet arayüzü            - Kaynak/citation paneli            │
└───────────────────────────────┬───────────────────────────────┘
                                 │ HTTP/REST (JSON)
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                   BACKEND — Python FastAPI                      │
│  ┌───────────────┐  ┌───────────────┐  ┌─────────────────────┐  │
│  │ Ingestion      │  │ Retrieval      │  │ Generation           │ │
│  │ Servisi        │  │ Servisi        │  │ Servisi              │ │
│  │ - dosya parse  │  │ - query embed  │  │ - prompt oluşturma   │ │
│  │ - chunking     │  │ - cosine sim.  │  │ - Foundry Local chat │ │
│  │ - embedding    │  │ - top-K seçim  │  │ - kaynak ekleme      │ │
│  └───────┬────────┘  └───────┬───────┘  └──────────┬───────────┘ │
│          └───────────────────┴──────────────────────┘            │
│                              │                                   │
└──────────────────────────────┼───────────────────────────────────┘
                                ▼
                  ┌──────────────────────────┐
                  │   SQLite (tek dosya)      │
                  │  - notebooks               │
                  │  - documents                │
                  │  - chunks + embeddings      │
                  │  - chat_history              │
                  └──────────────────────────┘
                                ▲
                                │ Python SDK (foundry-local-sdk)
                  ┌──────────────────────────┐
                  │  Microsoft Foundry Local  │
                  │  (yerel çalışan runtime)   │
                  │  - Embedding modeli         │
                  │    (qwen3-embedding-0.6b)   │
                  │  - Chat modeli               │
                  │    (Phi-3.5-mini)            │
                  └──────────────────────────┘
```

**Neden bu yığın?**
- **FastAPI:** Foundry Local SDK Python-native olduğu için backend Python olmalı; FastAPI, Flask'a göre async destek + otomatik OpenAPI dokümantasyonu + Pydantic ile tip güvenliği sağlıyor (dokümanın önerdiği Flask yerine daha modern bir seçim, aynı felsefeyi koruyor).
- **React:** Dokümanın "Option C: Basic HTML+JS UI" fikrinin modernize edilmiş hali — component bazlı yapı, sohbet arayüzü ve citation vurgulama gibi etkileşimli UI'lar için daha sürdürülebilir.
- **SQLite:** Dokümanda birebir belirtildiği gibi — sunucusuz, tek dosya, kurulum gerektirmez.
- **Foundry Local:** Projenin can damarı — internet gerektirmeyen on-device LLM runtime'ı.

---

## 4. Teknoloji Yığını (Detaylı)

| Katman | Teknoloji | Not |
|---|---|---|
| Frontend | React 18 + Vite | Hızlı dev server, modern tooling |
| Frontend state | React Query (TanStack) veya basit `useState`/`useReducer` | Sunucu verisi cache'lemek için React Query önerilir |
| UI kütüphanesi | Tailwind CSS | Hızlı, tutarlı stil |
| Backend framework | FastAPI (Python 3.11+) | Async, otomatik `/docs` (Swagger) |
| Backend sunucu | Uvicorn | ASGI sunucu |
| Yerel LLM runtime | **Foundry Local SDK** (`pip install foundry-local-sdk`) | Embedding + chat modelleri |
| Embedding modeli | `qwen3-embedding-0.6b` (Foundry Local kataloğundan) | Dokümanda önerilen model, ~0.6B, kısa/orta metin chunk'ları için yeterli |
| Chat modeli | **`Phi-4-mini-instruct`** (~3.8B) | Phi-3.5-mini'nin yerini alan güncel model; Foundry Local kataloğunda ONNX + donanıma göre otomatik varyant seçimi (CPU/GPU/NPU) mevcut, RAG'de "sadece bağlamdan cevap ver" talimatına daha sadık |

**Donanıma göre alternatif chat modeli (öğrenci laptopları farklı olabilir):**

| Senaryo | Model |
|---|---|
| Normal/modern laptop (16GB+ RAM) | **Phi-4-mini-instruct** ✅ varsayılan |
| Düşük RAM / eski laptop | `Qwen2.5-0.5b` — çok hafif, cevap kalitesi biraz daha düşük |
| İleride tool-calling/ajan eklenirse | Qwen ailesi (fonksiyon çağırmada daha tutarlı) |

> Pipeline model-agnostik tasarlandığı için (`model.alias` tek satır değişiyor) öğrenciler farklı modelleri deneyip karşılaştırabilir — bu da Hafta 1-2'de iyi bir öğretim fırsatı.
| Veritabanı | SQLite (`sqlite3` — Python built-in) | Embedding'ler JSON veya BLOB olarak saklanır |
| Dosya parse | `pypdf` (PDF), `python-docx` (Word), native (txt/md) | Metin çıkarımı |
| Chunking | Basit paragraf/başlık bazlı bölme (özel fonksiyon) | ~1-3 paragraf/chunk |
| Benzerlik hesabı | NumPy (`cosine_similarity`) | Küçük veri seti için brute-force yeterli |
| Test | `pytest` (backend), `vitest` (frontend) | |
| Versiyon kontrol | Git + GitHub | Dokümanda da önerilmiş |

---

## 5. Veritabanı Şeması (SQLite)

```sql
-- Her "not defteri" (NotebookLM'deki notebook kavramı)
CREATE TABLE notebooks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Yüklenen dokümanlar
CREATE TABLE documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    notebook_id INTEGER NOT NULL REFERENCES notebooks(id) ON DELETE CASCADE,
    filename TEXT NOT NULL,
    file_type TEXT NOT NULL,        -- pdf, docx, txt, md
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'processing' -- processing | ready | error
);

-- Doküman parçaları (chunk) + embedding vektörleri
CREATE TABLE chunks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL,   -- doküman içindeki sırası
    content TEXT NOT NULL,
    embedding BLOB NOT NULL,        -- numpy float32 array, JSON veya struct.pack ile
    page_number INTEGER             -- PDF ise sayfa no (citation için)
);

-- Sohbet geçmişi
CREATE TABLE chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    notebook_id INTEGER NOT NULL REFERENCES notebooks(id) ON DELETE CASCADE,
    role TEXT NOT NULL,             -- user | assistant
    content TEXT NOT NULL,
    sources_json TEXT,              -- kullanılan chunk id'leri + doküman adları (citation için)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

> **Not:** Embedding'i BLOB olarak saklamak (numpy `.tobytes()`) JSON'a göre hem daha az yer kaplar hem de okurken daha hızlıdır. `struct` veya `numpy.frombuffer` ile geri çevrilir.

---

## 6. Klasör Yapısı (Monorepo)

```
localnotebook/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry point
│   │   ├── config.py            # ayarlar (model isimleri, chunk boyutu vb.)
│   │   ├── db.py                # SQLite bağlantı + şema kurulumu
│   │   ├── models/
│   │   │   └── schemas.py       # Pydantic request/response modelleri
│   │   ├── services/
│   │   │   ├── ingestion.py     # dosya parse + chunking + embedding
│   │   │   ├── retrieval.py     # query embedding + cosine similarity + top-K
│   │   │   ├── generation.py    # prompt oluşturma + Foundry Local chat çağrısı
│   │   │   └── foundry_client.py # Foundry Local SDK wrapper (tek yerden yönetim)
│   │   └── routers/
│   │       ├── notebooks.py     # /notebooks CRUD
│   │       ├── documents.py     # /documents upload, list, delete
│   │       └── chat.py          # /chat/ask
│   ├── tests/
│   │   ├── test_ingestion.py
│   │   ├── test_retrieval.py
│   │   └── test_chat.py
│   ├── requirements.txt
│   └── data/
│       └── localnotebook.db     # SQLite dosyası (git-ignore)
│
├── frontend/
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── components/
│   │   │   ├── NotebookList.jsx
│   │   │   ├── FileUploader.jsx
│   │   │   ├── SourceList.jsx
│   │   │   ├── ChatWindow.jsx
│   │   │   ├── MessageBubble.jsx
│   │   │   └── CitationBadge.jsx
│   │   ├── api/
│   │   │   └── client.js        # fetch/axios wrapper
│   │   └── styles/
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── docs/
│   ├── PROJE_PLANI.md           # bu dosya
│   ├── HAFTALIK_PLAN.md         # Bölüm 8'in genişletilmiş hali
│   └── README.md                 # kurulum + kullanım talimatı
│
└── .gitignore
```

---

## 7. API Tasarımı (FastAPI Endpoint'leri)

| Metod | Endpoint | Açıklama |
|---|---|---|
| `POST` | `/notebooks` | Yeni notebook oluştur |
| `GET` | `/notebooks` | Tüm notebook'ları listele |
| `DELETE` | `/notebooks/{id}` | Notebook'u ve içindeki tüm veriyi sil |
| `POST` | `/notebooks/{id}/documents` | Dosya yükle (multipart/form-data) → ingestion pipeline tetiklenir |
| `GET` | `/notebooks/{id}/documents` | Notebook'taki dokümanları listele |
| `DELETE` | `/documents/{id}` | Dokümanı ve chunk'larını sil |
| `POST` | `/notebooks/{id}/chat` | Soru gönder → `{answer, sources: [{document, chunk_text, page}]}` döner |
| `GET` | `/notebooks/{id}/chat/history` | Sohbet geçmişini getir |
| `GET` | `/health` | Foundry Local modellerinin yüklü/hazır olup olmadığını kontrol et |

**Örnek `/chat` response:**
```json
{
  "answer": "RAG, bilginin modele context olarak verilmesini sağlar [1].",
  "sources": [
    {
      "document_id": 3,
      "filename": "hafta1_notlari.pdf",
      "chunk_text": "RAG (Retrieval-Augmented Generation)...",
      "page_number": 2
    }
  ]
}
```

---

## 8. RAG Pipeline — Uygulama Detayları

### 8.1 Ingestion (Doküman İşleme)
1. Dosya tipine göre metin çıkarımı (`pypdf`, `python-docx`, native read).
2. **Chunking stratejisi:** Önce başlıklara göre böl (varsa), sonra her bölümü ~500-800 karakter (ya da ~150-250 kelime) hedefleyen paragraf gruplarına ayır. Chunk'lar arasında hafif overlap (ör. 50 karakter) bağlamın kopmasını önler.
3. Her chunk → Foundry Local embedding modeline gönderilir → vektör alınır.
4. Chunk + vektör + kaynak meta verisi (dosya adı, sayfa no) SQLite'a yazılır.
5. Doküman durumu `ready` olarak güncellenir.

### 8.2 Retrieval (Bilgi Getirme)
1. Kullanıcı sorusu embed edilir (aynı embedding modeliyle — **tutarlılık kritik**).
2. Notebook'a ait tüm chunk'ların embedding'leri SQLite'dan okunur (küçük veri seti için bellekte brute-force yeterli — doküman da bunu öneriyor).
3. Kosinüs benzerliği hesaplanır, en yüksek skorlu **top-K (örn. 3-4)** chunk seçilir.
4. Bir eşik değeri (ör. benzerlik < 0.3) altında sonuç yoksa, "context bulunamadı" sinyali generation aşamasına iletilir.

### 8.3 Generation (Cevap Üretimi)
**Sistem promptu (örnek):**
```
Sen bir ders notu asistanısın. Sadece aşağıda verilen BAĞLAM içindeki bilgiyi kullanarak
Türkçe cevap ver. Bağlamda cevap yoksa "Bu bilgi yüklediğin kaynaklarda yok." de,
kesinlikle bilgi uydurma. Cevabının sonunda hangi kaynaktan yararlandığını belirt.

BAĞLAM:
{retrieved_chunks}
```
**Kullanıcı mesajı:** orijinal soru.

Foundry Local'in chat completion API'si (OpenAI-uyumlu arayüz) ile `Phi-4-mini-instruct` çağrılır; cevap + kullanılan chunk referansları birlikte frontend'e döner.

> **Not — Database vs RAG kavram netliği:** SQLite, RAG'in *alternatifi* değil, RAG'i mümkün kılan bileşenidir. LLM'in kendi hafızası yoktur; her soruda notların tamamını context'e sığdırmak (chunk limiti, yavaşlık, alaka bozulması nedeniyle) pratik değildir. SQLite "raf" görevi görür — RAG ise bu raftan doğru parçayı bulup LLM'e sunan süreçtir. Agent'a kod yazdırırken bu ayrımı bozacak bir mimari önerisi (ör. "veritabanını kaldıralım, direkt RAG yapalım") gelirse reddedilmeli.

---

## 9. Frontend — Sayfa/Bileşen Planı

- **`NotebookList`** — Ana sayfa; notebook kartları + "Yeni Notebook" butonu.
- **`NotebookView`** (üç panelli layout, NotebookLM'e benzer):
  - Sol: `SourceList` — yüklü dokümanlar, yükleme durumu (processing/ready), "Kaynak Ekle" butonu → `FileUploader`.
  - Orta: `ChatWindow` — mesaj geçmişi (`MessageBubble` bileşenleri), alt kısımda soru input'u.
  - Sağ (opsiyonel v1.1): Seçili citation'ın tam metnini gösteren panel.
- **`CitationBadge`** — Cevap içinde `[1]`, `[2]` gibi tıklanabilir referanslar; tıklayınca kaynağı vurgular.
- **Yükleme durumu göstergeleri:** dosya işlenirken spinner/progress, embedding tamamlanınca ✅.

---

## 10. Haftalık Uygulama Planı (Orijinal Müfredatla Birebir Eşleşmeli)

Bu bölüm, dokümandaki 3 fazlı / 4-6 haftalık yapıyı **bu spesifik projenin** somut kod teslimatlarına çevirir.

### Faz 1 — Temel Öğrenme (Hafta 1-2)

**Hafta 1 — RAG Kavramı & Ortam Kurulumu**
- RAG kavramını anlat (retrieve → augment → generate).
- Foundry Local SDK kurulumu (`pip install foundry-local-sdk`), Windows + macOS test.
- "Hello Model" testi: küçük bir modeli yükleyip basit bir tamamlama çalıştır.
- Proje iskeletini oluştur: `backend/` ve `frontend/` klasörleri, boş FastAPI `main.py`, boş Vite React app.
- **Teslimat:** Foundry Local çalışıyor + `uvicorn app.main:app` ile "Hello World" endpoint dönüyor + `npm run dev` ile boş React sayfası açılıyor.

**Hafta 2 — Embedding, Vektör Arama, SQLite**
- Embedding kavramını ve kosinüs benzerliğini öğret.
- `foundry_client.py` içinde embedding fonksiyonunu yaz, birkaç örnek cümleyle test et.
- SQLite şemasını kur (`db.py`), tabloları oluştur.
- Basit prompt engineering: sistem/kullanıcı mesajı ayrımı.
- **Teslimat:** Örnek cümleler için embedding üretilip SQLite'a yazılabiliyor; iki cümle arası benzerlik Python'da hesaplanabiliyor.

### Faz 2 — Proje Uygulaması (Hafta 3-4)

**Hafta 3 — Veri Alma (Ingestion) & Retrieval Pipeline**
- `ingestion.py`: dosya parse + chunking + embedding + SQLite'a yazma.
- `POST /notebooks/{id}/documents` endpoint'i çalışır hale getir.
- `retrieval.py`: `get_top_chunks(query, notebook_id)` fonksiyonu.
- **Teslimat:** Bir PDF yüklenip chunk'lara ayrılıp veritabanına yazılabiliyor; bir sorgu için en alakalı 3 chunk döndürülebiliyor.

**Hafta 4 — LLM Entegrasyonu & Arayüz**
- `generation.py`: retrieval sonucunu prompt'a ekleyip Foundry Local chat modelini çağır.
- `POST /notebooks/{id}/chat` endpoint'i.
- React tarafında `ChatWindow`, `FileUploader`, `SourceList` bileşenlerini bağla.
- Kaynak gösterme (citation) mantığını ekle.
- **Teslimat:** Uçtan uca çalışan uygulama — dosya yükle, soru sor, kaynaklı cevap al.

### Faz 3 — Test, Değerlendirme, Dokümantasyon (Hafta 5-6)

**Hafta 5 — Sistem Testi & Değerlendirme**
- Test soru seti hazırla (cevaplanabilir + cevaplanamaz sorular).
- `pytest` ile `ingestion`, `retrieval`, `chat` servislerini test et.
- Performans kontrolü (yanıt süresi ~1-3 sn hedefi), gerekirse chunk sayısını/modeli optimize et.
- **Teslimat:** Test sonuçları dokümante edilmiş, bilinen sorunlar listelenmiş.

**Hafta 6 — Dokümantasyon & Sunum**
- `README.md`: kurulum, çalıştırma, kullanım talimatları.
- Kod temizliği, yorum ekleme.
- Demo sunumu hazırlığı: problem tanımı, mimari özet, canlı demo, öğrenilenler.
- **Teslimat:** Tamamlanmış proje + README + sunuma hazır demo.

---

## 11. Kurulum Talimatları (Taslak — README'ye taşınacak)

```bash
# Foundry Local kurulumu (SDK)
pip install foundry-local-sdk

# Backend
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload

# Frontend
cd frontend
npm install
npm run dev
```

`requirements.txt` içeriği (taslak):
```
fastapi
uvicorn[standard]
foundry-local-sdk
pypdf
python-docx
numpy
python-multipart
pydantic
pytest
```

---

## 12. Test Planı

| Katman | Ne test edilir | Araç |
|---|---|---|
| Ingestion | Chunking doğru sayıda parça üretiyor mu, embedding boyutu doğru mu | `pytest` |
| Retrieval | Bilinen bir soru için beklenen chunk dönüyor mu | `pytest` |
| Generation | Context yokken model "bilmiyorum" diyor mu (hallucination testi) | manuel + `pytest` |
| Uçtan uca | Dosya yükle → soru sor → kaynaklı cevap akışı | manuel senaryo seti |
| Performans | Ortalama yanıt süresi ölçümü | basit zaman ölçüm scripti |

---

## 13. Genişletme Fikirleri (Stretch Goals — zaman kalırsa)

- Ses kaydı/transkript desteği (mikrofon → Whisper benzeri yerel model → doküman olarak ekle).
- Notebook'lar arası arama.
- Cevaptan otomatik özet/quiz oluşturma (NotebookLM'in "Study Guide" özelliği gibi).
- Karanlık mod / tema desteği.
- Elektron ile masaüstü paketleme (tam "kurulan uygulama" hissi).

---

## 14. Açık Kalan Kararlar (Sen İlerledikçe Netleşecek)

- [ ] Chunk boyutu ve overlap değerleri — ilk testlerden sonra ayarlanacak.
- [ ] Chat modelinin tam adı/versiyonu — Foundry Local kataloğunda kurulum sırasında teyit edilecek.
- [ ] Citation vurgulama UI'ı — basit tıkla-göster mi, yoksa PDF içinde sayfa/paragraf highlight mı?
- [ ] Çoklu dosya formatı desteği sırası (önce PDF+TXT, sonra DOCX+MD eklenebilir).

---

## 15. Kaynaklar

- [Building Your First Local RAG Application with Foundry Local — Microsoft Tech Community](https://techcommunity.microsoft.com/blog/azuredevcommunityblog/building-your-first-local-rag-application-with-foundry-local/4501968)
- [What is Foundry Local? — Microsoft Learn](https://learn.microsoft.com/en-us/azure/foundry-local/what-is-foundry-local)
- [Tutorial: Build a RAG application — Microsoft Learn](https://learn.microsoft.com/en-us/azure/foundry-local/tutorials/tutorial-build-rag-app)
- [SQLite data access — Microsoft Learn](https://learn.microsoft.com/en-us/windows/apps/develop/data-access/sqlite-data-access)
- [Prompt engineering techniques — Microsoft Learn](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/prompt-engineering)
- [SQLite Official Site](https://sqlite.org/index.html)

---

### Sonraki Adım

Bu plan onaylanırsa, sıradaki adım **Hafta 1** teslimatlarıyla başlamak: Foundry Local SDK kurulumu + boş FastAPI/React iskeletinin oluşturulması. İstersen bir sonraki mesajda doğrudan bu iskelet kodunu (`backend/app/main.py`, `frontend/` Vite projesi) oluşturabilirim.

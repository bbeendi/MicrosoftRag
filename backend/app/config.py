"""
LocalNotebook — Uygulama Ayarları
"""

# Model adları (Foundry Local kataloğu)
EMBEDDING_MODEL_ALIAS = "qwen3-embedding-0.6b"
CHAT_MODEL_ALIAS = "phi-4-mini"

# Chunking parametreleri
CHUNK_SIZE = 700          # karakter sayısı hedefi
CHUNK_OVERLAP = 50        # chunk'lar arası overlap (karakter)
TOP_K = 4                 # retrieval'da döndürülecek chunk sayısı
SIMILARITY_THRESHOLD = 0.25  # bu değerin altındaki benzerlik "bulunamadı" sayılır

# Sistem promptu
SYSTEM_PROMPT = """Sen bir ders notu asistanısın. Sadece aşağıda verilen BAĞLAM içindeki bilgiyi kullanarak \
Türkçe cevap ver. Bağlamda cevap yoksa "Bu bilgi yüklediğin kaynaklarda yok." de, \
kesinlikle bilgi uydurma. Cevabının sonunda hangi kaynaktan yararlandığını belirt.

BAĞLAM:
{context}
"""

# SQLite dosya yolu
import os
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(BASE_DIR, "data", "localnotebook.db")

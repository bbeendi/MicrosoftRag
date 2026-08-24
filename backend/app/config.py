"""
LocalNotebook — Uygulama Ayarları
"""

# Model adları (Foundry Local kataloğu)
EMBEDDING_MODEL_ALIAS = "qwen3-embedding-0.6b"
CHAT_MODEL_ALIAS = "qwen3-8b"

# Chunking parametreleri
CHUNK_SIZE = 1200         # karakter sayısı hedefi (700'den artırıldı — cümle bütünlüğü için)
CHUNK_OVERLAP = 150       # chunk'lar arası overlap (50'den artırıldı — bağlam sürekliliği için)
TOP_K = 5                 # retrieval'da döndürülecek chunk sayısı (4'ten artırıldı)
SIMILARITY_THRESHOLD = 0.20  # bu değerin altındaki benzerlik "bulunamadı" sayılır

# Yanıt üretimi parametreleri
TEMPERATURE = 0.4         # biraz daha odaklı yanıtlar için düşürüldü
MAX_TOKENS = 1024         # kısa ve öz yanıtlar için düşürüldü (gereksiz doldurmayı önler)

# Sistem promptu
SYSTEM_PROMPT = """Aşağıdaki BAĞLAM, öğrencinin yüklediği ders notlarından alınan bilgileri içeriyor. Sadece bu bilgilere dayanarak soruyu Türkçe yanıtla.

Yanıt verirken şu kurallara uy:
- Doğal ve samimi bir dille yaz; gereksiz başlık, madde imi veya markdown kullanma.
- Eğer konu birden fazla noktayı kapsıyorsa ve sıralamak gerçekten gerekiyorsa kısa maddeler kullanabilirsin — ama bunu zorunlu tutma.
- Sorunun cevabı BAĞLAM'da yoksa tek cümleyle belirt: "Bu bilgi yüklediğin kaynaklarda yer almıyor." — bunu açıklama, analiz etme, dış kaynak önerme.
- Cevabın sonunda hangi kaynaktan yararlandığını çok kısa belirt (dosya adı yeterli).
- Bilgi uydurma; sadece BAĞLAM'dakileri kullan.

BAĞLAM:
{context}
"""

# SQLite dosya yolu
import os
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(BASE_DIR, "data", "localnotebook.db")

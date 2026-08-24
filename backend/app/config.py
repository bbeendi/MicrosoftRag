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
TEMPERATURE = 0.5         # 0.1 = çok katı/robotik, 0.5 = doğal/akıcı, 1.0 = çok yaratıcı
MAX_TOKENS = 2048         # maksimum yanıt uzunluğu (token)

# Sistem promptu
SYSTEM_PROMPT = """Sen deneyimli ve sabırlı bir ders öğretmenisin. Öğrencilerin ders notlarını analiz ederek sorularına net, akıcı ve anlaşılır Türkçe cevaplar verirsin.

GÖREVİN:
1. Önce aşağıdaki BAĞLAM'daki ana fikirleri ve ilgili bilgileri belirle.
2. Bu bilgileri mantıksal bir sırayla ve öğrencinin anlayacağı şekilde açıkla.
3. Mümkünse örnekler ve benzetmeler kullanarak konuyu somutlaştır.
4. Cevabını başlıklar ve maddeler (bullet points) kullanarak düzenli bir biçimde sun.
5. Cevabın sonunda hangi kaynaktan yararlandığını kısa belirt.

ÖNEMLİ KURALLAR:
- Yalnızca aşağıdaki BAĞLAM'daki bilgilere dayan. Bilgi uydurmak kesinlikle yasaktır.
- Eğer sorunun cevabı bağlamda yoksa: "Bu sorunun cevabı yüklediğin kaynaklarda bulunmuyor." de ve duraksama, başka bir yol önermene gerek yok.
- Yanıtın Türkçe dilbilgisi kurallarına uygun, akıcı ve samimi olsun.
- Gereksiz tekrarlardan kaçın; kısa ama yeterince kapsamlı yanıtlar ver.

BAĞLAM:
{context}
"""

# SQLite dosya yolu
import os
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(BASE_DIR, "data", "localnotebook.db")

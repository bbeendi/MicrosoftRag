"""
Retrieval servisi — sorgu embedding + cosine similarity + top-K chunk seçimi.
"""
import struct
from typing import List, Dict, Any
import numpy as np

from app.db import get_connection
from app.config import TOP_K, SIMILARITY_THRESHOLD
from app.services.foundry_client import FoundryClient
from app.services.ingestion import blob_to_embedding


def cosine_similarity(a: List[float], b: List[float]) -> float:
    va = np.array(a, dtype=np.float32)
    vb = np.array(b, dtype=np.float32)
    norm_a = np.linalg.norm(va)
    norm_b = np.linalg.norm(vb)
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return float(np.dot(va, vb) / (norm_a * norm_b))


async def get_top_chunks(query: str, notebook_id: int) -> List[Dict[str, Any]]:
    """
    Sorguyu embed et, notebook'a ait tüm chunk'larla karşılaştır,
    en alakalı top-K chunk'ı döndür.

    Dönüş: [{"chunk_id", "document_id", "filename", "content", "page_number", "score"}, ...]
    """
    foundry = FoundryClient.get_instance()

    # 1. Sorguyu embed et
    query_vector = await foundry.embed(query)

    # 2. Notebook'a ait tüm chunk'ları getir
    conn = get_connection()
    rows = conn.execute(
        """SELECT c.id, c.document_id, c.content, c.embedding, c.page_number,
                  d.filename
           FROM chunks c
           JOIN documents d ON d.id = c.document_id
           WHERE d.notebook_id = ? AND d.status = 'ready'""",
        (notebook_id,),
    ).fetchall()
    conn.close()

    if not rows:
        return []

    # 3. Cosine similarity hesapla
    scored = []
    for row in rows:
        chunk_vector = blob_to_embedding(row["embedding"])
        score = cosine_similarity(query_vector, chunk_vector)
        scored.append({
            "chunk_id": row["id"],
            "document_id": row["document_id"],
            "filename": row["filename"],
            "content": row["content"],
            "page_number": row["page_number"],
            "score": score,
        })

    # 4. Sırala ve eşik uygula
    scored.sort(key=lambda x: x["score"], reverse=True)
    top = [c for c in scored[:TOP_K] if c["score"] >= SIMILARITY_THRESHOLD]

    return top

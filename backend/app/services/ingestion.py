"""
Ingestion servisi — dosya parse, chunking, embedding, SQLite'a yazma.
"""
import io
import struct
import asyncio
from typing import List, Tuple, Optional

from app.db import get_connection
from app.config import CHUNK_SIZE, CHUNK_OVERLAP
from app.services.foundry_client import FoundryClient


# ── Metin Çıkarımı ────────────────────────────────────────────────
def extract_text_pdf(file_bytes: bytes) -> List[Tuple[str, int]]:
    """PDF'ten (sayfa_metni, sayfa_no) listesi döndür."""
    import pypdf
    reader = pypdf.PdfReader(io.BytesIO(file_bytes))
    pages = []
    for i, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""
        if text.strip():
            pages.append((text, i))
    return pages


def extract_text_docx(file_bytes: bytes) -> List[Tuple[str, int]]:
    """DOCX'ten paragraf metinleri + dummy sayfa 1 döndür."""
    import docx
    doc = docx.Document(io.BytesIO(file_bytes))
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    return [(para, 1) for para in paragraphs]


def extract_text_plain(file_bytes: bytes) -> List[Tuple[str, int]]:
    """TXT/MD dosyası — satır grupları."""
    text = file_bytes.decode("utf-8", errors="replace")
    return [(text, 1)]


def extract_text(file_bytes: bytes, file_type: str) -> List[Tuple[str, int]]:
    ft = file_type.lower()
    if ft == "pdf":
        return extract_text_pdf(file_bytes)
    elif ft == "docx":
        return extract_text_docx(file_bytes)
    else:  # txt, md
        return extract_text_plain(file_bytes)


# ── Chunking ──────────────────────────────────────────────────────
def chunk_text(text: str, page_number: int) -> List[Tuple[str, int]]:
    """
    Metni CHUNK_SIZE karakter hedefinde paragraf bazlı parçalara ayırır.
    Her chunk: (içerik, sayfa_no)
    """
    # Önce çift satır sonu (paragraflar) ile böl
    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]

    chunks: List[Tuple[str, int]] = []
    current = ""

    for para in paragraphs:
        if len(current) + len(para) + 2 <= CHUNK_SIZE:
            current = (current + "\n\n" + para).strip()
        else:
            if current:
                chunks.append((current, page_number))
            # Çok uzun paragrafı kendi içinde böl
            if len(para) > CHUNK_SIZE:
                for i in range(0, len(para), CHUNK_SIZE - CHUNK_OVERLAP):
                    piece = para[i:i + CHUNK_SIZE]
                    if piece.strip():
                        chunks.append((piece.strip(), page_number))
                current = ""
            else:
                current = para

    if current:
        chunks.append((current, page_number))

    return chunks


# ── Embedding BLOB dönüşümü ───────────────────────────────────────
def embedding_to_blob(vector: List[float]) -> bytes:
    return struct.pack(f"{len(vector)}f", *vector)


def blob_to_embedding(blob: bytes) -> List[float]:
    n = len(blob) // 4
    return list(struct.unpack(f"{n}f", blob))


# ── Ana Ingestion Fonksiyonu ──────────────────────────────────────
async def ingest_document(document_id: int, file_bytes: bytes, file_type: str) -> None:
    """
    Dokümanı parse → chunk → embed → SQLite'a yaz.
    Tamamlanınca document.status = 'ready' yapılır.
    """
    foundry = FoundryClient.get_instance()
    conn = get_connection()

    try:
        # 1. Metin çıkar
        pages = extract_text(file_bytes, file_type)

        # 2. Chunk'la
        all_chunks: List[Tuple[str, int]] = []
        for text, page_no in pages:
            all_chunks.extend(chunk_text(text, page_no))

        if not all_chunks:
            conn.execute(
                "UPDATE documents SET status = 'error' WHERE id = ?", (document_id,)
            )
            conn.commit()
            return

        # 3. Her chunk'ı embed et ve kaydet
        for idx, (content, page_no) in enumerate(all_chunks):
            vector = await foundry.embed(content)
            blob = embedding_to_blob(vector)
            conn.execute(
                """INSERT INTO chunks (document_id, chunk_index, content, embedding, page_number)
                   VALUES (?, ?, ?, ?, ?)""",
                (document_id, idx, content, blob, page_no),
            )

        # 4. Doküman durumunu güncelle
        conn.execute(
            "UPDATE documents SET status = 'ready' WHERE id = ?", (document_id,)
        )
        conn.commit()

    except Exception as e:
        conn.execute(
            "UPDATE documents SET status = 'error' WHERE id = ?", (document_id,)
        )
        conn.commit()
        raise e

    finally:
        conn.close()

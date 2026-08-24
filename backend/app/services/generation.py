"""
Generation servisi — retrieved chunk'lardan prompt oluşturma + Foundry Local chat çağrısı.
"""
from typing import List, Dict, Any

from app.config import SYSTEM_PROMPT
from app.services.foundry_client import FoundryClient
from app.models.schemas import ChatSource, ChatResponse


async def generate_answer(question: str, chunks: List[Dict[str, Any]]) -> ChatResponse:
    """
    Alınan chunk'ları context olarak kullanarak LLM'den cevap üret.
    chunks boşsa veya eşik altındaysa "bulunamadı" mesajı döner.
    """
    foundry = FoundryClient.get_instance()

    if not chunks:
        return ChatResponse(
            answer="Bu bilgi yüklediğin kaynaklarda yok.",
            sources=[]
        )

    # Context metni oluştur
    context_parts = []
    for i, chunk in enumerate(chunks, start=1):
        source_label = f"[{i}] {chunk['filename']}"
        if chunk.get("page_number"):
            source_label += f" (sayfa {chunk['page_number']})"
        context_parts.append(f"{source_label}:\n{chunk['content']}")

    context = "\n\n---\n\n".join(context_parts)
    system_prompt = SYSTEM_PROMPT.format(context=context)

    # LLM çağrısı
    answer = await foundry.chat(system_prompt, question)

    # Kaynakları hazırla
    sources = [
        ChatSource(
            document_id=c["document_id"],
            filename=c["filename"],
            chunk_text=c["content"],
            page_number=c.get("page_number"),
            score=round(c["score"], 4),
        )
        for c in chunks
    ]

    return ChatResponse(answer=answer, sources=sources)

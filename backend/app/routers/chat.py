"""
Chat router — soru gönderme ve geçmiş listeleme.
"""
import json
from fastapi import APIRouter, HTTPException
from app.db import get_connection
from app.models.schemas import ChatAsk, ChatResponse, ChatMessageOut
from app.services.retrieval import get_top_chunks
from app.services.generation import generate_answer

router = APIRouter(tags=["chat"])


@router.post("/notebooks/{notebook_id}/chat", response_model=ChatResponse)
async def ask_question(notebook_id: int, payload: ChatAsk):
    # Notebook varlığını kontrol et
    conn = get_connection()
    nb = conn.execute("SELECT id FROM notebooks WHERE id = ?", (notebook_id,)).fetchone()
    if not nb:
        conn.close()
        raise HTTPException(status_code=404, detail="Notebook bulunamadı")
    conn.close()

    # RAG pipeline
    chunks = await get_top_chunks(payload.question, notebook_id)
    response = await generate_answer(payload.question, chunks)

    # Mesajları kaydet
    conn = get_connection()
    conn.execute(
        "INSERT INTO chat_messages (notebook_id, role, content) VALUES (?, 'user', ?)",
        (notebook_id, payload.question),
    )
    sources_json = json.dumps([s.model_dump() for s in response.sources], ensure_ascii=False)
    conn.execute(
        """INSERT INTO chat_messages (notebook_id, role, content, sources_json)
           VALUES (?, 'assistant', ?, ?)""",
        (notebook_id, response.answer, sources_json),
    )
    conn.commit()
    conn.close()

    return response


@router.get("/notebooks/{notebook_id}/chat/history", response_model=list[ChatMessageOut])
def get_chat_history(notebook_id: int):
    conn = get_connection()
    rows = conn.execute(
        """SELECT id, role, content, sources_json, created_at
           FROM chat_messages WHERE notebook_id = ? ORDER BY created_at ASC""",
        (notebook_id,),
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@router.delete("/notebooks/{notebook_id}/chat/history", status_code=204)
def clear_chat_history(notebook_id: int):
    conn = get_connection()
    conn.execute("DELETE FROM chat_messages WHERE notebook_id = ?", (notebook_id,))
    conn.commit()
    conn.close()

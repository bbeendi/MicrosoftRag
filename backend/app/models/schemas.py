"""
Pydantic request/response modelleri.
"""
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


# ── Notebooks ───────────────────────────────────────────────────
class NotebookCreate(BaseModel):
    name: str


class NotebookOut(BaseModel):
    id: int
    name: str
    created_at: str


# ── Documents ───────────────────────────────────────────────────
class DocumentOut(BaseModel):
    id: int
    notebook_id: int
    filename: str
    file_type: str
    uploaded_at: str
    status: str


# ── Chat ────────────────────────────────────────────────────────
class ChatSource(BaseModel):
    document_id: int
    filename: str
    chunk_text: str
    page_number: Optional[int] = None
    score: Optional[float] = None


class ChatAsk(BaseModel):
    question: str


class ChatResponse(BaseModel):
    answer: str
    sources: List[ChatSource]


class ChatMessageOut(BaseModel):
    id: int
    role: str
    content: str
    sources_json: Optional[str] = None
    created_at: str

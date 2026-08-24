"""
Documents router — dosya yükleme, listeleme, silme.
"""
import asyncio
from fastapi import APIRouter, HTTPException, UploadFile, File, BackgroundTasks
from app.db import get_connection
from app.models.schemas import DocumentOut
from app.services.ingestion import ingest_document

router = APIRouter(tags=["documents"])

ALLOWED_TYPES = {"pdf", "docx", "txt", "md"}


def _get_file_type(filename: str) -> str:
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    return ext


@router.post("/notebooks/{notebook_id}/documents", response_model=DocumentOut, status_code=201)
async def upload_document(
    notebook_id: int,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
):
    # Notebook varlığını kontrol et
    conn = get_connection()
    nb = conn.execute("SELECT id FROM notebooks WHERE id = ?", (notebook_id,)).fetchone()
    if not nb:
        conn.close()
        raise HTTPException(status_code=404, detail="Notebook bulunamadı")

    file_type = _get_file_type(file.filename or "")
    if file_type not in ALLOWED_TYPES:
        conn.close()
        raise HTTPException(
            status_code=400,
            detail=f"Desteklenmeyen dosya tipi. İzin verilenler: {', '.join(ALLOWED_TYPES)}"
        )

    # Dokümanı kaydet (status=processing)
    cur = conn.execute(
        """INSERT INTO documents (notebook_id, filename, file_type)
           VALUES (?, ?, ?) RETURNING id, notebook_id, filename, file_type, uploaded_at, status""",
        (notebook_id, file.filename, file_type),
    )
    row = cur.fetchone()
    conn.commit()
    conn.close()

    doc = dict(row)
    file_bytes = await file.read()

    # Ingestion'ı arka planda çalıştır
    background_tasks.add_task(ingest_document, doc["id"], file_bytes, file_type)

    return doc


@router.get("/notebooks/{notebook_id}/documents", response_model=list[DocumentOut])
def list_documents(notebook_id: int):
    conn = get_connection()
    rows = conn.execute(
        """SELECT id, notebook_id, filename, file_type, uploaded_at, status
           FROM documents WHERE notebook_id = ? ORDER BY uploaded_at DESC""",
        (notebook_id,),
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: int):
    conn = get_connection()
    conn.execute("DELETE FROM documents WHERE id = ?", (document_id,))
    conn.commit()
    conn.close()
